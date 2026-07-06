using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nusakarya.AQMS.Application;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/records")]
public sealed class RecordsController(IAqmsService service) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? type, [FromQuery] string? status, CancellationToken ct) =>
        OkData(await service.GetRecordsAsync(type, status, ct));

    [HttpPost]
    public async Task<ActionResult> Create(SaveRecordRequest request, CancellationToken ct) =>
        OkData(await service.CreateRecordAsync(request, User.Identity?.Name ?? "unknown", ct), "Record created.");
}
