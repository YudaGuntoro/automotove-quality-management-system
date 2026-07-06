namespace Nusakarya.AQMS.Domain;

public sealed class Site : AuditableEntity
{
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Address { get; set; } = "";
    public string TimeZone { get; set; } = "Asia/Bangkok";
    public bool IsActive { get; set; } = true;
}

public sealed class MasterDataItem : AuditableEntity
{
    public string Type { get; set; } = "";
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Status { get; set; } = "Active";
    public int? SiteId { get; set; }
    public Site? Site { get; set; }
    public string MetadataJson { get; set; } = "{}";
}

public sealed class OperationalRecord : AuditableEntity
{
    public string Module { get; set; } = "";
    public string RecordNumber { get; set; } = "";
    public string Title { get; set; } = "";
    public int SiteId { get; set; }
    public Site? Site { get; set; }
    public string Status { get; set; } = "Open";
    public string Priority { get; set; } = "Medium";
    public string Owner { get; set; } = "";
    public string Department { get; set; } = "";
    public string Reference { get; set; } = "";
    public string Product { get; set; } = "";
    public string LotNumber { get; set; } = "";
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
    public DateTime? DueAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public int Version { get; set; } = 1;
    public string DataJson { get; set; } = "{}";
}

public sealed class ActivityLog
{
    public long Id { get; set; }
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
    public string UserName { get; set; } = "system";
    public string Action { get; set; } = "";
    public string EntityType { get; set; } = "";
    public string EntityId { get; set; } = "";
    public string Summary { get; set; } = "";
    public string PayloadJson { get; set; } = "{}";
}

public sealed class OperationalAttachment
{
    public int Id { get; set; }
    public int OperationalRecordId { get; set; }
    public OperationalRecord? OperationalRecord { get; set; }
    public string FileName { get; set; } = "";
    public string StoredName { get; set; } = "";
    public string ContentType { get; set; } = "application/octet-stream";
    public long Size { get; set; }
    public string UploadedBy { get; set; } = "";
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

public sealed class RecordApproval
{
    public int Id { get; set; }
    public int OperationalRecordId { get; set; }
    public OperationalRecord? OperationalRecord { get; set; }
    public string Stage { get; set; } = "Process Owner Review";
    public string Decision { get; set; } = "Pending";
    public string Approver { get; set; } = "";
    public string Comments { get; set; } = "";
    public DateTime DecidedAt { get; set; } = DateTime.UtcNow;
}

public sealed record ModuleDefinition(
    string Code,
    string Name,
    string Group,
    string Prefix,
    string Description,
    string[] Statuses);

public static class OperationalModuleCatalog
{
    public static readonly IReadOnlyList<ModuleDefinition> All =
    [
        new("incoming-inspection", "Incoming Inspection", "Inspection", "IQC", "Supplier lot receipt, sampling, measurement, acceptance and release.", ["Draft", "Under Inspection", "Accepted", "Rejected", "Conditional Release"]),
        new("in-process-inspection", "In-Process Inspection", "Inspection", "IPQC", "First-piece, patrol and process quality verification.", ["Draft", "In Progress", "Accepted", "Hold", "Rejected"]),
        new("final-inspection", "Final Inspection", "Inspection", "FQC", "Final product verification and shipment release.", ["Draft", "Under Inspection", "Released", "Hold", "Rejected"]),
        new("nonconformance", "Nonconformance (NCR)", "Quality", "NCR", "Containment, disposition, rework, scrap and concession control.", ["Open", "Containment", "Disposition", "Verification", "Closed"]),
        new("capa-8d", "CAPA & 8D", "Quality", "CAPA", "Root cause, corrective action and effectiveness verification.", ["Open", "Containment", "Root Cause", "Implementation", "Effectiveness", "Closed"]),
        new("customer-complaint", "Customer Complaint", "Quality", "CC", "Customer claim, response timing, 8D and warranty analysis.", ["Received", "Containment", "Analysis", "Action", "Customer Review", "Closed"]),
        new("supplier-quality", "Supplier Quality", "Supplier", "SQ", "Supplier performance, SCAR, development and audit follow-up.", ["Open", "Supplier Response", "Verification", "Approved", "Closed"]),
        new("apqp", "APQP Project", "Core Tools", "APQP", "Programme timing, gates, deliverables and launch readiness.", ["Planning", "Product Design", "Process Design", "Validation", "Launch", "Closed"]),
        new("ppap", "PPAP Submission", "Core Tools", "PPAP", "PPAP element readiness, submission and customer disposition.", ["Preparation", "Internal Review", "Submitted", "Interim Approval", "Approved", "Rejected"]),
        new("fmea", "DFMEA / PFMEA", "Core Tools", "FMEA", "Risk analysis, action priority and risk-reduction tracking.", ["Draft", "Analysis", "Action Required", "Verification", "Approved"]),
        new("control-plan", "Control Plan", "Core Tools", "CP", "Process controls, special characteristics and reaction plans.", ["Draft", "Review", "Approved", "Obsolete"]),
        new("msa", "Measurement System Analysis", "Core Tools", "MSA", "GRR, bias, linearity, stability and measurement approval.", ["Planned", "Data Collection", "Analysis", "Approved", "Rejected"]),
        new("spc", "SPC & Capability", "Core Tools", "SPC", "Control charts, capability indices and reaction tracking.", ["Monitoring", "Warning", "Out of Control", "Action", "Stable"]),
        new("calibration", "Calibration", "Resources", "CAL", "Gauge calibration, verification and overdue control.", ["Planned", "Due", "In Calibration", "Passed", "Failed", "Out of Service"]),
        new("traceability", "Product Traceability", "Operations", "TRC", "Material-to-production-to-shipment genealogy.", ["Created", "In Production", "Completed", "Shipped", "Blocked", "Recalled"]),
        new("change-management", "Engineering & 4M Change", "Operations", "ECN", "ECN, temporary/permanent 4M change, validation and approval.", ["Proposed", "Risk Review", "Trial", "Customer Approval", "Implemented", "Closed"]),
        new("training", "Training & Competency", "People", "TRN", "Qualification, skill matrix, training and effectiveness.", ["Planned", "Scheduled", "Completed", "Qualified", "Expired"]),
        new("maintenance", "Maintenance & TPM", "Manufacturing", "WO", "Preventive, predictive, breakdown work and TPM.", ["Requested", "Assigned", "In Progress", "Verification", "Completed", "Cancelled"]),
        new("layered-audit", "Layered Process Audit", "Audit", "LPA", "Daily layered verification and action closure.", ["Planned", "In Progress", "Finding Open", "Completed", "Closed"]),
        new("kaizen", "Kaizen & Cost Reduction", "Improvement", "KZN", "Suggestion, implementation, verified benefit and replication.", ["Proposed", "Review", "Trial", "Implemented", "Verified", "Rejected"]),
        new("ehs", "Environment, Health & Safety", "EHS", "EHS", "Aspect, hazard, incident, legal action and emergency follow-up.", ["Reported", "Assessment", "Action", "Verification", "Closed"])
    ];

    public static ModuleDefinition? Find(string code) =>
        All.FirstOrDefault(x => x.Code.Equals(code, StringComparison.OrdinalIgnoreCase));
}
