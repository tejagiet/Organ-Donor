# LifeBridge – Organ Donor Management System

**LifeBridge** is a complete, unified full-stack academic healthcare demonstration platform built with React, TypeScript, Tailwind CSS, Express.js, Prisma ORM, and Neon Serverless PostgreSQL inside the `frontend/` workspace.

> **Academic Demonstration Disclaimer:** All records, donor pledges, recipient cases, hospital directories, and compatibility simulations operate strictly on **synthetic demonstration data**. Actual medical decisions, organ allocation, and transplant authorization remain exclusively with authorized medical institutions and government transplant authorities. Never submit Aadhaar numbers or genuine clinical records. Organ trading, commercial exchange, or direct donor-recipient arrangements are strictly prohibited.

---

## 1. Architecture & Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Shadcn-style UI primitives, Lucide React, Framer Motion, React Router v7, TanStack Query, Recharts, React Hook Form, Zod
- **Backend:** Node.js, Express.js, TypeScript, REST API (`/api/v1`), Prisma ORM, JWT (HTTP-only cookies + refresh token rotation), Bcrypt, Helmet, CORS, Express Rate Limit, Multer, PDFKit, QRCode, Swagger/OpenAPI (`/api/docs`)
- **Database:** Neon Serverless PostgreSQL (39 relational tables with UUID PKs, indexes, soft deletes, transactions, pooled + direct migration URLs)
- **Academic Artifacts:** Reproducible Python scripts using ReportLab (`LifeBridge_Project_Documentation.pdf`, 40 pages) and python-pptx (`LifeBridge_Project_Presentation.pptx`, 15 slides)

---

## 2. Project Structure

```text
lifebridge/
├── frontend/                  # Unified Full-Stack Application
│   ├── api/                   # Vercel Serverless API entrypoint
│   ├── prisma/                # 39-table PostgreSQL schema, migrations & seed
│   ├── server/                # Express + Prisma + TypeScript REST API
│   ├── src/                   # React + Vite + Tailwind CSS client SPA
│   ├── tests/                 # Supertest API integration test suite
│   ├── uploads/               # Synthetic document upload storage
│   └── package.json           # Unified scripts & dependencies
├── documentation/
│   ├── diagrams/              # High-resolution UML, Architecture, DFD & ER diagrams
│   ├── screenshots/           # Verified application screenshots
│   ├── LifeBridge_Project_Documentation.pdf
│   └── LifeBridge_Project_Presentation.pptx
├── scripts/                   # Reproducible diagram, screenshot, PDF & PPTX scripts
├── .env.example
└── README.md
```

---

## 3. Demonstration Accounts (Synthetic Data Only)

Password for all demonstration accounts: `Demo@1234`

| Role | Email | Portal Route |
| :--- | :--- | :--- |
| Super Administrator | `admin@lifebridge.demo` | `/admin/dashboard` |
| Organ Donor | `donor@lifebridge.demo` | `/donor/dashboard` |
| Organ Recipient | `recipient@lifebridge.demo` | `/recipient/dashboard` |
| Hospital Administrator | `hospital@lifebridge.demo` | `/hospital/dashboard` |
| Transplant Coordinator | `coordinator@lifebridge.demo` | `/coordinator/dashboard` |
| Doctor | `doctor@lifebridge.demo` | `/doctor/dashboard` |

---

## 4. Local Setup & Running Instructions

### Step 1: Database Setup
- **Neon PostgreSQL (Recommended for Cloud):** Create a project at [https://neon.tech](https://neon.tech) and put the pooled URL in `DATABASE_URL` and unpooled URL in `DIRECT_DATABASE_URL` inside `frontend/.env`.
- **Local Zero-Docker PostgreSQL (Prisma Dev):**
  ```bash
  cd frontend
  npx prisma dev -n lifebridge -P 5435 -p 51214 --shadow-db-port 51215
  ```

### Step 2: Install Dependencies, Run Migrations, Seed & Start
```bash
cd frontend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### Step 3: Verify Health & API Docs
- Frontend Web App: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/v1/health`
- Swagger OpenAPI Docs: `http://localhost:5000/api/docs`

---

## 5. Automated Testing & Builds

```bash
cd frontend
npm test        # Runs both React unit tests and Supertest API integration tests
npm run build   # Generates Prisma client, builds Vite SPA (dist/) and Express API (dist-server/)
```

---

## 6. Deployment Instructions (Single Unified Vercel Project)

1. Connect the repository to **Vercel** and set **Root Directory** to `frontend`.
2. Build Command: `npm run build`, Output Directory: `dist`.
3. `frontend/vercel.json` automatically routes `/api/*` to `frontend/api/index.ts` and all SPA routes to `/index.html`.
4. Add environment variables in Vercel (`DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `API_URL`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax`).
5. For standalone Linux/Render server deployment: `npm run build && npx prisma migrate deploy && npm start` (Express serves both `/api/v1/*` and static `dist/`).

---

## 7. Reproducing Academic Documentation & Presentation

```bash
python scripts/generate_diagrams.py
python scripts/generate_documentation.py
python scripts/generate_presentation.py
```
