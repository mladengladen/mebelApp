using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class ReturnRequest
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int OrderItemId { get; set; }
    public int UserId { get; set; }
    public int Quantity { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? ImgPath { get; set; }
    public ReturnRequestStatus Status { get; set; } = ReturnRequestStatus.Pending;
    public string? AdminNote { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public int? ResolvedByUserId { get; set; }

    public Order Order { get; set; } = null!;
    public OrderItem OrderItem { get; set; } = null!;
    public User User { get; set; } = null!;
    public User? ResolvedByUser { get; set; }
}
