using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Route("api/auth")]
public sealed class AuthController(AqmsDbContext db, IConfiguration configuration) : ApiControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult> Login(LoginRequest request, CancellationToken ct)
    {
        var user = await db.Users.FirstOrDefaultAsync(x => x.Username == request.Username && x.IsActive, ct);
        if (user is null || !DatabaseSeeder.VerifyPassword(request.Password, user.PasswordHash))
            return Unauthorized(new { success = false, message = "Username atau password tidak valid.", data = (object?)null });

        var expires = DateTime.UtcNow.AddHours(8);
        var key = configuration["Jwt:Key"] ?? "Nusakarya-AQMS-Development-Key-Change-In-Production-2026";
        var token = new JwtSecurityToken(
            issuer: configuration["Jwt:Issuer"] ?? "Nusakarya.AQMS",
            audience: configuration["Jwt:Audience"] ?? "Nusakarya.AQMS.Web",
            claims:
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.GivenName, user.FullName),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim("department", user.Department),
                new Claim("site", user.SiteCode)
            ],
            expires: expires,
            signingCredentials: new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256));

        user.LastLoginAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return OkData(new LoginResponse(
            new JwtSecurityTokenHandler().WriteToken(token),
            "Bearer",
            expires,
            new UserResponse(user.Id, user.Username, user.FullName, user.Email, user.Role, "ACTIVE", user.LastLoginAt, user.CreatedAt, user.UpdatedAt)));
    }

    private sealed record LoginResponse(
        [property: JsonPropertyName("access_token")] string AccessToken,
        [property: JsonPropertyName("token_type")] string TokenType,
        [property: JsonPropertyName("expires_at")] DateTime ExpiresAt,
        [property: JsonPropertyName("user")] UserResponse User);

    private sealed record UserResponse(
        int Id,
        string Username,
        [property: JsonPropertyName("full_name")] string FullName,
        string Email,
        string Role,
        string Status,
        [property: JsonPropertyName("last_login_at")] DateTime? LastLoginAt,
        [property: JsonPropertyName("created_at")] DateTime CreatedAt,
        [property: JsonPropertyName("updated_at")] DateTime UpdatedAt);
}
