using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleImageConfiguration : IEntityTypeConfiguration<ArticleImage>
{
    public void Configure(EntityTypeBuilder<ArticleImage> builder)
    {
        builder.ToTable("ArticleImages");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.ImgPath).HasMaxLength(1000).IsRequired();
        builder.Property(x => x.FillColor).HasMaxLength(9);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");
        builder.HasIndex(x => new { x.ArticleId, x.SortOrder }).HasDatabaseName("IX_ArticleImages_Article");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Images)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
