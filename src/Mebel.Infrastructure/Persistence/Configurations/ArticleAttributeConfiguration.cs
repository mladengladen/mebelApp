using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleAttributeConfiguration : IEntityTypeConfiguration<ArticleAttribute>
{
    public void Configure(EntityTypeBuilder<ArticleAttribute> builder)
    {
        builder.ToTable("ArticleAttributes");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Key).HasMaxLength(100).IsRequired().HasColumnName("Key");
        builder.Property(x => x.Value).HasMaxLength(300).IsRequired();
        builder.HasIndex(x => x.ArticleId).HasDatabaseName("IX_ArticleAttributes_Article");

        builder.HasOne(x => x.Article)
            .WithMany(x => x.Attributes)
            .HasForeignKey(x => x.ArticleId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
