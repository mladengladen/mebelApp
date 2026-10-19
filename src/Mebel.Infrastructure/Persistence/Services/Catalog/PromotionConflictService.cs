using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class PromotionConflictService : IPromotionConflictService
{
    private readonly AppDbContext _db;
    private readonly TimeProvider _clock;

    public PromotionConflictService(AppDbContext db, TimeProvider clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<IReadOnlyList<AdminPromotionConflictDto>> FindConflictsAsync(
        PromotionConflictQuery query,
        CancellationToken cancellationToken = default)
    {
        if (query.Status != PromotionStatus.Active || query.ArticleIds.Count == 0)
        {
            return [];
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var articleIds = query.ArticleIds.Distinct().ToList();

        var candidates = await _db.Promotions.AsNoTracking()
            .Where(p => !p.IsDeleted
                        && p.Status == PromotionStatus.Active
                        && (!query.ExcludePromotionId.HasValue || p.Id != query.ExcludePromotionId.Value)
                        && p.PromotionArticles.Any(pa => articleIds.Contains(pa.ArticleId)))
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.IsLimited,
                p.StartDate,
                p.EndDate,
                ArticleIds = p.PromotionArticles
                    .Where(pa => articleIds.Contains(pa.ArticleId))
                    .Select(pa => pa.ArticleId)
                    .ToList(),
            })
            .ToListAsync(cancellationToken);

        var articleNames = await _db.Articles.AsNoTracking()
            .Where(a => articleIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => a.Name, cancellationToken);

        var conflicts = new List<AdminPromotionConflictDto>();
        foreach (var existing in candidates)
        {
            // Already-ended limited promotions never conflict.
            if (existing.IsLimited && existing.EndDate is DateTime end && end < now)
            {
                continue;
            }

            if (!PromotionOverlapRules.Overlaps(
                    query.IsLimited, query.StartDateUtc, query.EndDateUtc,
                    existing.IsLimited, existing.StartDate, existing.EndDate))
            {
                continue;
            }

            foreach (var articleId in existing.ArticleIds)
            {
                conflicts.Add(new AdminPromotionConflictDto(
                    articleId,
                    articleNames.GetValueOrDefault(articleId, $"#{articleId}"),
                    existing.Id,
                    existing.Name));
            }
        }

        return conflicts;
    }
}
