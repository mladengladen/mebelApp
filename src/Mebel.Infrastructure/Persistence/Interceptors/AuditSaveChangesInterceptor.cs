using System.Text.Json;
using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Mebel.Infrastructure.Persistence.Interceptors;

public sealed class AuditSaveChangesInterceptor : SaveChangesInterceptor
{
    private static readonly HashSet<string> AuditedTypes =
    [
        nameof(ArticleVariant),
        nameof(Promotion),
        nameof(PromotionArticle),
        nameof(Setting),
        nameof(Order),
        nameof(User)
    ];

    private static readonly HashSet<string> AuditedUserProperties =
    [
        nameof(User.IsOrderingBlocked)
    ];

    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _timeProvider;

    public AuditSaveChangesInterceptor(ICurrentUser currentUser, TimeProvider timeProvider)
    {
        _currentUser = currentUser;
        _timeProvider = timeProvider;
    }

    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        AppendAuditEntries(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        AppendAuditEntries(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void AppendAuditEntries(DbContext? context)
    {
        if (context is null)
        {
            return;
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var entries = context.ChangeTracker.Entries()
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .Where(e => AuditedTypes.Contains(e.Metadata.ClrType.Name))
            .Where(ShouldAudit)
            .ToList();

        foreach (var entry in entries)
        {
            var changes = BuildChanges(entry);
            if (changes.Count == 0 && entry.State != EntityState.Added && entry.State != EntityState.Deleted)
            {
                continue;
            }

            context.Set<AuditLog>().Add(new AuditLog
            {
                UserId = _currentUser.UserId,
                CreatedAt = now,
                EntityType = entry.Metadata.ClrType.Name,
                EntityId = GetEntityId(entry),
                Action = entry.State.ToString(),
                Changes = JsonSerializer.Serialize(changes)
            });
        }
    }

    private static bool ShouldAudit(EntityEntry entry)
    {
        if (entry.Metadata.ClrType != typeof(User))
        {
            return true;
        }

        if (entry.State == EntityState.Added || entry.State == EntityState.Deleted)
        {
            return entry.Property(nameof(User.IsOrderingBlocked)).IsModified
                   || entry.State == EntityState.Added;
        }

        return AuditedUserProperties.Any(p => entry.Property(p).IsModified);
    }

    private static Dictionary<string, object?> BuildChanges(EntityEntry entry)
    {
        var changes = new Dictionary<string, object?>();
        foreach (var prop in entry.Properties)
        {
            if (prop.Metadata.Name == nameof(AuditLog.Changes))
            {
                continue;
            }

            if (entry.State == EntityState.Added)
            {
                changes[prop.Metadata.Name] = new { old = (object?)null, @new = prop.CurrentValue };
            }
            else if (entry.State == EntityState.Deleted)
            {
                changes[prop.Metadata.Name] = new { old = prop.OriginalValue, @new = (object?)null };
            }
            else if (prop.IsModified)
            {
                if (entry.Metadata.ClrType == typeof(User) && !AuditedUserProperties.Contains(prop.Metadata.Name))
                {
                    continue;
                }

                changes[prop.Metadata.Name] = new { old = prop.OriginalValue, @new = prop.CurrentValue };
            }
        }

        return changes;
    }

    private static string GetEntityId(EntityEntry entry)
    {
        var key = entry.Metadata.FindPrimaryKey();
        if (key is null)
        {
            return "unknown";
        }

        return string.Join("|", key.Properties.Select(p => entry.Property(p.Name).CurrentValue?.ToString() ?? "null"));
    }
}
