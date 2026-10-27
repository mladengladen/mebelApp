using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleMaterialConfiguration : IEntityTypeConfiguration<ArticleMaterial>
{
    public void Configure(EntityTypeBuilder<ArticleMaterial> builder)
    {
        builder.ToTable("ArticleMaterials");
        builder.HasKey(x => new { x.ArticleId, x.MaterialId });
        builder.HasIndex(x => x.MaterialId).HasDatabaseName("IX_ArticleMaterials_Material");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Materials)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Material)
            .WithMany()
            .HasForeignKey(x => x.MaterialId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
