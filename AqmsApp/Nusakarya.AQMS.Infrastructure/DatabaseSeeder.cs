using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Domain;

namespace Nusakarya.AQMS.Infrastructure;

public static class DatabaseSeeder
{
    private static readonly string[] Level1 =
    [
        "Company Profile", "Integrated Management Manual", "Quality Manual", "Environmental Manual",
        "Safety Manual", "Quality Policy", "Quality Objectives", "Context of Organization",
        "Interested Parties", "Risk & Opportunity", "Process Interaction Map", "Organization Chart",
        "KPI Dashboard", "Business Process Map"
    ];

    private static readonly string[] Sops =
    [
        "Document Control", "Record Control", "Internal Audit", "Management Review", "Customer Complaint",
        "Supplier Management", "Supplier Evaluation", "Purchasing", "Incoming Inspection", "Production Planning",
        "Production Control", "Production Monitoring", "Quality Control", "Final Inspection", "Packing", "Warehouse",
        "Delivery", "Traceability", "Product Identification", "Nonconforming Product", "Corrective Action",
        "Preventive Action", "CAPA", "Risk Management", "Calibration", "Maintenance", "Machine Breakdown",
        "Preventive Maintenance", "Predictive Maintenance", "Tooling Management", "Training", "Competency",
        "Engineering Change Management (ECN)", "Change Point Control", "Production Trial", "Process Validation",
        "Layered Process Audit", "Product Audit", "Process Audit", "Customer Audit", "Emergency Response",
        "Continual Improvement", "Suggestion System", "Kaizen", "Cost Reduction"
    ];

    private static readonly string[] WorkInstructions =
    [
        "Machine Operation", "Machine Setup", "Change Over", "Quality Inspection", "Dimension Measurement",
        "Visual Inspection", "Gauge Usage", "Torque Checking", "Welding", "Painting", "Assembly", "Packaging",
        "Material Handling", "Forklift", "Tool Replacement", "Autonomous Maintenance", "Daily Inspection",
        "Machine Cleaning", "Line Clearance"
    ];

    private static readonly string[] Forms =
    [
        "Incoming Inspection", "In Process Inspection", "Final Inspection", "Patrol Check Sheet", "Machine Checklist",
        "Daily Check", "Weekly Check", "Monthly Check", "LPA Checklist", "5S Audit", "Safety Patrol",
        "Calibration Record", "Maintenance Record", "Breakdown Record", "SPC Chart", "MSA Study", "GRR Report",
        "PPAP Checklist", "APQP Checklist", "FMEA Worksheet", "Control Plan", "Production Report", "Downtime Report",
        "OEE Report", "Defect Report", "Pareto Chart", "Fishbone Analysis", "5 Why", "8D Report", "NCR", "CAR",
        "CAPA", "Training Record", "Skill Matrix", "Attendance", "Suggestion Form", "Customer Complaint",
        "Supplier Evaluation", "Supplier Audit", "Delivery Inspection", "Packing Checklist", "Shipping Checklist"
    ];

    private static readonly string[] QualityTools =
    [
        "APQP", "PPAP", "DFMEA", "PFMEA", "Control Plan", "MSA", "SPC", "8D Report", "A3 Report", "5 Why",
        "Fishbone Diagram", "Pareto Analysis", "Histogram", "Capability Study (Cp Cpk)", "Run Chart", "Control Chart",
        "Layered Process Audit", "Process Flow Diagram", "Value Stream Mapping", "OEE", "TPM", "Andon", "Kanban",
        "Poka Yoke", "Jidoka", "SMED", "Visual Management"
    ];

    private static readonly string[] Digital =
    [
        "MES", "SCADA", "PLC", "IoT", "Barcode", "QR Code", "RFID", "Traceability", "Machine Monitoring",
        "Production Dashboard", "Downtime Dashboard", "OEE Dashboard", "Quality Dashboard", "Maintenance Dashboard",
        "Energy Dashboard"
    ];

    public static async Task SeedAsync(AqmsDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);
        var hasUsers = await db.Users.AnyAsync(ct);
        if (!hasUsers)
        {
            db.Users.AddRange(
                User("admin", "admin123", "System Administrator", "ADMIN", "IT"),
                User("quality.manager", "Quality@123", "Quality Manager", "QUALITY_MANAGER", "Quality"),
                User("auditor", "Auditor@123", "Lead Internal Auditor", "AUDITOR", "QMS"),
                User("operator", "Operator@123", "Production Operator", "OPERATOR", "Production"));
        }
        else
        {
            var admin = await db.Users.FirstOrDefaultAsync(x => x.Username == "admin", ct);
            if (admin is null)
            {
                db.Users.Add(User("admin", "admin123", "System Administrator", "ADMIN", "IT"));
            }
            else if (!VerifyPassword("admin123", admin.PasswordHash))
            {
                admin.PasswordHash = Hash("admin123");
                admin.UpdatedAt = DateTime.UtcNow;
            }
        }

        if (!await db.Sites.AnyAsync(ct))
        {
            db.Sites.AddRange(
                new Site { Code = "PLANT-01", Name = "Nusakarya Automotive Plant 1", Address = "Cikarang Industrial Estate, West Java", TimeZone = "Asia/Jakarta" },
                new Site { Code = "PLANT-02", Name = "Nusakarya Automotive Plant 2", Address = "Karawang Industrial Estate, West Java", TimeZone = "Asia/Jakarta" });
        }
        await db.SaveChangesAsync(ct);
        var primarySite = await db.Sites.OrderBy(x => x.Id).FirstAsync(ct);

        if (!await db.MasterData.AnyAsync(ct))
        {
            db.MasterData.AddRange(
                Master("Product", "BH-220", "Battery Housing BH-220", "Die-cast, machined and painted aluminium housing", primarySite.Id, new { customer = "OEM Alpha", drawing = "BH220-R08", specialCharacteristics = 6 }),
                Master("Product", "WH-410", "Engine Wire Harness WH-410", "Engine-room wire harness assembly", primarySite.Id, new { customer = "OEM Beta", drawing = "WH410-R12", specialCharacteristics = 14 }),
                Master("Customer", "OEM-ALPHA", "OEM Alpha Motors", "Primary battery programme customer", null, new { csrRevision = "2026.2", portal = "Supplier Quality Portal" }),
                Master("Customer", "OEM-BETA", "OEM Beta Manufacturing", "Wire harness customer", null, new { csrRevision = "2026.1", portal = "SQAM" }),
                Master("Supplier", "SUP-AL-01", "PT Alloy Prima", "ADC12 aluminium ingot supplier", null, new { classification = "A", score = 92.4, certification = "IATF 16949" }),
                Master("Supplier", "SUP-TERM-02", "PT Terminal Presisi", "Automotive terminal supplier", null, new { classification = "B", score = 84.1, certification = "ISO 9001" }),
                Master("Process", "DC-01", "High Pressure Die Casting", "650T die-casting cell", primarySite.Id, new { cqis = new[] { "CQI-27" } }),
                Master("Process", "MC-01", "CNC Machining", "Machining and washing line", primarySite.Id, new { specialProcess = false }),
                Master("Process", "PA-01", "Powder Painting", "Pretreatment and powder coating line", primarySite.Id, new { cqis = new[] { "CQI-12" } }),
                Master("Equipment", "DC650-02", "Die Casting Machine 650T #2", "Buhler high pressure die-casting machine", primarySite.Id, new { criticality = "A", assetNo = "AST-DC-002" }),
                Master("Equipment", "CNC-04", "CNC Machining Centre #4", "Horizontal machining centre", primarySite.Id, new { criticality = "A", assetNo = "AST-CNC-004" }),
                Master("Gauge", "CMM-01", "Coordinate Measuring Machine", "ZEISS CMM in controlled room", primarySite.Id, new { resolution = "0.001 mm", calibrationDue = "2026-11-15" }),
                Master("Gauge", "TG-22", "Digital Torque Tester", "Assembly torque verification gauge", primarySite.Id, new { range = "0-100 Nm", calibrationDue = "2026-08-30" }),
                Master("Tooling", "DIE-BH220-01", "BH-220 Casting Die", "Four-cavity casting die", primarySite.Id, new { lifeLimitShots = 120000, currentShots = 74350 }),
                Master("Material", "ADC12", "Aluminium Alloy ADC12", "Customer-approved alloy specification", null, new { specification = "JIS H5302" }),
                Master("Employee", "EMP-0012", "Budi Santoso", "Quality Engineer", primarySite.Id, new { qualification = "IATF Internal Auditor; Core Tools" }),
                Master("Defect", "POR", "Porosity", "Internal cavity/void above drawing acceptance", null, new { category = "Casting", severity = "Major" }),
                Master("Defect", "DIM", "Dimension Out of Specification", "Measured result outside tolerance", null, new { category = "Dimensional", severity = "Major" }),
                Master("Department", "QA", "Quality Assurance", "Quality management and customer assurance", primarySite.Id, new { manager = "Sari Wijaya" }),
                Master("Department", "PRD", "Production", "Manufacturing operations", primarySite.Id, new { manager = "Rina Hakim" }));
        }

        if (!await db.OperationalRecords.AnyAsync(ct))
        {
            var examples = new (string module, string title, string status, string priority, string owner, string department, string reference, string product, string lot, int due, object data)[]
            {
                ("incoming-inspection", "ADC12 ingot receipt inspection", "Accepted", "Medium", "Dewi Lestari", "IQC", "PO-450091", "ADC12", "AL260705-18", 0, new { supplier = "PT Alloy Prima", receivedQty = 12000, sampleSize = 8, rejectedQty = 0, certificate = "MTC-260704-88", result = "Chemical composition and visual accepted" }),
                ("in-process-inspection", "BH-220 machining patrol inspection", "In Progress", "High", "Agus Firmansyah", "IPQC", "WO-260705-02", "BH-220", "MC260705-B", 0, new { process = "CNC Machining", machine = "CNC-04", frequency = "2-hourly", characteristic = "Bore diameter 68.000 +0.025/0", actual = "68.014 mm" }),
                ("final-inspection", "BH-220 final release", "Under Inspection", "High", "Dewi Lestari", "FQC", "SO-78211", "BH-220", "FG260705-A", 1, new { quantity = 480, sampleSize = 32, visual = "Pass", dimensional = "Pending", packaging = "Pending" }),
                ("nonconformance", "Porosity found after machining", "Containment", "Critical", "Budi Santoso", "Quality", "IPQC-260704-31", "BH-220", "DC260704-C", 1, new { defect = "Porosity", affectedQty = 64, containment = "Stop line; isolate since last known-good X-ray", disposition = "Pending MRB" }),
                ("capa-8d", "Recurring terminal crimp-height drift", "Implementation", "Critical", "Sari Wijaya", "Engineering", "CC-2026-0018", "WH-410", "WH260702-C", 5, new { rootCause = "Applicator wear limit absent from PM", correction = "Replace applicator and sort WIP", correctiveAction = "Wear gauge and 50k-cycle PM", effectiveness = "Cpk >= 1.67 for 3 lots" }),
                ("customer-complaint", "Paint peel at bracket edge", "Analysis", "High", "Andi Pratama", "Customer Quality", "OEMG-CLAIM-441", "BH-220", "PT260630-B", 2, new { customer = "OEM Alpha Motors", complaintDate = "2026-07-01", quantity = 3, responseDue = "2026-07-08", containment = "100% adhesion check finished goods" }),
                ("supplier-quality", "Terminal plating thickness below minimum", "Supplier Response", "High", "Maya Putri", "Supplier Quality", "SCAR-2607-04", "Terminal T-88", "TR260701-9", 4, new { supplier = "PT Terminal Presisi", supplierScore = 84.1, affectedQty = 20000, responseType = "SCAR / 8D" }),
                ("apqp", "BH-220 localization programme", "Validation", "High", "Rudi Hartono", "Programme Management", "PRJ-BH220-L", "BH-220", "", 30, new { customer = "OEM Alpha Motors", sopDate = "2026-09-01", phase = 4, progress = 78, openDeliverables = 6 }),
                ("ppap", "BH-220 PPAP level 3 submission", "Internal Review", "High", "Rudi Hartono", "Quality Engineering", "PRJ-BH220-L", "BH-220", "PTR-260701", 10, new { submissionLevel = 3, elementsComplete = 16, elementsTotal = 18, runAtRate = "Passed", customerDisposition = "Not submitted" }),
                ("fmea", "BH-220 die casting PFMEA", "Action Required", "High", "Budi Santoso", "Quality Engineering", "PFMEA-DC-BH220", "BH-220", "", 14, new { type = "PFMEA", process = "Die Casting", highestActionPriority = "H", highActions = 3, mediumActions = 7, revision = "06" }),
                ("control-plan", "BH-220 pre-launch control plan", "Review", "High", "Budi Santoso", "Quality Engineering", "CP-BH220-PL", "BH-220", "", 7, new { phase = "Pre-Launch", characteristics = 42, specialCharacteristics = 6, reactionPlans = 11, revision = "03" }),
                ("msa", "CMM-01 bore diameter GRR", "Analysis", "Medium", "Nina Kurnia", "Metrology", "MSA-PLAN-26-07", "BH-220", "", 3, new { gauge = "CMM-01", study = "Variable GRR", appraisers = 3, parts = 10, trials = 3, grrPercent = 8.7, ndc = 7 }),
                ("spc", "BH-220 bore diameter capability", "Warning", "High", "Agus Firmansyah", "IPQC", "SPC-BH220-B68", "BH-220", "MC260705-B", 0, new { characteristic = "Bore diameter", lsl = 68.000, usl = 68.025, mean = 68.015, sigma = 0.0029, cp = 1.44, cpk = 1.15 }),
                ("calibration", "TG-22 annual calibration", "Due", "High", "Nina Kurnia", "Metrology", "CAL-SCH-2026", "Digital Torque Tester", "TG-22", 21, new { gauge = "TG-22", lastCalibration = "2025-08-30", nextDue = "2026-08-30", provider = "ISO 17025 Lab", location = "Assembly Line 2" }),
                ("traceability", "BH-220 production genealogy", "In Production", "High", "Production Control", "Production", "WO-260705-02", "BH-220", "DC260705-A", 0, new { materialLot = "AL260705-18", castingLot = "DC260705-A", machiningLot = "MC260705-B", paintLot = "", shippingLot = "", quantity = 480 }),
                ("change-management", "BH-220 die cooling circuit modification", "Trial", "High", "Rudi Hartono", "Engineering", "ECN-2607-009", "BH-220", "", 8, new { changeType = "Permanent 4M - Machine/Method", reason = "Reduce hot spot porosity", customerApprovalRequired = true, trialDate = "2026-07-10", affectedDocuments = 5 }),
                ("training", "Special characteristic and reaction plan qualification", "Scheduled", "Medium", "HR Training", "HR / Quality", "TRN-PLAN-2607", "Assembly Operators", "", 6, new { participants = 28, trainer = "Quality Manager", method = "Classroom + shop-floor demonstration", passingScore = 80, effectiveness = "LPA verification" }),
                ("maintenance", "CNC-04 spindle vibration alarm", "Assigned", "Critical", "Maintenance Shift A", "Maintenance", "ANDON-260705-14", "CNC-04", "", 0, new { workType = "Breakdown", equipment = "CNC-04", downtimeStart = "2026-07-05T08:42:00", symptom = "Spindle vibration high", safetyStatus = "LOTO applied" }),
                ("layered-audit", "Assembly Line 2 shift-start LPA", "Finding Open", "High", "Production Manager", "Production", "LPA-SCH-W27", "WH-410", "", 1, new { layer = 2, questions = 12, conforming = 11, findings = 1, finding = "Reaction plan not signed after Andon event" }),
                ("kaizen", "SMED stamping die change", "Verified", "Medium", "Rina Hakim", "Production", "KZN-2026-014", "Reinforcement Panel", "", 0, new { beforeMinutes = 52, afterMinutes = 29, savingPercent = 44.2, annualSaving = 186000000, replication = "Line 2 scheduled" }),
                ("ehs", "Minor coolant spill at CNC-04", "Action", "High", "EHS Officer", "EHS", "INC-260705-02", "CNC-04", "", 2, new { category = "Environmental Incident", quantity = "8 litres", containment = "Spill kit applied; drain protected", rootCause = "Return hose clamp loose", legalReporting = false })
            };
            var sequenceByModule = new Dictionary<string, int>();
            foreach (var example in examples)
            {
                var definition = OperationalModuleCatalog.Find(example.module)!;
                var sequence = sequenceByModule.GetValueOrDefault(example.module) + 1;
                sequenceByModule[example.module] = sequence;
                db.OperationalRecords.Add(new OperationalRecord
                {
                    Module = example.module, RecordNumber = $"{definition.Prefix}-2026-{sequence:0000}",
                    Title = example.title, SiteId = primarySite.Id, Status = example.status, Priority = example.priority,
                    Owner = example.owner, Department = example.department, Reference = example.reference, Product = example.product,
                    LotNumber = example.lot, OccurredAt = DateTime.UtcNow.Date.AddDays(-1), DueAt = DateTime.UtcNow.Date.AddDays(example.due),
                    DataJson = JsonSerializer.Serialize(example.data)
                });
            }
        }

        if (!await db.Documents.AnyAsync(ct))
        {
            AddDocuments(db, Level1, "L1", "Manual & Governance", "Management Representative");
            AddDocuments(db, Sops, "SOP", "Standard Operating Procedure", "Process Owner");
            AddDocuments(db, WorkInstructions, "WI", "Work Instruction", "Section Head");
            AddDocuments(db, Forms, "FRM", "Form & Record", "Document Controller");
            AddDocuments(db, QualityTools, "TOOL", "Automotive Core Tools & Excellence", "Quality Engineering");
            AddDocuments(db, Digital, "DIG", "Digital Manufacturing", "Digital Manufacturing");
        }

        if (!await db.QualityRecords.AnyAsync(ct))
        {
            db.QualityRecords.AddRange(
                Record("NCR", "NCR-2026-0001", "Porosity above limit at housing RH", "Quality", "Containment", "High", "Budi Santoso", "OEM Alpha", "Die Cast Housing RH", "DC260701-A", -4, 2,
                    new { defect = "Porosity 1.8 mm; specification max 1.0 mm", quantity = 12, containment = "Lot isolated; 100% X-ray inspection", disposition = "Rework" }),
                Record("CAPA", "CAPA-2026-0002", "Recurring terminal crimp-height drift", "Engineering", "Implementation", "Critical", "Sari Wijaya", "OEM Beta", "Engine Wire Harness", "WH260702-C", -3, 5,
                    new { rootCause = "Applicator wear limit absent from PM standard", correction = "Replace applicator and reinspect WIP", correctiveAction = "Add wear gauge and 50k-cycle PM", verification = "Cpk >= 1.67 for 3 lots" }),
                Record("Customer Complaint", "CC-2026-0003", "Paint peel at bracket edge", "Customer Quality", "8D Analysis", "High", "Andi Pratama", "OEM Gamma", "Battery Bracket", "PT260630-B", -5, 1,
                    new { complaint = "Peeling after salt spray", d3 = "Stop shipment and sort FG", d4 = "Low film build at sharp edge", d5 = "Edge radius and electrostatic recipe update" }),
                Record("Kaizen", "KZN-2026-0014", "SMED stamping die change", "Production", "Verified", "Medium", "Rina Hakim", "", "Reinforcement Panel", "", -12, null,
                    new { beforeMinutes = 52, afterMinutes = 29, savingPercent = 44.2, actions = "Externalize bolt preparation; color-coded hose manifold; parallel first-piece inspection" }));
        }

        if (!await db.Audits.AnyAsync(ct))
        {
            db.Audits.AddRange(
                Audit("LPA-2026-0710", "Layered Process Audit", "Assembly Line 2", "Production Manager", 5, "Planned", 0, "LPA"),
                Audit("PA-2026-0712", "Process Audit", "Plastic Injection", "VDA 6.3 Auditor", 7, "Planned", 0, "VDA 6.3"),
                Audit("IA-2026-0701", "System Audit", "Purchasing & Supplier Quality", "Internal Audit Team", -4, "Completed", 91.5m, "IATF 16949"),
                Audit("5S-2026-0704", "5S Audit", "Machining Cell A", "Lean Coordinator", -1, "Completed", 88m, "5S"));
        }

        if (!await db.KpiReadings.AnyAsync(ct))
        {
            db.KpiReadings.AddRange(
                Kpi("OEE", "Overall Equipment Effectiveness", "Manufacturing", 84.6m, 85m, "%", false),
                Kpi("PPM", "Customer PPM", "Quality", 320m, 250m, "ppm", true),
                Kpi("FPY", "First Pass Yield", "Quality", 98.2m, 98.5m, "%", false),
                Kpi("OTD", "On-Time Delivery", "Delivery", 96.8m, 98m, "%", false),
                Kpi("SCRAP", "Scrap Cost", "Cost", 1.35m, 1m, "% sales", true),
                Kpi("MTBF", "Mean Time Between Failure", "Maintenance", 118m, 120m, "hours", false),
                Kpi("ENERGY", "Specific Energy Consumption", "Environment", 0.84m, 0.80m, "kWh/unit", true),
                Kpi("LTI", "Lost Time Injury", "Safety", 0m, 0m, "case", true));
        }

        await db.SaveChangesAsync(ct);
    }

    private static AppUser User(string username, string password, string name, string role, string department) => new()
    {
        Username = username,
        PasswordHash = Hash(password),
        FullName = name,
        Email = $"{username}@nusakarya.local",
        Role = role,
        Department = department,
        SiteCode = "PLANT-01"
    };

    private static MasterDataItem Master(string type, string code, string name, string description, int? siteId, object metadata) => new()
    {
        Type = type, Code = code, Name = name, Description = description, SiteId = siteId,
        MetadataJson = JsonSerializer.Serialize(metadata)
    };

    public static string Hash(string value)
    {
        const int iterations = 210_000;
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(value), salt, iterations, HashAlgorithmName.SHA256, 32);
        return $"PBKDF2${iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }

    public static bool VerifyPassword(string value, string encoded)
    {
        try
        {
            var parts = encoded.Split('$');
            if (parts.Length != 4 || parts[0] != "PBKDF2" || !int.TryParse(parts[1], out var iterations)) return false;
            var salt = Convert.FromBase64String(parts[2]);
            var expected = Convert.FromBase64String(parts[3]);
            var actual = Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(value), salt, iterations, HashAlgorithmName.SHA256, expected.Length);
            return CryptographicOperations.FixedTimeEquals(actual, expected);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private static void AddDocuments(AqmsDbContext db, string[] names, string prefix, string category, string owner)
    {
        for (var i = 0; i < names.Length; i++)
        {
            var (iso, iatf, other) = Clauses(names[i], prefix);
            var code = $"{prefix}-{i + 1:000}";
            db.Documents.Add(new ControlledDocument
            {
                Code = code,
                Title = names[i],
                Level = prefix,
                Category = category,
                ProcessOwner = Owner(names[i], owner),
                Revision = "00",
                Status = i < 4 || prefix == "L1" ? "Approved" : "Draft",
                EffectiveDate = new DateTime(2026, 7, 1),
                ReviewDate = new DateTime(2027, 7, 1),
                IsoClauses = iso,
                IatfClauses = iatf,
                OtherStandards = other,
                ContentJson = Content(code, names[i], category, iso, iatf, other)
            });
        }
    }

    private static string Owner(string title, string fallback)
    {
        if (title.Contains("Supplier") || title == "Purchasing") return "Supply Chain Manager";
        if (title.Contains("Maintenance") || title.Contains("Machine") || title == "TPM") return "Maintenance Manager";
        if (title.Contains("Training") || title.Contains("Competency") || title.Contains("Skill")) return "HR Manager";
        if (title.Contains("Safety") || title.Contains("Emergency")) return "EHS Manager";
        if (title.Contains("Environmental") || title.Contains("Energy")) return "EHS Manager";
        if (title.Contains("Production") || title.Contains("OEE") || title.Contains("Change Over")) return "Production Manager";
        if (title.Contains("Audit") || title.Contains("Inspection") || title.Contains("FMEA") || title is "SPC" or "MSA" or "PPAP" or "APQP") return "Quality Manager";
        return fallback;
    }

    private static (string iso, string iatf, string other) Clauses(string title, string prefix)
    {
        if (title.Contains("Document") || title.Contains("Record")) return ("7.5", "7.5.1.1, 7.5.3.2.1", "ISO 14001 7.5; ISO 45001 7.5");
        if (title.Contains("Audit") || title.Contains("LPA")) return ("9.2", "9.2.2.1, 9.2.2.2, 9.2.2.3, 9.2.2.4", "VDA 6.3; CQI");
        if (title.Contains("Supplier") || title == "Purchasing") return ("8.4", "8.4.1.2, 8.4.2.3, 8.4.2.4, 8.4.2.4.1", "AIAG CQI-19");
        if (title.Contains("Complaint") || title.Contains("8D")) return ("9.1.2, 10.2", "9.1.2.1, 10.2.3, 10.2.4", "VDA 8D");
        if (title.Contains("Calibration") || title.Contains("Gauge") || title.Contains("MSA") || title.Contains("GRR")) return ("7.1.5", "7.1.5.1.1, 7.1.5.2.1", "AIAG MSA");
        if (title.Contains("Maintenance") || title.Contains("Breakdown") || title == "TPM") return ("7.1.3, 8.5.1", "8.5.1.5", "TPM");
        if (title.Contains("Training") || title.Contains("Competency") || title.Contains("Skill")) return ("7.2, 7.3", "7.2.1, 7.2.2", "ISO 45001 7.2");
        if (title.Contains("Change") || title.Contains("ECN") || title.Contains("Trial")) return ("8.5.6", "8.5.6.1, 8.5.6.1.1", "AIAG APQP");
        if (title.Contains("Risk") || title.Contains("FMEA")) return ("6.1, 8.1", "6.1.2.1, 6.1.2.2, 8.3.5.2", "AIAG & VDA FMEA");
        if (title is "APQP" or "PPAP" or "Control Plan" || title.Contains("Process Flow")) return ("8.3, 8.5.1", "8.3.2.1, 8.3.3.3, 8.3.5.2, 8.5.1.1", "AIAG APQP/PPAP");
        if (title.Contains("SPC") || title.Contains("Capability") || title.Contains("Control Chart")) return ("9.1.1", "9.1.1.1, 9.1.1.2", "AIAG SPC");
        if (title.Contains("Nonconforming") || title is "NCR" or "CAR" or "CAPA" || title.Contains("Corrective")) return ("8.7, 10.2", "8.7.1.1-8.7.1.7, 10.2.3", "8D; CQI");
        if (title.Contains("Traceability") || title.Contains("Identification") || title.Contains("Barcode") || title.Contains("RFID")) return ("8.5.2", "8.5.2.1", "Customer Specific Requirements");
        if (title.Contains("Emergency") || title.Contains("Safety")) return ("6.1, 8.1", "6.1.2.1, 6.1.2.3", "ISO 45001 8.2; ISO 14001 8.2");
        if (prefix == "L1") return ("4-10", "4.1-10.3", "ISO 14001; ISO 45001");
        return ("7.1, 8.1, 8.5, 9.1, 10.3", "7.1.3, 8.5.1.1, 9.1.1.1, 10.3.1", "AIAG Core Tools; Lean/TPS");
    }

    private static string Content(string code, string title, string category, string iso, string iatf, string other)
    {
        var content = new
        {
            purpose = $"Menetapkan metode terkendali untuk {title.ToLowerInvariant()} agar persyaratan pelanggan, legal, keselamatan, lingkungan, mutu, dan sasaran bisnis dipenuhi secara konsisten.",
            scope = $"Berlaku untuk seluruh site, shift, produk otomotif, personel, pemasok eksternal, dan proses yang terkait dengan {title}. Adaptasi parameter proses wajib mengikuti drawing, specification, CSR, dan hasil analisis risiko yang berlaku.",
            definitions = new[]
            {
                new { term = "Process owner", meaning = "Pimpinan yang bertanggung jawab atas efektivitas proses, sumber daya, risiko, KPI, dan tindak lanjut." },
                new { term = "Controlled copy", meaning = "Salinan yang status revisi dan distribusinya dikendalikan oleh Document Control." },
                new { term = "Special characteristic", meaning = "Karakteristik produk/proses yang memengaruhi keselamatan, regulasi, fit, function, performance, atau proses berikutnya." }
            },
            responsibilities = new[]
            {
                new { role = "Top Management", responsibility = "Menetapkan arah, menyediakan sumber daya, meninjau efektivitas, dan menghapus hambatan lintas fungsi." },
                new { role = "Process Owner", responsibility = $"Memastikan {title} diterapkan, risikonya dikendalikan, KPI dianalisis, dan bukti objektif dipelihara." },
                new { role = "Quality", responsibility = "Memverifikasi kesesuaian terhadap IATF/ISO/CSR, mengelola eskalasi, audit, dan perubahan dokumen." },
                new { role = "All personnel", responsibility = "Mengikuti dokumen yang berlaku, menjaga rekaman, menghentikan/eskalasi proses bila persyaratan tidak terpenuhi." }
            },
            procedure = new[]
            {
                new { step = 1, action = "Plan", detail = $"Identifikasi kebutuhan {title}, input pelanggan/CSR, aspek lingkungan, bahaya K3, risiko mutu, special characteristics, kapasitas, kompetensi, dan acceptance criteria.", owner = "Process Owner", evidence = "Risk register / project plan" },
                new { step = 2, action = "Prepare", detail = "Verifikasi ketersediaan dokumen terbaru, material, mesin, tooling, gauge, program, personel kompeten, approved supplier, dan contingency plan.", owner = "Section Head", evidence = "Readiness checklist" },
                new { step = 3, action = "Execute", detail = "Laksanakan aktivitas sesuai urutan standar. Rekam identitas produk, lot, waktu, mesin, operator, parameter aktual, hasil pemeriksaan, dan reaction plan.", owner = "Assigned Personnel", evidence = "Operational record" },
                new { step = 4, action = "Verify", detail = "Bandingkan hasil terhadap specification/target. Terapkan sampling plan yang disetujui dan validasi measurement system sebelum keputusan conformity.", owner = "Quality / Supervisor", evidence = "Inspection or audit result" },
                new { step = 5, action = "React", detail = "Jika abnormal: hentikan proses bila relevan, identifikasi dan tahan produk terdampak, lindungi pelanggan, eskalasi Andon, lakukan containment, NCR/8D, dan verifikasi efektivitas.", owner = "Cross-functional Team", evidence = "NCR / CAPA / 8D" },
                new { step = 6, action = "Review", detail = "Analisis KPI dan tren pada interval ditetapkan. Perbarui PFMEA, Control Plan, standardized work, lesson learned, training, serta risiko perubahan.", owner = "Process Owner", evidence = "Review minutes / revision log" }
            },
            flowchart = $"START --> Receive approved input --> Risk & readiness check --> Execute {title} --> Result conforming? --YES--> Record & release --> KPI review --> END; --NO--> Stop/contain/identify --> NCR & escalation --> Root cause/CAPA --> Verify effectiveness --> Update FMEA-Control Plan-standard work --> Release",
            inputs = new[] { "Customer drawing/specification and CSR", "Applicable legal and standard requirements", "Approved process flow, PFMEA, Control Plan and work instruction", "Competent personnel and calibrated monitoring resources", "Previous performance, audit, complaint, and lesson learned data" },
            outputs = new[] { $"Verified {title} result", "Traceable objective evidence", "Updated risk and action status", "KPI trend and escalation", "Approved change or release decision" },
            kpis = new[]
            {
                new { name = "On-time completion", formula = "Completed by due date / total due x 100%", target = ">= 95%" },
                new { name = "First-pass conformance", formula = "Accepted first pass / total checked x 100%", target = ">= 98%" },
                new { name = "Overdue corrective action", formula = "Open overdue actions / total open actions x 100%", target = "0%" }
            },
            risks = new[]
            {
                new { risk = "Obsolete or incorrect input used", control = "Point-of-use revision verification, role approval, controlled distribution", response = "Stop and assess all affected output" },
                new { risk = "Abnormal condition not escalated", control = "Reaction plan, Andon, stop-work authority, layered verification", response = "Contain from last known-good check" },
                new { risk = "Record incomplete or not traceable", control = "Mandatory fields, barcode/QR identification, audit trail, retention and backup", response = "Reconstruct evidence and open NCR where integrity is uncertain" }
            },
            relatedDocuments = new[] { "Integrated Management Manual", "Document and Record Control", "Risk & Opportunity Register", "PFMEA", "Control Plan", "Corrective Action / 8D", "Customer Specific Requirements Matrix" },
            forms = new[] { $"{code}-F01 Operational Record", $"{code}-F02 Verification Checklist", "FRM-029 8D Report", "FRM-031 CAR/CAPA" },
            records = new[]
            {
                new { record = $"{title} record", owner = "Process Owner", retention = "Active life + 1 calendar year, or customer/legal requirement if longer", disposal = "Secure deletion/shredding with authorization" },
                new { record = "Approval and revision history", owner = "Document Control", retention = "Life of document + 3 years", disposal = "Controlled archive" }
            },
            revisionHistory = new[] { new { revision = "00", date = "2026-07-01", description = "Initial implementation release", preparedBy = "AQMS Implementation Team", approvedBy = "Management Representative" } },
            clauseCrossReference = new { iso9001 = iso, iatf16949 = iatf, otherStandards = other },
            applicability = new[] { "Metal Parts", "Plastic Injection", "Rubber Parts", "Stamping", "Machining", "Assembly", "Welding", "Die Casting", "Painting", "Electronics", "Wire Harness", "Battery", "Engine Parts" },
            caseStudy = new
            {
                company = "Nusakarya Automotive Components Plant (training case)",
                product = "Die-cast and machined battery housing",
                scenario = $"During {title}, the team detected a rising porosity trend before specification failure.",
                actions = "Andon activated; material isolated from last known-good X-ray check; machine parameters restored; PFMEA occurrence and detection reviewed; Control Plan frequency temporarily increased; supplier melt certificate verified.",
                result = "No suspect product shipped; Cpk recovered from 1.18 to 1.71 over three validated lots; lesson learned deployed to the second die-casting line."
            },
            filledSample = new
            {
                documentNo = code,
                date = "2026-07-03",
                product = "Battery Housing BH-220",
                lot = "DC260703-A",
                machine = "DC-650T-02",
                preparedBy = "Budi Santoso",
                verifiedBy = "Sari Wijaya",
                result = "Accepted after containment and three-lot capability verification",
                evidence = "NCR-2026-0001 / Cpk 1.71 / X-ray report XR-260703-18"
            }
        };
        return JsonSerializer.Serialize(content);
    }

    private static QualityRecord Record(string type, string number, string title, string department, string status, string priority, string owner, string party, string product, string lot, int occurredOffset, int? dueOffset, object details) => new()
    {
        RecordType = type, RecordNumber = number, Title = title, Department = department, Status = status,
        Priority = priority, Owner = owner, CustomerOrSupplier = party, Product = product, LotNumber = lot,
        OccurredAt = DateTime.UtcNow.Date.AddDays(occurredOffset),
        DueAt = dueOffset.HasValue ? DateTime.UtcNow.Date.AddDays(dueOffset.Value) : null,
        DetailsJson = JsonSerializer.Serialize(details)
    };

    private static Audit Audit(string number, string type, string area, string auditor, int dayOffset, string status, decimal score, string standard) => new()
    {
        AuditNumber = number, AuditType = type, Area = area, Auditor = auditor,
        PlannedDate = DateTime.UtcNow.Date.AddDays(dayOffset), Status = status, Score = score, Standard = standard,
        ChecklistJson = JsonSerializer.Serialize(new[]
        {
            new { question = "Current standardized work available at point of use?", clause = "ISO 9001 7.5 / IATF 7.5.3.2.1", result = status == "Completed" ? "Conforming" : "" },
            new { question = "Special characteristics identified and controlled per Control Plan?", clause = "IATF 8.2.3.1.2 / 8.5.1.1", result = status == "Completed" ? "Conforming" : "" },
            new { question = "Reaction plan understood and evidence of escalation available?", clause = "IATF 9.1.1.1", result = status == "Completed" ? "Opportunity" : "" }
        })
    };

    private static KpiReading Kpi(string code, string name, string category, decimal actual, decimal target, string unit, bool lower) => new()
    {
        KpiCode = code, Name = name, Category = category, Actual = actual, Target = target, Unit = unit,
        LowerIsBetter = lower, Period = new DateTime(2026, 7, 1)
    };
}
