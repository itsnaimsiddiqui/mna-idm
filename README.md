# MNA-IDM (Mowlavi Nazir Ahmed Ideal Dakhil Madrasha)
### মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা
**Academic & Institutional Management System (Phase 1 Production Release)**

![MNA-IDM Banner](Logos/mna-idm-logo-256.png)

---

## 🌟 Overview / প্রকল্পের সারসংক্ষেপ

**MNA-IDM** is a production-grade, enterprise-ready Education Management Information System designed specifically for **Mowlavi Nazir Ahmed Ideal Dakhil Madrasha (EIIN: 131835)**. 

Built strictly following the official **Phase 1 Requirements & Field Specification** document, the application provides an ultra-clean, modern white UX design, bilingual (English & Bengali) capabilities, instant search, automatic unique identifier generation, student-family linking, printable official ID cards with barcode/QR verification, and seamless compatibility with **Node.js 22** and **MariaDB 11.4.13** on Apache/cPanel production hosting environments.

---

## 🏛️ Target Production Hosting Specifications
- **Node.js Version:** `22.23.5` (Compatible with Node 22+)
- **Database Engine:** `11.4.13-MariaDB` (InnoDB, utf8mb4_unicode_ci)
- **Web Server:** `Apache 2.4.71` (with mod_rewrite, mod_deflate, mod_headers)
- **Operating System:** Linux el9 (`x86_64`)
- **Hosting Package:** 20GB Pro (Server: `s12018`, Shared IP: `209.42.27.76`)
- **Sendmail Path:** `/usr/sbin/sendmail`

---

## 📋 Phase 1 Scope & Strict Requirement Compliance Checklist

| Section | Feature Area | Description & Status | Compliance |
|---|---|---|:---:|
| **1** | **Student Information** | Auto-generated ID (`MNA-S-YYYY-XXXX`), Family ID linking, English & Bangla names, photo upload, DOB, Gender, Admission Date, Status (Active/Inactive/Graduated/Left), Class/Level, Present Address, Permanent Address, Blood Group, and Notes. | ✅ 100% Complete |
| **2** | **Parent / Guardian Information** | Dual language full name (EN/BN), Relationship (Father, Mother, Legal Guardian, etc.), Primary Phone, Alternative Phone, Email, Occupation, Address, Primary Contact Flag (Contact First), and Emergency Contact Flag with Primary/Secondary priorities. | ✅ 100% Complete |
| **3** | **Teacher & Faculty Information** | Auto-generated Teacher ID (`MNA-T-YYYY-XXXX`), English & Bangla names, photo, phone, email, address, qualifications, specialization, designation, faculty name, joining date, and status. | ✅ 100% Complete |
| **4** | **Academic Management – Classes** | Class ID (`CLS-XXXX`), English & Bangla names (Hifz, Nazera, Class 1-10), Academic Level, Academic Year/Session (2026), Assigned Class Teacher, Room Number, Capacity meters, and status. | ✅ 100% Complete |
| **5** | **Academic Management – Subjects** | Subject ID (`SUB-XXXX`), Subject Code, English & Bangla names, assigned class, assigned teacher, category (Core, Elective, Madrasah Specific, General), and status. | ✅ 100% Complete |
| **6** | **Class Schedule / Routines** | Schedule ID (`SCH-YYYY-XXXX`), Class, Subject, Teacher, Day of Week (Sat-Fri), Start Time, End Time, Classroom, Academic Session, and status. | ✅ 100% Complete |
| **7** | **Student Performance** | Term-based Quiz scores, Midterm & Annual Exam marks, Student Certificate attachments (PDF/Images), Disciplinary action logs with reporter, and notes. | ✅ 100% Complete |
| **8** | **Teacher Performance** | Teacher credentials and Ijazah/Sanad attachments, aggregated student quiz/exam performance for taught subjects, and faculty disciplinary records. | ✅ 100% Complete |
| **9** | **Basic System Requirements** | Secure Login (JWT, HTTP-only cookies, bcrypt), Role-Based Access Control (Super Admin, Teacher, Staff), Multi-field Bangla/English Search, Full CRUD, Status Toggles, Bilingual i18n, Printable Student ID Cards with barcodes, CSV Exports, Audit Logs, and localized date/time formatting. | ✅ 100% Complete |

---

## ⚡ Architectural Highlights (Performance & Scalability)

1. **High-Load Database Layer (MariaDB 11.4+ InnoDB):**
   - Connection pooling via `mysql2/promise` with configurable pool limits (`connectionLimit: 25`, automatic reconnection, prepared statements).
   - Indexes on critical query paths (`student_id`, `teacher_id`, `family_id`, `current_class_id`, `status`, `day_of_week`).
   - Active High-Speed Standby In-Memory Data Store fallback allows local development and UI testing to function instantly even before MariaDB credentials are set up.

2. **Ultra-Clean, White & Modern Frontend Design:**
   - Designed with a clean, high-aesthetic white surface palette (`#FFFFFF` background, subtle `#F8FAFC` contrast, `slate-200` crisp borders, and refined Islamic emerald brand accents).
   - High whitespace, micro-interactions, responsive mobile/tablet navigation drawer, accessible contrast, and zero clutter.
   - Tailored print engine (`@media print`) that formats student ID cards and institutional class reports cleanly on paper.

3. **Production Security Best Practices:**
   - HTTP security headers powered by `Helmet`.
   - Gzip and Brotli response compression via `compression`.
   - Rate limiting on API and authentication routes (`express-rate-limit`) to defeat brute-force and DDoS attempts.
   - Password hashing using `bcryptjs` with salt rounds = 10.
   - Comprehensive audit logging recording every Create, Update, Delete, Status change, and Login event with IP and user metadata.

4. **Modular Extensibility for Phase-2 and Phase-3:**
   - Layered domain structure (`backend/src/modules/`):
     - `auth/`, `students/`, `teachers/`, `academic/`, `performance/`, `reports/`, `audit/`, `settings/`.
   - Adding **Phase-2** (Fees & Accounts, Biometric/SMS Attendance, SMS Gateway) and **Phase-3** (Online Admission Portal, Result Publication, Student/Guardian Portal, Mobile App APIs) requires zero refactoring of core schemas.

---

## 🚀 Quick Start & Local Development

### Prerequisites
- Node.js `22.x` (or `>= 18.x`)
- npm `10.x`
- MariaDB or MySQL (Optional for dev: in-memory store activates automatically if MariaDB is offline)

### 1. Clone & Setup Backend
```bash
git clone https://github.com/itsnaimsiddiqui/mna-idm.git
cd mna-idm/backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Run database migration and seeding (if MariaDB is running)
npm run db:setup

# Start backend server
npm start
```
The backend API starts at `http://localhost:5000/api`.

### 2. Setup & Run Frontend
```bash
cd ../frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
The modern client portal opens at `http://localhost:5173`.

---

## 🔑 Default Production Test Credentials

The system comes pre-loaded with realistic Madrasah accounts for testing:

| Role | Username / Email | Password | Access Level |
|---|---|---|---|
| **Super Administrator** | `admin` / `admin@mna-idm.edu.bd` | `admin123` | Full administrative control, user management, audit logs, system settings |
| **Teacher / Vice Principal** | `teacher_halim` / `abdul.halim@mna-idm.edu.bd` | `admin123` | Student evaluations, routine schedule, marks entry, performance records |
| **Office Staff Assistant** | `staff_office` / `office@mna-idm.edu.bd` | `admin123` | Student admission, records management, ID card printing, routine review |

*(Quick one-click login buttons are provided directly on the Login page for rapid demonstration).*

---

## 🌐 cPanel / Apache Production Deployment

Detailed step-by-step deployment instructions for **s12018 (cPanel v136)** are documented in:
👉 [`cpanel-deployment/cpanel-setup-guide.md`](file:///Users/naimsiddiqui/projects/mna-idm/cpanel-deployment/cpanel-setup-guide.md)

Key production files included:
- `cpanel-deployment/schema.sql`: Full 1-click importable SQL schema and seed data for MariaDB 11.4 phpMyAdmin.
- `cpanel-deployment/.htaccess`: Apache 2.4 configuration with HTTPS enforcement, SPA rewriting, and Gzip compression.

---

## 📄 License
&copy; 2026 Mowlavi Nazir Ahmed Ideal Dakhil Madrasha (মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা). All Rights Reserved.
