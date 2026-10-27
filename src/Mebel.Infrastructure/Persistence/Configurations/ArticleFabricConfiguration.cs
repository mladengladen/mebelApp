using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleFabricConfiguration : IEntityTypeConfiguration<ArticleFabric>
{
    public void Configure(EntityTypeBuilder<ArticleFabric> builder)
    {
        builder.ToTable("ArticleFabrics");
        builder.HasKey(x => new { x.ArticleId, x.FabricId });
        builder.HasIndex(x => x.FabricId).HasDatabaseName("IX_ArticleFabrics_Fabric");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Fabrics)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Fabric)
            .WithMany()
            .HasForeignKey(x => x.FabricId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
