using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class Order
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public int? UserId { get; set; }
    public string? GuestEmail { get; set; }
    public string? GuestPhone { get; set; }
    public int? GuestSessionId { get; set; }
    public Guid TrackingToken { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.InProcess;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
    public PaymentMethod PaymentMethod { get; set; }
    public DeliveryMethod DeliveryMethod { get; set; }
    public decimal Subtotal { get; set; }
    public decimal DiscountTotal { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal Total { get; set; }
    public decimal VatRatePercent { get; set; }
    public decimal VatAmount { get; set; }
    public string Currency { get; set; } = "MKD";
    public string? ShipFirstName { get; set; }
    public string? ShipLastName { get; set; }
    public string? ShipPhone { get; set; }
    public string? ShipAdditionalPhone { get; set; }
    public string? ShipSettlement { get; set; }
    public string? ShipStreet { get; set; }
    public string? ShipStreetNumber { get; set; }
    public string? ShipBuildingNumber { get; set; }
    public string? ShipBlockEntrance { get; set; }
    public string? ShipApartment { get; set; }
    public string? Note { get; set; }
    public string PreferredLanguage { get; set; } = "en";
    public Guid? IdempotencyKey { get; set; }
    public DateTime? TermsAcceptedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public User? User { get; set; }
    public GuestSession? GuestSession { get; set; }
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<OrderHistory> History { get; set; } = new List<OrderHistory>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}
