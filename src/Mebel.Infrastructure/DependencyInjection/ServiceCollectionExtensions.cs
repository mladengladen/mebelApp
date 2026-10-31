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
using Mebel.Infrastructure.Pricing;
using Mebel.Application.Features.Settings;
using Mebel.Application.Features.Settlements;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Application.Features.Pricing;
using Mebel.Infrastructure.Persistence.Services;
using Mebel.Infrastructure.Persistence.Services.Catalog;
using Mebel.Infrastructure.Persistence.Services.Cart;
using Mebel.Infrastructure.Persistence.Services.Orders;
using Mebel.Infrastructure.Persistence.Services.GuestSessions;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Orders;
using Mebel.Application.Features.Returns;
using Mebel.Application.Features.Analytics;
using Mebel.Application.Features.Users;
using Mebel.Application.Features.Seo;
using Mebel.Application.Features.GuestSessions;
using Mebel.Infrastructure.Persistence.Services.Returns;
using Mebel.Infrastructure.Persistence.Services.Analytics;
using Mebel.Infrastructure.Persistence.Services.Users;
using Mebel.Infrastructure.Persistence.Services.Seo;
using Mebel.Infrastructure.Auth;
using Mebel.Infrastructure.Persistence.Repositories;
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
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IUserTokenRepository, UserTokenRepository>();
        services.AddScoped<IAddressRepository, AddressRepository>();
        services.AddScoped<ISettlementRepository, SettlementRepository>();
        services.AddScoped<IPasswordHasher, AspNetPasswordHasher>();
        services.AddScoped<ITokenHasher, Sha256TokenHasher>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IAuthEmailSender, AuthEmailSender>();

        var skipDatabase = configuration.GetSection(PersistenceOptions.SectionName)
            .Get<PersistenceOptions>()?.SkipDatabase == true;

        services.AddDbContext<AppDbContext>((sp, options) =>
        {
            if (skipDatabase)
            {
                options.UseInMemoryDatabase("MebelSkipDatabase");
            }
            else
            {
                var connectionString = configuration.GetConnectionString("DefaultConnection")
                    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is missing.");
                options.UseSqlServer(connectionString);
            }

            options.AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>());
            options.UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking);
        });

        services.AddHealthChecks()
            .AddDbContextCheck<AppDbContext>("database");

        services.AddScoped<IEmailService, SmtpEmailService>();

        if (skipDatabase)
        {
            services.AddScoped<IEmailQueue, NoOpEmailQueue>();
        }
        else
        {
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
            services.AddScoped<IEmailQueue, HangfireEmailQueue>();
            services.AddScoped<SendEmailJob>();
            services.AddScoped<CleanupJob>();
            services.AddScoped<PaymentTimeoutJob>();
        }
        services.AddScoped<IPaymentService, MockPaymentService>();
        services.AddScoped<IBotCheck, NoOpBotCheck>();
        services.AddScoped<IFileStorage, LocalFileStorage>();
        services.AddScoped<IImageProcessor, MagickImageProcessor>();
        services.AddHttpClient<ITranslationService, AzureTranslationService>();
        services.AddMemoryCache();
        services.AddScoped<IPublicSettingsService, PublicSettingsService>();
        services.AddScoped<IAdminSettingsService, AdminSettingsService>();
        services.AddScoped<ISettlementsQueryService, SettlementsQueryService>();
        services.AddScoped<IAdminSettlementService, AdminSettlementService>();
        services.AddScoped<IPricingService, PricingService>();
        services.AddScoped<ICatalogService, CatalogService>();
        services.AddScoped<IAdminColorService, AdminColorService>();
        services.AddScoped<IAdminMaterialService, AdminMaterialService>();
        services.AddScoped<IAdminFabricMaterialService, AdminFabricMaterialService>();
        services.AddScoped<IAdminFabricService, AdminFabricService>();
        services.AddScoped<IAdminCategoryService, AdminCategoryService>();
        services.AddScoped<IAdminArticleService, AdminArticleService>();
        services.AddScoped<IPromotionConflictService, PromotionConflictService>();
        services.AddScoped<IAdminPromotionService, AdminPromotionService>();
        services.AddScoped<ICartService, CartService>();
        services.AddScoped<IGuestSessionService, GuestSessionService>();
        services.AddScoped<IOrderPlacementService, OrderPlacementService>();
        services.AddScoped<IOrderQueryService, OrderQueryService>();
        services.AddScoped<IOrderStatusService, OrderStatusService>();
        services.AddScoped<IAdminOrderService, AdminOrderService>();
        services.AddScoped<IReturnRequestService, ReturnRequestService>();
        services.AddScoped<IAdminReturnService, AdminReturnService>();
        services.AddScoped<IReturnEmailSender, ReturnEmailSender>();
        services.AddScoped<IAdminAnalyticsService, AdminAnalyticsService>();
        services.AddScoped<IAdminUserService, AdminUserService>();
        services.AddScoped<ICleanupService, CleanupService>();
        services.AddScoped<ISitemapService, SitemapService>();
        services.AddScoped<IPaymentCompletionService, PaymentCompletionService>();
        services.AddScoped<IOrderEmailSender, OrderEmailSender>();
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
        RecurringJob.AddOrUpdate<PaymentTimeoutJob>(
            "payment-timeout",
            job => job.ExecuteAsync(CancellationToken.None),
            "*/5 * * * *");
    }
}
