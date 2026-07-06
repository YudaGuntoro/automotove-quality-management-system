using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/operations/{recordId:int}")]
public sealed class OperationalEvidenceController(AqmsDbContext db, IWebHostEnvironment environment) : ApiControllerBase
{
    private static readonly string[] AllowedDecisions = ["Pending", "Approved", "Rejected"];

    [HttpGet("attachments")]
    public async Task<ActionResult> Attachments(int recordId, CancellationToken ct) =>
        OkData(await db.OperationalAttachments.AsNoTracking().Where(x => x.OperationalRecordId == recordId).OrderByDescending(x => x.UploadedAt).ToListAsync(ct));

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER,QUALITY_ENGINEER,PRODUCTION_MANAGER,SUPPLIER_QUALITY,MAINTENANCE,EHS,OPERATOR")]
    [RequestSizeLimit(20_000_000)]
    [HttpPost("attachments")]
    public async Task<ActionResult> Upload(int recordId, [FromForm] IFormFile file, CancellationToken ct)
    {
        if (!await db.OperationalRecords.AnyAsync(x => x.Id == recordId, ct))
            return NotFound(new { success = false, message = "Operational record not found.", data = (object?)null });
        if (file.Length is <= 0 or > 20_000_000)
            return BadRequest(new { success = false, message = "File must be between 1 byte and 20 MB.", data = (object?)null });

        var safeExtension = Path.GetExtension(Path.GetFileName(file.FileName));
        if (safeExtension.Length > 12) safeExtension = "";
        var storedName = $"{Guid.NewGuid():N}{safeExtension}";
        var folder = Path.Combine(environment.ContentRootPath, "App_Data", "uploads", recordId.ToString());
        Directory.CreateDirectory(folder);
        var path = Path.Combine(folder, storedName);
        await using (var stream = System.IO.File.Create(path))
            await file.CopyToAsync(stream, ct);

        var attachment = new OperationalAttachment
        {
            OperationalRecordId = recordId, FileName = Path.GetFileName(file.FileName), StoredName = storedName,
            ContentType = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType,
            Size = file.Length, UploadedBy = Actor
        };
        db.OperationalAttachments.Add(attachment);
        await db.SaveChangesAsync(ct);
        await Log("UPLOAD", recordId, $"Evidence uploaded: {attachment.FileName}", ct);
        return OkData(attachment, "Attachment uploaded.");
    }

    [HttpGet("attachments/{attachmentId:int}/download")]
    public async Task<ActionResult> Download(int recordId, int attachmentId, CancellationToken ct)
    {
        var attachment = await db.OperationalAttachments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == attachmentId && x.OperationalRecordId == recordId, ct);
        if (attachment is null) return NotFound();
        var path = Path.Combine(environment.ContentRootPath, "App_Data", "uploads", recordId.ToString(), attachment.StoredName);
        if (!System.IO.File.Exists(path)) return NotFound();
        return File(System.IO.File.OpenRead(path), attachment.ContentType, attachment.FileName);
    }

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER")]
    [HttpDelete("attachments/{attachmentId:int}")]
    public async Task<ActionResult> DeleteAttachment(int recordId, int attachmentId, CancellationToken ct)
    {
        var attachment = await db.OperationalAttachments.FirstOrDefaultAsync(x => x.Id == attachmentId && x.OperationalRecordId == recordId, ct);
        if (attachment is null) return NotFound(new { success = false, message = "Attachment not found.", data = (object?)null });
        var path = Path.Combine(environment.ContentRootPath, "App_Data", "uploads", recordId.ToString(), attachment.StoredName);
        if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
        db.OperationalAttachments.Remove(attachment);
        await db.SaveChangesAsync(ct);
        await Log("DELETE_ATTACHMENT", recordId, $"Evidence deleted: {attachment.FileName}", ct);
        return OkData(new { attachmentId }, "Attachment deleted.");
    }

    [HttpGet("approvals")]
    public async Task<ActionResult> Approvals(int recordId, CancellationToken ct) =>
        OkData(await db.RecordApprovals.AsNoTracking().Where(x => x.OperationalRecordId == recordId).OrderByDescending(x => x.DecidedAt).ToListAsync(ct));

    [Authorize(Roles = "ADMIN,QUALITY_MANAGER,AUDITOR,QUALITY_ENGINEER,PRODUCTION_MANAGER,SUPPLIER_QUALITY,MAINTENANCE,EHS")]
    [HttpPost("approvals")]
    public async Task<ActionResult> Approve(int recordId, ApprovalRequest request, CancellationToken ct)
    {
        if (!AllowedDecisions.Contains(request.Decision))
            return BadRequest(new { success = false, message = "Decision must be Pending, Approved, or Rejected.", data = (object?)null });
        if (!await db.OperationalRecords.AnyAsync(x => x.Id == recordId, ct))
            return NotFound(new { success = false, message = "Operational record not found.", data = (object?)null });
        var approval = new RecordApproval
        {
            OperationalRecordId = recordId, Stage = string.IsNullOrWhiteSpace(request.Stage) ? "Process Owner Review" : request.Stage,
            Decision = request.Decision, Comments = request.Comments, Approver = Actor
        };
        db.RecordApprovals.Add(approval);
        await db.SaveChangesAsync(ct);
        await Log(request.Decision.ToUpperInvariant(), recordId, $"{approval.Stage}: {approval.Decision}", ct);
        return OkData(approval, "Approval decision recorded.");
    }

    private string Actor => User.Identity?.Name ?? "unknown";
    private async Task Log(string action, int recordId, string summary, CancellationToken ct)
    {
        db.ActivityLogs.Add(new ActivityLog { Action = action, EntityType = "OperationalRecord", EntityId = recordId.ToString(), Summary = summary, UserName = Actor });
        await db.SaveChangesAsync(ct);
    }
}
