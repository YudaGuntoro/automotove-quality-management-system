export type ApiDocument = {
  id: number;
  code: string;
  title: string;
  level: string;
  category: string;
  processOwner: string;
  revision: string;
  status: string;
  effectiveDate: string;
  reviewDate?: string;
  isoClauses: string;
  iatfClauses: string;
  otherStandards: string;
  contentJson: string;
};

export type QualityRecord = {
  id: number;
  recordType: string;
  recordNumber: string;
  title: string;
  department: string;
  status: string;
  priority: string;
  owner: string;
  customerOrSupplier: string;
  product: string;
  lotNumber: string;
  occurredAt: string;
  dueAt?: string;
  detailsJson: string;
};

export type KpiReading = {
  id: number;
  kpiCode: string;
  name: string;
  category: string;
  actual: number;
  target: number;
  unit: string;
  lowerIsBetter: boolean;
};

export type Dashboard = {
  totalDocuments: number;
  approvedDocuments: number;
  openFindings: number;
  overdueActions: number;
  plannedAudits: number;
  oee: number;
  customerPpm: number;
  firstPassYield: number;
  kpis: KpiReading[];
  recentActions: QualityRecord[];
};

export type Audit = {
  id: number;
  auditNumber: string;
  auditType: string;
  area: string;
  auditor: string;
  plannedDate: string;
  status: string;
  score: number;
  standard: string;
};

export type Site = {
  id: number;
  code: string;
  name: string;
  address: string;
  timeZone: string;
  isActive: boolean;
};

export type ModuleDefinition = {
  code: string;
  name: string;
  group: string;
  prefix: string;
  description: string;
  statuses: string[];
};

export type OperationalRecord = {
  id: number;
  module: string;
  recordNumber: string;
  title: string;
  siteId: number;
  site?: Site;
  status: string;
  priority: string;
  owner: string;
  department: string;
  reference: string;
  product: string;
  lotNumber: string;
  occurredAt: string;
  dueAt?: string;
  closedAt?: string;
  version: number;
  dataJson: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
};

export type MasterDataItem = {
  id: number;
  type: string;
  code: string;
  name: string;
  description: string;
  status: string;
  siteId?: number;
  site?: Site;
  metadataJson: string;
  updatedAt: string;
};

export type AdminUser = {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  department: string;
  siteCode: string;
  isActive: boolean;
  lastLoginAt?: string;
};

export type ActivityLog = {
  id: number;
  occurredAt: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
};

export type OperationsSummary = {
  total: number;
  open: number;
  overdue: number;
  critical: number;
  byModule: { module: string; total: number; open: number }[];
  byStatus: { status: string; value: number }[];
};

export type OperationalAttachment = {
  id: number;
  operationalRecordId: number;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
};

export type RecordApproval = {
  id: number;
  operationalRecordId: number;
  stage: string;
  decision: string;
  approver: string;
  comments: string;
  decidedAt: string;
};
