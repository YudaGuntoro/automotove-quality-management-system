using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nusakarya.AQMS.Application;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/documents")]
public sealed class DocumentsController(IAqmsService service) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? level, [FromQuery] string? search, CancellationToken ct) =>
        OkData(await service.GetDocumentsAsync(level, search, ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult> Get(int id, CancellationToken ct)
    {
        var document = await service.GetDocumentAsync(id, ct);
        return document is null
            ? NotFound(new { success = false, message = "Document not found.", data = (object?)null })
            : OkData(document);
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult> Update(int id, SaveDocumentRequest request, CancellationToken ct)
    {
        try
        {
            return OkData(await service.UpdateDocumentAsync(id, request, User.Identity?.Name ?? "unknown", ct), "Document updated.");
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { success = false, message = "Document not found.", data = (object?)null });
        }
    }
}
