using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.ToTable("OrderItems", t => t.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0"));
        builder.HasKey(x => x.Id);
        builder.Property(x => x.ArticleName).HasMaxLength(300).IsRequired();
        builder.Property(x => x.ArticleNameEn).HasMaxLength(300);
        builder.Property(x => x.Sku).HasMaxLength(64).IsRequired();
        builder.Property(x => x.Dimensions).HasMaxLength(100);
        builder.Property(x => x.ColorMk).HasMaxLength(100);
        builder.Property(x => x.ColorEn).HasMaxLength(100);
        builder.Property(x => x.FabricMk).HasMaxLength(100);
        builder.Property(x => x.FabricEn).HasMaxLength(100);
        builder.Property(x => x.MaterialMk).HasMaxLength(100);
        builder.Property(x => x.MaterialEn).HasMaxLength(100);
        builder.Property(x => x.UnitPrice).HasPrecision(18, 2);
        builder.Property(x => x.DiscountAmount).HasPrecision(18, 2).HasDefaultValue(0m);
        builder.Property(x => x.FinalUnitPrice).HasPrecision(18, 2);
        builder.Property(x => x.LineTotal).HasPrecision(18, 2);

        builder.HasIndex(x => x.OrderId).HasDatabaseName("IX_OrderItems_Order");
        builder.HasIndex(x => x.VariantId).HasDatabaseName("IX_OrderItems_Variant");

        builder.HasOne(x => x.Order).WithMany(x => x.Items).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Promotion).WithMany().HasForeignKey(x => x.PromotionId).OnDelete(DeleteBehavior.NoAction);
    }
}
