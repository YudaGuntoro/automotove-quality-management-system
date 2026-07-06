namespace Nusakarya.AQMS.Domain;

public abstract class AuditableEntity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public string CreatedBy { get; set; } = "system";
}

public sealed class AppUser : AuditableEntity
{
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "VIEWER";
    public string Department { get; set; } = "";
    public string SiteCode { get; set; } = "PLANT-01";
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }
}

public sealed class ControlledDocument : AuditableEntity
{
    public string Code { get; set; } = "";
    public string Title { get; set; } = "";
    public string Level { get; set; } = "";
    public string Category { get; set; } = "";
    public string ProcessOwner { get; set; } = "";
    public string Revision { get; set; } = "00";
    public string Status { get; set; } = "Draft";
    public DateTime EffectiveDate { get; set; } = DateTime.UtcNow.Date;
    public DateTime? ReviewDate { get; set; }
    public string IsoClauses { get; set; } = "";
    public string IatfClauses { get; set; } = "";
    public string OtherStandards { get; set; } = "";
    public string ContentJson { get; set; } = "{}";
    public ICollection<DocumentRevision> Revisions { get; set; } = [];
}

public sealed class DocumentRevision : AuditableEntity
{
    public int ControlledDocumentId { get; set; }
    public ControlledDocument? ControlledDocument { get; set; }
    public string Revision { get; set; } = "";
    public string ChangeDescription { get; set; } = "";
    public string PreparedBy { get; set; } = "";
    public string ApprovedBy { get; set; } = "";
    public DateTime ApprovedAt { get; set; } = DateTime.UtcNow;
}

public sealed class QualityRecord : AuditableEntity
{
    public string RecordType { get; set; } = "";
    public string RecordNumber { get; set; } = "";
    public string Title { get; set; } = "";
    public string Department { get; set; } = "";
    public string Status { get; set; } = "Open";
    public string Priority { get; set; } = "Medium";
    public string Owner { get; set; } = "";
    public string CustomerOrSupplier { get; set; } = "";
    public string Product { get; set; } = "";
    public string LotNumber { get; set; } = "";
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
    public DateTime? DueAt { get; set; }
    public string DetailsJson { get; set; } = "{}";
}

public sealed class Audit : AuditableEntity
{
    public string AuditNumber { get; set; } = "";
    public string AuditType { get; set; } = "Process";
    public string Area { get; set; } = "";
    public string Auditor { get; set; } = "";
    public DateTime PlannedDate { get; set; }
    public string Status { get; set; } = "Planned";
    public decimal Score { get; set; }
    public string Standard { get; set; } = "IATF 16949";
    public string ChecklistJson { get; set; } = "[]";
}

public sealed class KpiReading : AuditableEntity
{
    public string KpiCode { get; set; } = "";
    public string Name { get; set; } = "";
    public string Category { get; set; } = "";
    public decimal Actual { get; set; }
    public decimal Target { get; set; }
    public string Unit { get; set; } = "";
    public DateTime Period { get; set; } = DateTime.UtcNow.Date;
    public bool LowerIsBetter { get; set; }
}
