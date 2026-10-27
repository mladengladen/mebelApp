using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Mebel.Infrastructure.Persistence.Configurations;

public sealed class ReturnRequestConfiguration : IEntityTypeConfiguration<ReturnRequest>
{
    public void Configure(EntityTypeBuilder<ReturnRequest> builder)
    {
        builder.ToTable("ReturnRequests", t => t.HasCheckConstraint("CK_ReturnRequests_Quantity", "[Quantity] > 0"));
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Reason).HasMaxLength(2000).IsRequired();
        builder.Property(x => x.ImgPath).HasMaxLength(1000);
        builder.Property(x => x.Status).HasConversion<byte>().HasDefaultValue(Domain.Enums.ReturnRequestStatus.Pending);
        builder.Property(x => x.AdminNote).HasMaxLength(1000);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");

        builder.HasIndex(x => new { x.UserId, x.CreatedAt }).HasDatabaseName("IX_ReturnRequests_User").IsDescending(false, true);
        builder.HasIndex(x => new { x.Status, x.CreatedAt }).HasDatabaseName("IX_ReturnRequests_Status").IsDescending(false, true);
        builder.HasIndex(x => x.OrderItemId).HasDatabaseName("IX_ReturnRequests_OrderItem");

        builder.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.OrderItem).WithMany().HasForeignKey(x => x.OrderItemId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.ResolvedByUser).WithMany().HasForeignKey(x => x.ResolvedByUserId).OnDelete(DeleteBehavior.NoAction);
    }
}
