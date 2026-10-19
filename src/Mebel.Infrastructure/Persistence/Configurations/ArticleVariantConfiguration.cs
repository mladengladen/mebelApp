using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleVariantConfiguration : IEntityTypeConfiguration<ArticleVariant>
{
    public void Configure(EntityTypeBuilder<ArticleVariant> builder)
    {
        builder.ToTable("ArticleVariants");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Sku).HasMaxLength(64).IsRequired();
        builder.Property(x => x.Price).HasPrecision(18, 2);
        builder.Property(x => x.Stock).HasDefaultValue(0);
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.Property(x => x.IsDeleted).HasDefaultValue(false);
        builder.Property(x => x.RowVersion).IsRowVersion();

        builder.HasIndex(x => x.Sku)
            .IsUnique()
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_ArticleVariants_Sku");
        builder.HasIndex(x => new { x.ArticleId, x.SizeId, x.ColorId, x.AngleId })
            .IsUnique()
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_ArticleVariants_Options");
        builder.HasIndex(x => x.ArticleId).HasDatabaseName("IX_ArticleVariants_Article");

        builder.ToTable(t => t.HasCheckConstraint("CK_ArticleVariants_Stock", "[Stock] >= 0"));

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Variants)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Size).WithMany().HasForeignKey(x => x.SizeId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Color).WithMany().HasForeignKey(x => x.ColorId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Angle).WithMany().HasForeignKey(x => x.AngleId).OnDelete(DeleteBehavior.NoAction);
    }
}
