using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Application;
using Nusakarya.AQMS.Domain;

namespace Nusakarya.AQMS.Infrastructure;

public sealed class AqmsService(AqmsDbContext db) : IAqmsService
{
    public async Task<IReadOnlyList<ControlledDocument>> GetDocumentsAsync(string? level, string? search, CancellationToken ct)
    {
        var query = db.Documents.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(level)) query = query.Where(x => x.Level == level);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(x => x.Code.ToLower().Contains(term) || x.Title.ToLower().Contains(term));
        }
        return await query.OrderBy(x => x.Level).ThenBy(x => x.Code).ToListAsync(ct);
    }

    public Task<ControlledDocument?> GetDocumentAsync(int id, CancellationToken ct) =>
        db.Documents.AsNoTracking().Include(x => x.Revisions).FirstOrDefaultAsync(x => x.Id == id, ct);

    public async Task<ControlledDocument> UpdateDocumentAsync(int id, SaveDocumentRequest request, string user, CancellationToken ct)
    {
        var document = await db.Documents.Include(x => x.Revisions).FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new KeyNotFoundException("Document not found.");
        var oldRevision = document.Revision;
        document.Title = request.Title;
        document.Category = request.Category;
        document.ProcessOwner = request.ProcessOwner;
        document.Status = request.Status;
        document.Revision = request.Revision;
        document.IsoClauses = request.IsoClauses;
        document.IatfClauses = request.IatfClauses;
        document.OtherStandards = request.OtherStandards;
        document.ContentJson = request.ContentJson;
        document.UpdatedAt = DateTime.UtcNow;
        if (oldRevision != request.Revision)
        {
            document.Revisions.Add(new DocumentRevision
            {
                Revision = request.Revision,
                ChangeDescription = $"Updated from revision {oldRevision}",
                PreparedBy = user,
                ApprovedBy = request.Status == "Approved" ? user : "",
                CreatedBy = user
            });
        }
        await db.SaveChangesAsync(ct);
        return document;
    }

    public async Task<IReadOnlyList<QualityRecord>> GetRecordsAsync(string? type, string? status, CancellationToken ct)
    {
        var query = db.QualityRecords.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(type)) query = query.Where(x => x.RecordType == type);
        if (!string.IsNullOrWhiteSpace(status)) query = query.Where(x => x.Status == status);
        return await query.OrderByDescending(x => x.OccurredAt).ToListAsync(ct);
    }

    public async Task<QualityRecord> CreateRecordAsync(SaveRecordRequest request, string user, CancellationToken ct)
    {
        var next = await db.QualityRecords.CountAsync(ct) + 1;
        var record = new QualityRecord
        {
            RecordNumber = $"{request.RecordType.ToUpperInvariant().Replace(" ", "-")}-{DateTime.UtcNow:yyyy}-{next:0000}",
            RecordType = request.RecordType,
            Title = request.Title,
            Department = request.Department,
            Status = request.Status,
            Priority = request.Priority,
            Owner = request.Owner,
            CustomerOrSupplier = request.CustomerOrSupplier,
            Product = request.Product,
            LotNumber = request.LotNumber,
            OccurredAt = request.OccurredAt,
            DueAt = request.DueAt,
            DetailsJson = request.DetailsJson,
            CreatedBy = user
        };
        db.QualityRecords.Add(record);
        await db.SaveChangesAsync(ct);
        return record;
    }

    public async Task<IReadOnlyList<Audit>> GetAuditsAsync(CancellationToken ct) =>
        await db.Audits.AsNoTracking().OrderBy(x => x.PlannedDate).ToListAsync(ct);

    public async Task<DashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var today = DateTime.UtcNow.Date;
        var documents = await db.Documents.AsNoTracking().ToListAsync(ct);
        var records = await db.QualityRecords.AsNoTracking().OrderByDescending(x => x.OccurredAt).ToListAsync(ct);
        var audits = await db.Audits.AsNoTracking().ToListAsync(ct);
        var kpis = await db.KpiReadings.AsNoTracking().OrderBy(x => x.KpiCode).ToListAsync(ct);
        decimal Read(string code, decimal fallback) => kpis.FirstOrDefault(x => x.KpiCode == code)?.Actual ?? fallback;
        return new DashboardDto(
            documents.Count,
            documents.Count(x => x.Status == "Approved"),
            records.Count(x => x.RecordType is "NCR" or "CAR" or "CAPA" && x.Status != "Closed"),
            records.Count(x => x.DueAt < today && x.Status != "Closed"),
            audits.Count(x => x.Status == "Planned"),
            Read("OEE", 84.6m),
            Read("PPM", 320m),
            Read("FPY", 98.2m),
            kpis,
            records.Take(6).ToList());
    }
}
