using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize(Roles = "ADMIN")]
[Route("api/admin/users")]
public sealed class UserAdministrationController(AqmsDbContext db) : ApiControllerBase
{
    private static readonly string[] Roles =
    [
        "ADMIN", "QUALITY_MANAGER", "AUDITOR", "QUALITY_ENGINEER", "PRODUCTION_MANAGER",
        "SUPPLIER_QUALITY", "MAINTENANCE", "EHS", "OPERATOR", "VIEWER"
    ];

    [HttpGet]
    public async Task<ActionResult> List(CancellationToken ct)
    {
        var users = await db.Users.AsNoTracking().OrderBy(x => x.FullName).Select(x => new
        {
            x.Id, x.Username, x.FullName, x.Email, x.Role, x.Department, x.SiteCode, x.IsActive,
            x.LastLoginAt, x.CreatedAt, x.UpdatedAt
        }).ToListAsync(ct);
        return OkData(users);
    }

    [HttpGet("roles")]
    public ActionResult GetRoles() => OkData(Roles);

    [HttpPost]
    public async Task<ActionResult> Create(CreateUserRequest request, CancellationToken ct)
    {
        if (request.Password.Length < 8) return BadRequest(new { success = false, message = "Password must contain at least 8 characters.", data = (object?)null });
        if (!Roles.Contains(request.Role)) return BadRequest(new { success = false, message = "Invalid role.", data = (object?)null });
        if (await db.Users.AnyAsync(x => x.Username == request.Username, ct))
            return Conflict(new { success = false, message = "Username already exists.", data = (object?)null });
        var user = new AppUser
        {
            Username = request.Username.Trim().ToLowerInvariant(), PasswordHash = DatabaseSeeder.Hash(request.Password),
            FullName = request.FullName.Trim(), Email = request.Email.Trim(), Role = request.Role,
            Department = request.Department, SiteCode = request.SiteCode, IsActive = request.IsActive, CreatedBy = Actor
        };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        await Log("CREATE", user, ct);
        return OkData(ToResponse(user), "User created.");
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult> Update(int id, UpdateUserRequest request, CancellationToken ct)
    {
        if (!Roles.Contains(request.Role)) return BadRequest(new { success = false, message = "Invalid role.", data = (object?)null });
        var user = await db.Users.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (user is null) return NotFound(new { success = false, message = "User not found.", data = (object?)null });
        user.FullName = request.FullName.Trim(); user.Email = request.Email.Trim(); user.Role = request.Role;
        user.Department = request.Department; user.SiteCode = request.SiteCode; user.IsActive = request.IsActive; user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await Log("UPDATE", user, ct);
        return OkData(ToResponse(user), "User updated.");
    }

    [HttpPost("{id:int}/reset-password")]
    public async Task<ActionResult> ResetPassword(int id, ResetPasswordRequest request, CancellationToken ct)
    {
        if (request.NewPassword.Length < 8) return BadRequest(new { success = false, message = "Password must contain at least 8 characters.", data = (object?)null });
        var user = await db.Users.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (user is null) return NotFound(new { success = false, message = "User not found.", data = (object?)null });
        user.PasswordHash = DatabaseSeeder.Hash(request.NewPassword); user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await Log("RESET_PASSWORD", user, ct);
        return OkData(new { user.Id }, "Password reset.");
    }

    private string Actor => User.Identity?.Name ?? "unknown";
    private static object ToResponse(AppUser x) => new { x.Id, x.Username, x.FullName, x.Email, x.Role, x.Department, x.SiteCode, x.IsActive, x.LastLoginAt, x.CreatedAt, x.UpdatedAt };
    private async Task Log(string action, AppUser user, CancellationToken ct)
    {
        db.ActivityLogs.Add(new ActivityLog { Action = action, EntityType = "User", EntityId = user.Id.ToString(), Summary = $"{user.Username} - {user.Role}", UserName = Actor });
        await db.SaveChangesAsync(ct);
    }
}
