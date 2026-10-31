using System.Threading.RateLimiting;
using Hangfire;
using Mebel.Api.Filters;
using Mebel.Api.Middleware;
using Mebel.Api.Serialization;
using Mebel.Api.Services;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.DependencyInjection;
using Mebel.Infrastructure.DependencyInjection;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Seed;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Serilog;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .WriteTo.Console());

    builder.Services.AddApplication(builder.Configuration);
    builder.Services.AddInfrastructure(builder.Configuration);

    builder.Services.AddHttpContextAccessor();
    builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();
    builder.Services.AddScoped<CsrfHeaderFilter>();

    builder.Services.AddControllers(options =>
    {
        options.Filters.AddService<CsrfHeaderFilter>();
    }).AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new UtcDateTimeJsonConverter());
        options.JsonSerializerOptions.Converters.Add(new UtcNullableDateTimeJsonConverter());
    });
    builder.Services.AddOpenApi();
    builder.Services.AddMemoryCache();

    var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
    builder.Services.AddAuthentication(Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwt.Issuer,
                ValidAudience = jwt.Audience,
                IssuerSigningKey = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(
                    System.Text.Encoding.UTF8.GetBytes(
                        string.IsNullOrWhiteSpace(jwt.SigningKey)
                            ? "phase1-development-signing-key-min-32-chars!!"
                            : jwt.SigningKey)),
                RoleClaimType = System.Security.Claims.ClaimTypes.Role,
                NameClaimType = System.Security.Claims.ClaimTypes.NameIdentifier
            };
        });
    builder.Services.AddAuthorization();

    var rateLimits = builder.Configuration.GetSection(RateLimitOptions.SectionName).Get<RateLimitOptions>() ?? new RateLimitOptions();
    builder.Services.AddRateLimiter(options =>
    {
        options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
        options.OnRejected = async (context, token) =>
        {
            context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            context.HttpContext.Response.ContentType = "application/json";
            await context.HttpContext.Response.WriteAsync(
                """{"code":"RateLimited","message":"Too many requests. Please wait and try again.","params":null}""",
                token);
        };

        // Partition by client IP so limits are enforced per caller (not a no-op partition).
        options.AddPolicy("login", httpContext =>
            RateLimitPartition.GetFixedWindowLimiter(
                GetClientKey(httpContext),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = rateLimits.LoginPerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
        options.AddPolicy("forgot", httpContext =>
            RateLimitPartition.GetFixedWindowLimiter(
                GetClientKey(httpContext),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = rateLimits.ForgotPasswordPerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
        options.AddPolicy("resend", httpContext =>
            RateLimitPartition.GetFixedWindowLimiter(
                GetClientKey(httpContext),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = rateLimits.ResendVerificationPerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
        options.AddPolicy("order", httpContext =>
            RateLimitPartition.GetFixedWindowLimiter(
                GetClientKey(httpContext),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = rateLimits.OrderPerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
        options.AddPolicy("translate", httpContext =>
            RateLimitPartition.GetFixedWindowLimiter(
                GetClientKey(httpContext),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = rateLimits.TranslatePerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
    });

    static string GetClientKey(HttpContext httpContext)
        => httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    var appOptions = builder.Configuration.GetSection(AppOptions.SectionName).Get<AppOptions>() ?? new AppOptions();
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("Frontend", policy =>
            policy.WithOrigins(appOptions.CorsOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials());
    });

    var app = builder.Build();

    app.UseMiddleware<CorrelationIdMiddleware>();
    app.UseMiddleware<ExceptionHandlingMiddleware>();
    app.UseMiddleware<SecurityHeadersMiddleware>();

    app.UseSerilogRequestLogging();
    app.UseHttpsRedirection();
    app.UseCors("Frontend");

    var storageRoot = Path.GetFullPath(
        builder.Configuration.GetSection(FileStorageOptions.SectionName).Get<FileStorageOptions>()?.RootPath
        ?? "storage");
    Directory.CreateDirectory(storageRoot);
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(storageRoot),
        RequestPath = "/media",
        OnPrepareResponse = ctx =>
        {
            ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        }
    });

    app.UseRateLimiter();
    app.UseAuthentication();
    app.UseAuthorization();

    var skipDatabase = app.Configuration.GetSection(PersistenceOptions.SectionName)
        .Get<PersistenceOptions>()?.SkipDatabase == true;

    var hangfireOptions = app.Services.GetRequiredService<IOptions<HangfireOptions>>().Value;
    if (!skipDatabase && hangfireOptions.DashboardEnabled)
    {
        app.UseHangfireDashboard("/hangfire", new DashboardOptions
        {
            Authorization = [new HangfireAdminAuthorizationFilter()]
        });
    }

    app.MapControllers();
    app.MapOpenApi();

    if (!skipDatabase && (app.Environment.IsDevelopment() || args.Contains("--migrate")))
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
        var seeder = scope.ServiceProvider.GetRequiredService<DatabaseSeeder>();
        await seeder.SeedAsync();
        Mebel.Infrastructure.DependencyInjection.ServiceCollectionExtensions.RegisterRecurringJobs(app.Configuration);
    }

    await app.RunAsync();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
    throw;
}
finally
{
    await Log.CloseAndFlushAsync();
}

public partial class Program;
