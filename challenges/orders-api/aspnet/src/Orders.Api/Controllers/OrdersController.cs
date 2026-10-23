using Microsoft.AspNetCore.Mvc;

namespace Orders.Api.Controllers;

[ApiController]
[Route("api/orders")]
public sealed class OrdersController(OrdersStore store) : ControllerBase
{
    [HttpPost]
    public IActionResult Create(CreateOrderRequest request)
    {
        if (request.Quantity < 0)
        {
            return BadRequest("Quantity must be greater than zero.");
        }

        if (!store.ProductExists(request.ProductId))
        {
            return NotFound("Product not found.");
        }

        var order = store.Create(request.ProductId, request.Quantity);

        return CreatedAtAction(nameof(Get), new { id = order.Id }, order);
    }

    [HttpGet("{id:guid}")]
    public IActionResult Get(Guid id)
    {
        var order = store.Find(id);

        if (order is null)
        {
            return NotFound();
        }

        return Ok(order);
    }
}
