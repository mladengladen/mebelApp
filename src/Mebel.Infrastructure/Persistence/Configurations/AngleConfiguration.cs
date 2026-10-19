using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class AngleConfiguration : IEntityTypeConfiguration<Angle>
{
    public void Configure(EntityTypeBuilder<Angle> builder)
    {
        builder.ToTable("Angles");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.NameMk).HasMaxLength(100).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(100);
        builder.Property(x => x.SortOrder).HasDefaultValue(0);
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.HasIndex(x => x.NameMk).IsUnique().HasDatabaseName("UX_Angles_NameMk");
    }
}
