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
        builder.Property(x => x.Name).HasMaxLength(200);
        builder.Property(x => x.Sku).HasMaxLength(64).IsRequired();
        builder.Property(x => x.CustomSku).HasMaxLength(64);
        builder.Property(x => x.CustomPrice).HasPrecision(18, 2);
        builder.Property(x => x.CustomWidth).HasPrecision(9, 2);
        builder.Property(x => x.CustomHeight).HasPrecision(9, 2);
        builder.Property(x => x.CustomDepth).HasPrecision(9, 2);
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.Property(x => x.IsDefault).HasDefaultValue(false);
        builder.Property(x => x.IsDeleted).HasDefaultValue(false);
        builder.Property(x => x.RowVersion).IsRowVersion();

        builder.HasIndex(x => x.Sku)
            .IsUnique()
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_ArticleVariants_Sku");

        // One live variant per (article, fabric material, fabric, colour). SQL Server unique indexes treat NULLs as
        // equal, so "no fabric" / "no colour" combinations are also unique without sentinel values. The admin
        // service checks the same rule first to return a friendly error (VariantAlreadyExists).
        builder.HasIndex(x => new { x.ArticleId, x.FabricMaterialId, x.FabricId, x.ColorId })
            .IsUnique()
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_ArticleVariants_Combo");

        builder.HasIndex(x => x.ArticleId).HasDatabaseName("IX_ArticleVariants_Article");
        builder.HasIndex(x => x.ImageId).HasDatabaseName("IX_ArticleVariants_Image");
        builder.HasIndex(x => x.FabricMaterialId).HasDatabaseName("IX_ArticleVariants_FabricMaterial");
        builder.HasIndex(x => x.FabricId).HasDatabaseName("IX_ArticleVariants_Fabric");
        builder.HasIndex(x => x.ColorId).HasDatabaseName("IX_ArticleVariants_Color");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Variants)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.FabricMaterial).WithMany().HasForeignKey(x => x.FabricMaterialId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Fabric).WithMany().HasForeignKey(x => x.FabricId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Color).WithMany().HasForeignKey(x => x.ColorId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Image).WithMany().HasForeignKey(x => x.ImageId).OnDelete(DeleteBehavior.NoAction);
    }
}
