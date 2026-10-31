using FluentValidation;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Addresses;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Security;
using Mebel.Application.Features.Auth;
using Mebel.Application.Features.Profile;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Mebel.Application.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddValidatorsFromAssembly(typeof(ServiceCollectionExtensions).Assembly);
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<IAuthAttemptGate, AuthAttemptGate>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IProfileService, ProfileService>();
        services.AddScoped<IAddressService, AddressService>();

        BindOptions<JwtOptions>(services, configuration, JwtOptions.SectionName);
        BindOptions<SmtpOptions>(services, configuration, SmtpOptions.SectionName);
        BindOptions<TranslatorOptions>(services, configuration, TranslatorOptions.SectionName);
        BindOptions<AppOptions>(services, configuration, AppOptions.SectionName);
        BindOptions<AuthLockoutOptions>(services, configuration, AuthLockoutOptions.SectionName);
        BindOptions<RefreshTokenOptions>(services, configuration, RefreshTokenOptions.SectionName);
        BindOptions<TokenLifetimeOptions>(services, configuration, TokenLifetimeOptions.SectionName);
        BindOptions<LocalizationOptions>(services, configuration, LocalizationOptions.SectionName);
        BindOptions<HangfireOptions>(services, configuration, HangfireOptions.SectionName);
        BindOptions<PersistenceOptions>(services, configuration, PersistenceOptions.SectionName);
        BindOptions<SecurityHeadersOptions>(services, configuration, SecurityHeadersOptions.SectionName);
        BindOptions<CsrfOptions>(services, configuration, CsrfOptions.SectionName);
        BindOptions<RateLimitOptions>(services, configuration, RateLimitOptions.SectionName);
        BindOptions<OrderAbuseOptions>(services, configuration, OrderAbuseOptions.SectionName);
        BindOptions<BotCheckOptions>(services, configuration, BotCheckOptions.SectionName);
        BindOptions<ImageOptions>(services, configuration, ImageOptions.SectionName);
        BindOptions<ReturnsOptions>(services, configuration, ReturnsOptions.SectionName);
        BindOptions<FileStorageOptions>(services, configuration, FileStorageOptions.SectionName);
        BindOptions<PagingOptions>(services, configuration, PagingOptions.SectionName);
        BindOptions<CacheOptions>(services, configuration, CacheOptions.SectionName);
        BindOptions<CleanupJobOptions>(services, configuration, CleanupJobOptions.SectionName);
        BindOptions<PaymentOptions>(services, configuration, PaymentOptions.SectionName);
        BindOptions<SeedOptions>(services, configuration, SeedOptions.SectionName);

        return services;
    }

    private static void BindOptions<T>(IServiceCollection services, IConfiguration configuration, string sectionName)
        where T : class
    {
        services.AddOptions<T>()
            .Bind(configuration.GetSection(sectionName))
            .ValidateOnStart();
    }
}
