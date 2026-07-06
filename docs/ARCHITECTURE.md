# Solution Architecture

```text
Browser / Shop-floor tablet
          |
   Next.js 16 + TailAdmin
          |
  ASP.NET Core 8 REST API
   |       |         |
 JWT     AQMS      Swagger
 RBAC   services    OpenAPI
          |
       EF Core
      /       \
 SQLite dev   MySQL 8.4 production
```

The document master is the system backbone. A controlled document links its owner, status, revision, effective/review dates, content, ISO/IATF clause references, forms, records, risk controls, and revision history. Operational records then provide implementation evidence against that documented system.

## Roles

- `ADMIN`: configuration, users, all records, all document approvals.
- `QUALITY_MANAGER`: document control, quality workflows, approvals, dashboards.
- `AUDITOR`: read all controlled documents and execute audit programme.
- `OPERATOR`: management cockpit and assigned shop-floor scope.

## Digital manufacturing boundary

Use ISA-95 segmentation: ERP/customer EDI at enterprise level; MES/AQMS at operations-management level; SCADA/IoT gateway at supervisory level; PLC at control level; machine/sensor/gauge at field level. Never expose PLCs directly to the public network. Use an industrial DMZ, allow-listed protocols, certificate-based device identity, synchronized time, store-and-forward buffering, and quality-status interlocks managed through validated change control.

## Data integrity

Production hardening should add SSO/MFA, append-only audit events, electronic approval signatures, attachment malware scanning, object storage, data-retention jobs, backup/restore verification, and database-at-rest encryption. These are deployment controls and cannot be safely preconfigured without the target infrastructure and identity provider.
