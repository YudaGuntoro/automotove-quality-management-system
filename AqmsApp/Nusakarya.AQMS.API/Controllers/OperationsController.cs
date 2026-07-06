using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/operations")]
public sealed class OperationsController(AqmsDbContext db, IWebHostEnvironment environment) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult> List(
        [FromQuery] string? module,
        [FromQuery] string? status,
        [FromQuery] int? siteId,
        [FromQuery] string? search,
        CancellationToken ct)
    {
        var query = db.OperationalRecords.AsNoTracking().Include(x => x.Site).AsQueryable();
        if (!string.IsNullOrWhiteSpace(module)) query = query.Where(x => x.Module == module);
        if (!string.IsNullOrWhiteSpace(status)) query = query.Where(x => x.Status == status);
        if (siteId.HasValue) query = query.Where(x => x.SiteId == siteId);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(x =>
                x.RecordNumber.ToLower().Contains(term) ||
                x.Title.ToLower().Contains(term) ||
                x.Product.ToLower().Contains(term) ||
                x.LotNumber.ToLower().Contains(term) ||
                x.Reference.ToLower().Contains(term));
        }
        return OkData(await query.OrderByDescending(x => x.OccurredAt).ThenByDescending(x => x.Id).ToListAsync(ct));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult> Get(int id, CancellationToken ct)
    {
        var record = await db.OperationalRecords.AsNoTracking().Include(x => x.Site).FirstOrDefaultAsync(x => x.Id == id, ct);
        return record is null
            ? NotFound(new { success = false, message = "Operational record not found.", data = (object?)null })
            : OkData(record);
    }

    [HttpGet("summary")]
    public async Task<ActionResult> Summary(CancellationToken ct)
    {
        var records = await db.OperationalRecords.AsNoTracking().ToListAsync(ct);
        var today = DateTime.UtcNow.Date;
        var data = new
        {
            total = records.Count,
            open = records.Count(x => !IsClosed(x.Status)),
            overdue = records.Count(x => x.DueAt < today && !IsClosed(x.Status)),
            critical = records.Count(x => x.Priority == "Critical" && !IsClosed(x.Status)),
            byModule = records.GroupBy(x => x.Module).Select(x => new { module = x.Key, total = x.Count(), open = x.Count(y => !IsClosed(y.Status)) }).OrderByDescending(x => x.open),
            byStatus = records.GroupBy(x => x.Status).Select(x => new { status = x.Key, value = x.Count() }).OrderByDescending(x => x.value)
        };
        return OkData(data);
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER,QUALITY_ENGINEER,PRODUCTION_MANAGER,SUPPLIER_QUALITY,MAINTENANCE,EHS,OPERATOR")]
    [HttpPost]
    public async Task<ActionResult> Create(SaveOperationalRecordRequest request, CancellationToken ct)
    {
        var definition = Validate(request);
        if (definition is null) return BadRequest(new { success = false, message = "Unknown module or invalid status.", data = (object?)null });
        if (!await db.Sites.AnyAsync(x => x.Id == request.SiteId && x.IsActive, ct))
            return BadRequest(new { success = false, message = "Active site not found.", data = (object?)null });
        string dataJson;
        try { dataJson = NormalizeJson(request.DataJson); }
        catch (JsonException) { return BadRequest(new { success = false, message = "Module data must be valid JSON.", data = (object?)null }); }

        var sequence = await db.OperationalRecords.CountAsync(x => x.Module == request.Module, ct) + 1;
        var record = new OperationalRecord
        {
            Module = request.Module,
            RecordNumber = $"{definition.Prefix}-{DateTime.UtcNow:yyyy}-{sequence:0000}",
            Title = request.Title.Trim(),
            SiteId = request.SiteId,
            Status = request.Status,
            Priority = request.Priority,
            Owner = request.Owner,
            Department = request.Department,
            Reference = request.Reference,
            Product = request.Product,
            LotNumber = request.LotNumber,
            OccurredAt = request.OccurredAt,
            DueAt = request.DueAt,
            DataJson = dataJson,
            CreatedBy = Actor
        };
        db.OperationalRecords.Add(record);
        await db.SaveChangesAsync(ct);
        await Log("CREATE", "OperationalRecord", record.Id.ToString(), $"{record.RecordNumber} - {record.Title}", record.DataJson, ct);
        return OkData(record, "Operational record created.");
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER,QUALITY_ENGINEER,PRODUCTION_MANAGER,SUPPLIER_QUALITY,MAINTENANCE,EHS,OPERATOR")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult> Update(int id, SaveOperationalRecordRequest request, CancellationToken ct)
    {
        var definition = Validate(request);
        if (definition is null) return BadRequest(new { success = false, message = "Unknown module or invalid status.", data = (object?)null });
        var record = await db.OperationalRecords.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (record is null) return NotFound(new { success = false, message = "Operational record not found.", data = (object?)null });
        string dataJson;
        try { dataJson = NormalizeJson(request.DataJson); }
        catch (JsonException) { return BadRequest(new { success = false, message = "Module data must be valid JSON.", data = (object?)null }); }

        record.Module = request.Module;
        record.Title = request.Title.Trim();
        record.SiteId = request.SiteId;
        record.Status = request.Status;
        record.Priority = request.Priority;
        record.Owner = request.Owner;
        record.Department = request.Department;
        record.Reference = request.Reference;
        record.Product = request.Product;
        record.LotNumber = request.LotNumber;
        record.OccurredAt = request.OccurredAt;
        record.DueAt = request.DueAt;
        record.DataJson = dataJson;
        record.ClosedAt = IsClosed(request.Status) ? DateTime.UtcNow : null;
        record.Version++;
        record.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await Log("UPDATE", "OperationalRecord", record.Id.ToString(), $"{record.RecordNumber} updated to {record.Status}", record.DataJson, ct);
        return OkData(record, "Operational record updated.");
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER")]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult> Delete(int id, CancellationToken ct)
    {
        var record = await db.OperationalRecords.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (record is null) return NotFound(new { success = false, message = "Operational record not found.", data = (object?)null });
        db.OperationalRecords.Remove(record);
        await db.SaveChangesAsync(ct);
        var attachmentFolder = Path.Combine(environment.ContentRootPath, "App_Data", "uploads", id.ToString());
        if (Directory.Exists(attachmentFolder)) Directory.Delete(attachmentFolder, recursive: true);
        await Log("DELETE", "OperationalRecord", id.ToString(), $"{record.RecordNumber} deleted", "{}", ct);
        return OkData(new { id }, "Operational record deleted.");
    }

    private string Actor => User.Identity?.Name ?? "unknown";

    private static ModuleDefinition? Validate(SaveOperationalRecordRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title)) return null;
        var definition = OperationalModuleCatalog.Find(request.Module);
        return definition is not null && definition.Statuses.Contains(request.Status, StringComparer.OrdinalIgnoreCase)
            ? definition
            : null;
    }

    private static string NormalizeJson(string value)
    {
        if (string.IsNullOrWhiteSpace(value)) return "{}";
        using var json = JsonDocument.Parse(value);
        return JsonSerializer.Serialize(json.RootElement);
    }

    private static bool IsClosed(string status) =>
        status is "Closed" or "Completed" or "Approved" or "Released" or "Accepted" or "Passed" or "Qualified" or "Verified" or "Shipped" or "Stable";

    private async Task Log(string action, string entityType, string entityId, string summary, string payload, CancellationToken ct)
    {
        db.ActivityLogs.Add(new ActivityLog { Action = action, EntityType = entityType, EntityId = entityId, Summary = summary, PayloadJson = payload, UserName = Actor });
        await db.SaveChangesAsync(ct);
    }
}
