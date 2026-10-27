using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleColorConfiguration : IEntityTypeConfiguration<ArticleColor>
{
    public void Configure(EntityTypeBuilder<ArticleColor> builder)
    {
        builder.ToTable("ArticleColors");
        builder.HasKey(x => new { x.ArticleId, x.ColorId });
        builder.HasIndex(x => x.ColorId).HasDatabaseName("IX_ArticleColors_Color");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Colors)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Color)
            .WithMany()
            .HasForeignKey(x => x.ColorId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
