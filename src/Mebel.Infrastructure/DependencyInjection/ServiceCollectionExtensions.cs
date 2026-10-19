using Hangfire;
using Hangfire.SqlServer;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Infrastructure.BackgroundJobs;
using Mebel.Infrastructure.Email;
using Mebel.Infrastructure.Payments;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Interceptors;
using Mebel.Infrastructure.Persistence.Seed;
using Mebel.Infrastructure.Storage;
using Mebel.Application.Features.Settings;
using Mebel.Infrastructure.Persistence.Services;
using Mebel.Infrastructure.Translation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Mebel.Infrastructure.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<AuditSaveChangesInterceptor>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        services.AddDbContext<AppDbContext>((sp, options) =>
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is missing.");
            options.UseSqlServer(connectionString);
            options.AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>());
            options.UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking);
        });

        services.AddHealthChecks()
            .AddDbContextCheck<AppDbContext>("database");

        services.AddHangfire(config => config
            .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
            .UseSimpleAssemblyNameTypeSerializer()
            .UseRecommendedSerializerSettings()
            .UseSqlServerStorage(
                configuration.GetConnectionString("DefaultConnection"),
                new SqlServerStorageOptions
                {
                    SchemaName = "HangFire",
                    PrepareSchemaIfNecessary = true
                }));
        services.AddHangfireServer();

        services.AddScoped<IEmailService, SmtpEmailService>();
        services.AddScoped<IEmailQueue, HangfireEmailQueue>();
        services.AddScoped<SendEmailJob>();
        services.AddScoped<CleanupJob>();
        services.AddScoped<IPaymentService, MockPaymentService>();
        services.AddScoped<IBotCheck, NoOpBotCheck>();
        services.AddScoped<IFileStorage, LocalFileStorage>();
        services.AddScoped<IImageProcessor, NoOpImageProcessor>();
        services.AddScoped<ITranslationService, StubTranslationService>();
        services.AddMemoryCache();
        services.AddScoped<IPublicSettingsService, PublicSettingsService>();
        services.AddScoped<DatabaseSeeder>();

        return services;
    }

    public static void RegisterRecurringJobs(IConfiguration configuration)
    {
        var cleanup = configuration.GetSection(CleanupJobOptions.SectionName).Get<CleanupJobOptions>()
            ?? new CleanupJobOptions();
        RecurringJob.AddOrUpdate<CleanupJob>(
            "cleanup",
            job => job.ExecuteAsync(CancellationToken.None),
            cleanup.Cron);
    }
}
