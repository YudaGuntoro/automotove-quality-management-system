# Nusakarya Automotive AQMS

Implementation-ready web foundation for an integrated automotive management system covering IATF 16949:2016, ISO 9001:2015, ISO 14001:2015, ISO 45001:2018, AIAG Core Tools, VDA, CQI, Lean/TPS, TPM, 5S, Kaizen, Six Sigma, and digital manufacturing.

## Included

- 162 controlled document templates across Level 1–4, quality tools, and digital manufacturing.
- Every template includes purpose, scope, definitions, responsibilities, procedure, flow, inputs, outputs, KPI, risk, related documents/forms/records, revision history, clause mapping, filled sample, and an automotive case.
- JWT authentication and role-based access, audit-ready revision trail, editable structured content, Word-compatible download, and PDF printing.
- Quality records for inspection, NCR, CAR, CAPA, complaint, 8D, supplier, maintenance, training, and Kaizen.
- Audit programme for system, process, product, LPA, VDA 6.3, CQI, safety, and 5S audits.
- KPI management cockpit and core tools/digital manufacturing implementation catalogues.
- SQLite zero-configuration development database and MySQL 8.4 production deployment.

> Certification is granted by an accredited certification body after evidence of effective implementation. The software and templates support readiness; they do not by themselves guarantee certification.

## Run locally

Prerequisites: .NET 8 SDK, Node.js 22, npm.

```powershell
dotnet run --project .\AqmsApp\Nusakarya.AQMS.API
```

In a second terminal:

```powershell
cd .\Frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. API Swagger is at `http://localhost:5273/swagger`.

Development users:

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `Admin@123` |
| Quality manager | `quality.manager` | `Quality@123` |
| Auditor | `auditor` | `Auditor@123` |
| Operator | `operator` | `Operator@123` |

Change all seeded passwords and JWT keys before production use.

## Run with Docker

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Change all `.env` secrets first for any shared or production environment.

## Structure

```text
AqmsApp/
  Nusakarya.AQMS.Domain/          Entities and business concepts
  Nusakarya.AQMS.Application/     Contracts and use-case interfaces
  Nusakarya.AQMS.Infrastructure/  EF Core, database, seed, services
  Nusakarya.AQMS.API/             ASP.NET Core controllers, JWT, Swagger
  Nusakarya.AQMS.Tests/           Automated tests
Frontend/
  src/aqms/                       AQMS TailAdmin feature components
  src/app/                        Next.js App Router
docs/                             Architecture and implementation guidance
```

## Production readiness checklist

1. Replace sample company/site/product values and approve documents through the actual management team.
2. Load customer-specific requirements, applicable legal register, environmental aspects, OH&S hazards, process-specific CQI, and retention requirements.
3. Configure SSO or rotate seeded credentials; move secrets to a secure secret store.
4. Configure TLS, reverse proxy, database backups, restore tests, monitoring, immutable audit-log retention, and disaster recovery.
5. Complete MSA/capability evidence, internal system/process/product audits, management review, contingency tests, and corrective-action effectiveness before Stage 1/Stage 2 certification audit.
