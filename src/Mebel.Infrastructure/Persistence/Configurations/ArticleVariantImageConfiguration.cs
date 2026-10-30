using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleVariantImageConfiguration : IEntityTypeConfiguration<ArticleVariantImage>
{
    public void Configure(EntityTypeBuilder<ArticleVariantImage> builder)
    {
        builder.ToTable("ArticleVariantImages");
        builder.HasKey(x => new { x.VariantId, x.ImageId });
        builder.Property(x => x.SortOrder).HasDefaultValue(0);
        builder.HasIndex(x => new { x.VariantId, x.SortOrder }).HasDatabaseName("IX_ArticleVariantImages_Order");
        builder.HasIndex(x => x.ImageId).HasDatabaseName("IX_ArticleVariantImages_Image");

        builder.HasOne(x => x.Variant)
            .WithMany(x => x.VariantImages)
            .HasForeignKey(x => x.VariantId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Image)
            .WithMany()
            .HasForeignKey(x => x.ImageId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
