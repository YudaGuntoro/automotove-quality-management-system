using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/sites")]
public sealed class SitesController(AqmsDbContext db) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List(CancellationToken ct) =>
        OkData(await db.Sites.AsNoTracking().OrderBy(x => x.Code).ToListAsync(ct));

    [Authorize(Roles = "ADMIN")]
    [HttpPost]
    public async Task<ActionResult> Create(SaveSiteRequest request, CancellationToken ct)
    {
        if (await db.Sites.AnyAsync(x => x.Code == request.Code, ct))
            return Conflict(new { success = false, message = "Site code already exists.", data = (object?)null });
        var site = new Site { Code = request.Code.Trim().ToUpperInvariant(), Name = request.Name.Trim(), Address = request.Address, TimeZone = request.TimeZone, IsActive = request.IsActive, CreatedBy = Actor };
        db.Sites.Add(site);
        await db.SaveChangesAsync(ct);
        await Log("CREATE", site, ct);
        return OkData(site, "Site created.");
    }

    [Authorize(Roles = "ADMIN")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult> Update(int id, SaveSiteRequest request, CancellationToken ct)
    {
        var site = await db.Sites.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (site is null) return NotFound(new { success = false, message = "Site not found.", data = (object?)null });
        site.Code = request.Code.Trim().ToUpperInvariant(); site.Name = request.Name.Trim(); site.Address = request.Address;
        site.TimeZone = request.TimeZone; site.IsActive = request.IsActive; site.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await Log("UPDATE", site, ct);
        return OkData(site, "Site updated.");
    }

    private string Actor => User.Identity?.Name ?? "unknown";
    private async Task Log(string action, Site site, CancellationToken ct)
    {
        db.ActivityLogs.Add(new ActivityLog { Action = action, EntityType = "Site", EntityId = site.Id.ToString(), Summary = $"{site.Code} - {site.Name}", UserName = Actor });
        await db.SaveChangesAsync(ct);
    }
}
