using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminCategoryService : IAdminCategoryService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminCategoryService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<IReadOnlyList<AdminCategoryDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Categories.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Select(c => new AdminCategoryDto(
                c.Id,
                c.ParentId,
                c.Name,
                c.NameEn,
                c.Slug,
                c.SortOrder,
                c.IsActive,
                c.Articles.Count(a => !a.IsDeleted),
                c.Children.Count))
            .ToListAsync(cancellationToken);
        return rows;
    }

    public async Task<AdminCategoryDto> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var dto = await _db.Categories.AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new AdminCategoryDto(
                c.Id,
                c.ParentId,
                c.Name,
                c.NameEn,
                c.Slug,
                c.SortOrder,
                c.IsActive,
                c.Articles.Count(a => !a.IsDeleted),
                c.Children.Count))
            .FirstOrDefaultAsync(cancellationToken);
        return dto ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Category was not found.", 404);
    }

    public async Task<AdminCategoryDto> CreateAsync(UpsertAdminCategoryRequest request, CancellationToken cancellationToken = default)
    {
        await ValidateParentAsync(request.ParentId, excludeId: null, cancellationToken);
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var slug = await EnsureUniqueSlugAsync(request.Slug, request.Name, excludeId: null, cancellationToken);
        var entity = new Category
        {
            ParentId = request.ParentId,
            Name = request.Name.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            Slug = slug,
            SortOrder = request.SortOrder ?? await NextSortOrderAsync(request.ParentId, cancellationToken),
            IsActive = request.IsActive,
        };
        _db.Categories.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(entity.Id, cancellationToken);
    }

    public async Task<AdminCategoryDto> UpdateAsync(int id, UpsertAdminCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Categories.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Category was not found.", 404);
        await ValidateParentAsync(request.ParentId, id, cancellationToken);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        var parentChanged = entity.ParentId != request.ParentId;
        entity.ParentId = request.ParentId;
        entity.Name = request.Name.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.Slug = await EnsureUniqueSlugAsync(request.Slug, request.Name, id, cancellationToken);
        if (request.SortOrder is int sortOrder)
        {
            entity.SortOrder = sortOrder;
        }
        else if (parentChanged)
        {
            entity.SortOrder = await NextSortOrderAsync(request.ParentId, cancellationToken);
        }

        entity.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Categories.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Category was not found.", 404);
        var hasArticles = await _db.Articles.AsNoTracking().AnyAsync(a => a.CategoryId == id && !a.IsDeleted, cancellationToken);
        var hasChildren = await _db.Categories.AsNoTracking().AnyAsync(c => c.ParentId == id, cancellationToken);
        if (hasArticles || hasChildren)
        {
            throw new BusinessException(
                CatalogErrorCodes.CategoryInUse,
                "Category has articles or child categories. Deactivate it instead.",
                400);
        }

        _db.Categories.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<IReadOnlyList<AdminCategoryDto>> ReorderAsync(
        ReorderCategoriesRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.ParentId is int parentId
            && !await _db.Categories.AsNoTracking().AnyAsync(c => c.Id == parentId, cancellationToken))
        {
            throw new BusinessException(CatalogErrorCodes.InvalidParentCategory, "Parent category was not found.", 400);
        }

        var ordered = request.OrderedIds.Distinct().ToList();
        var siblings = await _db.Categories.AsTracking()
            .Where(c => c.ParentId == request.ParentId)
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);

        var siblingIds = siblings.Select(s => s.Id).ToHashSet();
        if (ordered.Any(id => !siblingIds.Contains(id)))
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidReorder,
                "All categories must be siblings under the given parent.",
                400);
        }

        var byId = siblings.ToDictionary(s => s.Id);
        var finalOrder = ordered.Select(id => byId[id])
            .Concat(siblings.Where(s => !ordered.Contains(s.Id)))
            .ToList();
        for (var i = 0; i < finalOrder.Count; i++)
        {
            finalOrder[i].SortOrder = i;
        }

        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await ListAsync(cancellationToken);
    }

    private async Task<int> NextSortOrderAsync(int? parentId, CancellationToken cancellationToken)
    {
        var max = await _db.Categories.AsNoTracking()
            .Where(c => c.ParentId == parentId)
            .MaxAsync(c => (int?)c.SortOrder, cancellationToken);
        return (max ?? -1) + 1;
    }

    /// <summary>Names must be unique among siblings (same parent); MK and EN are both checked.</summary>
    private async Task EnsureUniqueNameAsync(
        UpsertAdminCategoryRequest request,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        var parentId = request.ParentId;
        if (await _db.Categories.AsNoTracking().AnyAsync(
                c => c.ParentId == parentId && c.Name == name && (!excludeId.HasValue || c.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A category with this name already exists here.",
                400,
                new { field = "name" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null && await _db.Categories.AsNoTracking().AnyAsync(
                c => c.ParentId == parentId && c.NameEn == nameEn && (!excludeId.HasValue || c.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A category with this English name already exists here.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task ValidateParentAsync(int? parentId, int? excludeId, CancellationToken cancellationToken)
    {
        if (parentId is null)
        {
            return;
        }

        if (excludeId.HasValue && parentId.Value == excludeId.Value)
        {
            throw new BusinessException(CatalogErrorCodes.InvalidParentCategory, "A category cannot be its own parent.", 400);
        }

        var parent = await _db.Categories.AsNoTracking().FirstOrDefaultAsync(c => c.Id == parentId.Value, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.InvalidParentCategory, "Parent category was not found.", 400);

        // Only one level of nesting in shop UI — parent must be a root.
        if (parent.ParentId is not null)
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidParentCategory,
                "Only one level of subcategories is supported.",
                400);
        }

        if (excludeId.HasValue)
        {
            // Prevent assigning a descendant as parent (if we ever deepen the tree).
            var childIds = await _db.Categories.AsNoTracking()
                .Where(c => c.ParentId == excludeId.Value)
                .Select(c => c.Id)
                .ToListAsync(cancellationToken);
            if (childIds.Contains(parentId.Value))
            {
                throw new BusinessException(CatalogErrorCodes.InvalidParentCategory, "Cannot nest a category under its child.", 400);
            }
        }
    }

    private async Task<string> EnsureUniqueSlugAsync(
        string? requestedSlug,
        string name,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var baseSlug = string.IsNullOrWhiteSpace(requestedSlug)
            ? SlugHelper.FromName(name)
            : SlugHelper.FromName(requestedSlug);
        var slug = baseSlug;
        var n = 2;
        while (await _db.Categories.AsNoTracking()
                   .AnyAsync(c => c.Slug == slug && (!excludeId.HasValue || c.Id != excludeId.Value), cancellationToken))
        {
            slug = $"{baseSlug}-{n++}";
        }

        return slug;
    }

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
