using Nusakarya.AQMS.Domain;

namespace Nusakarya.AQMS.Application;

public record LoginRequest(string Username, string Password);
public record SaveDocumentRequest(
    string Title,
    string Category,
    string ProcessOwner,
    string Status,
    string Revision,
    string IsoClauses,
    string IatfClauses,
    string OtherStandards,
    string ContentJson);
public record SaveRecordRequest(
    string RecordType,
    string Title,
    string Department,
    string Status,
    string Priority,
    string Owner,
    string CustomerOrSupplier,
    string Product,
    string LotNumber,
    DateTime OccurredAt,
    DateTime? DueAt,
    string DetailsJson);
public record SaveOperationalRecordRequest(
    string Module,
    string Title,
    int SiteId,
    string Status,
    string Priority,
    string Owner,
    string Department,
    string Reference,
    string Product,
    string LotNumber,
    DateTime OccurredAt,
    DateTime? DueAt,
    string DataJson);
public record SaveMasterDataRequest(
    string Type,
    string Code,
    string Name,
    string Description,
    string Status,
    int? SiteId,
    string MetadataJson);
public record SaveSiteRequest(string Code, string Name, string Address, string TimeZone, bool IsActive);
public record CreateUserRequest(
    string Username,
    string Password,
    string FullName,
    string Email,
    string Role,
    string Department,
    string SiteCode,
    bool IsActive);
public record UpdateUserRequest(
    string FullName,
    string Email,
    string Role,
    string Department,
    string SiteCode,
    bool IsActive);
public record ResetPasswordRequest(string NewPassword);
public record ApprovalRequest(string Stage, string Decision, string Comments);

public record DashboardDto(
    int TotalDocuments,
    int ApprovedDocuments,
    int OpenFindings,
    int OverdueActions,
    int PlannedAudits,
    decimal Oee,
    decimal CustomerPpm,
    decimal FirstPassYield,
    IReadOnlyList<KpiReading> Kpis,
    IReadOnlyList<QualityRecord> RecentActions);

public interface IAqmsService
{
    Task<IReadOnlyList<ControlledDocument>> GetDocumentsAsync(string? level, string? search, CancellationToken ct);
    Task<ControlledDocument?> GetDocumentAsync(int id, CancellationToken ct);
    Task<ControlledDocument> UpdateDocumentAsync(int id, SaveDocumentRequest request, string user, CancellationToken ct);
    Task<IReadOnlyList<QualityRecord>> GetRecordsAsync(string? type, string? status, CancellationToken ct);
    Task<QualityRecord> CreateRecordAsync(SaveRecordRequest request, string user, CancellationToken ct);
    Task<IReadOnlyList<Audit>> GetAuditsAsync(CancellationToken ct);
    Task<DashboardDto> GetDashboardAsync(CancellationToken ct);
}
