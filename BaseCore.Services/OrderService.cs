using BaseCore.Entities;
using BaseCore.Repository;
using Microsoft.EntityFrameworkCore;

namespace BaseCore.Services
{
    public class OrderService : IOrderService
    {
        private readonly BaseCoreDbContext _context;

        public OrderService(BaseCoreDbContext context)
        {
            _context = context;
        }

        public async Task<Order> CreateOrderAsync(Order order)
        {
            order.Id = 0;
            order.OrderDate = DateTime.UtcNow;
            order.Status = string.IsNullOrWhiteSpace(order.Status) ? "Pending" : order.Status;

            _context.Orders.Add(order);
            await _context.SaveChangesAsync();
            return order;
        }

        public async Task<List<Order>> GetOrdersByUserIdAsync(string userId)
        {
            return await OrderQuery()
                .Where(o => o.UserId == userId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<Order> GetOrderByIdAsync(int id)
        {
            return await OrderQuery()
                .FirstOrDefaultAsync(o => o.Id == id);
        }

        private IQueryable<Order> OrderQuery()
        {
            return _context.Orders
                .Include(o => o.OrderDetails)
                .ThenInclude(d => d.Product);
        }
    }
}
