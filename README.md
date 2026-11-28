# LifeFlow – Online Blood Bank Management Portal

[![React 19](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.4-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-17%20LTS-ED8B00?logo=openjdk&logoColor=white)](https://www.oracle.com/java/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **LifeFlow** is an enterprise-grade, centralized healthcare portal designed to bridge the gap between voluntary blood donors, patient requesters, accredited hospitals, certified regional blood banks, and clinical administrators. Built with a high-availability architecture utilizing **React 19 + TypeScript** on the frontend, **Java 17 & Spring Boot 3.2** on the backend, and **PostgreSQL 15** with Flyway migrations.

---

## Table of Contents
1. [Problem Statement](#problem-statement)
2. [Key Features](#key-features)
3. [User Roles & Dashboards](#user-roles--dashboards)
4. [Tech Stack](#tech-stack)
5. [System Architecture](#system-architecture)
6. [Folder Structure](#folder-structure)
7. [Database Setup & Migrations](#database-setup--migrations)
8. [Installation & Execution Guide](#installation--execution-guide)
9. [REST API Documentation](#rest-api-documentation)
10. [Authentication & Concurrency Control](#authentication--concurrency-control)
11. [Screenshots & UI Walkthrough](#screenshots--ui-walkthrough)
12. [Future Enhancements](#future-enhancements)
13. [Academic Capstone Notice](#academic-capstone-notice)

---

## Problem Statement

In conventional emergency healthcare operations, finding compatible blood units during acute crises (e.g., trauma surgeries, postpartum hemorrhages, oncological transfusions) suffers from severe systemic bottlenecks:
- **Lack of Unified Visibility**: Hospitals and patients lack visibility into blood availability across regional blood banks.
- **Race Conditions & Double Allocation**: Concurrent requests frequently compete for the same physical blood units without transactional locks.
- **Shelf-Life Expiry & Wastage**: Blood components have strictly limited shelf lives (Platelets: 5 days; PRBC: 42 days; FFP: 365 days). Without automated expiry tracking, units are wasted or expired units risk cross-matching.
- **Screening & Traceability Gaps**: Traditional record-keeping lacks immutable audit trails for 5-point pathogen testing and unit issuance tracking.

**LifeFlow** resolves these challenges through ACID-compliant relational persistence, pessimistic row-level locking for atomic reservations, automated component shelf-life calculation, and role-based workflows for all healthcare stakeholders.

---

## Key Features

- **Interactive 3D Procedural Visualization**: Procedural Three.js organic pulsating blood drop visual with transmission materials, particle orbits, and fluid simulation.
- **Real-Time Inventory Matrix**: 2D compatibility and availability matrix covering all 8 ABO/Rh blood groups (A+, A-, B+, B-, AB+, AB-, O+, O-) across 5 component types (Whole Blood, PRBC, Platelets, FFP, Cryoprecipitate).
- **Automated Shelf-Life & Expiry Countdown**: Inward blood units automatically compute expiration based on component biology with amber alerts for stock expiring within 7 days.
- **5-Point Pathogen Laboratory Clearance**: Mandatory pre-release screening verification for HIV 1/2, Hepatitis B (HBsAg), Hepatitis C (HCV), Syphilis (VDRL), and Malaria.
- **Pessimistic Row-Level Locking**: Atomic unit reservation using PostgreSQL `SELECT ... FOR UPDATE` ensuring two simultaneous orders never lock the same blood unit.
- **6-Stage Requisition Tracker**: Visual progression pipeline (`PENDING` $\rightarrow$ `UNDER_REVIEW` $\rightarrow$ `APPROVED` $\rightarrow$ `PARTIALLY_FULFILLED` $\rightarrow$ `FULFILLED` / `REJECTED` / `CANCELLED`).
- **90-Day Donor Recovery Interval**: Enforces clinical recovery windows between donations with automated eligibility countdowns.
- **Appointment Scheduling Engine**: Validated time-slot booking system preventing duplicate bookings and enforcing forward-looking dates.
- **Digital Donation Certificates**: Tamper-proof certificate generation with unique verification serial codes and downloadable PDF format.
- **Security & Compliance Audit Trail**: Immutable transaction logs capturing user actions, IP addresses, entity mutations, and timestamps.

---

## User Roles & Dashboards

| Role | Persona | Permissions & Capabilities |
|---|---|---|
| `ADMIN` | **System Administrator** | Facility accreditation approval (verify hospitals & blood banks), user account lifecycle (activation/deactivation), live PostgreSQL system analytics, CSV reporting, immutable security audit logs. |
| `DONOR` | **Voluntary Blood Donor** | 90-day donation interval countdown, appointment scheduling at verified blood banks, past donation history with vitals (hemoglobin g/dL, BP), verifiable digital donation certificate generation. |
| `REQUESTER` | **Patient / Family Requester** | Search unreserved live blood inventory, submit urgent/routine requisitions, track 6-stage lifecycle, view issued blood unit barcodes for hospital verification. |
| `BLOOD_BANK_STAFF` | **Laboratory Specialist** | Inward unit intake, 5-point pathogen screening, stock status management (Quarantine, Discard, Release), concurrency-safe reservation, cross-match issuance. |
| `HOSPITAL_STAFF` | **Trauma / ICU Liaison** | Emergency patient requisition desk, department consumption logs, blood bank dispatch tracking, hospital accreditation profile management. |

---

## Tech Stack

### Frontend
- **Framework**: React 19 (v19.0.1) with TypeScript
- **Bundler & Dev Server**: Vite 8 with ES Module architecture
- **Styling**: Tailwind CSS 4 with clinical healthcare color palette
- **3D Graphics**: Three.js WebGL procedural shader visualizer
- **Icons & Animation**: Lucide React & Motion
- **Document Generation**: jsPDF & html2canvas for instant digital certificate export
- **State & HTTP**: React Context API, centralized Fetch client with automatic JWT injection

### Backend (Integrated Mode)
- **Runtime**: Java 17 / 21 LTS
- **Framework**: Spring Boot 3.2.4 (Spring Web, Spring Security, Spring Data JPA, Bean Validation, Actuator)
- **Security**: Stateless JWT (HMAC-SHA256, JJWT 0.12.5), BCrypt password hashing
- **ORM**: Hibernate 6.x / JPA with HikariCP connection pooling
- **Concurrency**: Spring Data JPA `@Lock(LockModeType.PESSIMISTIC_WRITE)` in serializable transactions
- **Database Migrations**: Flyway Core (`V1` to `V5` SQL scripts)
- **Documentation**: Springdoc OpenAPI 3.0 / Swagger UI

### Standalone Mock Server (Isolated Demo Mode)
- **Runtime**: Node.js v20+ / v24+
- **Framework**: Express.js with TypeScript (`tsx server.ts`)
- **Features**: Exact parity with Spring Boot REST API endpoints, in-memory transactional database, integrated Vite middleware

### Database
- **Engine**: PostgreSQL 15+ (Relational 3NF normalized schema)

---

## System Architecture

```
                          ┌─────────────────────────────────────┐
                          │     React 19 Frontend (SPA)         │
                          │   Vite + Tailwind CSS + Three.js    │
                          └──────────────────┬──────────────────┘
                                             │ HTTP / REST / JSON
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │    Spring Security (JWT HMAC-SHA256)        │
                      └──────────────────────┬───────────────────────┘
                                             │ Authenticated Requests
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │            Spring Boot 3.x REST API          │
                      │  Admin │ Auth │ Inventory │ Requests │ Donors │
                      └──────────────────────┬───────────────────────┘
                                             │ Service Layer
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │    Pessimistic Concurrency Controller       │
                      │    (@Lock: PESSIMISTIC_WRITE / FOR UPDATE)   │
                      └──────────────────────┬───────────────────────┘
                                             │ Spring Data JPA
                                             ▼
                      ┌──────────────────────────────────────────────┐
                      │            PostgreSQL 15 Database            │
                      │   Flyway Migrations (V1 -> V5) + ACID 3NF    │
                      └──────────────────────────────────────────────┘
```

---

## Folder Structure

```
lifeflow---online-blood-bank-management-portal/
├── backend/                                # Java Spring Boot 3 Backend
│   ├── pom.xml                             # Maven project dependencies & plugins
│   └── src/
│       ├── main/
│       │   ├── java/com/bloodbank/
│       │   │   ├── OnlineBloodBankApplication.java
│       │   │   ├── controller/             # REST Endpoints (Auth, Inventory, Requests, Admin, etc.)
│       │   │   ├── dto/                    # Request/Response Data Transfer Objects
│       │   │   ├── entity/                 # JPA Entities (User, BloodUnit, BloodRequest, etc.)
│       │   │   ├── exception/              # Global ControllerAdvice & Custom Exceptions
│       │   │   ├── repository/             # Spring Data JPA Repositories with custom queries
│       │   │   ├── security/               # JWT Authentication Filter, Provider & SecurityConfig
│       │   │   └── service/                # Business Logic, State Machine & Locking
│       │   └── resources/
│       │       ├── application.properties  # Spring Boot Config (env placeholders)
│       │       ├── application.properties.example
│       │       └── db/migration/           # Flyway SQL Migration Scripts
│       │           ├── V1__init_schema.sql
│       │           ├── V2__seed_synthetic_data.sql
│       │           ├── V3__sync_sequences_and_fix_seed_consistency.sql
│       │           ├── V4__create_certificates.sql
│       │           └── V5__add_quarantine_reason_to_blood_units.sql
│       └── test/                           # JUnit 5 & Mockito Service Unit Tests
├── src/                                    # React 19 Frontend
│   ├── api/
│   │   └── client.ts                       # Unified API Client with JWT bearer injection
│   ├── components/
│   │   ├── dashboards/                     # 5 Role-Specific Dashboards
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── DonorDashboard.tsx
│   │   │   ├── HospitalDashboard.tsx
│   │   │   ├── RequesterDashboard.tsx
│   │   │   └── StaffDashboard.tsx
│   │   ├── AuthModal.tsx                   # Login / Register Dialog
│   │   ├── DashboardLayout.tsx             # Responsive Navigation & Role Switcher
│   │   ├── LandingPage.tsx                 # Public Landing Page & Inventory Search
│   │   ├── Navbar.tsx                      # Header with Notifications & Profile
│   │   ├── NotificationModal.tsx           # Real-Time User Notifications
│   │   ├── TechDocsModal.tsx               # In-App Architecture & API Reference
│   │   └── ThreeBloodVisual.tsx            # Three.js 3D Blood Drop Animation
│   ├── context/
│   │   └── AuthContext.tsx                 # React Authentication State Context
│   ├── types/
│   │   └── index.ts                        # TypeScript Domain Definitions & Enums
│   ├── App.tsx                             # App Routing & Shell
│   ├── index.css                           # Tailwind CSS & Global Clinical Styling
│   └── main.tsx                            # React DOM Entrypoint
├── tests/                                  # Automated Integration & Workflow Test Suite
│   ├── appointmentWorkflow.test.ts         # 10-step appointment test script
│   ├── verify_certificates_workflow.ts
│   ├── verify_inventory_inward_workflow.ts
│   └── verify_staff_workflow.ts
├── .env.example                            # Safe environment variable template
├── .gitignore                              # Comprehensive Git exclusion rules
├── index.html                              # Vite HTML template
├── LifeFlow-BloodBank-Postman-Collection.json # Postman API Collection
├── package.json                            # Frontend and Node tooling dependencies
├── server.ts                               # Full Standalone Express Dev Server + Vite
├── tsconfig.json                           # TypeScript compiler configuration
└── vite.config.ts                          # Vite bundling configuration
```

---

## Database Setup & Migrations

The database is built on PostgreSQL with third normal form (3NF) relational design and automated Flyway migrations:

1. **`V1__init_schema.sql`**: Creates tables for `users`, `donor_profiles`, `blood_banks`, `hospitals`, `donations`, `blood_units`, `blood_requests`, `blood_reservations`, `inventory_transactions`, `notifications`, and `audit_logs`.
2. **`V2__seed_synthetic_data.sql`**: Seeds realistic initial data: certified blood banks, accredited hospitals, initial donors, inventory units, and admin credentials.
3. **`V3__sync_sequences_and_fix_seed_consistency.sql`**: Explicitly synchronizes PostgreSQL `BIGSERIAL` sequences with `setval(pg_get_serial_sequence(...))` to prevent primary key collision upon subsequent insertions.
4. **`V4__create_certificates.sql`**: Defines the `certificates` table for digital donor recognition and verification serial keys.
5. **`V5__add_quarantine_reason_to_blood_units.sql`**: Adds clinical quarantine reasons to blood units for regulatory compliance.

---

## Installation & Execution Guide

The project provides two flexible execution modes:

### Mode A: Full Stack Integrated Mode (Spring Boot + PostgreSQL + React)

Use this mode for complete enterprise evaluation against a physical PostgreSQL database.

#### Prerequisites
- Java Development Kit (JDK 17 or higher)
- Apache Maven 3.8+
- PostgreSQL 15+
- Node.js 20+ and npm

#### 1. Setup Database
Create a PostgreSQL database named `bloodbank_db`:
```sql
CREATE DATABASE bloodbank_db;
```

#### 2. Configure Backend
Copy configuration or set environment variables:
```bash
cp backend/src/main/resources/application.properties.example backend/src/main/resources/application.properties
```

#### 3. Run Backend
```bash
cd backend
mvn clean install
mvn spring-boot:run
```
*Backend runs on `http://localhost:8080`. Flyway will automatically execute all database migrations upon boot.*

#### 4. Configure & Run Frontend
```bash
# In the project root:
cp .env.example .env
```
Ensure `.env` contains:
```env
VITE_API_MODE="INTEGRATED"
VITE_API_URL="http://localhost:8080"
PORT=3000
```
Install dependencies and start the client:
```bash
npm install
npm run dev
```

---

### Mode B: Isolated Standalone Mode (Zero External Dependencies)

Use this mode for instant single-command evaluation without requiring Java or PostgreSQL installed on your machine.

1. Ensure Node.js 20+ is installed.
2. In `.env`:
   ```env
   VITE_API_MODE="DEMO"
   VITE_API_URL=""
   PORT=3000
   ```
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```
4. Access the portal at: **[http://localhost:3000](http://localhost:3000)**

---

## REST API Documentation

| Method | Endpoint | Description | Access Level |
|---|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user credentials & issue JWT | Public |
| `POST` | `/api/auth/register` | Register new Donor or Requester account | Public |
| `GET` | `/api/auth/me` | Fetch active user profile from Bearer token | Authenticated |
| `GET` | `/api/inventory/availability` | Public search for non-expired blood stock & 2D matrix | Public |
| `GET` | `/api/inventory` | List blood units with component & group filters | Staff, Admin |
| `POST` | `/api/inventory/units` | Inward accession of new screened blood unit | Staff, Admin |
| `PATCH` | `/api/inventory/units/{id}/status` | Update unit status (`AVAILABLE`, `QUARANTINED`, `DISCARDED`) | Staff, Admin |
| `GET` | `/api/inventory/transactions` | Query immutable stock movement audit trail | Staff, Admin |
| `GET` | `/api/blood-banks` | List accredited blood banks (with city filter) | Public |
| `POST` | `/api/blood-banks` | Onboard new blood bank facility | Admin |
| `PATCH` | `/api/blood-banks/{id}/verify` | Verify & approve blood bank regulatory license | Admin |
| `GET` | `/api/hospitals` | List connected hospitals | Public |
| `POST` | `/api/hospitals` | Register new hospital partner | Admin |
| `PATCH` | `/api/hospitals/{id}/verify` | Verify & approve hospital accreditation | Admin |
| `GET` | `/api/requests` | List requisitions by status and blood bank | Staff, Admin, Hospital |
| `POST` | `/api/requests` | Submit clinical blood requisition | Requester, Hospital |
| `GET` | `/api/requests/my` | View requisitions submitted by authenticated user | Requester, Hospital |
| `PATCH` | `/api/requests/{id}/status` | Transition status with clinical review notes | Staff, Admin, Hospital |
| `POST` | `/api/requests/{id}/reservations`| Atomically reserve units with pessimistic lock | Staff, Admin |
| `POST` | `/api/requests/{id}/issue` | Formally issue reserved units with cross-match check | Staff, Admin |
| `GET` | `/api/donors` | Query registered donor directory | Public / Admin |
| `GET` | `/api/donors/me` | View authenticated donor profile | Donor |
| `POST` | `/api/donations` | Schedule a blood donation appointment | Donor |
| `GET` | `/api/donations/my` | View personal donation history | Donor |
| `PATCH` | `/api/donations/{id}/cancel` | Cancel an upcoming donation appointment | Donor |
| `PATCH` | `/api/donations/{id}/reschedule` | Reschedule an appointment slot | Donor |
| `GET` | `/api/certificates/my` | Fetch issued blood donation certificates | Donor |
| `GET` | `/api/certificates/verify/{code}`| Verify digital certificate authenticity | Public |
| `GET` | `/api/notifications` | Fetch user alert notifications | Authenticated |
| `PATCH` | `/api/notifications/{id}/read` | Mark notification as read | Authenticated |
| `GET` | `/api/admin/dashboard` | Aggregated executive KPIs and metrics | Admin |
| `GET` | `/api/admin/users` | Manage user accounts and statuses | Admin |
| `PATCH` | `/api/admin/users/{id}/status` | Activate or deactivate user access | Admin |
| `GET` | `/api/admin/audit-logs` | Security and compliance audit log trail | Admin |

---

## Authentication & Concurrency Control

### Stateless JWT Security
- User passwords are encrypted with `BCryptPasswordEncoder` (strength 12).
- Authentication generates an HMAC-SHA256 signed JWT token containing the user's primary key, email, and granted authority (`ROLE_ADMIN`, `ROLE_DONOR`, etc.).
- Client requests inject `Authorization: Bearer <token>` automatically via `client.ts`.

### Concurrency Protection & State Transitions
To prevent double-allocation of blood bags in high-volume trauma scenarios, LifeFlow uses **Pessimistic Row-Level Locking** in PostgreSQL:

```java
@Transactional(isolation = Isolation.SERIALIZABLE)
public List<BloodUnit> reserveUnitsAtomically(List<Long> unitIds, User performedBy, String referenceId) {
    List<Long> sortedIds = unitIds.stream().distinct().sorted().collect(Collectors.toList());
    List<BloodUnit> units = bloodUnitRepository.findAllByIdWithLock(sortedIds);

    for (BloodUnit unit : units) {
        if (unit.getStatus() != UnitStatus.AVAILABLE) {
            throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " already reserved or issued");
        }
        if (unit.getExpiryDate().isBefore(LocalDate.now())) {
            throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " has expired");
        }
        unit.setStatus(UnitStatus.RESERVED);
        bloodUnitRepository.save(unit);

        transactionRepository.save(InventoryTransaction.builder()
            .bloodUnit(unit)
            .transactionType(TransactionType.RESERVED)
            .referenceId(referenceId)
            .build());
    }
    return units;
}
```

---

## Evaluator Test Accounts

All accounts use default test password: `Password@123` *(Admin also accepts `Admin@12345`)*.

| Role | Email | Key Capabilities to Test |
|---|---|---|
| **System Admin** | `admin@lifeflow.org` | Facility approvals, user status toggle, audit logs, KPI charts, CSV report export. |
| **Blood Bank Staff** | `staff.redcross@lifeflow.org` | Inward recording, 5-point pathogen screening, atomic reservation, cross-match issuance. |
| **Hospital Staff** | `hospital.stjude@lifeflow.org` | Admitted patient emergency requisitions, transfusion consumption logs. |
| **Voluntary Donor** | `donor.alex@example.org` | 90-day recovery interval, appointment booking, digital certificate generation. |
| **Patient Requester** | `requester.david@example.org` | Live availability search, 6-stage requisition tracking, barcode traceability. |

---

## Screenshots & UI Walkthrough

*(Screenshots can be added to `/docs/screenshots/`)*

| Screen | Description |
|---|---|
| **Landing & 3D Visualizer** | Interactive WebGL organic blood drop with real-time public inventory matrix search. |
| **Admin Executive Dashboard** | System-wide statistics, facility verification queue, and user management tables. |
| **Blood Bank Lab Desk** | Pathogen clearance checklist, stock inward accession form, and reservation manager. |
| **Donor Appointment Center** | Interactive calendar, time-slot picker, and verifiable PDF certificate preview. |
| **Requester Status Pipeline** | Visual step-tracker tracing patient requisitions from review to final barcode issuance. |

---

## Future Enhancements

- **SMS & WhatsApp Alerts**: Integration with Twilio API for automated emergency blood donor callouts during regional shortages.
- **Geospatial Proximity Routing**: Real-time GPS distance calculation to nearest available blood bank using Google Maps Distance Matrix API.
- **IoT Cold-Chain Telemetry**: Integration with IoT temperature sensors inside storage refrigerators to trigger automatic quarantine alerts upon thermal breach (>6°C for RBCs).
- **Automated Drone Transit Tracking**: Dispatch integration for aerial emergency blood transportation between regional facilities.

---

## Academic Capstone Notice
*LifeFlow is engineered as a B.Tech Computer Science and Engineering Capstone Project. The application strictly adheres to clinical healthcare informatics standards, relational normalization principles, and enterprise security practices.*
