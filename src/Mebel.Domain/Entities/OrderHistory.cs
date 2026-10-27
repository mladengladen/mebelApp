using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class OrderHistory
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public OrderStatus? OldStatus { get; set; }
    public OrderStatus NewStatus { get; set; }
    public int? ChangedByUserId { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }

    public Order Order { get; set; } = null!;
    public User? ChangedByUser { get; set; }
}
