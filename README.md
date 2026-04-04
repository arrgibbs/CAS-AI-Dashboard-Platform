# CAS Generative Dashboard Platform

A secure AI-powered generative dashboard platform for Cyber Analytical Solutions (CAS).

## Overview

This project is the MVP for a secure SaaS platform that allows users to:

- sign in to a secure workspace
- upload CSV and XLSX files
- validate and confirm dataset schema
- describe the dashboard they want in plain language
- receive interactive KPI dashboards, charts, and summaries
- ask chart-backed questions
- generate reports
- create threshold-based alerts
- operate within RBAC, tenant isolation, and audit logging

The MVP is focused on:

- cybersecurity dashboards
- vendor risk dashboards
- compliance dashboards
- executive reporting

## Core Principles

- Security first
- Tenant-scoped everything
- Backend-enforced authorization
- Compute first, narrate second
- AI is decision support, not autonomous action
- All key actions should be auditable
- Keep the UI clean, executive-ready, and simple

## MVP Scope

### Included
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
- AI provider abstraction with one provider first

### Out of Scope
- direct API connectors
- direct database connectors
- live streaming data
- SSO/SAML
- SCIM
- autonomous AI actions
- MCP workflow orchestration
- anomaly detection
- predictive forecasting
- PowerPoint export
- advanced collaboration workflows

## Recommended Repository Structure

```text
apps/
  web/            # Next.js frontend
  api/            # Backend API/services

packages/
  ui/             # Shared UI components
  shared-types/   # Shared TypeScript types/interfaces
  ai-core/        # AI provider abstraction and prompt helpers

infra/            # Deployment and infrastructure assets
docs/             # Technical/project documentation