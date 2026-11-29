# NEWMARKET ONE — AWS & Cloudflare Backend Integration Guide

This document outlines the architecture and deployment steps for hosting **NEWMARKET ONE** (Mall at Newmarket, Alberton Enterprise Retail OS) across **AWS (Amazon Web Services)** and **Cloudflare**.

---

## 1. Architecture Overview

```
                        ┌───────────────────────────────┐
                        │    Cloudflare Edge Network    │
                        │   (CDN, SSL, WAF, Workers)    │
                        └──────────────┬────────────────┘
                                       │
                                       ▼
                        ┌───────────────────────────────┐
                        │      AWS App Runner / ECS     │
                        │    (Next.js 15 Standalone)    │
                        └──────┬─────────────────┬──────┘
                               │                 │
                               ▼                 ▼
                ┌────────────────────────┐  ┌────────────────────────┐
                │   Amazon RDS (Aurora   │  │   Amazon S3 Bucket     │
                │      PostgreSQL)       │  │ (Tenant Documents &    │
                │                        │  │    Fault Photos)       │
                └────────────────────────┘  └────────────────────────┘
```

---

## 2. Cloudflare Configuration (`wrangler.toml`)
- **Edge Routing**: Cloudflare handles DNS, SSL termination, DDoS protection, and caching.
- **Workers / Pages**: Deployed via `wrangler publish` or Cloudflare Pages git integration.
- **WAF Rules**: Enforce rate limiting on login endpoints and tenant turnover file submissions.

---

## 3. AWS Container Deployment (`Dockerfile`)
- Uses a multi-stage Bun + Next.js standalone build.
- **Target Services**:
  - **AWS App Runner**: Fully managed service hosting the Docker container with automatic scaling.
  - **AWS ECS / Fargate**: Enterprise container orchestration behind an Application Load Balancer (ALB).
  - **Amazon S3**: Secure object storage for tenant compliance documents, lease PDFs, and maintenance photo attachments.
  - **Amazon RDS (PostgreSQL)**: Enterprise relational database storage for tenants, leases, and reporting audits.

---

## 4. Environment Variables (`.env.example`)
Ensure the following variables are configured in AWS Secrets Manager or Cloudflare environment secrets:
- `AWS_REGION`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_S3_BUCKET`
- `DATABASE_URL` (PostgreSQL / RDS)
- `CLOUDFLARE_ZONE_ID`
- `CLOUDFLARE_API_TOKEN`
- `GEMINI_API_KEY`
