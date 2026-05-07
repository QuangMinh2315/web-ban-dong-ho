using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BaseCore.Common;
using BaseCore.Entities;
using BaseCore.Repository;

namespace BaseCore.APIService.Controllers
{
    [Route("api/users")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class UsersController : ControllerBase
    {
        private readonly BaseCoreDbContext _context;

        public UsersController(BaseCoreDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string keyword = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 10;

            var query = _context.Users.AsQueryable();

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var normalizedKeyword = keyword.Trim().ToLower();
                query = query.Where(user =>
                    user.UserName.ToLower().Contains(normalizedKeyword) ||
                    user.Name.ToLower().Contains(normalizedKeyword) ||
                    (user.Email ?? string.Empty).ToLower().Contains(normalizedKeyword) ||
                    (user.Phone ?? string.Empty).ToLower().Contains(normalizedKeyword));
            }

            var totalCount = await query.CountAsync();
            var users = await query
                .OrderByDescending(user => user.Created)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(user => ToResponse(user))
                .ToListAsync();

            return Ok(new
            {
                data = users,
                totalCount,
                page,
                pageSize,
                totalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var user = await _context.Users.FirstOrDefaultAsync(item => item.Id == id);
            return user == null ? NotFound(new { message = "User not found" }) : Ok(ToResponse(user));
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateUserRequest request)
        {
            if (request == null)
                return BadRequest(new { message = "Dữ liệu người dùng không hợp lệ." });

            var username = request.Username?.Trim();
            if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(request.Password))
                return BadRequest(new { message = "Tên đăng nhập và mật khẩu là bắt buộc." });

            var exists = await _context.Users.AnyAsync(user => user.UserName == username);
            if (exists)
                return BadRequest(new { message = "Tên đăng nhập đã tồn tại." });

            byte[] salt;
            var user = new User
            {
                Id = Guid.NewGuid().ToString(),
                UserName = username,
                Password = TokenHelper.HashPassword(request.Password, out salt),
                Salt = salt,
                Name = string.IsNullOrWhiteSpace(request.Name) ? username : request.Name.Trim(),
                Email = request.Email?.Trim() ?? string.Empty,
                Phone = request.Phone?.Trim() ?? string.Empty,
                Position = request.Position?.Trim() ?? string.Empty,
                Contact = string.Empty,
                Image = string.Empty,
                UserType = request.UserType,
                IsActive = true,
                Created = DateTime.Now
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = user.Id }, ToResponse(user));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] UpdateUserRequest request)
        {
            if (request == null)
                return BadRequest(new { message = "Dữ liệu người dùng không hợp lệ." });

            var user = await _context.Users.FirstOrDefaultAsync(item => item.Id == id);
            if (user == null)
                return NotFound(new { message = "User not found" });

            user.Name = string.IsNullOrWhiteSpace(request.Name) ? user.Name : request.Name.Trim();
            user.Email = request.Email?.Trim() ?? string.Empty;
            user.Phone = request.Phone?.Trim() ?? string.Empty;
            user.Position = request.Position?.Trim() ?? string.Empty;
            user.UserType = request.UserType ?? user.UserType;
            user.IsActive = request.IsActive ?? user.IsActive;
            user.Contact ??= string.Empty;
            user.Image ??= string.Empty;

            if (!string.IsNullOrWhiteSpace(request.Password))
            {
                byte[] salt;
                user.Password = TokenHelper.HashPassword(request.Password, out salt);
                user.Salt = salt;
            }

            await _context.SaveChangesAsync();
            return Ok(ToResponse(user));
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var user = await _context.Users.FirstOrDefaultAsync(item => item.Id == id);
            if (user == null)
                return NotFound(new { message = "User not found" });

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        private static UserResponse ToResponse(User user)
        {
            return new UserResponse
            {
                Id = user.Id,
                Username = user.UserName,
                Name = user.Name,
                Email = user.Email,
                Phone = user.Phone,
                Position = user.Position,
                IsActive = user.IsActive,
                UserType = user.UserType,
                Created = user.Created
            };
        }
    }

    public class UserResponse
    {
        public string Id { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Position { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public int UserType { get; set; }
        public DateTime Created { get; set; }
    }

    public class CreateUserRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Position { get; set; }
        public int UserType { get; set; }
    }

    public class UpdateUserRequest
    {
        public string? Password { get; set; }
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Position { get; set; }
        public int? UserType { get; set; }
        public bool? IsActive { get; set; }
    }
}
