using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Options;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class AdminUserSeeder
{
    private readonly IServiceProvider _services;
    private readonly AppDbContext _db;

    public AdminUserSeeder(IServiceProvider services, AppDbContext db)
    {
        _services = services;
        _db = db;
    }

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var options = _services.GetRequiredService<IOptions<SeedOptions>>().Value;
        var email = EmailNormalizer.Normalize(options.AdminEmail);
        if (await _db.Users.AnyAsync(u => u.Email == email && !u.IsDeleted, cancellationToken))
        {
            return;
        }

        if (string.IsNullOrWhiteSpace(options.AdminPassword))
        {
            throw new InvalidOperationException("Seed:AdminPassword must be set in configuration (use secrets / appsettings.Development.json).");
        }

        var hasher = new PasswordHasher<User>();
        var user = new User
        {
            Email = email,
            FirstName = "Admin",
            LastName = "Mebel",
            Role = UserRole.Admin,
            PreferredLanguage = "en",
            EmailVerified = true,
            EmailVerifiedAt = DateTime.UtcNow,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
        user.PasswordHash = hasher.HashPassword(user, options.AdminPassword);
        _db.Users.Add(user);
        await _db.SaveChangesAsync(cancellationToken);
    }
}
