using System.Collections.Concurrent;

namespace Orders.Api;

public record CreateOrderRequest(int ProductId, int Quantity);

public record Order(Guid Id, int ProductId, int Quantity);

public sealed class OrdersStore
{
    private readonly ConcurrentDictionary<Guid, Order> orders = new();

    // A small, fixed catalog keeps this exercise independent of a database.
    public bool ProductExists(int productId) => productId is 1 or 2;

    public int Count => orders.Count;

    public Order Create(int productId, int quantity)
    {
        var order = new Order(Guid.NewGuid(), productId, quantity);
        orders[order.Id] = order;
        return order;
    }

    public Order? Find(Guid id) =>
        orders.TryGetValue(id, out var order) ? order : null;
}
