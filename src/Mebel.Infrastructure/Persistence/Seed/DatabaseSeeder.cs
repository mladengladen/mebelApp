using Mebel.Application.Common.Interfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class DatabaseSeeder
{
    private readonly IServiceProvider _services;
    private readonly ILogger<DatabaseSeeder> _logger;

    public DatabaseSeeder(IServiceProvider services, ILogger<DatabaseSeeder> logger)
    {
        _services = services;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        await using var scope = _services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var storage = scope.ServiceProvider.GetRequiredService<IFileStorage>();

        _logger.LogInformation("Running database seeders...");
        await new SettingsSeeder(db).SeedAsync(cancellationToken);
        await new AdminUserSeeder(scope.ServiceProvider, db).SeedAsync(cancellationToken);
        await new ColorsSeeder(db).SeedAsync(cancellationToken);
        await new SizesSeeder(db).SeedAsync(cancellationToken);
        await new AnglesSeeder(db).SeedAsync(cancellationToken);
        await new SettlementsSeeder(db).SeedAsync(cancellationToken);
        await new DemoCatalogSeeder(db, storage).SeedAsync(cancellationToken);
        _logger.LogInformation("Database seed complete.");
    }
}
