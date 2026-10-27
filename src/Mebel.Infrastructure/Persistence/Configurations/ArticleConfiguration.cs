using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ArticleConfiguration : IEntityTypeConfiguration<Article>
{
    public void Configure(EntityTypeBuilder<Article> builder)
    {
        builder.ToTable("Articles");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(300).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(300);
        builder.Property(x => x.Slug).HasMaxLength(300).IsRequired();
        builder.Property(x => x.Description);
        builder.Property(x => x.DescriptionEn);
        builder.Property(x => x.Width).HasPrecision(9, 2);
        builder.Property(x => x.Height).HasPrecision(9, 2);
        builder.Property(x => x.Depth).HasPrecision(9, 2);
        builder.Property(x => x.Price).HasPrecision(18, 2).HasDefaultValue(0m);
        builder.Property(x => x.ImgPath).HasMaxLength(1000);
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.Property(x => x.IsDeleted).HasDefaultValue(false);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");

        builder.HasIndex(x => x.Slug)
            .IsUnique()
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_Articles_Slug");
        builder.HasIndex(x => x.CategoryId)
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("IX_Articles_Category");

        builder.HasOne(x => x.Category)
            .WithMany(x => x.Articles)
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
