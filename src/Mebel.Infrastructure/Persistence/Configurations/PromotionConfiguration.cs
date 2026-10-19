using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class PromotionConfiguration : IEntityTypeConfiguration<Promotion>
{
    public void Configure(EntityTypeBuilder<Promotion> builder)
    {
        builder.ToTable("Promotions", t =>
        {
            t.HasCheckConstraint("CK_Promotions_Banner", "[ShowAsBanner] = 0 OR [ImgPath] IS NOT NULL");
            t.HasCheckConstraint("CK_Promotions_Percent", "[DiscountType] <> 1 OR [Value] <= 100");
            t.HasCheckConstraint("CK_Promotions_Dates",
                "([IsLimited] = 0 AND [StartDate] IS NULL AND [EndDate] IS NULL) OR ([IsLimited] = 1 AND [StartDate] IS NOT NULL AND [EndDate] IS NOT NULL AND [EndDate] > [StartDate])");
            t.HasCheckConstraint("CK_Promotions_Value", "[Value] > 0");
        });
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(200).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(200);
        builder.Property(x => x.ShowAsBanner).HasDefaultValue(false);
        builder.Property(x => x.ImgPath).HasMaxLength(1000);
        builder.Property(x => x.DiscountType).HasConversion<byte>();
        builder.Property(x => x.Value).HasPrecision(18, 2);
        builder.Property(x => x.Status).HasConversion<byte>().HasDefaultValue(Domain.Enums.PromotionStatus.Draft);
        builder.Property(x => x.IsLimited).HasDefaultValue(false);
        builder.Property(x => x.IsDeleted).HasDefaultValue(false);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");
        builder.HasIndex(x => x.Status).HasDatabaseName("IX_Promotions_Status");
    }
}
