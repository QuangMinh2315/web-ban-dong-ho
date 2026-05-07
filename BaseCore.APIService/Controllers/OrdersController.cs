using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using BaseCore.Entities;
using BaseCore.Repository;
using BaseCore.Repository.EFCore;
using System.Security.Claims;

namespace BaseCore.APIService.Controllers
{
    /// <summary>
    /// Order API Controller
    /// Teaching: RESTful API, Business Logic, Authentication (Bài 10, 11)
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OrdersController : ControllerBase
    {
        private readonly IOrderRepositoryEF _orderRepository;
        private readonly IOrderDetailRepositoryEF _orderDetailRepository;
        private readonly IProductRepositoryEF _productRepository;
        private readonly BaseCoreDbContext _context;

        public OrdersController(
            IOrderRepositoryEF orderRepository,
            IOrderDetailRepositoryEF orderDetailRepository,
            IProductRepositoryEF productRepository,
            BaseCoreDbContext context)
        {
            _orderRepository = orderRepository;
            _orderDetailRepository = orderDetailRepository;
            _productRepository = productRepository;
            _context = context;
        }

        /// <summary>
        /// Get orders for current user
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetMyOrders()
        {
            var userId = await GetCurrentOrderUserIdAsync();
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var orders = await _orderRepository.GetByUserAsync(userId);
            return Ok(orders);
        }

        /// <summary>
        /// Get all orders (Admin only)
        /// </summary>
        [HttpGet("all")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllOrders()
        {
            var orders = await _orderRepository.GetAllAsync();
            return Ok(orders);
        }

        /// <summary>
        /// Get order by ID
        /// </summary>
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var order = await _orderRepository.GetByIdAsync(id);
            if (order == null) return NotFound(new { message = "Order not found" });

            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var isAdmin = User.IsInRole("Admin");
            if (!isAdmin && (string.IsNullOrEmpty(userId) || order.UserId != userId))
                return Forbid();

            var details = await _orderDetailRepository.GetByOrderAsync(id);
            return Ok(new { order, details });
        }

        /// <summary>
        /// Create new order
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateOrderDto dto)
        {
            var userId = await GetCurrentOrderUserIdAsync();
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            try
            {
                // Validate products and calculate total
                decimal totalAmount = 0;
                var orderDetails = new List<OrderDetail>();

                foreach (var item in dto.Items)
                {
                    var product = await _productRepository.GetByIdAsync(item.ProductId);
                    if (product == null)
                        return BadRequest(new { message = $"Product {item.ProductId} not found" });

                    if (product.Stock < item.Quantity)
                        return BadRequest(new { message = $"Insufficient stock for {product.Name}" });

                    totalAmount += product.Price * item.Quantity;
                    orderDetails.Add(new OrderDetail
                    {
                        ProductId = item.ProductId,
                        Quantity = item.Quantity,
                        UnitPrice = product.Price
                    });
                }

                var order = new Order
                {
                    UserId = userId,
                    OrderDate = DateTime.Now,
                    TotalAmount = totalAmount,
                    Status = OrderStatusRules.Pending,
                    ShippingAddress = dto.ShippingAddress ?? ""
                };

                await _orderRepository.AddAsync(order);

                try
                {
                    // Lưu chi tiết & trừ stock SAU KHI order đã được tạo thành công
                    foreach (var detail in orderDetails)
                    {
                        detail.OrderId = order.Id;
                        Console.WriteLine($"Adding order detail: OrderId={order.Id}, ProductId={detail.ProductId}, Qty={detail.Quantity}");
                        await _orderDetailRepository.AddAsync(detail);

                        var product = await _productRepository.GetByIdAsync(detail.ProductId);
                        if (product != null)
                        {
                            Console.WriteLine($"Updating product stock: ProductId={product.Id}, OldStock={product.Stock}, Qty={detail.Quantity}");
                            product.Stock -= detail.Quantity;
                            await _productRepository.UpdateAsync(product);
                        }
                    }

                    return Ok(new { message = "Order created successfully", order, details = orderDetails });
                }
                catch (Exception detailEx)
                {
                    // Nếu lỗi khi tạo details hoặc update stock, xóa order đi
                    var detailError = GetExceptionMessage(detailEx);
                    Console.Error.WriteLine($"Order detail creation error: {detailError}");
                    Console.Error.WriteLine($"Stack trace: {detailEx.StackTrace}");
                    try
                    {
                        Console.WriteLine($"Rollback: Deleting order {order.Id}");
                        await _orderRepository.DeleteByIdAsync(order.Id);
                    }
                    catch (Exception deleteEx)
                    {
                        Console.Error.WriteLine($"Failed to rollback order: {deleteEx.Message}");
                        Console.Error.WriteLine($"Stack trace: {deleteEx.StackTrace}");
                    }
                    return StatusCode(500, new { message = "Error creating order details", error = detailError });
                }
            }
            catch (Exception ex)
            {
                // Log error and return detailed error message
                var error = GetExceptionMessage(ex);
                Console.Error.WriteLine($"Order creation error: {error}");
                return StatusCode(500, new { message = "Error creating order", error });
            }
        }

        private static string GetExceptionMessage(Exception exception)
        {
            return exception.GetBaseException().Message;
        }

        private async Task<string?> GetCurrentOrderUserIdAsync()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId))
                return null;

            if (await _context.Users.AnyAsync(user => user.Id == userId))
                return userId;

            var username = User.FindFirst(ClaimTypes.Name)?.Value;
            if (string.IsNullOrEmpty(username))
                return null;

            var matchedUser = await _context.Users
                .Where(user => user.UserName == username && user.IsActive)
                .Select(user => user.Id)
                .FirstOrDefaultAsync();

            return matchedUser;
        }

        /// <summary>
        /// Update order status
        /// </summary>
        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
        {
            var order = await _orderRepository.GetByIdAsync(id);
            if (order == null) return NotFound(new { message = "Order not found" });

            if (!OrderStatusRules.TryNormalize(dto.Status, out var normalizedStatus))
                return BadRequest(new { message = OrderStatusRules.AllowedStatusMessage });

            if (OrderStatusRules.Is(order.Status, OrderStatusRules.Cancelled) && normalizedStatus != OrderStatusRules.Cancelled)
                return BadRequest(new { message = "Cancelled orders cannot be reopened" });

            if (normalizedStatus == OrderStatusRules.Cancelled && !OrderStatusRules.Is(order.Status, OrderStatusRules.Cancelled))
                await RestoreStockAsync(id);

            order.Status = normalizedStatus;
            await _orderRepository.UpdateAsync(order);

            return Ok(order);
        }

        /// <summary>
        /// Cancel order
        /// </summary>
        [HttpPut("{id}/cancel")]
        public async Task<IActionResult> CancelOrder(int id)
        {
            var order = await _orderRepository.GetByIdAsync(id);
            if (order == null) return NotFound(new { message = "Order not found" });

            var userId = await GetCurrentOrderUserIdAsync();
            var isAdmin = User.IsInRole("Admin");
            if (!isAdmin && (string.IsNullOrEmpty(userId) || order.UserId != userId))
                return Forbid();

            if (OrderStatusRules.Is(order.Status, OrderStatusRules.Cancelled))
                return Ok(new { message = "Order already cancelled", order });

            if (!isAdmin && !OrderStatusRules.Is(order.Status, OrderStatusRules.Pending))
                return BadRequest(new { message = "Only pending orders can be cancelled by customer" });

            await RestoreStockAsync(id);

            order.Status = OrderStatusRules.Cancelled;
            await _orderRepository.UpdateAsync(order);

            return Ok(new { message = "Order cancelled successfully", order });
        }

        private async Task RestoreStockAsync(int orderId)
        {
            var details = await _orderDetailRepository.GetByOrderAsync(orderId);
            foreach (var detail in details)
            {
                var product = await _productRepository.GetByIdAsync(detail.ProductId);
                if (product != null)
                {
                    product.Stock += detail.Quantity;
                    await _productRepository.UpdateAsync(product);
                }
            }
        }
    }

    public class CreateOrderDto
    {
        public List<OrderItemDto> Items { get; set; } = new();
        public string? ShippingAddress { get; set; }
    }

    public class OrderItemDto
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
    }

    public class UpdateStatusDto
    {
        public string Status { get; set; } = "";
    }
}
