# LifeBridge – Organ Donor Management System

**LifeBridge** is a complete, full-stack academic healthcare demonstration platform built with React, TypeScript, Tailwind CSS, Express.js, Prisma ORM, and Neon Serverless PostgreSQL.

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
├── frontend/                  # React + Vite + Tailwind CSS application
├── backend/                   # Express + Prisma + TypeScript REST API
│   ├── prisma/
│   │   ├── schema.prisma      # 39-table PostgreSQL relational schema
│   │   ├── migrations/        # Prisma SQL migrations
│   │   └── seed.ts            # Synthetic demonstration seeder
│   ├── src/                   # Controllers, services, routes, middleware, validators
│   └── tests/                 # Vitest + Supertest integration test suite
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

### Step 1: Create a Neon PostgreSQL Database
1. Sign in at [https://neon.tech](https://neon.tech) and create a project named `lifebridge`.
2. Copy the **Pooled connection string** into `DATABASE_URL` and the **Direct connection string** into `DIRECT_DATABASE_URL` inside `backend/.env`.
   *(For zero-Docker local evaluation, you can also run `npx prisma dev` inside `backend/`.)*

### Step 2: Configure Environment Variables
Copy `.env.example` to `backend/.env` and fill in `DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.

### Step 3: Install Dependencies, Run Migrations & Seed
```bash
# Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Step 4: Verify Health & API Docs
- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/v1/health`
- Swagger OpenAPI Docs: `http://localhost:5000/api/docs`

---

## 5. Automated Testing & Builds

```bash
# Backend API integration tests (Vitest + Supertest)
cd backend
npm test
npm run build

# Frontend type-check & production bundle
cd frontend
npm run build
```

---

## 6. Deployment Instructions

### Frontend on Vercel
1. Connect the repository to Vercel and set **Root Directory** to `frontend`.
2. Build Command: `npm run build`, Output Directory: `dist`.
3. Add Environment Variable: `VITE_API_URL=https://your-backend-domain.onrender.com`.
4. Ensure `vercel.json` or SPA rewrite routes `/* -> /index.html`.

### Backend on Render / Linux Server
1. Set **Root Directory** to `backend`.
2. Build Command: `npm install && npx prisma generate && npm run build`.
3. Start Command: `npx prisma migrate deploy && npm start`.
4. Set environment variables (`NODE_ENV=production`, `DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `API_URL`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`).

### Optional Cloudflare Tunnel (Local Demonstration)
```bash
cloudflared tunnel --url http://localhost:5173
```

### Troubleshooting Common Deployment Issues
- **401 Cookie errors across domains:** Ensure `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `FRONTEND_URL` matches the exact Vercel origin, and HTTPS is active.
- **Prisma migration timeouts on Neon:** Ensure `DIRECT_DATABASE_URL` points to the unpooled Neon host (without `-pooler`).
- **CORS blocked:** Verify `FRONTEND_URL` in backend `.env` matches the deployed frontend origin without a trailing slash.

---

## 7. Reproducing Academic Documentation & Presentation

```bash
python scripts/generate_diagrams.py
python scripts/generate_documentation.py
python scripts/generate_presentation.py
```
