export type FieldConfig = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea" | "boolean";
  placeholder?: string;
};

const common = (fields: FieldConfig[]) => fields;

export const moduleFields: Record<string, FieldConfig[]> = {
  "incoming-inspection": common([
    { key: "supplier", label: "Supplier" }, { key: "receivedQty", label: "Received quantity", type: "number" },
    { key: "sampleSize", label: "Sample size", type: "number" }, { key: "rejectedQty", label: "Rejected quantity", type: "number" },
    { key: "certificate", label: "Material certificate" }, { key: "result", label: "Inspection result", type: "textarea" },
  ]),
  "in-process-inspection": common([
    { key: "process", label: "Process" }, { key: "machine", label: "Machine" }, { key: "frequency", label: "Frequency" },
    { key: "characteristic", label: "Characteristic" }, { key: "actual", label: "Actual result" }, { key: "reaction", label: "Reaction / disposition", type: "textarea" },
  ]),
  "final-inspection": common([
    { key: "quantity", label: "Lot quantity", type: "number" }, { key: "sampleSize", label: "Sample size", type: "number" },
    { key: "visual", label: "Visual result" }, { key: "dimensional", label: "Dimensional result" }, { key: "packaging", label: "Packaging result" },
  ]),
  nonconformance: common([
    { key: "defect", label: "Defect" }, { key: "affectedQty", label: "Affected quantity", type: "number" },
    { key: "containment", label: "Containment", type: "textarea" }, { key: "disposition", label: "Disposition", type: "textarea" },
  ]),
  "capa-8d": common([
    { key: "rootCause", label: "Root cause", type: "textarea" }, { key: "correction", label: "Correction", type: "textarea" },
    { key: "correctiveAction", label: "Corrective action", type: "textarea" }, { key: "effectiveness", label: "Effectiveness criteria", type: "textarea" },
  ]),
  "customer-complaint": common([
    { key: "customer", label: "Customer" }, { key: "complaintDate", label: "Complaint date", type: "date" },
    { key: "quantity", label: "Claim quantity", type: "number" }, { key: "responseDue", label: "Response due", type: "date" },
    { key: "containment", label: "Customer protection / containment", type: "textarea" },
  ]),
  "supplier-quality": common([
    { key: "supplier", label: "Supplier" }, { key: "supplierScore", label: "Supplier score", type: "number" },
    { key: "affectedQty", label: "Affected quantity", type: "number" }, { key: "responseType", label: "Response required" },
  ]),
  apqp: common([
    { key: "customer", label: "Customer" }, { key: "sopDate", label: "SOP date", type: "date" }, { key: "phase", label: "APQP phase", type: "number" },
    { key: "progress", label: "Progress (%)", type: "number" }, { key: "openDeliverables", label: "Open deliverables", type: "number" },
  ]),
  ppap: common([
    { key: "submissionLevel", label: "Submission level", type: "number" }, { key: "elementsComplete", label: "Elements complete", type: "number" },
    { key: "elementsTotal", label: "Total elements", type: "number" }, { key: "runAtRate", label: "Run@Rate" }, { key: "customerDisposition", label: "Customer disposition" },
  ]),
  fmea: common([
    { key: "type", label: "FMEA type" }, { key: "process", label: "Product / process" }, { key: "highestActionPriority", label: "Highest Action Priority" },
    { key: "highActions", label: "High actions", type: "number" }, { key: "mediumActions", label: "Medium actions", type: "number" }, { key: "revision", label: "Revision" },
  ]),
  "control-plan": common([
    { key: "phase", label: "Control Plan phase" }, { key: "characteristics", label: "Characteristics", type: "number" },
    { key: "specialCharacteristics", label: "Special characteristics", type: "number" }, { key: "reactionPlans", label: "Reaction plans", type: "number" }, { key: "revision", label: "Revision" },
  ]),
  msa: common([
    { key: "gauge", label: "Gauge" }, { key: "study", label: "Study type" }, { key: "appraisers", label: "Appraisers", type: "number" },
    { key: "parts", label: "Parts", type: "number" }, { key: "trials", label: "Trials", type: "number" }, { key: "grrPercent", label: "GRR (%)", type: "number" }, { key: "ndc", label: "ndc", type: "number" },
  ]),
  spc: common([
    { key: "characteristic", label: "Characteristic" }, { key: "lsl", label: "LSL", type: "number" }, { key: "usl", label: "USL", type: "number" },
    { key: "mean", label: "Mean", type: "number" }, { key: "sigma", label: "Sigma", type: "number" }, { key: "cp", label: "Cp", type: "number" }, { key: "cpk", label: "Cpk", type: "number" },
  ]),
  calibration: common([
    { key: "gauge", label: "Gauge" }, { key: "lastCalibration", label: "Last calibration", type: "date" },
    { key: "nextDue", label: "Next due", type: "date" }, { key: "provider", label: "Calibration provider" }, { key: "location", label: "Location" },
  ]),
  traceability: common([
    { key: "materialLot", label: "Material lot" }, { key: "castingLot", label: "Production lot" }, { key: "machiningLot", label: "Process lot" },
    { key: "paintLot", label: "Finishing lot" }, { key: "shippingLot", label: "Shipping lot" }, { key: "quantity", label: "Quantity", type: "number" },
  ]),
  "change-management": common([
    { key: "changeType", label: "Change type" }, { key: "reason", label: "Reason", type: "textarea" },
    { key: "customerApprovalRequired", label: "Customer approval required", type: "boolean" }, { key: "trialDate", label: "Trial date", type: "date" },
    { key: "affectedDocuments", label: "Affected documents", type: "number" },
  ]),
  training: common([
    { key: "participants", label: "Participants", type: "number" }, { key: "trainer", label: "Trainer" }, { key: "method", label: "Training method" },
    { key: "passingScore", label: "Passing score", type: "number" }, { key: "effectiveness", label: "Effectiveness verification" },
  ]),
  maintenance: common([
    { key: "workType", label: "Work type" }, { key: "equipment", label: "Equipment" }, { key: "downtimeStart", label: "Downtime start" },
    { key: "symptom", label: "Symptom / work required", type: "textarea" }, { key: "safetyStatus", label: "LOTO / safety status" },
  ]),
  "layered-audit": common([
    { key: "layer", label: "Audit layer", type: "number" }, { key: "questions", label: "Questions", type: "number" },
    { key: "conforming", label: "Conforming", type: "number" }, { key: "findings", label: "Findings", type: "number" }, { key: "finding", label: "Finding detail", type: "textarea" },
  ]),
  kaizen: common([
    { key: "beforeMinutes", label: "Before (minutes)", type: "number" }, { key: "afterMinutes", label: "After (minutes)", type: "number" },
    { key: "savingPercent", label: "Saving (%)", type: "number" }, { key: "annualSaving", label: "Annual saving", type: "number" }, { key: "replication", label: "Horizontal deployment" },
  ]),
  ehs: common([
    { key: "category", label: "Category" }, { key: "quantity", label: "Quantity / exposure" }, { key: "containment", label: "Immediate response", type: "textarea" },
    { key: "rootCause", label: "Root cause", type: "textarea" }, { key: "legalReporting", label: "Legal reporting required", type: "boolean" },
  ]),
};
