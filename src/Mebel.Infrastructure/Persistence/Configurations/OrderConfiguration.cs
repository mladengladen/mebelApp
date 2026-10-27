using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("Orders", t =>
        {
            t.HasCheckConstraint("CK_Orders_Contact",
                "[UserId] IS NOT NULL OR ([GuestEmail] IS NOT NULL AND [GuestPhone] IS NOT NULL)");
            t.HasCheckConstraint("CK_Orders_VatRate", "[VatRatePercent] >= 0 AND [VatRatePercent] <= 100");
        });
        builder.HasKey(x => x.Id);
        builder.Property(x => x.OrderNumber).HasMaxLength(20).IsRequired();
        builder.Property(x => x.GuestEmail).HasMaxLength(256);
        builder.Property(x => x.GuestPhone).HasMaxLength(30);
        builder.Property(x => x.Status).HasConversion<byte>().HasDefaultValue(Domain.Enums.OrderStatus.InProcess);
        builder.Property(x => x.PaymentStatus).HasConversion<byte>().HasDefaultValue(Domain.Enums.PaymentStatus.Pending);
        builder.Property(x => x.PaymentMethod).HasConversion<byte>();
        builder.Property(x => x.DeliveryMethod).HasConversion<byte>();
        builder.Property(x => x.Subtotal).HasPrecision(18, 2);
        builder.Property(x => x.DiscountTotal).HasPrecision(18, 2).HasDefaultValue(0m);
        builder.Property(x => x.DeliveryFee).HasPrecision(18, 2).HasDefaultValue(0m);
        builder.Property(x => x.Total).HasPrecision(18, 2);
        builder.Property(x => x.VatRatePercent).HasPrecision(5, 2).HasDefaultValue(0m);
        builder.Property(x => x.VatAmount).HasPrecision(18, 2).HasDefaultValue(0m);
        builder.Property(x => x.Currency).HasMaxLength(3).IsFixedLength().HasDefaultValue("MKD");
        builder.Property(x => x.ShipFirstName).HasMaxLength(100);
        builder.Property(x => x.ShipLastName).HasMaxLength(100);
        builder.Property(x => x.ShipPhone).HasMaxLength(30);
        builder.Property(x => x.ShipAdditionalPhone).HasMaxLength(30);
        builder.Property(x => x.ShipSettlement).HasMaxLength(200);
        builder.Property(x => x.ShipStreet).HasMaxLength(300);
        builder.Property(x => x.ShipStreetNumber).HasMaxLength(20);
        builder.Property(x => x.ShipBuildingNumber).HasMaxLength(20);
        builder.Property(x => x.ShipBlockEntrance).HasMaxLength(20);
        builder.Property(x => x.ShipApartment).HasMaxLength(20);
        builder.Property(x => x.Note).HasMaxLength(1000);
        builder.Property(x => x.PreferredLanguage).HasMaxLength(5).IsRequired().HasDefaultValue("en");
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");

        builder.HasIndex(x => x.OrderNumber).IsUnique().HasDatabaseName("UX_Orders_Number");
        builder.HasIndex(x => x.TrackingToken).IsUnique().HasDatabaseName("UX_Orders_Token");
        builder.HasIndex(x => x.IdempotencyKey)
            .IsUnique()
            .HasFilter("[IdempotencyKey] IS NOT NULL")
            .HasDatabaseName("UX_Orders_IdempotencyKey");
        builder.HasIndex(x => new { x.UserId, x.CreatedAt }).HasDatabaseName("IX_Orders_User").IsDescending(false, true);
        builder.HasIndex(x => new { x.Status, x.CreatedAt }).HasDatabaseName("IX_Orders_Status").IsDescending(false, true);
        builder.HasIndex(x => x.GuestSessionId)
            .HasFilter("[GuestSessionId] IS NOT NULL")
            .HasDatabaseName("IX_Orders_GuestSession");
        builder.HasIndex(x => x.CreatedAt)
            .HasFilter("[PaymentMethod] = 1 AND [PaymentStatus] = 1")
            .HasDatabaseName("IX_Orders_PendingCard");

        builder.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.GuestSession).WithMany().HasForeignKey(x => x.GuestSessionId).OnDelete(DeleteBehavior.NoAction);
    }
}
