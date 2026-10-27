namespace Mebel.Domain.Entities;

public class OrderNumberCounter
{
    public DateOnly Date { get; set; }
    public int LastNumber { get; set; }
}
