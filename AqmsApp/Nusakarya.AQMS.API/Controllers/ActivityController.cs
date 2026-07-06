using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize(Roles = "ADMIN,QUALITY_MANAGER,AUDITOR")]
[Route("api/activity")]
public sealed class ActivityController(AqmsDbContext db) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List(CancellationToken ct, [FromQuery] int take = 100)
    {
        take = Math.Clamp(take, 1, 500);
        return OkData(await db.ActivityLogs.AsNoTracking().OrderByDescending(x => x.OccurredAt).Take(take).ToListAsync(ct));
    }
}
