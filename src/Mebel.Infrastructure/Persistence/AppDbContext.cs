using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserToken> UserTokens => Set<UserToken>();
    public DbSet<Settlement> Settlements => Set<Settlement>();
    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Article> Articles => Set<Article>();
    public DbSet<ArticleAttribute> ArticleAttributes => Set<ArticleAttribute>();
    public DbSet<Color> Colors => Set<Color>();
    public DbSet<ArticleVariant> ArticleVariants => Set<ArticleVariant>();
    public DbSet<ArticleVariantImage> ArticleVariantImages => Set<ArticleVariantImage>();
    public DbSet<ArticleImage> ArticleImages => Set<ArticleImage>();
    public DbSet<Material> Materials => Set<Material>();
    public DbSet<FabricMaterial> FabricMaterials => Set<FabricMaterial>();
    public DbSet<Fabric> Fabrics => Set<Fabric>();
    public DbSet<ArticleMaterial> ArticleMaterials => Set<ArticleMaterial>();
    public DbSet<ArticleFabricMaterial> ArticleFabricMaterials => Set<ArticleFabricMaterial>();
    public DbSet<ArticleFabric> ArticleFabrics => Set<ArticleFabric>();
    public DbSet<ArticleColor> ArticleColors => Set<ArticleColor>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<PromotionArticle> PromotionArticles => Set<PromotionArticle>();
    public DbSet<GuestSession> GuestSessions => Set<GuestSession>();
    public DbSet<OrderNumberCounter> OrderNumberCounters => Set<OrderNumberCounter>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderHistory> OrderHistories => Set<OrderHistory>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<ReturnRequest> ReturnRequests => Set<ReturnRequest>();
    public DbSet<Setting> Settings => Set<Setting>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.UseCollation("Macedonian_FYROM_90_CI_AS");
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
