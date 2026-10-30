using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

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
        var images = scope.ServiceProvider.GetRequiredService<IImageProcessor>();
        var seedOptions = scope.ServiceProvider.GetRequiredService<IOptions<SeedOptions>>();
        var demoLogger = scope.ServiceProvider.GetRequiredService<ILogger<DemoCatalogSeeder>>();

        _logger.LogInformation("Running database seeders...");
        await new SettingsSeeder(db).SeedAsync(cancellationToken);
        await new AdminUserSeeder(scope.ServiceProvider, db).SeedAsync(cancellationToken);
        await new ColorsSeeder(db).SeedAsync(cancellationToken);
        await new MaterialsFabricsSeeder(db).SeedAsync(cancellationToken);
        await new SettlementsSeeder(db).SeedAsync(cancellationToken);
        await new DemoCatalogSeeder(db, images, seedOptions, demoLogger).SeedAsync(cancellationToken);
        _logger.LogInformation("Database seed complete.");
    }
}
