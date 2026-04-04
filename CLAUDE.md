# CAS Generative Dashboard Platform

## Project Overview
This repository contains the MVP build for the CAS Generative Dashboard Platform.

The platform is a secure AI-powered generative dashboard application for cybersecurity, vendor risk, compliance, and executive reporting.

Users should be able to:
- sign in to a secure workspace
- upload CSV or XLSX files
- validate and confirm dataset schema
- describe the dashboard they want in plain language
- receive interactive KPI dashboards, charts, and summaries
- ask chart-backed questions
- generate reports
- create threshold-based alerts
- operate within RBAC, tenant isolation, and audit logging

This is a production-minded MVP, not a demo toy.

---

## Product Goals
Build a secure, trustworthy, explainable dashboard platform that prioritizes:
- tenant isolation
- role-based access control
- secure file ingestion
- explainable chart-backed answers
- auditability
- model/provider flexibility
- executive-ready reporting

The MVP focus is:
- cybersecurity dashboards
- vendor risk dashboards
- compliance dashboards
- executive reporting

---

## MVP Scope
The MVP must include:
- secure sign-in
- MFA-ready auth architecture
- workspace-based tenant isolation
- RBAC
- CSV/XLSX upload
- schema detection and validation
- prompt-to-dashboard generation
- KPI cards and charts
- chart-backed Q&A
- report preview and PDF export
- threshold-based alerts
- audit logging
- prompt/action logs
- admin user and role management
- AI provider abstraction with one provider implemented first

---

## Out of Scope for MVP
Do NOT build these unless explicitly requested:
- direct API connectors
- direct database connectors
- live data streaming
- SSO/SAML
- SCIM
- autonomous AI actions
- MCP workflow orchestration
- advanced anomaly detection
- predictive forecasting
- PowerPoint export
- complex collaboration workflows
- full enterprise policy engine
- public sharing features

Keep the build focused.

---

## Core Product Principles
1. Security first
2. Tenant-scoped everything
3. Backend-enforced authorization
4. Compute first, narrate second
5. AI is decision support, not an autonomous actor
6. Every answer should be grounded in metrics/charts where applicable
7. All sensitive actions should be logged
8. Keep the UI clean, executive-ready, and simple
9. Prefer deterministic logic over open-ended generation
10. Build the smallest trustworthy MVP first

---

## Recommended Stack
Use TypeScript for the MVP.

Preferred architecture:
- Frontend: Next.js + TypeScript
- Backend: TypeScript-based API/services
- Database: PostgreSQL
- File storage: S3-compatible object storage
- AI layer: internal orchestration service with provider abstraction
- Deployment: modular monolith, not microservices

Suggested monorepo structure:
- apps/web
- apps/api
- packages/ui
- packages/shared-types
- packages/ai-core
- infra
- docs

---

## Architecture Guidance
Follow a modular monolith approach.

Major modules:
- auth
- users/workspaces
- RBAC/authorization
- datasets
- ingestion
- dashboards
- reports
- alerts
- audit
- admin
- AI orchestration
- provider abstraction

Do not tightly couple provider-specific logic to business logic.

---

## Security Requirements
The platform is security-sensitive. Treat security as a first-class requirement.

### Authentication
- secure sign-in required
- MFA-ready design required
- session handling must be secure

### Authorization
- all access checks must be enforced in backend
- never rely only on frontend route hiding
- every protected request must validate workspace membership and role

### Tenant Isolation
- all core objects must include `workspace_id`
- all DB queries must be scoped by `workspace_id`
- all file storage paths must be scoped by `workspace_id`
- never allow cross-tenant access

### Secure Uploads
Allow only:
- `.csv`
- `.xlsx`

Enforce:
- file type allowlist
- file size limits
- safe parsing
- malware scan hook or scanning interface placeholder
- dataset not marked ready until validation is complete

### Encryption / Secrets
- never hardcode secrets
- use environment variables and/or secrets manager
- never expose provider API keys to frontend
- assume encryption in transit and at rest

### API Security
- validate inputs
- enforce auth on protected routes
- enforce RBAC on protected routes
- restrict error leakage
- prefer typed request/response contracts

---

## AI Governance Requirements
AI usage must be governed.

### AI is allowed for:
- dashboard narrative summaries
- chart labels/titles
- answer explanations
- report summaries

### AI is NOT allowed for:
- autonomous external actions
- modifying source data
- changing permissions
- approving compliance status
- sending external emails or tickets automatically
- uncontrolled open-ended agent behavior

### Model Use Rules
- use an internal provider abstraction layer
- implement one provider first
- provider/model used should be logged
- minimize data sent to providers
- prefer aggregated or computed values over raw row-level data when possible

---

## Dashboard Generation Rules
The dashboard engine must be rules-first and AI-assisted second.

Required flow:
1. User uploads and validates dataset
2. System detects schema and field types
3. System identifies dimensions, measures, and date fields
4. System classifies request domain:
   - cybersecurity
   - vendor risk
   - compliance
   - executive reporting
5. System maps request to approved KPI/chart patterns
6. System creates a structured dashboard spec
7. AI may assist with summary wording, labels, and narrative
8. Dashboard is rendered from structured spec

Do not allow the LLM to freely invent arbitrary KPI logic or unsupported charts.

---

## Q&A Rules
Q&A must be chart-backed and grounded.

Required flow:
1. User asks question in context of a saved dashboard
2. Backend retrieves dashboard and allowed dataset scope
3. Query/calculation layer computes actual values
4. AI explains the computed result
5. Response includes:
   - answer text
   - supporting chart reference
   - supporting metric reference
   - assumption/inference note if needed

Do not produce unsupported answers.

---

## Reporting Rules
Reports must be generated from saved dashboards and approved workspace data.

Include:
- report title
- executive summary
- KPI section
- chart section
- PDF export support
- saved report metadata
- audit logging for export actions

---

## Alerts Rules
Only build threshold-based alerts for MVP.

Alerts should:
- be tied to a dashboard KPI
- store owner, operator, threshold, and schedule
- be evaluated by a scheduled process
- create in-app alert records
- be fully logged in audit records

Do not build anomaly detection or autonomous alert workflows in MVP.

---

## Audit Logging Requirements
Audit logging is mandatory.

At minimum log:
- login success/failure
- MFA events
- file upload
- dataset validation confirmation
- dashboard generation
- prompt submission
- report generation/export
- alert create/update/delete/trigger
- user invite/remove
- role changes
- admin setting changes
- provider/model usage for AI actions

Each audit event should include:
- event_type
- timestamp
- actor_user_id
- workspace_id
- target_object_type
- target_object_id
- success/failure
- metadata

Audit logging should be implemented as a reusable service.

---

## Prompt / Action Logging
Track AI-related actions separately where useful.

Log:
- user
- workspace
- object context
- model/provider used
- action type
- timestamps
- safe metadata

Do not unnecessarily store raw sensitive data in logs.

---

## RBAC Roles
Implement these roles:

### Workspace Admin
Can:
- manage users
- assign roles
- upload and validate datasets
- generate dashboards
- generate reports
- create/manage alerts
- view audit logs
- manage workspace settings

### Analyst
Can:
- upload and validate datasets
- generate dashboards
- ask chart-backed questions
- generate reports
- create/manage alerts

### Executive Viewer
Can:
- view dashboards
- view reports
- optionally ask limited chart-backed questions if enabled

### CAS Super Admin
Optional internal role.
If implemented, support access must be restricted and auditable.

---

## UI/UX Guidance
The UI should feel:
- clean
- professional
- calm
- executive-ready
- trustworthy

Avoid:
- clutter
- unnecessary animations
- chatbot-first design
- consumer app styling
- overloaded dashboards

Always show trust cues where relevant:
- workspace name
- dataset source
- timestamps
- generation status
- audit-tracked action cues
- chart/metric references for answers

---

## Code Quality Standards
- use TypeScript
- create clear interfaces/types for all major domain objects
- keep module boundaries clean
- avoid spreading business logic across UI components
- prefer reusable services
- validate inputs
- handle errors clearly
- keep code readable and maintainable
- do not add unnecessary abstraction for features outside MVP

Use production-minded naming and file organization.

---

## Expected Core Models
Create and maintain types/models for:
- User
- Workspace
- Membership
- Role
- Dataset
- DatasetVersion
- DatasetValidationResult
- Dashboard
- DashboardVersion
- DashboardSpec
- Report
- Alert
- AuditEvent
- AIActionLog
- WorkspaceSettings / PolicySettings

---

## Build Order
Preferred implementation order:
1. project scaffolding
2. auth + workspace + RBAC
3. dataset upload + parsing + validation
4. dashboard spec + prompt-to-dashboard generation
5. AI provider abstraction
6. chart-backed Q&A
7. reports
8. alerts
9. audit log UI and instrumentation
10. admin controls
11. deployment hardening

Follow this order unless explicitly redirected.

---

## Definition of Done for Features
A feature is not done unless:
- it is implemented cleanly
- access control is enforced
- workspace scoping is respected
- core actions are logged when applicable
- TypeScript types are updated
- basic developer documentation is updated if needed

---

## How to Respond While Working
When making changes:
- explain what files/modules you will add or modify
- keep changes scoped
- avoid unnecessary rewrites
- call out security-sensitive assumptions
- note deferred improvements separately
- prefer incremental changes over giant uncontrolled rewrites

If requirements are ambiguous, choose the smallest secure implementation that fits the MVP.