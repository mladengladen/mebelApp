using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleFabricMaterialConfiguration : IEntityTypeConfiguration<ArticleFabricMaterial>
{
    public void Configure(EntityTypeBuilder<ArticleFabricMaterial> builder)
    {
        builder.ToTable("ArticleFabricMaterials");
        builder.HasKey(x => new { x.ArticleId, x.FabricMaterialId });
        builder.HasIndex(x => x.FabricMaterialId).HasDatabaseName("IX_ArticleFabricMaterials_FabricMaterial");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.FabricMaterials)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.FabricMaterial)
            .WithMany()
            .HasForeignKey(x => x.FabricMaterialId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
