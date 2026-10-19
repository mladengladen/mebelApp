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
        var slug = await EnsureUniqueSlugAsync(request.Slug, request.Name, excludeId: null, cancellationToken);
        var entity = new Category
        {
            ParentId = request.ParentId,
            Name = request.Name.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            Slug = slug,
            SortOrder = request.SortOrder,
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
        entity.ParentId = request.ParentId;
        entity.Name = request.Name.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.Slug = await EnsureUniqueSlugAsync(request.Slug, request.Name, id, cancellationToken);
        entity.SortOrder = request.SortOrder;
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
