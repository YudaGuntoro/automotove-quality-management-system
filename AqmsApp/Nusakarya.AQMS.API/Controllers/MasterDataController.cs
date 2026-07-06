using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/master-data")]
public sealed class MasterDataController(AqmsDbContext db) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? type, [FromQuery] string? search, CancellationToken ct)
    {
        var query = db.MasterData.AsNoTracking().Include(x => x.Site).AsQueryable();
        if (!string.IsNullOrWhiteSpace(type)) query = query.Where(x => x.Type == type);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(x => x.Code.ToLower().Contains(term) || x.Name.ToLower().Contains(term));
        }
        return OkData(await query.OrderBy(x => x.Type).ThenBy(x => x.Code).ToListAsync(ct));
    }

    [HttpGet("types")]
    public ActionResult Types() => OkData(new[] { "Product", "Customer", "Supplier", "Process", "Equipment", "Gauge", "Tooling", "Material", "Employee", "Defect", "Department" });

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER")]
    [HttpPost]
    public async Task<ActionResult> Create(SaveMasterDataRequest request, CancellationToken ct)
    {
        if (await db.MasterData.AnyAsync(x => x.Type == request.Type && x.Code == request.Code, ct))
            return Conflict(new { success = false, message = "Code already exists for this master type.", data = (object?)null });
        string metadata;
        try { metadata = NormalizeJson(request.MetadataJson); }
        catch (JsonException) { return BadRequest(new { success = false, message = "Additional attributes must be valid JSON.", data = (object?)null }); }
        var item = new MasterDataItem
        {
            Type = request.Type, Code = request.Code.Trim().ToUpperInvariant(), Name = request.Name.Trim(),
            Description = request.Description, Status = request.Status, SiteId = request.SiteId,
            MetadataJson = metadata, CreatedBy = Actor
        };
        db.MasterData.Add(item);
        await db.SaveChangesAsync(ct);
        await Log("CREATE", item, ct);
        return OkData(item, "Master data created.");
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult> Update(int id, SaveMasterDataRequest request, CancellationToken ct)
    {
        var item = await db.MasterData.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (item is null) return NotFound(new { success = false, message = "Master data not found.", data = (object?)null });
        string metadata;
        try { metadata = NormalizeJson(request.MetadataJson); }
        catch (JsonException) { return BadRequest(new { success = false, message = "Additional attributes must be valid JSON.", data = (object?)null }); }
        item.Type = request.Type; item.Code = request.Code.Trim().ToUpperInvariant(); item.Name = request.Name.Trim();
        item.Description = request.Description; item.Status = request.Status; item.SiteId = request.SiteId;
        item.MetadataJson = metadata; item.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await Log("UPDATE", item, ct);
        return OkData(item, "Master data updated.");
    }

    [Authorize(Roles = "ADMIN")]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult> Delete(int id, CancellationToken ct)
    {
        var item = await db.MasterData.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (item is null) return NotFound(new { success = false, message = "Master data not found.", data = (object?)null });
        db.MasterData.Remove(item);
        await db.SaveChangesAsync(ct);
        await Log("DELETE", item, ct);
        return OkData(new { id }, "Master data deleted.");
    }

    private string Actor => User.Identity?.Name ?? "unknown";
    private static string NormalizeJson(string value)
    {
        if (string.IsNullOrWhiteSpace(value)) return "{}";
        using var json = JsonDocument.Parse(value);
        return JsonSerializer.Serialize(json.RootElement);
    }
    private async Task Log(string action, MasterDataItem item, CancellationToken ct)
    {
        db.ActivityLogs.Add(new ActivityLog { Action = action, EntityType = "MasterData", EntityId = item.Id.ToString(), Summary = $"{item.Type} {item.Code} - {item.Name}", PayloadJson = item.MetadataJson, UserName = Actor });
        await db.SaveChangesAsync(ct);
    }
}
