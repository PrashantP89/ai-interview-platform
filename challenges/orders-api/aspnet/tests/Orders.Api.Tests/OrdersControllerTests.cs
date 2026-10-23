using Microsoft.AspNetCore.Mvc;
using Orders.Api.Controllers;

namespace Orders.Api.Tests;

public sealed class OrdersControllerTests
{
    // Each test gets its own store, independent of test order and parallel execution.
    private readonly OrdersStore store = new();

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(int.MinValue)]
    public void Create_NonPositiveQuantity_Returns400WithoutCreatingOrder(int quantity)
    {
        var controller = new OrdersController(store);

        var result = controller.Create(new CreateOrderRequest(1, quantity));

        Assert.IsType<BadRequestObjectResult>(result);
        Assert.Equal(0, store.Count);
    }

    [Fact]
    public void Create_MissingProduct_Returns404WithoutCreatingOrder()
    {
        var controller = new OrdersController(store);

        var result = controller.Create(new CreateOrderRequest(999, 1));

        Assert.IsType<NotFoundObjectResult>(result);
        Assert.Equal(0, store.Count);
    }

    [Theory]
    [InlineData(1, 1)]
    [InlineData(2, int.MaxValue)]
    public void Create_ValidRequest_Returns201WithPersistedOrder(int productId, int quantity)
    {
        var controller = new OrdersController(store);

        var result = controller.Create(new CreateOrderRequest(productId, quantity));

        var created = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(201, created.StatusCode);
        var order = Assert.IsType<Order>(created.Value);
        Assert.NotEqual(Guid.Empty, order.Id);
        Assert.Equal(productId, order.ProductId);
        Assert.Equal(quantity, order.Quantity);
        Assert.Equal(1, store.Count);
        Assert.Equal(order, store.Find(order.Id));
        Assert.Equal(nameof(OrdersController.Get), created.ActionName);
        Assert.NotNull(created.RouteValues);
        Assert.Equal(order.Id, Assert.IsType<Guid>(created.RouteValues["id"]));
    }

    [Fact]
    public void Get_ExistingOrder_ReturnsStoredOrder()
    {
        var order = store.Create(1, 2);
        var controller = new OrdersController(store);

        var result = controller.Get(order.Id);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(order, Assert.IsType<Order>(ok.Value));
    }

    [Fact]
    public void Get_UnknownOrder_Returns404()
    {
        var controller = new OrdersController(store);

        var result = controller.Get(Guid.NewGuid());

        Assert.IsType<NotFoundResult>(result);
    }
}
