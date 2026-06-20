# 🩺 IntakeFlow AI: AI-Powered Patient Onboarding & Clinical Workflow Platform

IntakeFlow AI is a secure, HIPAA-compliant patient onboarding and workflow platform designed to automate pre-visit patient interviews, OCR insurance card verification, electronic care consent signatures, medical records parsing, and receptionist workflow orchestration.

Instead of generic digital forms or PDFs, IntakeFlow AI prepares clinics before the patient arrives by converting conversations into structured intake profiles and calculating dynamic readiness metrics.

---

## 🏗️ Core Architectural Systems

The platform consists of four main systems:

### 1. Patient Portal (The Pre-Visit Experience)
Accessible securely via unique clinic URLs (e.g., `/intake/[token]`), it guides the patient through a multi-step onboarding flow:
*   **Overview Dashboard**: Welcomes the patient, shows appointment time details, displays a dynamic **Readiness Score** meter, and lists required outstanding items.
*   **Structured Forms & Medical History**: Adaptive clinical questions tailored dynamically to appointment reasons (e.g., surgical procedures trigger additional implant warnings).
*   **AI OCR Insurance Extractor**: Allows front/back insurance card uploads, simulating machine learning to instantly parse policy identifiers (Member ID, Group, Provider) into fields.
*   **Digital Disclosures & Signature**: Renders an HTML5 canvas signature pad to capture patient coordinates.
*   **Document Intelligence Slot**: Simulates a medical records parser that auto-categorizes uploads (e.g., blood reports, lab summaries) and generates summaries.
*   **AI Voice Check-in Assistant**: Simulated voice assistant enabling hands-free check-ins by listening to spoken symptoms and converting them into clinical logs.

### 2. Clinic Staff Dashboard & Receptionist Queue
The command center at `/clinic/dashboard` for coordinators:
*   **Administrative Queue**: Monitors today's schedule. Lists completeness scores, verification indicators, and displays hover alerts listing missing items.
*   **Insurance Actions**: Coordinator clicks to mark parsed insurance records as "Verified" or "Rejected" which automatically logs events into the HIPAA audit trails.
*   **Communication Nudges**: Dispatch immediate manual SMS or Email reminder check-in links to patients with single-click nudges.

### 3. Doctor Workspace & Provider Briefing
The clinical dashboard view tailored for medical practitioners:
*   **AI Patient Summary Brief**: Condenses medical conditions, medications, allergies, and concerns into standard readable panels.
*   **High-Risk Clinical Alerts**: Automatically flags medical warning metrics (e.g., Penicillin allergy warning, bleeding risks with blood thinners/anticoagulants).
*   **Recommended Diagnostic Questions**: Lists 3 tailored questions to ask during the consultation, generated dynamically.
*   **Clinical Preparation Checklist**: Surgical pre-op guidelines for doctor teams.

### 4. Communication & Customizer Engine
*   **Automation Rules**: Set trigger templates (e.g., *Send reminder check-in 24 hours before visit* or *Alert staff on high-risk flags*).
*   **White-Label Settings**: Custom logo bindings, office telephone, clinic address, and branding primary color variables that re-theme the customer-facing views in real-time.
*   **HIPAA Audit Trail Ledger**: Chronological trail logging every database read/write operation and patient access.

---

## 🛠️ Technology Stack

*   **Framework**: Next.js (Edge Runtime support for API endpoints, dynamic favicon)
*   **Styling**: Vanilla CSS, Tailwind CSS
*   **Type Safety**: TypeScript
*   **Database ORM**: Prisma with SQLite (`dev.db`)
*   **Icons**: Lucide React
*   **Dynamic Assets**: Vercel dynamic `ImageResponse` favicon generation

---

## ⚙️ Local Development Setup

To run IntakeFlow AI locally on your system:

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Sync
Apply database migrations and populate the dev database with simulated clinical fixtures:
```bash
npx prisma db push
```

### 3. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the homepage.

### 4. Access Mock Channels
*   **Landing Page**: [http://localhost:3000/](http://localhost:3000/)
*   **Staff Login**: [http://localhost:3000/login](http://localhost:3000/login) (Use the quick demo shortcuts at the bottom of the card for single-click Doctor/Staff login)
*   **Patient Intake Portal**: [http://localhost:3000/intake/sarah-implant-token-xyz123](http://localhost:3000/intake/sarah-implant-token-xyz123) (Pre-configured simulated token)
*   **Form Layout Editor**: [http://localhost:3000/admin/forms](http://localhost:3000/admin/forms)
