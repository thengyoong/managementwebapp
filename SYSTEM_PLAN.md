# Multi-Nation Chained Restaurant & Bar Management System
## Master Architecture, Design & Project Plan
### Version 1.0 — Date: 20 June 2026

---

> **Status:** All 8 open questions answered by Jack (Tech Lead) on 20 June 2026. Plan updated accordingly.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Organizational Hierarchy Model](#3-organizational-hierarchy-model)
4. [Architecture Design](#4-architecture-design)
5. [Domain Breakdown](#5-domain-breakdown)
6. [Module Plan — All 28 Modules](#6-module-plan--all-28-modules)
7. [Technology Stack](#7-technology-stack)
8. [Database Schema](#8-database-schema)
9. [API Contract Design](#9-api-contract-design)
10. [Event-Driven Integration](#10-event-driven-integration)
11. [Infrastructure & Deployment](#11-infrastructure--deployment)
12. [Security Architecture](#12-security-architecture)
13. [Multi-Nation Compliance](#13-multi-nation-compliance)
14. [Sprint Schedule](#14-sprint-schedule)
15. [Cost Breakdown](#15-cost-breakdown)
16. [Risk Register](#16-risk-register)
17. [Key Decisions Register](#17-key-decisions-register)
18. [Open Questions](#18-open-questions)
19. [Non-Functional Requirements](#19-non-functional-requirements)
20. [Recommended Next Steps](#20-recommended-next-steps)

---

## 0. Confirmed Project Context

All open questions answered on 20 June 2026 by **Jack** (Tech Lead). Impacts documented below.

| # | Question | Answer | Key Impact |
|---|---|---|---|
| Q1 | Franchise or company-owned? | **Both coexist** | M20 (Franchise Management) IN SCOPE — royalty engine, franchisee portal, territory management |
| Q2 | Which nations in pilot? | **Malaysia (MY) only** | Single-region AWS, EPF/SOCSO/PCB payroll only, SST tax, MyInvois e-invoicing |
| Q3 | Existing systems? | **SIS POS + Excel (HR/Sales/Accounting) + WhatsApp (ordering)** | Data migration workstream required — M29 added |
| Q4 | Tech Lead? | **Jack** | Build starts immediately under Jack's direction |
| Q5 | Central commissary? | **Yes — sauce, marination, cutting, seal & vacuum, freezing. Outlets do final step only.** | Two-tier BOM required. Commissary production module significantly expands M8. |
| Q6 | Own delivery fleet? | **Yes — own fleet planned** | M24 expanded: driver app, GPS tracking, route optimization, proof of delivery |
| Q7 | Base currency? | **MYR** | All consolidation and reporting in Malaysian Ringgit |
| Q8 | DPO appointed? | **No** | ⚠️ URGENT — Must appoint DPO before CRM/HR modules go live. PDPA Malaysia legal requirement. |

### Impact Summary on Architecture

**Q1 — Franchise + Company-Owned Coexist**
- Outlet type field added: `outlet_type ENUM('company_owned', 'franchised')`
- Franchisee entity: separate legal entity, limited data access (own outlets only), cannot see group P&L
- Royalty engine: auto-calculates % of gross revenue monthly, generates royalty invoice to franchisee
- Brand standards: audit checklist, mystery shopper scoring, corrective action tracking
- Franchisee portal: separate web login, read-only access to own outlet data only
- Territory management: geo-boundaries per franchise agreement, new outlet conflict check

**Q3 — Existing Systems (Migration)**
- **SIS POS**: Export all historical sales, menu items, pricing, void records before decommissioning. Map SIS SKUs to new system SKUs.
- **Excel HR**: Extract employee master data, salary history, leave balances, employment dates. Validate before import.
- **Excel Accounting**: Extract chart of accounts, opening balances per account. Finance team must sign off on opening trial balance.
- **WhatsApp ordering**: Identify all active suppliers. Onboard to vendor portal in M9. Train outlet managers on PO workflow.
- **M29: Data Migration** added as dedicated module — runs parallel to M0.

**Q5 — Central Commissary Model**
This fundamentally changes the supply chain architecture. The system has two distinct procurement and production tiers:

```
TIER 1: CENTRAL COMMISSARY
  Raw Supplier → [Purchase Order] → Commissary Receiving
                                  → Production (sauce/marination/cutting)
                                  → Packaging (seal & vacuum)
                                  → Cold Storage (chilled/frozen)
                                  → Distribution Order to Outlets

TIER 2: OUTLET
  Commissary → [Transfer Order / GRN] → Outlet Cold Storage
                                       → Final Prep (reheat/plate/last cook step)
                                       → Serve to Customer
  +
  Local Suppliers → [Purchase Order] → Outlet (beverages, fresh garnishes, local items)
```

**Two-tier BOM:**
- Level 1 recipe: Raw ingredients → Commissary product (e.g., 5kg chicken + marinade → 20 portions marinated chicken packs)
- Level 2 recipe: Commissary products → Menu item (e.g., 1 marinated chicken pack + sauce sachet → Grilled Chicken dish)

**Q6 — Own Delivery Fleet**
M24 expanded from "online ordering only" to full fleet management:
- Driver app (React Native — same codebase as staff app)
- Vehicle registry and maintenance
- Order-to-driver assignment (manual or auto by zone)
- Real-time GPS tracking (driver broadcasts location every 10s)
- Delivery status: assigned → picked_up → en_route → delivered | failed
- Proof of delivery (photo capture in driver app)
- Customer SMS/WhatsApp notification on dispatch and delivery
- Driver performance dashboard (deliveries/day, on-time %, customer rating)

---

## 1. Executive Summary

| Item | Decision |
|---|---|
| **System Type** | Purpose-built Vertical ERP for multi-nation F&B chains |
| **Architecture** | Domain-Driven Microservices + Event-Driven (Kafka) |
| **Deployment** | Multi-region AWS (Kubernetes), nation-scoped for data sovereignty |
| **Total Modules** | 28 modules across 8 core domains |
| **Pilot Scope** | 1–2 nations, <50 outlets |
| **Build Duration** | 18 months (hybrid team) |
| **Recommended Cost** | MYR 1.5M – 2.7M (in-house or hybrid) |
| **Team Size** | 6 (hybrid + AI) to 13 (full in-house) |
| **Go-Live Strategy** | Phase delivery — first outlet live at Month 6 |

### Why Build Custom (Not SAP / Oracle / NetSuite)

| Factor | Generic ERP | Custom Build |
|---|---|---|
| POS capability | Not included — separate system required | Native, offline-capable |
| ASEAN compliance (SST/GST/EPF/SOCSO) | Needs expensive local consultants | Built-in from day one |
| Halal / HACCP | Not available | Native |
| Loyalty / CRM | Separate system required | Native |
| Customization cost | MYR 500–800/hr SAP consultant | You own the code |
| Annual license | MYR 200–500K/year | Infrastructure only |
| Data ownership | Vendor cloud | You own everything |
| Competitive edge | Same as competitors | Proprietary advantage |

> **Bottom line:** No off-the-shelf ERP covers the full stack for a multi-nation ASEAN F&B chain. SAP/Oracle require MYR 3–5M in customization before they match what we are building.

---

## 2. System Overview

This system is a **purpose-built vertical ERP** covering every operational and administrative function of a multi-nation chained restaurant and bar group. It replaces the need for multiple disconnected tools (separate POS, separate HR, separate accounting, separate inventory) with a single integrated platform where every domain shares the same tenancy model, the same event bus, and the same master data.

### Eight Core Business Domains

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         API GATEWAY / BFF LAYER                         │
│              (Nation-aware routing, Auth, Rate Limiting)                 │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                   │                    │
   ┌──────▼──────┐    ┌───────▼──────┐    ┌───────▼──────┐
   │  Web App    │    │  Mobile App  │    │  Kiosk / POS │
   │ (React/Next)│    │(React Native)│    │  (Electron)  │
   └─────────────┘    └──────────────┘    └──────────────┘

┌──────────────────────────── CORE DOMAINS ───────────────────────────────┐
│                                                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │  OPERATIONS │  │     HR      │  │   FINANCE   │  │SUPPLY CHAIN │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │    SALES    │  │  MARKETING  │  │    ADMIN    │  │   IDENTITY  │   │
│  │  & Revenue  │  │    & CRM    │  │  & Config   │  │   & Access  │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                                          │
└──────────────────────── EVENT BUS (Kafka) ──────────────────────────────┘

┌──────────────────────── DATA & INTELLIGENCE LAYER ─────────────────────┐
│   ClickHouse (Pilot) / Snowflake (Scale)  │  BI (Metabase/Power BI)   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Organizational Hierarchy Model

Every record in every domain carries a tenant path scoped to this hierarchy:

```
HQ (Global)
└── Nation (MY / SG / TH / US / UK ...)
    └── Brand (RestaurantA / BarB / CafeC ...)
        └── Region (North / South / CBD ...)
            └── Outlet (Store #001, #002 ...)
                └── Station (POS Terminal / Kitchen / Bar Counter)
```

**Tenant path example:** `MY/BrandA/North/Outlet001`

This enables:
- Consolidated reporting at any level (outlet → region → brand → nation → global)
- Permission scoping at any level
- Data residency routing by nation
- Configuration inheritance (nation config → brand config → outlet config)

---

## 4. Architecture Design

### 4.1 Architectural Principles

| Principle | Decision | Rationale |
|---|---|---|
| Style | Domain-Driven Microservices | Each domain owns its data and logic independently |
| Communication | Event-Driven + REST/gRPC hybrid | Async for cross-domain, sync for real-time ops |
| Deployment | Multi-region cloud-native | Data residency compliance per nation |
| Tenancy | Hierarchical multi-tenant | Nation → Brand → Region → Outlet scoping |
| Consistency | Eventual (cross-domain) + Strong (financial/payment) | CAP theorem applied per domain |
| POS | Offline-first | Restaurants keep trading during internet outage |
| Finance | Event-sourced | Immutable audit trail, SOX-ready |

### 4.2 POS Offline Resilience Architecture

Critical — network outages cannot stop trading.

```
POS Terminal (Electron)
├── Local SQLite DB           ← Full menu, pricing, active orders cached locally
├── Service Worker Cache      ← Static assets cached offline
├── Sync Queue                ← All transactions queued locally when offline
├── Conflict Resolution       ← Last-write-wins + server-side reconciliation on reconnect
└── Heartbeat Monitor         ← Detects connectivity, switches mode automatically

Offline → queue transactions locally with idempotency keys
Online  → batch sync to server (safe to retry — idempotent)
Conflict → server resolves, sends diff back to terminal
Resilience target: full operation for up to 72 hours without connectivity
```

### 4.3 Finance Event Sourcing Architecture

```
Every financial action produces an immutable event:

  order.completed → financial_event (SALE_POSTED)
                         ↓
                   journal_entry (DR Cash / CR Revenue / CR Tax)
                         ↓
                   P&L report (projected view from events)

Benefits:
  - Full audit trail (who posted what, when, from which terminal)
  - Temporal queries (reconstruct financials at any point in time)
  - Event replay (rebuild derived tables if schema changes)
  - SOX-ready by design
```

### 4.4 Data Residency Architecture

```
┌─────────────────── DATA RESIDENCY MODEL ────────────────────┐
│                                                              │
│   Nation: MY (Malaysia)       Nation: SG (Singapore)        │
│   ┌──────────────────┐        ┌──────────────────┐          │
│   │  RDS PostgreSQL  │        │  RDS PostgreSQL  │          │
│   │  ap-southeast-1  │        │  ap-southeast-1  │          │
│   │  (MY data only)  │        │  (SG data only)  │          │
│   └────────┬─────────┘        └────────┬─────────┘          │
│            │                           │                     │
│            └──────────┬────────────────┘                     │
│                       │ (anonymized/aggregated only)         │
│              ┌────────▼────────┐                             │
│              │   ClickHouse /  │                             │
│              │   Snowflake     │                             │
│              │  Global DWH     │                             │
│              └─────────────────┘                             │
└──────────────────────────────────────────────────────────────┘

Rules:
- PII (customer, employee) never leaves the nation it was created in
- Financial data in DWH uses aggregate rows only, not individual records
- Each nation's services deployed in that nation's cloud region
- Cross-nation reports pull from DWH (no PII)
```

---

## 5. Domain Breakdown

### 5.1 Identity & Access Management (IAM)
**Foundation — built first, blocks everything else.**

| Capability | Detail |
|---|---|
| Auth | OAuth 2.0 / OIDC via Keycloak |
| Roles | RBAC with hierarchy-aware permissions |
| Role levels | HQ Admin, Nation Finance, Brand Manager, Region Manager, Outlet Manager, Supervisor, Cashier, Kitchen Staff |
| SSO | Single sign-on across all modules |
| MFA | Mandatory for Finance and Admin roles |
| JWT | Short-lived access tokens (15 min) + refresh token rotation |
| Audit | Every action logged: actor, timestamp, tenant path, before/after diff |

### 5.2 Operations Domain

```
Operations Service
├── POS Engine            ← Order taking, split bills, modifiers, voids, course firing
├── Table Management      ← Floor plans, real-time occupancy, table merge/transfer
├── Menu Management       ← Item catalog, pricing tiers, nation-specific menus, modifiers, availability windows
├── Kitchen Display (KDS) ← Real-time order push (WebSocket), prep timers, station routing
├── Order Management      ← Full lifecycle: placed → in-prep → served → closed | voided
├── Reservations          ← Online + walk-in, covers tracking, no-show tracking, waitlist
├── Bar Tab Management    ← Open tab, running total, close-out at end of night
└── Shift Operations      ← Cash float, opening/closing procedures, Z-report generation
```

### 5.3 HR Domain

```
HR Service
├── Employee Registry     ← Profiles, IC/passport, work permits, employment type, salary
├── Departments & Positions ← Org hierarchy, grade bands, salary ranges
├── Scheduling Engine     ← Roster builder, shift templates, conflict detection, publish + notify
├── Time & Attendance     ← Clock-in/out (PIN/biometric/QR), late/OT auto-calculation
├── Leave Management      ← PH calendar per nation, quota tracking, approval workflow
├── Payroll Engine        ← Multi-currency, statutory deductions per nation
│                            MY: EPF (11%/13%), SOCSO, EIS, PCB
│                            SG: CPF (20%/17%), SDL, FWL
├── Recruitment           ← Job postings, applicant tracking, interview scheduling
├── Onboarding Workflow   ← Document collection, training checklist, system access, uniform
├── Training & Certification ← Food handler cert, liquor license, WSET, first aid — expiry alerts
├── Performance           ← KPIs, appraisal cycles, disciplinary & grievance records
└── Organizational Chart  ← Live org chart per brand/nation, headcount per department
```

### 5.4 Finance Domain

```
Finance Service
├── General Ledger        ← Double-entry, multi-currency, chart of accounts per brand
├── Accounts Payable      ← Supplier invoices, 3-way matching (PO/GRN/Invoice), payment workflow
├── Accounts Receivable   ← Corporate billing, event/catering invoices, aging report
├── Tax Engine            ← Pluggable rules: GST/VAT/SST/Service Tax per nation
│                            MY: SST 6% + Service Charge 10%
│                            SG: GST 9%
│                            e-Invoicing: MyInvois (MY), Peppol (SG/EU)
├── Cash Management       ← Daily cash reconciliation, bank deposits, petty cash, Z-report
├── Budget & Forecasting  ← Nation/Brand/Outlet level budgets vs actuals
├── Fixed Assets          ← Asset register, depreciation schedules, NBV tracking
├── Corporate Treasury    ← Bank account registry, cash pooling, intercompany transactions
│                            FX exposure, profit repatriation, working capital dashboard
├── Consolidation         ← FX translation, intercompany elimination, group P&L
└── Audit Trail           ← Immutable financial event log (SOX-ready)
```

### 5.5 Supply Chain Domain

**Architecture note (confirmed Q5):** Two-tier supply chain. Central Commissary is a full production facility — not just a warehouse. Outlets receive finished/semi-finished packs and do final-step preparation only.

```
Supply Chain Service — TIER 1: CENTRAL COMMISSARY
├── Raw Material Procurement  ← PO to external suppliers for raw ingredients (meat, produce, spices)
├── Commissary Receiving      ← GRN from raw material suppliers, batch/lot tracking, QC
├── Production Planning       ← Weekly production schedule, batch size calculation vs outlet demand forecast
├── Production Orders         ← BOM-driven production jobs: raw ingredients → commissary products
│                                e.g. "Produce 200 packs marinated chicken, Batch #2026-001"
├── Production BOM (Level 1)  ← Raw ingredient → commissary product recipes with yield %
│                                e.g. 5kg raw chicken + 200g marinade → 18 portions (10% trim loss)
├── Batch & Lot Tracking      ← Full traceability: raw material batch → commissary batch → outlet delivery
├── Packaging & Labelling     ← Seal & vacuum, print label (product, batch, production date, expiry, weight)
├── Cold Storage Management   ← Chilled zones (2–8°C) and frozen zones (-18°C), temperature monitoring
├── Quality Control           ← Pre-production, in-process, and pre-dispatch QC checkpoints
├── Distribution Orders       ← Plan outlet delivery quantities, generate picking lists
├── Cold Chain Logistics      ← Vehicle temperature logging during transport to outlets, delivery schedule
└── Commissary Waste          ← Production waste/trim recording, yield variance analysis

Supply Chain Service — TIER 2: OUTLET
├── Outlet GRN (from Commissary) ← Receive commissary packs, verify quantity/condition, temp check on arrival
├── Outlet GRN (from Local Suppliers) ← Beverages, fresh garnishes, local-only items via PO
├── Outlet Inventory          ← Track commissary packs + local items, FIFO/FEFO, par levels
├── Outlet Recipe (Level 2)   ← Commissary product → menu item recipes with prep steps
│                                e.g. 1 marinated chicken pack + 1 sauce sachet → Grilled Chicken
├── Auto Inventory Deduction  ← Level 2 recipe auto-deducts from outlet inventory on each sale
├── Physical Stock Count      ← Outlet counts, theoretical vs actual variance, discrepancy alerts
├── Waste Recording           ← Outlet-level waste (dropped, overcooked, expired) separate from commissary waste
├── Vendor Management         ← Local supplier registry (beverages, produce) per outlet
└── 3-Way Matching            ← PO + GRN + Invoice for local suppliers
```

### 5.6 Sales Domain

```
Sales Service
├── Revenue Analytics     ← Real-time revenue dashboard (hourly/daily/weekly/MTD/YTD)
├── Sales Reporting       ← By outlet/brand/nation/category/item/daypart
├── Promotions Engine     ← Happy hour, combo deals, item discount, % off, fixed off, bundle pricing
├── Target Management     ← Sales targets vs actuals, trend alerts, gap analysis
├── Void & Refund Analytics ← Loss tracking, staff-level void patterns, theft detection
└── Sales Forecasting     ← ML-driven prediction (weather, events, historical patterns)
```

### 5.7 Marketing & CRM Domain

> ⚠️ **DPO Required (Q8):** Jack confirmed no DPO is appointed. A Data Protection Officer must be appointed under PDPA Malaysia before this module processes any customer PII. Add DPO appointment as a pre-condition for M11 go-live.

```
Marketing & CRM Service
├── Customer Data Platform ← Unified customer profiles (CDP), identity resolution by phone/email
├── Loyalty Program        ← Points engine, earn on payment, redeem at POS, tier management
│                             Tiers: Silver / Gold / Platinum with point multipliers
│                             Birthday rewards, points expiry engine
├── Campaign Management    ← Email/SMS/Push/WhatsApp, segmentation, A/B testing, scheduling
├── Promotions Catalog     ← Vouchers, QR codes, cashback, referral programs, gift cards
├── Online Ordering        ← Own web/app ordering (avoid 30% delivery commission)
├── Delivery Fleet CX      ← Customer order tracking page, SMS/WhatsApp ETA notifications
├── Feedback & Reviews     ← Post-meal QR survey, sentiment analysis, complaint routing
├── Customer Journey       ← Visit history, spend patterns, churn prediction
├── Event & Catering       ← Corporate bookings, deposit collection, BOM planning, invoicing
└── PDPA Compliance        ← Consent management, right-to-erasure endpoint, data export, DPO register
```

### 5.8 Administration Domain

```
Admin Service
├── Outlet Configuration   ← Operating hours, tax config, payment methods, seating capacity
├── Brand Management       ← Brand settings, logo, menu assignment, config inheritance
├── Nation Configuration   ← Currency, locale, timezone, regulatory settings
├── Compliance Registry    ← Halal cert, liquor license, food safety license — expiry tracking
├── Legal Entity Registry  ← Company registration per nation, directors, regulatory filings calendar
├── Lease & Property       ← Outlet lease agreements, rent schedules, utility management, fit-out amortization
├── Asset & Maintenance    ← Fixed asset register, PM schedules, breakdown management, warranty tracking
├── Food Safety (HACCP)    ← Daily checklists, temperature logs, allergen register, supplier audits, pest control
├── Incident Management    ← Theft, fire, food poisoning, equipment failure — log, respond, resolve
├── IT Asset & Helpdesk    ← Device registry, helpdesk ticketing, remote device management
├── Franchise Management   ← Franchisee registry, royalty engine, brand standards compliance (if applicable)
├── Document Management    ← SOPs, contracts, vendor agreements (S3 backed)
├── Announcements          ← HQ → Nation → Outlet broadcast, targeting by scope
└── System Health          ← Service status, alert routing, SLA monitoring
```

---

## 6. Module Plan — All 28 Modules

### Dependency Map

```
M0: FOUNDATION ─────────────────────────────────────────────────────────▶
     └─▶ M1: OPERATIONS CORE ──▶ M2: POS TERMINAL
     │                       └──▶ M2a: MOBILE APP
     └─▶ M3: FINANCE CORE    ──▶ M4: FINANCE ADVANCED
     └─▶ M5: HR CORE         ──▶ M6: HR WORKFORCE ──▶ M7: PAYROLL ENGINE
     └─▶ M8: INVENTORY       ──▶ M9: PROCUREMENT
     └─▶ M10: SALES & BI
     └─▶ M11: CRM            ──▶ M12: MARKETING
     └─▶ M13: ADMIN
     └─▶ M14: INFRASTRUCTURE (parallel throughout)
           All above ──▶ M15: INTEGRATIONS ──▶ M16: QA & HARDENING

Additional modules (slotted in parallel with primary modules):
  M17: Legal & Compliance      → parallel with M1
  M18: Asset & Maintenance     → parallel with M5
  M19: Lease & Property        → parallel with M6
  M20: Franchise Management    → parallel with M7 (if applicable)
  M21: Food Safety (HACCP)     → parallel with M1
  M22: Corporate Treasury      → parallel with M4
  M23: Incident & Risk         → parallel with M6
  M24: Online Ordering & Kiosk → parallel with M11
  M25: IT Asset & Helpdesk     → parallel with M9
  M26: Recruitment & Onboarding→ parallel with M5
  M27: Training & Certification→ parallel with M6
  M28: Advanced BI & KPI Engine→ parallel with M12
```

### Module Detail Table

| # | Module | Weeks | Phase | Key Deliverables | Risk |
|---|---|---|---|---|---|
| M0 | Foundation & IAM | 1–4 | 1 | Monorepo, Docker Compose, PostgreSQL + Redis + Kafka, Auth service, RBAC, tenant hierarchy, audit log | Low |
| M1 | Operations Core | 5–8 | 1 | Menu mgmt, table mgmt, order lifecycle, KDS WebSocket, reservations engine | Medium |
| M2 | POS Terminal (Electron) | 9–14 | 1 | Offline POS, SQLite sync, receipt printing, cash float, shift open/close | **HIGH** |
| M2a | Mobile App (React Native) | 9–14 | 1 | Staff app: scheduling, clock-in, announcements, leave requests | Medium |
| M3 | Finance Core | 15–18 | 1 | Chart of accounts, event-sourced ledger, tax engine, Z-report, daily cash reconciliation | Medium |
| M4 | Finance Advanced | 19–22 | 2 | AP/AR, multi-currency, period locking, consolidated P&L, budget vs actuals | Medium |
| M5 | HR Core | 23–26 | 2 | Employee registry, org hierarchy, document storage, compliance alerts | Low |
| M6 | HR Workforce | 27–30 | 2 | Scheduling engine, attendance (PIN/QR/biometric), leave management, PH calendar | Medium |
| M7 | Payroll Engine | 31–34 | 2 | MY statutory (EPF/SOCSO/EIS/PCB), payslip PDF, bank export file | **HIGH** |
| M8 | Inventory & Recipes | 35–38 | 2 | Ingredient catalog, recipe-driven auto-deduction, physical count, variance report, waste | Medium |
| M9 | Procurement | 39–42 | 2 | Vendor mgmt, PO workflow, GRN, 3-way matching, vendor portal | Medium |
| M10 | Sales & Analytics | 43–44 | 3 | Revenue dashboard, promotions engine, sales targets, void analytics | Low |
| M11 | CRM & Loyalty | 45–48 | 3 | Customer profiles, loyalty points, tier engine, birthday rewards, feedback survey | Medium |
| M12 | Marketing & Campaigns | 49–50 | 3 | Segmentation, email/SMS/push campaigns, voucher generator, campaign analytics | Low |
| M13 | Admin & Configuration | 51–52 | 3 | Outlet config UI, compliance registry, announcements, user/role management UI | Low |
| M14 | Infrastructure (parallel) | 8–60 | All | Terraform (VPC/EKS/RDS/Redis/MSK), K8s manifests, GitHub Actions CI/CD, ArgoCD GitOps, Datadog | Medium |
| M15 | Third-Party Integrations | 53–56 | 4 | Payment gateways (Stripe/TNG/GrabPay), GrabFood/Foodpanda, MyInvois, Twilio, Brevo | **HIGH** |
| M16 | QA, Security & Hardening | 57–60 | 4 | Playwright E2E tests, k6 load tests, security review, data seeding, UAT, runbooks | Medium |
| M17 | Legal & Compliance | 5–8 | 1 | Legal entity registry, regulatory filing calendar, halal cert tracking, business license tracking | Medium |
| M18 | Asset & Maintenance | 23–26 | 2 | Fixed asset register, depreciation, PM schedules, breakdown tickets, warranty tracking | Low |
| M19 | Lease & Property | 27–30 | 2 | Lease agreements, rent schedules, utility management, fit-out amortization | Low |
| M20 | Franchise Management | 31–34 | 2 | **IN SCOPE (confirmed Q1).** Franchisee registry, outlet_type flag (company_owned / franchised), royalty % engine (auto-calc monthly from gross sales), franchisee portal (read-only own outlet), brand standards audit, mystery shopper scoring, territory management, royalty invoice auto-generation | Medium |
| M21 | Food Safety (HACCP) | 5–8 | 1 | Daily HACCP checklists, temperature logging, allergen register, pest control logs, supplier audits | Medium |
| M22 | Corporate Treasury | 19–22 | 2 | Bank account registry, cash pooling, intercompany transactions, FX exposure, working capital dashboard | Medium |
| M23 | Incident & Risk | 27–30 | 2 | Incident reporting, complaint escalation, insurance registry, business continuity docs | Low |
| M24 | Online Ordering, Kiosk & Delivery Fleet | 45–52 | 3 | **Expanded (confirmed Q6 — own fleet).** Web/app ordering, QR order-at-table, self-service kiosk, gift cards. PLUS: driver app (React Native), vehicle registry, order-to-driver assignment, real-time GPS tracking (10s broadcast), delivery status lifecycle (assigned→picked_up→en_route→delivered/failed), proof of delivery (photo), customer WhatsApp/SMS notifications, driver performance dashboard, driver payout calculation | High |
| M25 | IT Asset & Helpdesk | 39–42 | 2 | Device registry, helpdesk ticketing, SLA tracking, remote device management | Low |
| M26 | Recruitment & Onboarding | 23–26 | 2 | Job postings, applicant tracking, interview scheduling, onboarding checklist, system access workflow | Low |
| M27 | Training & Certification | 27–30 | 2 | Certification tracking (food handler, liquor, first aid), expiry alerts, training records | Low |
| M28 | Advanced BI & KPI Engine | 49–52 | 3 | RevPASH, food cost %, labor cost %, EBITDA per outlet, CLV, table turn rate, waste %, absenteeism, commissary yield variance, delivery fleet on-time % | Low |
| M29 | Data Migration (SIS POS + Excel + WhatsApp) | 1–8 | 1 | **New module (confirmed Q3).** Parallel workstream from day 1. SIS POS: extract sales history, menu/SKUs, pricing, void records. Excel HR: employee master, salary history, leave balances. Excel Accounting: chart of accounts, opening trial balances. WhatsApp vendors: supplier onboarding to vendor portal. Validation gates before each import. Finance sign-off on opening balances. | Medium |

---

## 7. Technology Stack

### 7.1 Frontend

| Layer | Technology | Purpose |
|---|---|---|
| Web Dashboard | Next.js 15 (App Router, SSR) | Management portal, finance reports, admin |
| Mobile App | React Native (Expo) | Staff app — scheduling, clock-in, leave |
| POS Terminal | Electron + React | Offline-capable desktop POS |
| KDS Screen | React PWA | Kitchen/bar display on Android/Raspberry Pi |
| Customer Kiosk | React PWA | Self-order, touchscreen-optimized |

### 7.2 Backend

| Service Type | Technology | Reason |
|---|---|---|
| Core Microservices | NestJS (Node.js) | Team uniformity, TypeScript, decorator-based DI |
| Payroll / Tax Engine | Python | Rule-heavy computation, auditability, math precision |
| API Gateway | Kong | Plugin ecosystem, rate limiting, auth, routing |
| BFF (per client) | NestJS | POS BFF, Web BFF, Mobile BFF — tailored responses |

### 7.3 Data Stores

| Domain | Database | Reason |
|---|---|---|
| All transactional data | PostgreSQL (per-nation RDS Multi-AZ) | ACID compliance, relational integrity |
| Finance event store | PostgreSQL + append-only table | Immutable event sourcing |
| Customer profiles (CRM) | MongoDB (Atlas) | Flexible schema, nested documents |
| Sessions / Cache | Redis Cluster (ElastiCache) | Sub-millisecond latency |
| Search (menu, customers) | Elasticsearch | Full-text, faceted search |
| Analytics (pilot) | ClickHouse (self-hosted) | OLAP, columnar, cost-effective |
| Analytics (scale 200+ outlets) | Snowflake | Managed, multi-nation consolidation |
| Blob storage | AWS S3 (per-nation buckets) | Documents, images, receipts — data residency |
| Time-series (temp logs, KPIs) | TimescaleDB extension on PostgreSQL | No new service, same cluster |

### 7.4 Infrastructure

| Concern | Technology |
|---|---|
| Cloud | AWS (primary), multi-region per nation |
| Container Orchestration | Kubernetes (EKS) |
| Infrastructure as Code | Terraform |
| CI/CD | GitHub Actions → ArgoCD (GitOps) |
| Secret Management | AWS Secrets Manager + HashiCorp Vault |
| Observability | OpenTelemetry → Datadog (traces, metrics, logs) |
| Alerting | PagerDuty + Slack |
| CDN | AWS CloudFront |
| WAF | AWS WAF on ALB |
| DDoS | AWS Shield Standard |

### 7.5 Integration & Events

| Concern | Technology |
|---|---|
| Event Streaming | Apache Kafka (AWS MSK, 3 brokers) |
| Schema Registry | Confluent Schema Registry (Avro/Protobuf) |
| Internal RPC | gRPC + Protobuf |
| External REST | OpenAPI 3.1 spec-first |
| WebSocket (KDS/live) | Socket.io on NestJS Gateway |

### 7.6 Third-Party Integrations

| Integration | Purpose | Complexity |
|---|---|---|
| Stripe | Card payments (international) | Low |
| Touch 'n Go eWallet | MY mobile payment | Medium |
| GrabPay | MY/SG mobile payment | Medium |
| GrabFood / Foodpanda | Delivery order inbound | High |
| MyInvois (LHDN) | MY e-invoicing — mandatory | High |
| Peppol | SG e-invoicing | Medium |
| Twilio | SMS campaigns and notifications | Low |
| Brevo / Mailchimp | Email campaign delivery | Low |
| WhatsApp Business API | Customer notifications (high open rate MY/SG) | Medium |
| Open Exchange Rates | Daily FX rates | Low |
| EPF i-Akaun API | MY statutory submission | Medium |
| Biometric device SDK | Clock-in via fingerprint scanner | Medium |
| ESC/POS (receipt printer) | Thermal receipt printing from POS | Low |

### 7.7 Stack Decisions Locked

| Decision | Choice | Rationale |
|---|---|---|
| NestJS vs Go for services | NestJS | Team uniformity over micro-optimization at pilot scale |
| Istio service mesh | Deferred to Phase 3 | Adds operational complexity not needed for <50 outlets |
| TimescaleDB vs dedicated | TimescaleDB extension on PostgreSQL | Same cluster, no new service |
| ClickHouse vs Snowflake | ClickHouse at pilot | Cost saving; migrate to Snowflake at 200+ outlets |
| Keycloak vs Auth0 | Keycloak (self-hosted) | No per-user licensing cost |
| MongoDB vs PostgreSQL JSONB for CRM | MongoDB Atlas | Flexible schema, nested customer events |

---

## 8. Database Schema

### 8.1 Tenancy Foundation

```sql
CREATE TABLE nations (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code          CHAR(2) UNIQUE NOT NULL,
    name          VARCHAR(100) NOT NULL,
    currency_code CHAR(3) NOT NULL,
    timezone      VARCHAR(50) NOT NULL,
    locale        VARCHAR(10) NOT NULL,
    tax_regime    VARCHAR(50) NOT NULL,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE brands (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id   UUID REFERENCES nations(id),
    code        VARCHAR(20) NOT NULL,
    name        VARCHAR(100) NOT NULL,
    type        VARCHAR(20) CHECK (type IN ('restaurant','bar','cafe','hybrid')),
    UNIQUE(nation_id, code)
);

CREATE TABLE regions (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id  UUID REFERENCES brands(id),
    name      VARCHAR(100) NOT NULL
);

CREATE TABLE outlets (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_id        UUID REFERENCES regions(id),
    code             VARCHAR(20) NOT NULL,
    name             VARCHAR(100) NOT NULL,
    address          JSONB NOT NULL,
    coordinates      POINT,
    phone            VARCHAR(30),
    email            VARCHAR(100),
    operating_hours  JSONB NOT NULL,
    seating_capacity INT,
    status           VARCHAR(20) DEFAULT 'active',
    opened_on        DATE,
    UNIQUE(region_id, code)
);

CREATE TABLE stations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id   UUID REFERENCES outlets(id),
    name        VARCHAR(50) NOT NULL,
    type        VARCHAR(20) NOT NULL CHECK (type IN ('pos','kds','bar','kiosk')),
    device_id   VARCHAR(100) UNIQUE,
    is_active   BOOLEAN DEFAULT TRUE
);
```

### 8.2 Identity & Access Management

```sql
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id     UUID REFERENCES nations(id),
    employee_id   UUID,
    email         VARCHAR(255) UNIQUE NOT NULL,
    display_name  VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255),
    mfa_secret    VARCHAR(100),
    is_active     BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id   UUID REFERENCES nations(id),
    name        VARCHAR(50) NOT NULL,
    scope_level VARCHAR(20) NOT NULL
    -- 'global','nation','brand','region','outlet'
);

CREATE TABLE permissions (
    id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource VARCHAR(100) NOT NULL,
    action   VARCHAR(20) NOT NULL,
    UNIQUE(resource, action)
);

CREATE TABLE role_permissions (
    role_id       UUID REFERENCES roles(id),
    permission_id UUID REFERENCES permissions(id),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_assignments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id),
    role_id     UUID REFERENCES roles(id),
    scope_id    UUID NOT NULL,
    scope_type  VARCHAR(20) NOT NULL,
    granted_by  UUID REFERENCES users(id),
    granted_at  TIMESTAMPTZ DEFAULT NOW(),
    expires_at  TIMESTAMPTZ,
    UNIQUE(user_id, role_id, scope_id)
);

CREATE TABLE audit_log (
    id          BIGSERIAL PRIMARY KEY,
    user_id     UUID REFERENCES users(id),
    action      VARCHAR(100) NOT NULL,
    resource    VARCHAR(100) NOT NULL,
    resource_id UUID,
    tenant_path TEXT NOT NULL,
    payload     JSONB,
    ip_address  INET,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_log_resource ON audit_log(resource, resource_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_log_tenant ON audit_log(tenant_path, created_at DESC);
```

### 8.3 Operations — Menu & Orders

```sql
CREATE TABLE menus (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id    UUID REFERENCES brands(id),
    name        VARCHAR(100) NOT NULL,
    valid_from  DATE,
    valid_until DATE,
    is_active   BOOLEAN DEFAULT TRUE
);

CREATE TABLE menu_categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_id         UUID REFERENCES menus(id),
    name            VARCHAR(100) NOT NULL,
    display_order   INT DEFAULT 0,
    available_from  TIME,
    available_until TIME
);

CREATE TABLE menu_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id     UUID REFERENCES menu_categories(id),
    sku             VARCHAR(50) NOT NULL,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    base_price      NUMERIC(10,2) NOT NULL,
    cost_price      NUMERIC(10,2),
    tax_category    VARCHAR(50),
    is_alcoholic    BOOLEAN DEFAULT FALSE,
    is_available    BOOLEAN DEFAULT TRUE,
    prep_time_mins  INT DEFAULT 5,
    image_url       TEXT,
    tags            TEXT[],
    station_type    VARCHAR(20) CHECK (station_type IN ('kitchen','bar','both')),
    UNIQUE(category_id, sku)
);

CREATE TABLE outlet_price_overrides (
    outlet_id       UUID REFERENCES outlets(id),
    menu_item_id    UUID REFERENCES menu_items(id),
    price           NUMERIC(10,2) NOT NULL,
    valid_from      DATE,
    valid_until     DATE,
    PRIMARY KEY (outlet_id, menu_item_id)
);

CREATE TABLE modifier_groups (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    min_select  INT DEFAULT 0,
    max_select  INT DEFAULT 1,
    is_required BOOLEAN DEFAULT FALSE
);

CREATE TABLE menu_item_modifiers (
    item_id             UUID REFERENCES menu_items(id),
    modifier_group_id   UUID REFERENCES modifier_groups(id),
    PRIMARY KEY (item_id, modifier_group_id)
);

CREATE TABLE modifier_options (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    modifier_group_id UUID REFERENCES modifier_groups(id),
    name              VARCHAR(100) NOT NULL,
    price_delta       NUMERIC(8,2) DEFAULT 0,
    display_order     INT DEFAULT 0
);

CREATE TABLE floor_sections (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id   UUID REFERENCES outlets(id),
    name        VARCHAR(50) NOT NULL,
    layout_json JSONB
);

CREATE TABLE tables (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id       UUID REFERENCES floor_sections(id),
    table_number     VARCHAR(10) NOT NULL,
    capacity         INT NOT NULL,
    status           VARCHAR(20) DEFAULT 'available'
                     CHECK (status IN ('available','occupied','reserved','dirty')),
    current_order_id UUID,
    UNIQUE(section_id, table_number)
);

CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id       UUID REFERENCES outlets(id) NOT NULL,
    station_id      UUID REFERENCES stations(id),
    table_id        UUID REFERENCES tables(id),
    customer_id     UUID,
    order_number    VARCHAR(20) NOT NULL,
    type            VARCHAR(20) NOT NULL CHECK (type IN ('dine_in','takeaway','delivery','bar')),
    status          VARCHAR(30) NOT NULL DEFAULT 'open',
    pax             INT DEFAULT 1,
    staff_id        UUID REFERENCES users(id),
    subtotal        NUMERIC(10,2),
    discount_amount NUMERIC(10,2) DEFAULT 0,
    tax_amount      NUMERIC(10,2) DEFAULT 0,
    service_charge  NUMERIC(10,2) DEFAULT 0,
    rounding        NUMERIC(5,2) DEFAULT 0,
    total_amount    NUMERIC(10,2),
    notes           TEXT,
    opened_at       TIMESTAMPTZ DEFAULT NOW(),
    closed_at       TIMESTAMPTZ,
    UNIQUE(outlet_id, order_number)
);

CREATE TABLE order_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id        UUID REFERENCES menu_items(id),
    item_name           VARCHAR(150) NOT NULL,
    unit_price          NUMERIC(10,2) NOT NULL,
    quantity            INT NOT NULL DEFAULT 1,
    modifier_total      NUMERIC(10,2) DEFAULT 0,
    line_total          NUMERIC(10,2) NOT NULL,
    status              VARCHAR(20) DEFAULT 'pending'
                        CHECK (status IN ('pending','in_prep','ready','served','voided')),
    course              INT DEFAULT 1,
    void_reason         TEXT,
    voided_by           UUID REFERENCES users(id),
    notes               TEXT,
    sent_to_kitchen_at  TIMESTAMPTZ,
    ready_at            TIMESTAMPTZ
);

CREATE TABLE order_item_modifiers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id   UUID REFERENCES order_items(id) ON DELETE CASCADE,
    modifier_name   VARCHAR(100) NOT NULL,
    option_name     VARCHAR(100) NOT NULL,
    price_delta     NUMERIC(8,2) DEFAULT 0
);

CREATE TABLE payments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID REFERENCES orders(id),
    method          VARCHAR(30) NOT NULL,
    provider        VARCHAR(50),
    amount          NUMERIC(10,2) NOT NULL,
    reference_id    VARCHAR(100),
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','success','failed','refunded')),
    processed_at    TIMESTAMPTZ,
    processed_by    UUID REFERENCES users(id)
);

CREATE TABLE reservations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id       UUID REFERENCES outlets(id),
    customer_id     UUID,
    guest_name      VARCHAR(100) NOT NULL,
    guest_phone     VARCHAR(30) NOT NULL,
    guest_email     VARCHAR(100),
    pax             INT NOT NULL,
    reserved_for    TIMESTAMPTZ NOT NULL,
    duration_mins   INT DEFAULT 90,
    table_id        UUID REFERENCES tables(id),
    status          VARCHAR(20) DEFAULT 'confirmed'
                    CHECK (status IN ('confirmed','seated','completed','no_show','cancelled')),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 8.4 Finance Schema

```sql
CREATE TABLE accounts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id    UUID REFERENCES brands(id),
    code        VARCHAR(20) NOT NULL,
    name        VARCHAR(100) NOT NULL,
    type        VARCHAR(20) NOT NULL
                CHECK (type IN ('asset','liability','equity','revenue','expense')),
    sub_type    VARCHAR(50),
    parent_id   UUID REFERENCES accounts(id),
    is_active   BOOLEAN DEFAULT TRUE,
    UNIQUE(brand_id, code)
);

CREATE TABLE financial_events (
    id              BIGSERIAL PRIMARY KEY,
    event_id        UUID UNIQUE DEFAULT gen_random_uuid(),
    event_type      VARCHAR(100) NOT NULL,
    aggregate_id    UUID NOT NULL,
    aggregate_type  VARCHAR(50) NOT NULL,
    outlet_id       UUID REFERENCES outlets(id),
    brand_id        UUID REFERENCES brands(id),
    nation_id       UUID REFERENCES nations(id),
    payload         JSONB NOT NULL,
    occurred_at     TIMESTAMPTZ NOT NULL,
    recorded_at     TIMESTAMPTZ DEFAULT NOW(),
    recorded_by     UUID REFERENCES users(id)
);

CREATE INDEX idx_fe_aggregate ON financial_events(aggregate_id, aggregate_type);
CREATE INDEX idx_fe_event_type ON financial_events(event_type, occurred_at DESC);
CREATE INDEX idx_fe_outlet ON financial_events(outlet_id, occurred_at DESC);

CREATE TABLE journal_entries (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id    UUID REFERENCES financial_events(event_id),
    reference   VARCHAR(100) NOT NULL,
    description TEXT,
    currency    CHAR(3) NOT NULL,
    fx_rate     NUMERIC(12,6) DEFAULT 1,
    period      DATE NOT NULL,
    status      VARCHAR(20) DEFAULT 'posted'
                CHECK (status IN ('posted','reversed')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE journal_lines (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_id  UUID REFERENCES journal_entries(id),
    account_id  UUID REFERENCES accounts(id),
    debit       NUMERIC(15,2) DEFAULT 0,
    credit      NUMERIC(15,2) DEFAULT 0,
    outlet_id   UUID REFERENCES outlets(id),
    description TEXT,
    CONSTRAINT debit_credit_exclusive CHECK (
        (debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)
    )
);

CREATE TABLE tax_rates (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id   UUID REFERENCES nations(id),
    name        VARCHAR(50) NOT NULL,
    type        VARCHAR(30) NOT NULL,
    rate        NUMERIC(5,4) NOT NULL,
    applies_to  TEXT[],
    valid_from  DATE NOT NULL,
    valid_until DATE,
    is_active   BOOLEAN DEFAULT TRUE
);

CREATE TABLE vendor_invoices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id       UUID REFERENCES outlets(id),
    vendor_id       UUID NOT NULL,
    po_id           UUID,
    invoice_number  VARCHAR(100) NOT NULL,
    invoice_date    DATE NOT NULL,
    due_date        DATE NOT NULL,
    subtotal        NUMERIC(12,2) NOT NULL,
    tax_amount      NUMERIC(12,2) DEFAULT 0,
    total_amount    NUMERIC(12,2) NOT NULL,
    currency_code   CHAR(3) NOT NULL,
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','approved','paid','disputed')),
    approved_by     UUID REFERENCES users(id),
    paid_at         TIMESTAMPTZ
);
```

### 8.5 HR Schema

```sql
CREATE TABLE departments (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id  UUID REFERENCES brands(id),
    name      VARCHAR(100) NOT NULL
);

CREATE TABLE positions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID REFERENCES departments(id),
    title         VARCHAR(100) NOT NULL,
    grade         VARCHAR(20),
    min_salary    NUMERIC(12,2),
    max_salary    NUMERIC(12,2),
    is_hourly     BOOLEAN DEFAULT FALSE
);

CREATE TABLE employees (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id         UUID REFERENCES nations(id),
    outlet_id         UUID REFERENCES outlets(id),
    position_id       UUID REFERENCES positions(id),
    emp_number        VARCHAR(30) UNIQUE NOT NULL,
    full_name         VARCHAR(150) NOT NULL,
    ic_number         VARCHAR(30),       -- stored encrypted
    date_of_birth     DATE,
    gender            CHAR(1),
    nationality       CHAR(2),
    employment_type   VARCHAR(20) NOT NULL
                      CHECK (employment_type IN ('full_time','part_time','contract')),
    join_date         DATE NOT NULL,
    end_date          DATE,
    status            VARCHAR(20) DEFAULT 'active'
                      CHECK (status IN ('active','on_leave','terminated')),
    base_salary       NUMERIC(12,2),
    hourly_rate       NUMERIC(8,2),
    bank_account      JSONB,             -- stored encrypted
    emergency_contact JSONB,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE work_schedules (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id    UUID REFERENCES outlets(id),
    week_start   DATE NOT NULL,
    published_at TIMESTAMPTZ,
    published_by UUID REFERENCES users(id)
);

CREATE TABLE schedule_shifts (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id  UUID REFERENCES work_schedules(id),
    employee_id  UUID REFERENCES employees(id),
    shift_date   DATE NOT NULL,
    start_time   TIME NOT NULL,
    end_time     TIME NOT NULL,
    break_mins   INT DEFAULT 30,
    station_type VARCHAR(30),
    status       VARCHAR(20) DEFAULT 'scheduled'
                 CHECK (status IN ('scheduled','confirmed','swapped','cancelled'))
);

CREATE TABLE attendance (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id),
    outlet_id   UUID REFERENCES outlets(id),
    shift_id    UUID REFERENCES schedule_shifts(id),
    clock_in    TIMESTAMPTZ,
    clock_out   TIMESTAMPTZ,
    method      VARCHAR(20) CHECK (method IN ('pin','biometric','qr','manual')),
    approved_by UUID REFERENCES users(id)
);

CREATE TABLE leave_types (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id   UUID REFERENCES nations(id),
    name        VARCHAR(50) NOT NULL,
    days_per_year INT,
    is_paid     BOOLEAN DEFAULT TRUE,
    carry_forward_days INT DEFAULT 0
);

CREATE TABLE leave_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id   UUID REFERENCES employees(id),
    leave_type_id UUID REFERENCES leave_types(id),
    start_date    DATE NOT NULL,
    end_date      DATE NOT NULL,
    days          NUMERIC(4,1) NOT NULL,
    reason        TEXT,
    status        VARCHAR(20) DEFAULT 'pending'
                  CHECK (status IN ('pending','approved','rejected','cancelled')),
    approved_by   UUID REFERENCES users(id),
    approved_at   TIMESTAMPTZ
);

CREATE TABLE payroll_runs (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id    UUID REFERENCES nations(id),
    brand_id     UUID REFERENCES brands(id),
    period_start DATE NOT NULL,
    period_end   DATE NOT NULL,
    status       VARCHAR(20) DEFAULT 'draft'
                 CHECK (status IN ('draft','approved','paid','locked')),
    total_gross  NUMERIC(15,2),
    total_net    NUMERIC(15,2),
    run_by       UUID REFERENCES users(id),
    approved_by  UUID REFERENCES users(id),
    paid_at      TIMESTAMPTZ
);

CREATE TABLE payroll_items (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id                 UUID REFERENCES payroll_runs(id),
    employee_id            UUID REFERENCES employees(id),
    basic_pay              NUMERIC(12,2) NOT NULL,
    overtime_pay           NUMERIC(12,2) DEFAULT 0,
    allowances             JSONB DEFAULT '{}',
    deductions             JSONB DEFAULT '{}',
    employer_contributions JSONB DEFAULT '{}',
    gross_pay              NUMERIC(12,2) NOT NULL,
    net_pay                NUMERIC(12,2) NOT NULL
);
```

### 8.6 Supply Chain Schema

```sql
CREATE TABLE ingredients (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id        UUID REFERENCES brands(id),
    code            VARCHAR(50) NOT NULL,
    name            VARCHAR(150) NOT NULL,
    category        VARCHAR(50),
    unit            VARCHAR(20) NOT NULL,
    reorder_point   NUMERIC(10,3),
    par_level       NUMERIC(10,3),
    shelf_life_days INT,
    storage_temp    VARCHAR(20) CHECK (storage_temp IN ('ambient','chilled','frozen')),
    UNIQUE(brand_id, code)
);

CREATE TABLE inventory (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id        UUID REFERENCES outlets(id),
    ingredient_id    UUID REFERENCES ingredients(id),
    quantity_on_hand NUMERIC(10,3) NOT NULL DEFAULT 0,
    last_counted_at  TIMESTAMPTZ,
    UNIQUE(outlet_id, ingredient_id)
);

CREATE TABLE inventory_transactions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id     UUID REFERENCES outlets(id),
    ingredient_id UUID REFERENCES ingredients(id),
    type          VARCHAR(30) NOT NULL
                  CHECK (type IN ('grn','sale_deduction','waste','adjustment','transfer')),
    quantity      NUMERIC(10,3) NOT NULL,
    unit_cost     NUMERIC(10,4),
    reference_id  UUID,
    notes         TEXT,
    created_by    UUID REFERENCES users(id),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE recipes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id    UUID REFERENCES menu_items(id) UNIQUE,
    yield_quantity  NUMERIC(6,2) DEFAULT 1,
    yield_unit      VARCHAR(20) DEFAULT 'portion',
    version         INT DEFAULT 1
);

CREATE TABLE recipe_ingredients (
    recipe_id     UUID REFERENCES recipes(id),
    ingredient_id UUID REFERENCES ingredients(id),
    quantity      NUMERIC(10,4) NOT NULL,
    unit          VARCHAR(20) NOT NULL,
    is_optional   BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (recipe_id, ingredient_id)
);

CREATE TABLE vendors (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id          UUID REFERENCES nations(id),
    code               VARCHAR(30) UNIQUE NOT NULL,
    name               VARCHAR(150) NOT NULL,
    type               VARCHAR(30),
    payment_terms_days INT DEFAULT 30,
    currency_code      CHAR(3) NOT NULL,
    contact            JSONB,
    address            JSONB,
    tax_id             VARCHAR(50),
    is_active          BOOLEAN DEFAULT TRUE
);

CREATE TABLE purchase_orders (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outlet_id     UUID REFERENCES outlets(id),
    vendor_id     UUID REFERENCES vendors(id),
    po_number     VARCHAR(30) UNIQUE NOT NULL,
    status        VARCHAR(20) DEFAULT 'draft'
                  CHECK (status IN ('draft','submitted','approved','partially_received','received','cancelled')),
    required_by   DATE,
    total_amount  NUMERIC(12,2),
    currency_code CHAR(3) NOT NULL,
    approved_by   UUID REFERENCES users(id),
    approved_at   TIMESTAMPTZ,
    created_by    UUID REFERENCES users(id),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE po_lines (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_id         UUID REFERENCES purchase_orders(id),
    ingredient_id UUID REFERENCES ingredients(id),
    quantity      NUMERIC(10,3) NOT NULL,
    unit          VARCHAR(20) NOT NULL,
    unit_price    NUMERIC(10,4) NOT NULL,
    line_total    NUMERIC(12,2) NOT NULL,
    received_qty  NUMERIC(10,3) DEFAULT 0
);

CREATE TABLE goods_receipt_notes (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_id         UUID REFERENCES purchase_orders(id),
    outlet_id     UUID REFERENCES outlets(id),
    grn_number    VARCHAR(30) UNIQUE NOT NULL,
    received_at   TIMESTAMPTZ DEFAULT NOW(),
    received_by   UUID REFERENCES users(id),
    delivery_note VARCHAR(100),
    notes         TEXT
);

CREATE TABLE grn_lines (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grn_id           UUID REFERENCES goods_receipt_notes(id),
    po_line_id       UUID REFERENCES po_lines(id),
    received_qty     NUMERIC(10,3) NOT NULL,
    batch_number     VARCHAR(50),
    expiry_date      DATE,
    unit_cost        NUMERIC(10,4) NOT NULL,
    is_accepted      BOOLEAN DEFAULT TRUE,
    rejection_reason TEXT
);
```

### 8.7 CRM Schema

```sql
CREATE TABLE customers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nation_id           UUID REFERENCES nations(id),
    phone               VARCHAR(30),
    email               VARCHAR(150),
    full_name           VARCHAR(150),
    date_of_birth       DATE,
    gender              CHAR(1),
    preferred_outlet_id UUID REFERENCES outlets(id),
    tags                TEXT[],
    consent_marketing   BOOLEAN DEFAULT FALSE,
    consent_at          TIMESTAMPTZ,
    source              VARCHAR(30),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(nation_id, phone)
);

CREATE TABLE loyalty_tiers (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id         UUID REFERENCES brands(id),
    name             VARCHAR(50) NOT NULL,
    min_points       INT NOT NULL,
    point_multiplier NUMERIC(4,2) DEFAULT 1.0,
    benefits         JSONB
);

CREATE TABLE loyalty_accounts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID REFERENCES customers(id),
    brand_id        UUID REFERENCES brands(id),
    tier_id         UUID REFERENCES loyalty_tiers(id),
    points_balance  INT DEFAULT 0,
    lifetime_points INT DEFAULT 0,
    card_number     VARCHAR(30) UNIQUE,
    UNIQUE(customer_id, brand_id)
);

CREATE TABLE loyalty_transactions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID REFERENCES loyalty_accounts(id),
    type       VARCHAR(20) NOT NULL CHECK (type IN ('earn','redeem','expire','adjust')),
    points     INT NOT NULL,
    order_id   UUID REFERENCES orders(id),
    description TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE campaigns (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id        UUID REFERENCES brands(id),
    name            VARCHAR(150) NOT NULL,
    type            VARCHAR(30) NOT NULL CHECK (type IN ('email','sms','push','whatsapp')),
    status          VARCHAR(20) DEFAULT 'draft'
                    CHECK (status IN ('draft','scheduled','active','paused','completed')),
    audience_filter JSONB,
    content         JSONB NOT NULL,
    scheduled_at    TIMESTAMPTZ,
    sent_count      INT DEFAULT 0,
    open_count      INT DEFAULT 0,
    click_count     INT DEFAULT 0,
    created_by      UUID REFERENCES users(id)
);
```

### 8.8 Known Schema Issues to Fix Before Build

| Issue | Table | Fix |
|---|---|---|
| IC numbers and bank accounts stored as plain text | `employees` | Field-level encryption via pgcrypto before insert |
| `orders` missing `customer_id` FK | `orders` | Add `customer_id UUID REFERENCES customers(id)` |
| No `deleted_at` soft delete pattern | All tables | Add `deleted_at TIMESTAMPTZ DEFAULT NULL` to all tables |
| `attendance` OT calculation is complex trigger logic | `attendance` | Replace computed columns with a PostgreSQL trigger |
| No composite unique on customers phone | `customers` | `UNIQUE(nation_id, phone)` already added above |
| `financial_events` missing key index | `financial_events` | `idx_fe_aggregate` already added above |

---

## 9. API Contract Design

### 9.1 API Architecture

```
Client ──→ Kong API Gateway
              ├── /api/v1/ops/*       → Operations Service
              ├── /api/v1/hr/*        → HR Service
              ├── /api/v1/finance/*   → Finance Service
              ├── /api/v1/scm/*       → Supply Chain Service
              ├── /api/v1/crm/*       → CRM Service
              ├── /api/v1/admin/*     → Admin Service
              └── /api/v1/auth/*      → IAM Service

Required headers on every request:
  Authorization:    Bearer <JWT>
  X-Tenant-Nation:  MY | SG | TH
  X-Tenant-Outlet:  <outlet_uuid>   (outlet-scoped endpoints only)
  Accept-Language:  en-MY | ms-MY | en-SG | zh-SG
  Content-Type:     application/json
  API-Version:      2026-06-20      (date-based versioning)
```

### 9.2 Auth Endpoints

```
POST   /api/v1/auth/login              → {access_token, refresh_token, user, permissions}
POST   /api/v1/auth/refresh            → {access_token}
POST   /api/v1/auth/logout
POST   /api/v1/auth/mfa/verify         → {access_token} (post MFA challenge)
GET    /api/v1/auth/me                 → {user, roles, effective_permissions}
POST   /api/v1/auth/password/change
POST   /api/v1/auth/password/reset
```

### 9.3 Operations Endpoints

```
-- Orders
POST   /api/v1/ops/orders                         → Create order
GET    /api/v1/ops/orders/:id                     → Order with items and payments
PATCH  /api/v1/ops/orders/:id/status              → Update order status
POST   /api/v1/ops/orders/:id/items               → Add item to open order
PATCH  /api/v1/ops/orders/:id/items/:item_id      → Update item quantity
DELETE /api/v1/ops/orders/:id/items/:item_id      → Void item (requires reason)
POST   /api/v1/ops/orders/:id/payments            → Process payment (supports split)
POST   /api/v1/ops/orders/:id/print               → Trigger receipt/KOT print
POST   /api/v1/ops/orders/:id/transfer            → Transfer to another table
GET    /api/v1/ops/orders/live                    → SSE stream: all open orders (KDS)

-- Tables
GET    /api/v1/ops/outlets/:id/floor              → Floor plan + real-time table status
PATCH  /api/v1/ops/tables/:id/status              → Update table status
POST   /api/v1/ops/tables/:id/merge               → Merge two tables
POST   /api/v1/ops/tables/:id/transfer            → Move order to another table

-- Menu
GET    /api/v1/ops/menu?outlet_id=&date=          → Available menu for outlet + date
POST   /api/v1/ops/menu/items                     → Create menu item
PATCH  /api/v1/ops/menu/items/:id                 → Update menu item
PATCH  /api/v1/ops/menu/items/:id/availability    → Toggle availability (86'd)

-- Reservations
GET    /api/v1/ops/reservations?outlet_id=&date=  → Reservations for date
POST   /api/v1/ops/reservations                   → Create reservation
PATCH  /api/v1/ops/reservations/:id/status        → Seat / no-show / cancel

-- Shifts
POST   /api/v1/ops/shifts/open                    → Open shift (float count)
POST   /api/v1/ops/shifts/close                   → Close shift (Z-report)
GET    /api/v1/ops/shifts/:id/z-report            → Z-report PDF
```

### 9.4 Finance Endpoints

```
GET    /api/v1/finance/reports/pnl?entity=outlet&id=&period=2026-06
GET    /api/v1/finance/reports/pnl?entity=nation&id=MY&period=2026-06
GET    /api/v1/finance/dashboard?outlet_id=&date=
GET    /api/v1/finance/cash-flow?outlet_id=&month=
POST   /api/v1/finance/journals/manual            → Manual journal entry
GET    /api/v1/finance/accounts                   → Chart of accounts
POST   /api/v1/finance/periods/:id/lock           → Lock accounting period
GET    /api/v1/finance/ap/invoices                → Vendor invoice list
POST   /api/v1/finance/ap/invoices                → Enter vendor invoice
PATCH  /api/v1/finance/ap/invoices/:id/approve
POST   /api/v1/finance/ap/invoices/:id/pay
```

### 9.5 HR Endpoints

```
GET    /api/v1/hr/employees?outlet_id=            → Employee list
POST   /api/v1/hr/employees                       → Create employee
GET    /api/v1/hr/employees/:id                   → Employee profile
GET    /api/v1/hr/schedules?outlet_id=&week=      → Weekly roster
POST   /api/v1/hr/schedules                       → Create schedule
POST   /api/v1/hr/schedules/:id/publish           → Publish and notify staff
POST   /api/v1/hr/attendance/clock-in             → {employee_id, method, pin}
POST   /api/v1/hr/attendance/clock-out            → {employee_id}
GET    /api/v1/hr/attendance?outlet_id=&date=     → Attendance for date
POST   /api/v1/hr/leave/requests                  → Submit leave request
PATCH  /api/v1/hr/leave/requests/:id/approve
GET    /api/v1/hr/payroll/runs                    → Payroll run list
POST   /api/v1/hr/payroll/runs                    → Create payroll run
POST   /api/v1/hr/payroll/runs/:id/approve
GET    /api/v1/hr/payroll/runs/:id/payslips/:emp  → Payslip PDF
```

### 9.6 Supply Chain Endpoints

```
GET    /api/v1/scm/inventory?outlet_id=&low_stock=true
POST   /api/v1/scm/inventory/count               → Submit physical count
GET    /api/v1/scm/inventory/variance?outlet_id=&date=
POST   /api/v1/scm/waste                         → Record waste/spoilage
GET    /api/v1/scm/vendors                        → Vendor list
POST   /api/v1/scm/vendors                        → Create vendor
POST   /api/v1/scm/purchase-orders                → Create PO
GET    /api/v1/scm/purchase-orders/:id
PATCH  /api/v1/scm/purchase-orders/:id/approve
POST   /api/v1/scm/grn                            → Record goods receipt
GET    /api/v1/scm/grn/:id                        → GRN with lines
```

### 9.7 CRM Endpoints

```
GET    /api/v1/crm/customers/lookup?phone=        → Fast POS lookup by phone
POST   /api/v1/crm/customers                      → Register customer
GET    /api/v1/crm/customers/:id                  → Profile + visit history
GET    /api/v1/crm/customers/:id/loyalty          → Points balance + tier + history
POST   /api/v1/crm/loyalty/earn                   → {account_id, order_id, amount}
POST   /api/v1/crm/loyalty/redeem                 → {account_id, points, order_id}
POST   /api/v1/crm/campaigns                      → Create campaign
POST   /api/v1/crm/campaigns/:id/send             → Trigger campaign send
GET    /api/v1/crm/campaigns/:id/analytics        → Sent/open/click stats
```

### 9.8 Key Request/Response Shapes

**POST /api/v1/ops/orders — Create Order**
```json
// Request
{
  "outlet_id": "uuid",
  "table_id": "uuid",
  "type": "dine_in",
  "pax": 4,
  "customer_id": "uuid or null",
  "items": [
    {
      "menu_item_id": "uuid",
      "quantity": 2,
      "modifiers": [
        { "modifier_group_id": "uuid", "option_id": "uuid" }
      ],
      "notes": "no chilli",
      "course": 1
    }
  ]
}

// Response 201
{
  "id": "uuid",
  "order_number": "ORD-20260620-0042",
  "status": "open",
  "items": [...],
  "subtotal": 48.00,
  "tax_amount": 2.88,
  "service_charge": 4.80,
  "rounding": 0.02,
  "total_amount": 55.70,
  "currency": "MYR",
  "loyalty_points_pending": 55,
  "opened_at": "2026-06-20T12:34:56Z"
}
```

**POST /api/v1/ops/orders/:id/payments — Process Payment**
```json
// Request (supports split payment)
{
  "payments": [
    { "method": "cash", "amount": 50.00 },
    { "method": "loyalty_points", "amount": 5.70, "points": 570 }
  ]
}

// Response 200
{
  "order_id": "uuid",
  "total_charged": 55.70,
  "cash_tendered": 50.00,
  "change_due": 0.00,
  "points_redeemed": 570,
  "order_status": "closed",
  "loyalty_points_earned": 50,
  "receipt_url": "https://receipts.domain.com/uuid",
  "closed_at": "2026-06-20T12:45:10Z"
}
```

---

## 10. Event-Driven Integration

### 10.1 Kafka Topic Naming Convention

```
{domain}.{entity}.{event_verb}

Examples:
  ops.order.completed
  ops.order.voided
  scm.inventory.low_stock
  hr.employee.clocked_in
  hr.payroll.run_completed
  finance.payment.processed
  crm.customer.loyalty_tier_upgraded
  scm.purchase_order.approved
```

### 10.2 Core Event Map

```
EVENT                          PRODUCER        CONSUMERS
─────────────────────────────────────────────────────────────────────
ops.order.completed            Operations   →  Finance (post journal)
                                            →  Supply Chain (deduct inventory)
                                            →  CRM (earn points, update visit count)
                                            →  Sales (revenue analytics)

ops.order.voided               Operations   →  Finance (reverse journal)
                                            →  Supply Chain (restore inventory)
                                            →  Sales (void analytics)

scm.inventory.low_stock        Supply Chain →  Operations (86 menu item)
                                            →  Admin (alert outlet manager)
                                            →  SCM (suggest reorder)

hr.employee.clocked_in         HR           →  Operations (shift started)
                                            →  Finance (begin payroll accumulation)

finance.payment.processed      Finance      →  CRM (trigger points earn)
                                            →  Sales (revenue ledger update)

crm.customer.tier_upgraded     CRM          →  Marketing (trigger welcome campaign)
                                            →  Operations (update POS display)

scm.purchase_order.approved    Supply Chain →  Finance (accrue liability)
                                            →  Vendor (notification via portal)

hr.payroll.run_completed       Finance      →  HR (generate payslips)
                                            →  Admin (audit notification)

ops.shift.closed               Operations   →  Finance (trigger Z-report)
                                            →  Sales (daily summary update)
```

### 10.3 Event Schema (Avro)

```json
// All events follow this envelope
{
  "event_id": "uuid",
  "event_type": "ORDER_COMPLETED",
  "version": "1.0",
  "occurred_at": "2026-06-20T12:45:10Z",
  "tenant": {
    "nation_code": "MY",
    "brand_id": "uuid",
    "region_id": "uuid",
    "outlet_id": "uuid"
  },
  "payload": {
    // event-specific fields
  }
}

// ops.order.completed payload
{
  "order_id": "uuid",
  "order_number": "ORD-20260620-0042",
  "type": "dine_in",
  "total_amount": 55.70,
  "tax_amount": 2.88,
  "service_charge": 4.80,
  "currency": "MYR",
  "payment_methods": ["cash", "loyalty_points"],
  "customer_id": "uuid or null",
  "staff_id": "uuid",
  "pax": 4,
  "items": [
    {
      "menu_item_id": "uuid",
      "sku": "DRK-001",
      "name": "Teh Tarik",
      "quantity": 2,
      "line_total": 14.00
    }
  ]
}
```

### 10.4 Real-Time Flow: POS → Finance → CRM

```
POS Terminal          Ops Service      Finance Consumer    CRM Consumer      KDS
     │                    │                  │                  │             │
     │─ POST /orders ────▶│                  │                  │             │
     │◀─ order_id ─────────│                  │                  │             │
     │                    │                  │                  │             │
     │─ POST /items ──────▶│                  │                  │             │
     │                    │─ publish KDS event ────────────────────────────▶ │
     │                    │                  │                  │             │
     │─ POST /payments ───▶│                  │                  │             │
     │                    │ validate tender   │                  │             │
     │                    │ call payment gw   │                  │             │
     │                    │ mark CLOSED       │                  │             │
     │                    │─ publish ORDER_COMPLETED ──────────▶│             │
     │                    │                  │                  │             │
     │◀─ receipt data ─────│             post journal        earn points      │
     │                    │             DR Cash/Card        update visits     │
     │                    │             CR Food Revenue     check tier        │
     │                    │             CR Tax Payable      upgrade if needed │
```

---

## 11. Infrastructure & Deployment

### 11.1 AWS Architecture (Pilot — 1–2 Nations, <50 Outlets)

```
┌────────────────── AWS ap-southeast-1 (Singapore / Primary) ──────────────────┐
│                                                                               │
│  ┌──────────────────────────── VPC (10.0.0.0/16) ──────────────────────────┐ │
│  │                                                                          │ │
│  │  Public Subnets (10.0.1.0/24, 10.0.2.0/24)                             │ │
│  │  ┌──────────────┐  ┌─────────────┐  ┌──────────────────────────┐        │ │
│  │  │  ALB + WAF   │  │ NAT Gateway │  │  CloudFront (CDN/assets) │        │ │
│  │  └──────┬───────┘  └─────────────┘  └──────────────────────────┘        │ │
│  │         │                                                                │ │
│  │  Private App Subnets (10.0.10.0/24, 10.0.11.0/24)                      │ │
│  │  ┌──────▼──────────────────────────────────────────────────────────┐    │ │
│  │  │                    EKS Cluster                                  │    │ │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │    │ │
│  │  │  │ops-svc   │ │hr-svc    │ │finance   │ │crm-svc           │  │    │ │
│  │  │  │2 pods    │ │2 pods    │ │2 pods    │ │2 pods            │  │    │ │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │    │ │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │    │ │
│  │  │  │scm-svc   │ │admin-svc │ │iam-svc   │ │worker (Kafka)    │  │    │ │
│  │  │  │2 pods    │ │2 pods    │ │2 pods    │ │consumers         │  │    │ │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │    │ │
│  │  └─────────────────────────────────────────────────────────────────┘    │ │
│  │                                                                          │ │
│  │  Private Data Subnets (10.0.20.0/24, 10.0.21.0/24)                     │ │
│  │  ┌───────────────┐  ┌─────────────────┐  ┌──────────────────┐           │ │
│  │  │ RDS Postgres  │  │ ElastiCache     │  │ MSK (Kafka)      │           │ │
│  │  │ Multi-AZ      │  │ Redis Cluster   │  │ 3 brokers        │           │ │
│  │  │ db.r6g.large  │  │ cache.r6g.large │  │ kafka.m5.large   │           │ │
│  │  └───────────────┘  └─────────────────┘  └──────────────────┘           │ │
│  └──────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────┘
```

### 11.2 Kubernetes Workload Spec

```yaml
# Representative deployment spec (ops-service)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ops-service
  namespace: production
spec:
  replicas: 2
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  template:
    spec:
      containers:
      - name: ops-service
        image: registry/ops-service:v1.0.0
        resources:
          requests: { cpu: 250m, memory: 512Mi }
          limits:   { cpu: 500m, memory: 1Gi }
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef: { name: ops-secrets, key: DATABASE_URL }
        livenessProbe:
          httpGet: { path: /health, port: 3000 }
          initialDelaySeconds: 15
        readinessProbe:
          httpGet: { path: /ready, port: 3000 }
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: ops-service-pdb
spec:
  minAvailable: 1
  selector:
    matchLabels: { app: ops-service }
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ops-service-hpa
spec:
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 70 }
```

### 11.3 Terraform Module Structure

```
infrastructure/
├── modules/
│   ├── eks/           ← EKS cluster, node groups, IRSA roles
│   ├── rds/           ← PostgreSQL Multi-AZ, parameter groups, backups
│   ├── redis/         ← ElastiCache cluster, subnet groups
│   ├── kafka/         ← MSK cluster, topics, IAM
│   ├── networking/    ← VPC, subnets, security groups, NAT
│   ├── cdn/           ← CloudFront distributions, S3 buckets
│   └── monitoring/    ← Datadog agent, log groups, alarms
├── environments/
│   ├── staging/
│   │   └── main.tf    ← Calls modules with staging sizing (t3/r6g.medium)
│   └── production/
│       ├── my/        ← Malaysia environment
│       │   └── main.tf
│       └── sg/        ← Singapore environment
│           └── main.tf
└── global/
    └── main.tf        ← Route53, ACM certificates, ECR repos
```

### 11.4 CI/CD Pipeline

```
Developer Push → GitHub PR
     │
     ▼
GitHub Actions (CI) — runs on every PR
  ├── ESLint + TypeScript check
  ├── Unit tests (Jest)
  ├── Integration tests (Docker Compose: service + postgres + redis)
  ├── SAST security scan (Semgrep)
  ├── Container vulnerability scan (Trivy)
  ├── Build Docker image
  └── Push to ECR with commit SHA tag

PR Merged to main
  └── ArgoCD detects image tag change in GitOps repo
      ├── Auto-deploy to staging (no approval)
      └── Manual approval gate → production deploy

Environments:
  local     → docker compose up (full stack locally)
  staging   → EKS (1 replica, shared dev RDS schema)
  production → EKS (2+ replicas, dedicated RDS Multi-AZ)
```

### 11.5 Observability

```
Service → OpenTelemetry SDK
              ├── Traces  → Datadog APM
              ├── Metrics → Datadog Metrics
              └── Logs    → Datadog Logs (structured JSON)

Key Dashboards:
  - POS Transaction Rate (orders/min per outlet)
  - Payment Success Rate (target >99.5%)
  - API P95 Latency per service (target <200ms)
  - Kafka Consumer Lag per topic (target <5s)
  - Inventory Sync Accuracy (theoretical vs actual variance %)
  - DB CPU & Connection Pool (alert >80%)

PagerDuty Alerts:
  P1 → Payment failure rate >1% for 5 min
  P1 → Payroll run failed
  P1 → DB unreachable
  P2 → POS offline >5 min (detected via heartbeat)
  P2 → Inventory sync lag >10 min
  P2 → DB CPU >80% sustained 10 min
  P3 → Low stock alert (to outlet manager, not oncall)
```

---

## 12. Security Architecture

### 12.1 Security Controls

| Layer | Control |
|---|---|
| Network | VPC per nation, no public DB endpoints, WAF on ALB, AWS Shield Standard |
| Identity | Keycloak OIDC, JWT 15-min expiry, refresh token rotation, MFA for Finance/Admin |
| Authorization | RBAC enforced at API Gateway AND service level (defense in depth) |
| Data at Rest | AES-256, KMS-managed keys per nation |
| Data in Transit | TLS 1.3 everywhere, mTLS between internal services (via Istio in Phase 3) |
| Secrets | Zero hardcoded secrets — AWS Secrets Manager + HashiCorp Vault only |
| PII Encryption | IC numbers and bank accounts encrypted at application layer (pgcrypto) |
| POS Sessions | Tokens stored in OS Keychain, not localStorage |
| Payment Data | Tokenized via payment gateway — PAN never touches our systems (PCI-DSS) |
| Audit | Immutable audit log for every data mutation |
| SAST | Semgrep in CI pipeline on every PR |
| Container Scan | Trivy scans all images before push to ECR |
| Penetration Testing | Quarterly external pentest |
| DAST | OWASP ZAP in CI on staging environment |

### 12.2 Security Gaps to Fix Before Build

| Gap | Risk | Fix |
|---|---|---|
| IC / bank data plaintext | High | pgcrypto field-level encryption before insert |
| No rate limiting on auth endpoints | Medium | Keycloak brute-force + Kong rate limit plugin |
| Electron POS token storage | Medium | OS Keychain API (keytar library) |
| No defined data deletion workflow | Medium | PDPA right-to-erasure endpoint: `DELETE /api/v1/crm/customers/:id` |

---

## 13. Multi-Nation Compliance

### 13.1 Data Sovereignty

| Nation | Regulation | Requirement |
|---|---|---|
| Malaysia | PDPA 2010 | Customer PII stored in MY only, consent required, DPO appointed |
| Singapore | PDPA 2012 | Same — separate SG data cluster |
| Thailand | PDPA 2019 | Separate TH data cluster when expanded |
| EU (future) | GDPR | Right to erasure, data portability, DPA registration |

### 13.2 Statutory Payroll Rules

| Nation | Contributions | Engine Config |
|---|---|---|
| Malaysia | EPF: employee 11%, employer 13% (reduces at age 55/60) | `MY_payroll_rules.json` |
| Malaysia | SOCSO: employee 0.5%, employer 1.75% (income <RM4,000) | |
| Malaysia | EIS: employee 0.2%, employer 0.2% | |
| Malaysia | PCB (income tax): LHDN annual table lookup | |
| Malaysia | HRDF: employer 1% (>=10 employees) | |
| Singapore | CPF: employee up to 20%, employer up to 17% (age-banded) | `SG_payroll_rules.json` |
| Singapore | SDL: employer S$2/month per employee | |

> All payroll rules stored as JSON config files. Adding a new nation = adding one config file. No code changes required.

### 13.3 Tax Compliance

| Nation | Tax | Rate | Engine |
|---|---|---|---|
| Malaysia | Sales & Service Tax (SST) | 6% on taxable services | MY tax rules config |
| Malaysia | Service Charge | 10% (outlet discretion) | Outlet config flag |
| Malaysia | e-Invoicing (MyInvois) | Mandatory from 2025 | MyInvois API adapter |
| Singapore | Goods & Services Tax (GST) | 9% | SG tax rules config |
| Singapore | e-Invoicing | Peppol network | Peppol adapter |

### 13.4 Halal Certification (Malaysia)

| Concern | Approach |
|---|---|
| Outlet-level cert | Stored in compliance registry with JAKIM cert number and expiry |
| Ingredient-level | `is_halal BOOLEAN` and `halal_cert_no VARCHAR(50)` on ingredients table |
| Alert | 90-day, 60-day, 30-day expiry notifications to outlet manager + compliance team |
| Source | Sourced directly from JAKIM portal — not self-reported |
| POS display | Halal logo shown on receipt if outlet is halal-certified |

### 13.5 Food Safety Licensing

| License | Authority | Tracking |
|---|---|---|
| Food premises license | MOH Malaysia / NEA Singapore | Compliance registry, expiry alert |
| Food handler certification | Ministry of Health | Per employee, training module (M27) |
| Liquor license (bar outlets) | DBKL / SLA | Compliance registry, operating hour constraints in POS |
| Fire certificate | BOMBA Malaysia / SCDF Singapore | Compliance registry |

---

## 14. Sprint Schedule

### 14.1 Team Composition (Hybrid Model — Recommended)

| Role | Count | Monthly Salary | Notes |
|---|---|---|---|
| Tech Lead / Architect | 1 | MYR 15,000 | Owns all architectural decisions |
| Senior Backend Engineer | 2 | MYR 10,000 each | One per 3–4 domains |
| Mid Backend Engineer | 2 | MYR 7,000 each | Implementation under senior guidance |
| Frontend Engineer (Web) | 1 | MYR 8,000 | Next.js dashboard |
| DevOps Engineer | 1 | MYR 9,000 | Infra, CI/CD, K8s |
| QA / BA (combined) | 1 | MYR 7,000 | Test plans + requirement clarification |
| **Total** | **8** | **MYR 73,000** | Plus EPF/SOCSO ~MYR 9,700 |

> POS (Electron) and Mobile App (React Native) built by backend engineers with frontend support, plus AI-assisted code generation.

### 14.2 Sprint Cadence

```
Each sprint = 2 weeks

Week A (Build):
  Day 1–3  → Code generation and implementation
  Day 4–5  → Unit tests, API documentation, internal review

Week B (Test & Integrate):
  Day 1–2  → You run the code, test happy path
  Day 3    → Edge case testing, issue reporting
  Day 4–5  → Bug fixes, re-verification, sprint close
```

### 14.3 Full Schedule

```
SPRINT  WEEK    MODULE                              MILESTONE
────────────────────────────────────────────────────────────────────────────
 1–2    1–4     M0: Foundation & IAM               Dev environment live
 3–4    5–8     M1: Ops Core + M17: Legal + M21: HACCP
 5–7    9–14    M2: POS Terminal (Electron)
        9–14    M2a: Mobile App (React Native)    ✦ MILESTONE 1 — Week 14
                                                    First outlet live:
                                                    POS + Menu + Tables
                                                    + KDS + Finance Core
 8–9    15–18   M3: Finance Core
10–11   19–22   M4: Finance Advanced + M22: Treasury
12–13   23–26   M5: HR Core + M18: Assets + M26: Recruitment
14–15   27–30   M6: HR Workforce + M19: Lease + M23: Incidents + M27: Training
16–17   31–34   M7: Payroll Engine + M20: Franchise  ✦ MILESTONE 2 — Week 34
                                                      Back-office live:
                                                      HR + Payroll + Finance AP/AR
18–19   35–38   M8: Inventory & Recipes
20–21   39–42   M9: Procurement + M25: IT Helpdesk ✦ MILESTONE 3 — Week 42
                                                    Full operations live:
                                                    SCM + Procurement
   22   43–44   M10: Sales & Analytics
23–24   45–48   M11: CRM & Loyalty
        45–48   M24: Online Ordering & Kiosk
   25   49–50   M12: Marketing Campaigns
   26   51–52   M13: Admin Portal + M28: Advanced BI ✦ MILESTONE 4 — Week 52
                                                      Growth layer live:
                                                      CRM + Loyalty + Marketing
 4–26   8–52    M14: Infrastructure (parallel)
27–28   53–56   M15: Third-Party Integrations
29–30   57–60   M16: QA, Security & Hardening     ✦ PHASE COMPLETE — Week 60
        61–78   [Buffer: 2nd nation onboarding,   ✦ PRODUCTION — Week 78
                 performance tuning,
                 additional nation payroll engine]
────────────────────────────────────────────────────────────────────────────
TOTAL: 78 WEEKS / 18 MONTHS
```

### 14.4 Phase Go-Live Gates

| Milestone | Week | Go/No-Go Criteria |
|---|---|---|
| **Milestone 1** — First outlet live | 14 | POS processes real orders, KDS displays correctly, Z-report balances, receipt prints |
| **Milestone 2** — Back-office live | 34 | Staff on roster, attendance tracked, payroll processed and validated vs manual, AP invoices approved |
| **Milestone 3** — Full operations | 42 | Inventory deducted accurately on sales, PO-GRN-Invoice matched, variance report <2% |
| **Milestone 4** — Growth layer | 52 | Loyalty cards in customer hands, campaigns sent, BI dashboards live |
| **Production** — All modules | 78 | All integrations live, load test passed, security review signed off, UAT complete |

---

## 15. Cost Breakdown

### 15.1 Three Scenarios

| Scenario | Team | Duration | Monthly Burn | Total |
|---|---|---|---|---|
| A. Software House (outsourced) | 13 people | 18 months | MYR 537,000 | **MYR 9.7M** |
| B. Full In-House Team (employed) | 13 people | 18 months | MYR 150,500 | **MYR 2.7M** |
| C. Hybrid + AI (recommended) | 8 people | 18 months | MYR 87,750 | **MYR 1.6M** |

### 15.2 Scenario C — Full Cost Detail (Recommended)

| Category | Monthly | 18 Months |
|---|---|---|
| Salaries (8 staff) | MYR 73,000 | MYR 1,314,000 |
| Employer EPF (13%) + SOCSO + EIS | MYR 9,700 | MYR 174,600 |
| AWS Infrastructure (pilot scale) | MYR 10,000 | MYR 180,000 |
| Tooling (Datadog, MSK, GitHub, Keycloak) | MYR 5,000 | MYR 90,000 |
| Recruitment (spread over month 1–2) | MYR 2,000 | MYR 36,000 |
| Equipment (laptops, monitors, test hardware) | MYR 1,500 | MYR 27,000 |
| Miscellaneous (training, travel, legal) | MYR 2,000 | MYR 36,000 |
| **Total Monthly Burn** | **MYR 103,200** | |
| **Total 18-Month Build Cost** | | **MYR 1,857,600** |

### 15.3 AWS Infrastructure Cost Breakdown (Pilot)

| Service | Spec | Monthly (USD) | Monthly (MYR) |
|---|---|---|---|
| EKS Cluster | 3 × t3.large nodes | USD 150 | MYR 710 |
| RDS PostgreSQL | db.r6g.large Multi-AZ | USD 480 | MYR 2,270 |
| ElastiCache Redis | cache.r6g.large | USD 220 | MYR 1,040 |
| MSK Kafka | 3 × kafka.m5.large | USD 600 | MYR 2,840 |
| S3 Storage | 500GB | USD 12 | MYR 57 |
| CloudFront | 1TB transfer | USD 85 | MYR 402 |
| ALB + WAF | Standard | USD 80 | MYR 379 |
| Data Transfer | Est. 2TB | USD 180 | MYR 852 |
| Misc (ECR, Secrets, CloudWatch) | — | USD 120 | MYR 568 |
| **Total** | | **USD 1,927** | **~MYR 9,118** |

### 15.4 Phase-by-Phase Budget Gates

| Phase | Months | Cumulative Spend | Budget Release Condition |
|---|---|---|---|
| Phase 1 | 1–6 | MYR 619,200 | PO signed, team hired |
| Phase 2 | 7–12 | MYR 1,238,400 | Milestone 1 achieved — first outlet live |
| Phase 3 | 13–16 | MYR 1,651,200 | Milestone 2 achieved — payroll processed |
| Phase 4 | 17–18 | MYR 1,857,600 | Milestone 3 achieved — procurement live |

> **Recommendation:** Do not commit full 18-month budget upfront. Release phase by phase against milestones. This reduces risk and gives business leverage over delivery.

### 15.5 Cost Reduction Options

| Option | Saving | Trade-off |
|---|---|---|
| Buy SaaS HR/Payroll (Kakitangan/HReasily) + integrate | MYR 200–300K | Ongoing SaaS subscription MYR 3–8K/month |
| Use Render/Railway instead of AWS EKS | MYR 100–150K | Less control, vendor risk |
| Defer M24 (online ordering) — use GrabFood only initially | MYR 80–100K | 30% commission on delivery orders |
| Use Metabase (free) instead of Power BI | MYR 20–40K | Less enterprise reporting capability |
| Reduce team by 1 engineer, extend timeline 2 months | MYR 50–80K | Slower delivery |

### 15.6 5-Year Total Cost of Ownership

| Year | Build | Infrastructure | Support Team (2 engineers) | Total |
|---|---|---|---|---|
| Year 1 (build) | MYR 1,857,600 | MYR 110,000 | — | MYR 1,967,600 |
| Year 2 | — | MYR 200,000 | MYR 360,000 | MYR 560,000 |
| Year 3 | — | MYR 300,000 | MYR 380,000 | MYR 680,000 |
| Year 4 | — | MYR 400,000 | MYR 400,000 | MYR 800,000 |
| Year 5 | — | MYR 500,000 | MYR 420,000 | MYR 920,000 |
| **5-Year Total** | | | | **MYR 4,927,600** |

> SAP S/4HANA 5-year equivalent: MYR 3–5M license + MYR 3–5M implementation + MYR 1–2M annual maintenance = **MYR 11–16M**. Custom build is significantly cheaper at scale.

---

## 16. Risk Register

| # | Risk | Probability | Impact | Mitigation Strategy |
|---|---|---|---|---|
| R1 | POS offline sync conflicts produce incorrect orders | High | High | Invest in idempotency keys and reconciliation engine in M2. Do not cut corners. Load test sync under 72-hour disconnect scenario. |
| R2 | PCB income tax calculation errors | High | High | Validate every payroll run against LHDN PCB calculator before going live. Build automated comparison test. |
| R3 | MyInvois (LHDN) API instability | Medium | High | Build e-invoicing with retry queue and DLQ. LHDN sandbox is unreliable — test with real transactions in staging. |
| R4 | Scope creep from business teams mid-sprint | High | Medium | Phase gate process: no new requirements accepted mid-sprint. All changes queue for next phase. |
| R5 | Key engineer resigns mid-build | Medium | High | Document all design decisions in this file. No single-person knowledge silos. Pair program on critical modules (M2 POS, M7 Payroll). |
| R6 | AWS cost overrun | Medium | Medium | Set billing alert at 80% of monthly budget. Right-size instances. Use Reserved Instances after 3 months of stable load. |
| R7 | Payment gateway sandbox ≠ production behaviour | Medium | Medium | Test with real small-value transactions in production sandbox early (not only mock/sandbox environment). |
| R8 | Halal certification data incorrectly entered | Low | High | Source data directly from JAKIM e-Halal portal. Do not accept self-reported values. |
| R9 | POS performance degrades at lunch peak | Medium | High | Load test M2 with k6 simulating 50 concurrent cashiers before any outlet go-live. Target <200ms p99. |
| R10 | Customer PII leaks across nation boundary | Low | Critical | Automated integration test: assert no cross-nation PII query is possible. Nation code embedded in every DB query and validated at service layer. |
| R11 | Recipe ingredient unit conversion errors | Medium | Medium | Standardise units at ingredient level. Build conversion table (kg↔g↔portion↔bottle↔ml). Test food cost variance after 1 week live. |
| R12 | 3-way matching rejects valid invoices | Medium | Low | Define tolerance rules with finance team before build (±5% quantity variance, ±2% price variance). |
| R13 | Biometric device SDK compatibility | Low | Medium | Test SDK with target hardware (fingerprint scanner brand) in M6 before committing to integration. |
| R14 | GrabFood/Foodpanda API changes | Medium | Low | Abstract delivery integrations behind an adapter pattern. Changes to one platform require no change to core. |

---

## 17. Key Decisions Register

| # | Decision | Choice | Rationale |
|---|---|---|---|
| D1 | Architecture style | Microservices (DDD) | Each domain scales and deploys independently |
| D2 | Cross-domain integration | Kafka event bus | Decouples producers from consumers — resilient to consumer downtime |
| D3 | Primary data store | PostgreSQL | ACID, relational, team-familiar, strong ecosystem |
| D4 | POS platform | Electron + React | Native desktop, offline SQLite, receipt printer and cash drawer access |
| D5 | Finance persistence | Event sourcing | Immutable audit trail, temporal queries, replay capability |
| D6 | Data residency | Per-nation DB clusters | Data sovereignty compliance by architecture, not policy |
| D7 | Backend framework | NestJS (Node.js) | Team uniformity, TypeScript, strong DI and module system |
| D8 | Analytics store (pilot) | ClickHouse | 60–70% cost saving vs Snowflake at pilot scale |
| D9 | Analytics store (scale) | Snowflake (at 200+ outlets) | Managed, elastic, multi-nation consolidation |
| D10 | Auth provider | Keycloak (self-hosted) | No per-user licensing cost, full control, OIDC compliant |
| D11 | Service mesh | Deferred to Phase 3 | Istio adds operational complexity not justified at <50 outlets |
| D12 | Tax/payroll rules | Config files, not code | New nation = one JSON config file. No code deployment required. |
| D13 | Budget release | Phase-gated | Business milestones gate each budget tranche — reduces financial risk |
| D14 | Build vs buy | Build custom | No off-the-shelf ERP covers POS + ASEAN compliance + full stack |
| D15 | Go-live strategy | Phase delivery | First outlet live at Month 6 — validate with real data before scaling |
| D16 | Team model | Hybrid (8 people + AI) | 70% cost saving vs software house, 40% saving vs full in-house |
| D17 | API versioning | Date-based (`API-Version: 2026-06-20`) | Clear deprecation timeline, no v1/v2 confusion |
| D18 | MongoDB for CRM | MongoDB Atlas | Flexible schema for evolving customer event data |
| D19 | Mobile app | React Native (Expo) | Share 80% code with web frontend, single team |
| D20 | Container registry | AWS ECR | Native EKS integration, IAM-based auth |

---

## 18. Open Questions

**All questions answered by Jack (Tech Lead) on 20 June 2026.** See Section 0 for full impact analysis.

| # | Question | Answer | Status |
|---|---|---|---|
| Q1 | Franchise or company-owned? | Both coexist | ✅ Answered — M20 IN SCOPE |
| Q2 | Which nations in pilot? | MY only | ✅ Answered — single-region, EPF/SST/MyInvois |
| Q3 | Existing systems? | SIS POS + Excel + WhatsApp | ✅ Answered — M29 migration added |
| Q4 | Tech Lead? | Jack | ✅ Answered — build can start |
| Q5 | Commissary or per-outlet kitchen? | Central commissary (sauce/marination/cutting/vacuum/freezing) | ✅ Answered — two-tier BOM, commissary production module |
| Q6 | Own or 3rd-party delivery? | Own fleet | ✅ Answered — M24 expanded with fleet management |
| Q7 | Base currency? | MYR | ✅ Answered — all ledgers and consolidation in MYR |
| Q8 | DPO appointed? | No | ⚠️ **ACTION REQUIRED** — appoint DPO before M11 CRM goes live |

### Remaining Actions Before Build Starts

| Action | Owner | Deadline | Blocker For |
|---|---|---|---|
| Appoint Data Protection Officer (DPO) | Jack / Legal | Before Month 5 | M11 CRM, M5 HR (employee data) |
| Extract SIS POS data (sales history, menu, pricing) | Jack + SIS vendor | Week 1 | M29 migration |
| Collect all Excel HR files from HR team | Jack | Week 1 | M29 migration |
| Collect Excel chart of accounts + trial balance | Jack + Finance team | Week 1 | M29 migration |
| List all active WhatsApp suppliers with contact info | Jack + Ops team | Week 2 | M9 vendor onboarding |
| Set up AWS account | Jack | Week 1 | M14 infrastructure |
| Register GitHub organisation | Jack | Week 1 | All modules |
| Register company domain for system | Jack | Week 1 | M14, email campaigns |

---

## 19. Non-Functional Requirements

| NFR | Target | Notes |
|---|---|---|
| POS transaction latency | <200ms (p99) | Measured from submit to confirmation |
| API availability (non-POS) | 99.95% uptime | Excludes planned maintenance windows |
| POS offline resilience | Full operation 72 hours without connectivity | SQLite local store |
| Finance data durability | 99.9999% | Event sourced + Multi-AZ RDS + S3 backup |
| Report generation (outlet level) | <30 seconds | P&L, Z-report, inventory variance |
| Report generation (nation level) | <5 minutes | Consolidated from ClickHouse DWH |
| Max concurrent POS terminals | 500 per nation (pilot: 200) | HPA scales pods |
| Max concurrent outlets | 500 per nation (pilot: 50) | |
| Max concurrent users (dashboard) | 1,000 simultaneous | |
| Payroll calculation time | <2 minutes for 500 employees | Background job |
| Data retention — Finance | 7 years | Regulatory requirement (MY: LHDN, SG: IRAS) |
| Data retention — Operations | 3 years | |
| Data retention — CRM | 2 years (or per consent) | PDPA compliance |
| RTO (Recovery Time Objective) | <4 hours | Business resumes after major failure |
| RPO (Recovery Point Objective) | <1 hour | Maximum acceptable data loss |
| PCI DSS | Level 3 compliant | Payment tokenization — no PAN storage |
| Backup frequency | Daily RDS snapshots + continuous WAL | Point-in-time recovery to any second |

### Key F&B Performance KPIs Tracked

| KPI | Formula | Target |
|---|---|---|
| RevPASH | Revenue ÷ (Available Seats × Hours Open) | Benchmark vs industry |
| Food Cost % | Food cost ÷ Food revenue | 28–35% |
| Labor Cost % | Labor cost ÷ Total revenue | 25–35% |
| EBITDA per Outlet | Outlet revenue − (COGS + Labor + Rent + Overhead) | >15% margin |
| Table Turn Rate | Tables served ÷ Available tables per service | >2.5x lunch, >1.8x dinner |
| Waste % | Waste value ÷ Food purchased × 100 | <5% |
| Customer Lifetime Value | Avg spend × Avg visits/year × Avg tenure years | Track trend |
| Absenteeism Rate | Absent shifts ÷ Total scheduled shifts × 100 | <3% |
| Void Rate | Voided items value ÷ Total sales × 100 | <1% (flag >2%) |
| Inventory Variance % | (Theoretical − Actual) ÷ Theoretical × 100 | <2% |

---

## 20. Recommended Next Steps

### Immediate (This Week) — Jack's Action List

- [ ] **Appoint DPO or identify candidate** — required before Month 5 (before HR/CRM goes live)
- [ ] Request SIS POS data export from SIS vendor (sales history, menu, pricing, void records)
- [ ] Collect all HR Excel files (employee list, salary, leave records)
- [ ] Collect Finance Excel (chart of accounts, last trial balance)
- [ ] List all WhatsApp suppliers: name, phone, what they supply, payment terms
- [ ] Confirm Phase 1 budget (MYR 619,200) approved and available
- [ ] Begin hiring 2 Backend Engineers and 1 DevOps (or confirm hybrid AI-only model)

### Week 1 — Infrastructure Setup

- [ ] Register AWS account, create IAM admin user, set billing alert at MYR 15,000/month
- [ ] Create GitHub organisation, initialise private monorepo (`fnb-platform`)
- [ ] Purchase domain name (e.g., `yourbrand-ops.com.my`)
- [ ] Set up project management tool (Linear recommended) with Phase 1 tickets
- [ ] **Start M29 Data Migration workstream in parallel:**
  - [ ] Audit SIS POS export format (CSV? SQL dump?)
  - [ ] Map SIS menu items to new system SKU format
  - [ ] Validate Excel HR data (are there duplicate ICs? Missing fields?)
  - [ ] Identify commissary vs outlet-level ingredients in existing Excel inventory

### Week 2–4 — Module 0: Foundation

- [ ] Monorepo scaffolding: `apps/ops-service`, `apps/hr-service`, `apps/finance-service`, `apps/scm-service`, `apps/crm-service`, `apps/iam-service`, `apps/web`, `apps/pos`, `apps/mobile`
- [ ] Docker Compose: PostgreSQL + Redis + Kafka + all services + Keycloak
- [ ] All foundation SQL migrations (tenancy hierarchy — Section 8.1)
- [ ] IAM Service: register, login, JWT, refresh, RBAC, audit log
- [ ] Tenant hierarchy with `outlet_type` field (`company_owned` / `franchised`)
- [ ] Kong API Gateway configuration
- [ ] **Demo gate:** Create a nation → brand → region → outlet (franchised) → login as outlet manager → login as franchisee (sees only own outlet)

### Month 2 — Module 1: Operations Core + M17 + M21

- [ ] Menu management API (with two-tier structure: commissary products + local items)
- [ ] Table and floor plan management
- [ ] Order lifecycle engine
- [ ] KDS WebSocket server
- [ ] Legal & compliance registry (M17): halal cert, food license, liquor license
- [ ] HACCP daily checklist builder (M21): temperature log, opening/closing checklist
- [ ] **Demo gate:** Place a full order via API, verify KDS receives it, add HACCP log entry

### Month 3–4 — Module 2: POS Terminal + Mobile App

- [ ] Electron POS app (offline-first, SQLite, receipt printer, cash drawer)
- [ ] Two-tier menu display: commissary packs + local add-ons (beverage, garnish)
- [ ] React Native staff app: schedule view, clock-in, leave request, announcements
- [ ] **Demo gate:** Process full offline order cycle — disconnect internet, take 3 orders, reconnect, verify sync

### Month 5–6 — Module 3: Finance Core + Milestone 1

- [ ] Chart of accounts (import from Excel trial balance — M29 migration)
- [ ] Journal auto-post from `ops.order.completed` event
- [ ] SST 6% + service charge 10% tax engine
- [ ] Z-report PDF generation
- [ ] Opening balance import from Excel accounting
- [ ] **MILESTONE 1 GATE (Week 14):**
  - 1 real outlet live on new POS
  - SIS POS decommissioned at that outlet
  - Z-report from new system reconciles vs cash in drawer
  - HACCP log completed for 1 full day
  - Franchise outlet data visible only to franchisee, not other outlets

### Months 7–9 — Phase 2: Finance Advanced + HR + Payroll

- [ ] AP/AR, multi-currency FX, period locking, consolidated P&L (M4)
- [ ] Employee data migrated from Excel (M29 + M5)
- [ ] Scheduling, attendance, leave (M6)
- [ ] EPF/SOCSO/EIS/PCB payroll engine for MY (M7)
- [ ] **Payroll validation gate:** Run parallel payroll (new system + manual Excel) for 1 month. Both must match to within MYR 1.00 per employee.

### Months 10–12 — Phase 2: Commissary + Procurement

- [ ] Central commissary module: production orders, two-tier BOM, batch tracking, cold storage, distribution orders (M8 expanded)
- [ ] Outlet receiving from commissary (GRN for commissary packs)
- [ ] Local supplier procurement for outlets (beverages, garnishes)
- [ ] Vendor onboarding from WhatsApp list (M9)
- [ ] 3-way matching for local supplier invoices
- [ ] **MILESTONE 3 GATE (Week 42):** Commissary raises production order, packs distributed to outlet, outlet inventory deducted on sale — full chain verified with no manual steps

### Months 13–16 — Phase 3: CRM + Loyalty + Fleet

- [ ] **DPO must be confirmed before this phase begins**
- [ ] Customer profiles, loyalty program, tier engine (M11)
- [ ] Online ordering (web + QR at table) (M24)
- [ ] Driver app, GPS tracking, proof of delivery, fleet management (M24)
- [ ] Marketing campaigns — WhatsApp Business API integration (M12)
- [ ] Franchise royalty engine live — auto-calculate and invoice franchisees monthly (M20)

### Months 17–18 — Phase 4: Integrations + Go-Live

- [ ] Payment gateways: Stripe, TNG, GrabPay (M15)
- [ ] MyInvois e-invoicing — LHDN mandatory (M15)
- [ ] GrabFood/Foodpanda inbound orders (M15)
- [ ] End-to-end load test: 50 concurrent POS terminals (k6)
- [ ] Security penetration test (external firm)
- [ ] Full UAT at 3 outlets (1 company-owned, 1 franchised, 1 commissary-adjacent)
- [ ] **PRODUCTION GO-LIVE (Week 78)**

---

## Appendix A: System-at-a-Glance Card

```
┌─────────────────────────────────────────────────────────────────────────┐
│      MULTI-NATION F&B MANAGEMENT SYSTEM — MASTER SUMMARY CARD           │
├─────────────────────────────────────────────────────────────────────────┤
│ System Type   : Vertical ERP (purpose-built for multi-nation F&B)       │
│ Pilot Nation  : Malaysia (MY) only — MYR base currency                  │
│ Outlet Types  : Company-owned + Franchise coexist                        │
│ Pilot Outlets : <50 (scalable to 500+ per nation)                       │
│ Modules       : 29 (16 core + 12 additional + M29 Data Migration)       │
│ Architecture  : Microservices + Event-Driven (Kafka)                    │
│ POS           : Offline-first Electron (72-hour offline resilience)     │
│ Finance       : Event-sourced ledger, SOX-ready audit trail             │
│ Compliance    : PDPA (MY/SG), SST (MY), GST (SG), EPF/SOCSO (MY)      │
│                 CPF (SG), MyInvois (MY), Halal (JAKIM), HACCP          │
├─────────────────────────────────────────────────────────────────────────┤
│ Frontend      : Next.js 15 · React Native · Electron · React PWA       │
│ Backend       : NestJS (Node.js) · Python (Payroll/Tax)                 │
│ Databases     : PostgreSQL · Redis · MongoDB · ClickHouse               │
│ Events        : Apache Kafka (AWS MSK)                                  │
│ Cloud         : AWS EKS · Terraform · ArgoCD · Datadog                 │
│ Auth          : Keycloak (OIDC/OAuth2) · JWT 15-min · RBAC             │
├─────────────────────────────────────────────────────────────────────────┤
│ Build Time    : 18 months (78 weeks)                                    │
│ Team Size     : 8 people (hybrid model) — recommended                   │
│ Total Cost    : MYR 1.86M (hybrid) · MYR 2.7M (full in-house)         │
│                 MYR 9.7M (outsourced) — NOT recommended                 │
├─────────────────────────────────────────────────────────────────────────┤
│ Milestone 1   : Week 14  — First outlet live (POS + Finance Core)      │
│ Milestone 2   : Week 34  — HR + Payroll + Finance AP/AR live           │
│ Milestone 3   : Week 42  — Procurement + Inventory live                │
│ Milestone 4   : Week 52  — CRM + Loyalty + Marketing live              │
│ Production    : Week 78  — All integrations, UAT signed off            │
├─────────────────────────────────────────────────────────────────────────┤
│ Supply Chain  : Two-tier — Central Commissary → Outlet (last-step only) │
│ Delivery      : Own fleet — driver app, GPS, proof of delivery           │
│ Migration     : SIS POS + Excel HR/Accounting + WhatsApp vendors        │
│ Tech Lead     : Jack                                                     │
├─────────────────────────────────────────────────────────────────────────┤
│ Top 3 Risks   : 1. POS offline sync conflicts (M2) — HIGH              │
│                 2. Payroll PCB calculation accuracy (M7) — HIGH        │
│                 3. MyInvois API instability (M15) — HIGH               │
│ ⚠️ URGENT     : DPO not appointed — required before M11 CRM go-live    │
└─────────────────────────────────────────────────────────────────────────┘
```

---

*Document maintained in: `C:\claude\management_webapp\SYSTEM_PLAN.md`*
*Last updated: 20 June 2026*
*Next review: Before Module 0 build kick-off*
