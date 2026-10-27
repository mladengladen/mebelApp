using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class AddressConfiguration : IEntityTypeConfiguration<Address>
{
    public void Configure(EntityTypeBuilder<Address> builder)
    {
        builder.ToTable("Addresses");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Label).HasMaxLength(50);
        builder.Property(x => x.FirstName).HasMaxLength(100).IsRequired();
        builder.Property(x => x.LastName).HasMaxLength(100).IsRequired();
        builder.Property(x => x.Phone).HasMaxLength(30).IsRequired();
        builder.Property(x => x.AdditionalPhone).HasMaxLength(30);
        builder.Property(x => x.Street).HasMaxLength(300);
        builder.Property(x => x.StreetNumber).HasMaxLength(20);
        builder.Property(x => x.BuildingNumber).HasMaxLength(20);
        builder.Property(x => x.BlockEntrance).HasMaxLength(20);
        builder.Property(x => x.Apartment).HasMaxLength(20);
        builder.Property(x => x.IsDefault).HasDefaultValue(false);

        builder.HasIndex(x => x.UserId).HasDatabaseName("IX_Addresses_User");
        builder.HasIndex(x => x.UserId)
            .IsUnique()
            .HasFilter("[IsDefault] = 1")
            .HasDatabaseName("UX_Addresses_Default");

        builder.HasOne(x => x.User)
            .WithMany(x => x.Addresses)
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(x => x.Settlement)
            .WithMany()
            .HasForeignKey(x => x.SettlementId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
