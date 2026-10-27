using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class FabricMaterialConfiguration : IEntityTypeConfiguration<FabricMaterial>
{
    public void Configure(EntityTypeBuilder<FabricMaterial> builder)
    {
        builder.ToTable("FabricMaterials");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.NameMk).HasMaxLength(100).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(100);
        builder.Property(x => x.SortOrder).HasDefaultValue(0);
        builder.Property(x => x.IsActive).HasDefaultValue(true);
        builder.HasIndex(x => x.NameMk).IsUnique().HasDatabaseName("UX_FabricMaterials_NameMk");
    }
}
