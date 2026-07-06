using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nusakarya.AQMS.Application;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/dashboard")]
public sealed class DashboardController(IAqmsService service) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> Get(CancellationToken ct) => OkData(await service.GetDashboardAsync(ct));
}
