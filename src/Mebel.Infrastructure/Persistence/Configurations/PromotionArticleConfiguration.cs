using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class PromotionArticleConfiguration : IEntityTypeConfiguration<PromotionArticle>
{
    public void Configure(EntityTypeBuilder<PromotionArticle> builder)
    {
        builder.ToTable("PromotionArticles");
        builder.HasKey(x => new { x.PromotionId, x.ArticleId });
        builder.HasIndex(x => x.ArticleId).HasDatabaseName("IX_PromotionArticles_Article");

        builder.HasOne(x => x.Promotion)
            .WithMany(x => x.PromotionArticles)
            .HasForeignKey(x => x.PromotionId)
            .OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.Article)
            .WithMany(x => x.PromotionArticles)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
