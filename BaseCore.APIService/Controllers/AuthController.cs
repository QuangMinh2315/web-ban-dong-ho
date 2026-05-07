using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using BaseCore.Common;
using BaseCore.Repository;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace BaseCore.APIService.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly BaseCoreDbContext _context;

        public AuthController(IConfiguration configuration, BaseCoreDbContext context)
        {
            _configuration = configuration;
            _context = context;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Password))
            {
                return BadRequest(new { message = "Username and password are required" });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.UserName == dto.Username && u.IsActive);
            if (user == null)
            {
                return Unauthorized(new { message = "Login failed" });
            }

            var validPassword = user.Salt != null && user.Salt.Length > 0
                ? TokenHelper.IsValidPassword(dto.Password, user.Salt, user.Password)
                : user.Password == dto.Password;

            if (!validPassword)
            {
                return Unauthorized(new { message = "Login failed" });
            }

            var role = user.UserType == 1 ? "Admin" : "User";
            var token = GenerateToken(user.Id, user.UserName, role);

            return Ok(new
            {
                token,
                userId = user.Id,
                username = user.UserName,
                name = user.Name,
                email = user.Email,
                phone = user.Phone,
                role
            });
        }

        private string GenerateToken(string userId, string username, string role)
        {
            var secret = _configuration["Jwt:SecretKey"]
                ?? "YourSecretKeyForAuthenticationShouldBeLongEnough";

            var key = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(secret));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Name, username),
                new Claim(ClaimTypes.Role, role)
            };

            var token = new JwtSecurityToken(
                claims: claims,
                expires: DateTime.Now.AddHours(8),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class LoginDto
    {
        public string Username { get; set; } = "";
        public string Password { get; set; } = "";
    }
}
