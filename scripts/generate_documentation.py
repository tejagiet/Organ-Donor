"""
Reproducible 40-Page Academic Project Documentation PDF Generator
Institution: GIET Polytechnic College, Department of Artificial Intelligence
Project: LifeBridge - Organ Donor Management System
"""
import os
import glob
import html
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch, mm
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIAG_DIR = os.path.join(ROOT, "documentation", "diagrams")
SHOT_DIR = os.path.join(ROOT, "documentation", "screenshots")
OUT_PDF = os.path.join(ROOT, "documentation", "LifeBridge_Project_Documentation.pdf")

TEAL = colors.HexColor("#0F766E")
CYAN = colors.HexColor("#0891B2")
SLATE = colors.HexColor("#334155")
DARK = colors.HexColor("#0F172A")
LIGHT_ROW = colors.HexColor("#F8FAFC")
BORDER = colors.HexColor("#CBD5E1")


class AcademicDocTemplate(BaseDocTemplate):
    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph):
            text = flowable.getPlainText()
            style = flowable.style.name
            if style == "ChapterHeading":
                self.notify("TOCEntry", (0, text, self.page))
            elif style == "SubHeading" and not text.startswith("36."):
                self.notify("TOCEntry", (1, text, self.page))


def draw_header_footer(canvas, doc):
    canvas.saveState()
    w, h = A4
    # Header
    canvas.setStrokeColor(TEAL)
    canvas.setLineWidth(0.8)
    canvas.line(22 * mm, h - 18 * mm, w - 22 * mm, h - 18 * mm)
    canvas.setFont("Times-Roman", 9)
    canvas.setFillColor(SLATE)
    canvas.drawString(22 * mm, h - 15 * mm, "LifeBridge - Organ Donor Management System")
    canvas.drawRightString(w - 22 * mm, h - 15 * mm, "GIET Polytechnic College | Dept. of AI")

    # Footer
    canvas.line(22 * mm, 16 * mm, w - 22 * mm, 16 * mm)
    canvas.drawString(22 * mm, 11 * mm, "Academic Demonstration System (Synthetic Data Only)")
    canvas.drawRightString(w - 22 * mm, 11 * mm, f"Page {doc.page}")
    canvas.restoreState()


def draw_cover_only(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setStrokeColor(TEAL)
    canvas.setLineWidth(2.5)
    canvas.rect(14 * mm, 14 * mm, w - 28 * mm, h - 28 * mm)
    canvas.setLineWidth(0.8)
    canvas.setStrokeColor(CYAN)
    canvas.rect(17 * mm, 17 * mm, w - 34 * mm, h - 34 * mm)
    canvas.restoreState()


def build_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="ChapterHeading",
        fontName="Times-Bold",
        fontSize=16,
        leading=22,
        textColor=TEAL,
        spaceBefore=10,
        spaceAfter=8,
        keepWithNext=True,
    ))
    styles.add(ParagraphStyle(
        name="SubHeading",
        fontName="Times-Bold",
        fontSize=14,
        leading=19,
        textColor=DARK,
        spaceBefore=8,
        spaceAfter=5,
        keepWithNext=True,
    ))
    styles.add(ParagraphStyle(
        name="BodyTNR",
        fontName="Times-Roman",
        fontSize=12,
        leading=18,  # 1.5 line spacing for 12pt
        alignment=TA_JUSTIFY,
        textColor=DARK,
        spaceAfter=7,
    ))
    styles.add(ParagraphStyle(
        name="BulletTNR",
        fontName="Times-Roman",
        fontSize=12,
        leading=18,
        alignment=TA_JUSTIFY,
        leftIndent=18,
        firstLineIndent=-10,
        textColor=DARK,
        spaceAfter=4,
    ))
    styles.add(ParagraphStyle(
        name="CaptionStyle",
        fontName="Times-Italic",
        fontSize=10.5,
        leading=14,
        alignment=TA_CENTER,
        textColor=SLATE,
        spaceBefore=4,
        spaceAfter=10,
    ))
    styles.add(ParagraphStyle(
        name="CoverTitle",
        fontName="Times-Bold",
        fontSize=24,
        leading=30,
        alignment=TA_CENTER,
        textColor=TEAL,
        spaceAfter=10,
    ))
    styles.add(ParagraphStyle(
        name="CoverSub",
        fontName="Times-Bold",
        fontSize=15,
        leading=21,
        alignment=TA_CENTER,
        textColor=DARK,
        spaceAfter=8,
    ))
    styles.add(ParagraphStyle(
        name="CoverMeta",
        fontName="Times-Roman",
        fontSize=12,
        leading=18,
        alignment=TA_CENTER,
        textColor=SLATE,
        spaceAfter=6,
    ))
    styles.add(ParagraphStyle(
        name="TableHeader",
        fontName="Times-Bold",
        fontSize=9.5,
        leading=12.5,
        alignment=TA_LEFT,
        textColor=colors.white,
    ))
    styles.add(ParagraphStyle(
        name="TableCell",
        fontName="Times-Roman",
        fontSize=9,
        leading=12.5,
        alignment=TA_LEFT,
        textColor=DARK,
        splitLongWords=1,
    ))
    return styles


_TABLE_STYLES = None


def _get_table_cell_styles():
    global _TABLE_STYLES
    if _TABLE_STYLES is None:
        s = build_styles()
        _TABLE_STYLES = (s["TableHeader"], s["TableCell"])
    return _TABLE_STYLES


def _wrap_cell(text, style):
    safe = html.escape(str(text))
    return Paragraph(safe, style)


def make_table(headers, rows, col_widths=None):
    th_style, td_style = _get_table_cell_styles()
    wrapped_headers = [_wrap_cell(h, th_style) for h in headers]
    wrapped_rows = [[_wrap_cell(c, td_style) for c in row] for row in rows]
    data = [wrapped_headers] + wrapped_rows
    if col_widths:
        total = sum(col_widths)
        target = 6.45 * inch
        col_widths = [w * (target / total) for w in col_widths]
    t = Table(data, colWidths=col_widths, repeatRows=1, splitByRow=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), TEAL),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_ROW]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ]))
    return t


def add_figure(story, styles, img_path, caption, fig_num, max_w=6.2 * inch, max_h=3.9 * inch):
    if os.path.exists(img_path):
        im = Image(img_path)
        iw, ih = im.imageWidth, im.imageHeight
        scale = min(max_w / iw, max_h / ih)
        im.drawWidth = iw * scale
        im.drawHeight = ih * scale
        im.hAlign = "CENTER"
        story.append(Spacer(1, 6))
        story.append(im)
        story.append(Paragraph(f"Figure {fig_num}: {caption}", styles["CaptionStyle"]))
    else:
        story.append(Paragraph(f"[Figure {fig_num} pending capture: {os.path.basename(img_path)}]", styles["CaptionStyle"]))


def add_chapter(story, styles, num, title, paragraphs, bullets=None):
    story.append(Paragraph(f"{num}. {title}", styles["ChapterHeading"]))
    for p in paragraphs:
        story.append(Paragraph(p, styles["BodyTNR"]))
    if bullets:
        for b in bullets:
            story.append(Paragraph(f"• {b}", styles["BulletTNR"]))


def build_pdf():
    styles = build_styles()
    doc = AcademicDocTemplate(
        OUT_PDF,
        pagesize=A4,
        leftMargin=22 * mm,
        rightMargin=22 * mm,
        topMargin=24 * mm,
        bottomMargin=22 * mm,
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal")
    doc.addPageTemplates([
        PageTemplate(id="Cover", frames=[frame], onPage=draw_cover_only),
        PageTemplate(id="Body", frames=[frame], onPage=draw_header_footer),
    ])

    story = []

    # Cover Page
    story.append(Spacer(1, 1.1 * inch))
    story.append(Paragraph("GIET POLYTECHNIC COLLEGE", styles["CoverSub"]))
    story.append(Paragraph("DEPARTMENT OF ARTIFICIAL INTELLIGENCE", styles["CoverMeta"]))
    story.append(Spacer(1, 0.55 * inch))
    story.append(Paragraph("ACADEMIC PROJECT DOCUMENTATION", styles["CoverMeta"]))
    story.append(Spacer(1, 0.25 * inch))
    story.append(Paragraph("LifeBridge – Organ Donor Management System", styles["CoverTitle"]))
    story.append(Spacer(1, 0.2 * inch))
    story.append(Paragraph(
        "A Centralized Full-Stack Web Platform for Organ Donation Awareness, Prospective Donor Pledges, "
        "Hospital Verification, Transplant Coordination, and Role-Based Administration",
        styles["CoverMeta"]
    ))
    story.append(Spacer(1, 0.8 * inch))
    story.append(make_table(
        ["Technical Specification", "Implemented Stack"],
        [
            ["Frontend Architecture", "React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Zod"],
            ["Backend API Server", "Node.js, Express.js, TypeScript, REST API (/api/v1), Swagger"],
            ["Database & ORM", "Neon Serverless PostgreSQL (39 Relational Tables), Prisma ORM"],
            ["Security & Auth", "JWT HTTP-Only Cookies, Refresh Rotation, Bcrypt, Helmet, RBAC"],
            ["Academic Scope", "100% Synthetic Demonstration Data; Non-Clinical Simulation"],
        ],
        col_widths=[2.2 * inch, 4.0 * inch],
    ))
    story.append(Spacer(1, 0.9 * inch))
    story.append(Paragraph(
        "Note: This academic documentation strictly reflects implemented software modules, database migrations, "
        "automated test outputs, and real application screenshots without fabricated personal identifiers.",
        styles["CaptionStyle"]
    ))
    story.append(NextPageTemplate("Body"))
    story.append(PageBreak())

    # Table of Contents
    story.append(Paragraph("Table of Contents", styles["ChapterHeading"]))
    toc = TableOfContents()
    toc.levelStyles = [
        ParagraphStyle(fontName="Times-Bold", fontSize=10, name="TOCHeading0", leftIndent=0, firstLineIndent=0, spaceBefore=1.5, leading=13),
        ParagraphStyle(fontName="Times-Roman", fontSize=9.5, name="TOCHeading1", leftIndent=16, firstLineIndent=0, spaceBefore=0.5, leading=12),
    ]
    story.append(toc)
    story.append(PageBreak())

    # List of Figures & Tables
    story.append(Paragraph("List of Figures and Tables", styles["ChapterHeading"]))
    story.append(make_table(
        ["Reference", "Title", "Section"],
        [
            ["Figure 1", "LifeBridge Layered System Architecture", "Ch. 18"],
            ["Figure 2", "LifeBridge Functional System Block Diagram", "Ch. 19"],
            ["Figure 3", "LifeBridge Multi-Role Use Case Diagram", "Ch. 20"],
            ["Figure 4", "LifeBridge Domain Class Diagram", "Ch. 21"],
            ["Figure 5", "End-to-End Activity Diagram with Age & Verification Guards", "Ch. 22"],
            ["Figure 6", "Authentication, Donor Registration & Card Issuance Sequence", "Ch. 23"],
            ["Figure 7", "Context-Level Data Flow Diagram (DFD Level 0)", "Ch. 24"],
            ["Figure 8", "Decomposed Data Flow Diagram (DFD Level 1)", "Ch. 25"],
            ["Figure 9", "LifeBridge Relational Entity Relationship Diagram (ERD)", "Ch. 26"],
            ["Figures 10-20", "Live Application Desktop & Mobile Screenshots (11 Captures)", "Ch. 36"],
            ["Tables 1-11", "Hardware, Software, SRS, Schema, Routes, API, RBAC, ABO, Tests, Env", "Ch. 13-37"],
        ],
        col_widths=[1.2 * inch, 3.8 * inch, 1.2 * inch],
    ))
    story.append(PageBreak())

    # Chapters 1 - 6
    add_chapter(story, styles, 1, "Abstract", [
        "LifeBridge – Organ Donor Management System is a full-stack academic software platform engineered to demonstrate centralized organ donation awareness, prospective donor registration, synthetic recipient case tracking, institutional verification, and multidisciplinary transplant coordination. In traditional healthcare awareness workflows, fragmented spreadsheets, disconnected hospital registries, and opaque status updates hinder transparency and educational outreach.",
        "To model a unified digital architecture safely within an academic setting, LifeBridge implements six strictly segregated user roles—Super Administrator, Organ Donor, Organ Recipient, Hospital Administrator, Transplant Coordinator, and Doctor—backed by a normalized 39-table PostgreSQL relational database managed through Prisma ORM. The React + TypeScript frontend delivers a responsive public healthcare portal alongside authenticated dashboards featuring interactive Recharts analytics, dynamic content management (CMS), database-driven notifications, and downloadable QR-coded PDF donor demonstration cards.",
        "Every medical record, case reference, and compatibility simulation in LifeBridge uses synthetic demonstration data exclusively. A deterministic, rule-based educational compatibility simulator illustrates ABO blood group and verification completeness concepts while displaying mandatory non-clinical disclaimers. Actual medical decisions, clinical prioritization, and organ allocation remain solely with authorized medical institutions and government transplant authorities."
    ])

    add_chapter(story, styles, 2, "Introduction", [
        "Organ and tissue donation is among the most impactful domains in modern healthcare, yet public awareness and administrative coordination continue to face persistent structural challenges. Prospective donors frequently lack clear educational resources explaining the distinction between solid organs and tissues, while healthcare students and administrators benefit from observing how verified hospital workflows connect awareness pledges to institutional review.",
        "LifeBridge addresses this educational and architectural need by delivering an end-to-end web platform built on production-grade web engineering patterns. Rather than relying on static mockups, the system provides a complete TypeScript REST API, HTTP-only JWT authentication with refresh token rotation, strict role-based and object-level access controls, automated PDF and CSV reporting, and a built-in Content Management System (CMS) that updates public pages without code edits."
    ])

    add_chapter(story, styles, 3, "Background of the Project", [
        "Digital health infrastructure relies on reliable data modeling, verifiable audit trails, and strict privacy boundaries. In real-world national transplant networks, registries coordinate across donor awareness portals, accredited hospitals, clinical specialists, and regional coordinators. However, building and evaluating such multi-actor systems in an academic environment requires strict safeguards so that educational prototypes are never mistaken for live clinical registries.",
        "Accordingly, LifeBridge was conceived at the Department of Artificial Intelligence, GIET Polytechnic College, as an academic demonstration platform operating exclusively on synthetic data. By enforcing age guards (blocking underage users from entering authorization workflows), omitting private identifiers from QR codes, prohibiting direct donor-recipient contact, and avoiding opaque AI decision-making in organ matching, LifeBridge models responsible healthcare software engineering."
    ])

    add_chapter(story, styles, 4, "Problem Statement", [
        "Conventional awareness portals typically offer static informational pages without demonstrating downstream hospital verification, case documentation, or administrative governance. Conversely, isolated student database projects often omit authentication hardening, multi-role isolation, audit logging, and content management capabilities.",
        "Specifically, the project addresses five core problems: (1) lack of unified public awareness paired with interactive workflow simulation; (2) absence of strict role isolation across donors, recipients, hospital administrators, doctors, and coordinators; (3) manual, non-auditable status transitions in academic case demos; (4) inability for non-technical administrators to manage articles, campaigns, and FAQs dynamically; and (5) privacy risks when demonstration systems store sensitive identifiers or embed PII inside QR codes."
    ])

    add_chapter(story, styles, 5, "Project Objectives", [
        "The primary objective of LifeBridge is to design, implement, verify, and document a complete full-stack organ donor management demonstration system. Specific measurable objectives include:"
    ], bullets=[
        "Build a responsive public healthcare website covering 17 routes including awareness, 10 organ/tissue guides, verified hospital directory, campaigns, FAQs, news, and legal policies.",
        "Implement secure JWT authentication with Bcrypt hashing, HTTP-only cookies, refresh token rotation, session management, rate limiting, and role-based access control for six distinct roles.",
        "Develop dedicated portals for Organ Donors (with 18+ age validation, consent management, withdrawal, and QR PDF cards), Recipients (synthetic case registration, document uploads, assistance requests), Hospital Admins, Doctors, Transplant Coordinators, and Super Administrators.",
        "Design a normalized 39-table PostgreSQL schema optimized for Neon Serverless PostgreSQL with UUID keys, indexes, transactions, and soft deletion.",
        "Deliver a deterministic rule-based educational compatibility simulator, dynamic CMS, in-app notification system, Recharts analytics with PDF/CSV exports, automated Vitest/Supertest tests, and reproducible academic documentation."
    ])

    add_chapter(story, styles, 6, "Project Scope", [
        "LifeBridge encompasses the complete software lifecycle from database architecture and REST API engineering to frontend UX, automated testing, and deployment documentation. The functional scope spans public education, synthetic donor and recipient onboarding, hospital verification queues, inter-hospital referrals, appointment scheduling, document verification, support ticketing, and audit logging.",
        "Explicitly out of scope—and prohibited by system design—are live clinical organ allocation, real-time patient ranking, AI-driven survival prediction, direct donor-recipient messaging, collection of Aadhaar numbers or authentic medical records, and any form of commercial organ transaction."
    ])
    story.append(PageBreak())

    # Chapters 7 - 12
    add_chapter(story, styles, 7, "Literature Review", [
        "Research on digital health registries highlights three foundational pillars for trustworthy healthcare coordination software: role-based access control (RBAC), immutable auditability, and semantic interoperability. NIST RBAC standards emphasize least-privilege separation so clinical staff, administrative coordinators, and patients observe only authorized records within their institutional boundary.",
        "Modern web engineering literature further demonstrates the effectiveness of schema-first TypeScript architectures combining Zod runtime validation with type-safe ORM layers such as Prisma. When paired with serverless PostgreSQL platforms like Neon—which separate pooled runtime connections from direct migration endpoints—academic and production web applications achieve strong ACID consistency without heavy infrastructure overhead."
    ])

    add_chapter(story, styles, 8, "Existing System", [
        "In existing fragmented awareness setups, public donation websites function primarily as static brochures. Prospective registrants fill out disconnected web forms without receiving dynamic verification timelines, interactive consent withdrawal controls, or verifiable demonstration cards. Hospital staff and coordinators frequently rely on manual emails or unindexed spreadsheets to track mock case files during academic evaluations."
    ])

    add_chapter(story, styles, 9, "Limitations of Existing System", [
        "Existing static or single-role academic systems exhibit significant architectural and usability limitations:"
    ], bullets=[
        "No unified multi-role portal isolating Donor, Recipient, Hospital Admin, Doctor, Coordinator, and Super Admin workflows.",
        "Absence of object-level authorization checks, allowing cross-hospital data leakage in naive CRUD prototypes.",
        "Hardcoded dashboard statistics and static HTML pages requiring source-code edits to publish news, campaigns, or FAQs.",
        "Lack of automated audit logs, login tracking, session revocation, or downloadable QR-verified demonstration cards.",
        "Lack of built-in safeguards preventing underage workflow entry or inappropriate AI usage in medical allocation."
    ])

    add_chapter(story, styles, 10, "Proposed System", [
        "LifeBridge introduces a layered, API-first full-stack web architecture. A React + TypeScript Single Page Application communicates over versioned REST APIs (/api/v1) with an Express.js backend backed by Prisma ORM and PostgreSQL. Every user role receives a tailored navigation sidebar, breadcrumb trail, live notification bell, and permission-checked actions.",
        "Administrators govern the entire ecosystem through a Super Admin panel featuring live Recharts analytics, bulk user operations, hospital approval workflows, CMS publishing, and system audit inspection."
    ])

    add_chapter(story, styles, 11, "Advantages of Proposed System", [
        "The proposed LifeBridge architecture delivers substantial technical and educational advantages:"
    ], bullets=[
        "Strict Role & Object-Level Isolation: Hospitals view only their own registered donors, cases, doctors, and coordinators.",
        "Database-Driven Everything: Zero hardcoded dashboard metrics; all charts, directory listings, FAQs, and announcements query PostgreSQL live.",
        "Compliance-First Design: Enforces 18+ age validation, non-private QR payloads, mandatory simulation disclaimers, and withdrawal workflows.",
        "Dynamic CMS & Notifications: Non-developers can publish articles, campaigns, and role-targeted alerts in real time.",
        "Free-Tier Cloud Readiness: Compatible with Vercel (frontend), Render/Linux (backend), and Neon PostgreSQL without mandatory Docker."
    ])

    add_chapter(story, styles, 12, "Feasibility Study", [
        "Technical Feasibility: The system leverages mature, widely supported open-source technologies (React, Node.js, TypeScript, Prisma, PostgreSQL) with zero proprietary licensing barriers.",
        "Operational Feasibility: Role-specific dashboards, clickable demo credentials on the login page, and intuitive Tailwind/Shadcn UI components minimize training overhead for academic evaluators and end users.",
        "Economic Feasibility: Designed explicitly for free-tier cloud services (Neon Serverless PostgreSQL, Vercel Hobby/Starter, Render Free Web Service), making deployment cost-effective for student and institutional showcases."
    ])
    story.append(PageBreak())

    # Chapters 13 - 17
    add_chapter(story, styles, 13, "Hardware Requirements", [
        "Table 1 summarizes the minimum and recommended hardware specifications for local development, testing, and cloud execution of LifeBridge."
    ])
    story.append(make_table(
        ["Environment", "Processor", "Memory (RAM)", "Storage & Network"],
        [
            ["Development Workstation", "Dual-Core x64 / ARM64 (2.0 GHz+)", "8 GB Minimum (16 GB Rec.)", "5 GB Free SSD, Broadband Internet"],
            ["Client Browser Device", "Any Smartphone, Tablet, or PC", "2 GB RAM+", "Modern Web Browser (Chrome/Edge/Safari)"],
            ["Cloud Hosting (Neon/Vercel/Render)", "Managed Serverless Compute", "512 MB - 1 GB Container", "Managed PostgreSQL Storage (500 MB+)"],
        ],
        col_widths=[1.8 * inch, 1.6 * inch, 1.4 * inch, 1.4 * inch],
    ))
    story.append(Paragraph("Table 1: Hardware Requirements for Development and Deployment", styles["CaptionStyle"]))

    add_chapter(story, styles, 14, "Software Requirements", [
        "Table 2 details the exact software runtime versions, frameworks, and libraries verified during LifeBridge construction."
    ])
    story.append(make_table(
        ["Layer / Category", "Software / Package", "Verified Purpose"],
        [
            ["Runtime & Language", "Node.js v26.5, TypeScript 5.8, Python 3.12", "Server execution, strict typing, doc scripts"],
            ["Frontend Stack", "React 19, Vite 6.2, Tailwind CSS v4, Recharts 2.15", "SPA UI, responsive styling, interactive charts"],
            ["Forms & State", "TanStack Query v5, React Hook Form, Zod 3.24", "Server caching and client schema validation"],
            ["Backend Stack", "Express 4.21, Prisma 6.19, Bcryptjs, JWT, PDFKit, QRCode", "REST API, ORM, auth security, PDF generation"],
            ["Database", "PostgreSQL (Neon Serverless / Prisma Dev)", "39-table relational storage and migrations"],
            ["Testing & Docs", "Vitest 3.0, Supertest 7.0, Playwright, ReportLab 5.1, python-pptx", "Automated tests, screenshots, PDF & PPTX"],
        ],
        col_widths=[1.4 * inch, 2.5 * inch, 2.3 * inch],
    ))
    story.append(Paragraph("Table 2: Software Requirements and Verified Toolchain", styles["CaptionStyle"]))

    add_chapter(story, styles, 15, "Functional Requirements", [
        "Core functional requirements implemented across the platform include:"
    ], bullets=[
        "FR-1 Public Awareness Portal: Provide 17 responsive public pages including Home, Organs & Tissues (10 categories), Verified Hospital Directory, Campaigns, News, FAQs, Contact Support, Privacy Policy, and Terms.",
        "FR-2 Authentication & Session Lifecycle: Support role-based registration, login, HTTP-only cookie JWT issuance, refresh rotation, logout, password reset, email verification tokens, and session revocation.",
        "FR-3 Donor Lifecycle: Enforce 18+ age verification, consent checkboxes, organ preference updates, voluntary withdrawal, and QR-coded PDF donor registration card download.",
        "FR-4 Recipient Lifecycle: Support synthetic case registration, document uploads (PDF/PNG/JPG/TXT), assistance requests, case summary PDF download, and timeline tracking without donor contact.",
        "FR-5 Hospital, Doctor & Coordinator Portals: Enforce pending hospital onboarding until Super Admin approval, hospital-scoped verifications, staff creation, appointment scheduling, referrals, and internal notes.",
        "FR-6 Compatibility Simulator, CMS & Analytics: Execute rule-based simulations with disclaimers, publish CMS posts/FAQs/campaigns, and export filtered PDF/CSV analytics reports."
    ])

    add_chapter(story, styles, 16, "Non-Functional Requirements", [
        "Non-functional quality attributes enforced across the codebase include:"
    ], bullets=[
        "Security: Bcrypt cost-12 password hashing, Helmet security headers, CORS origin restriction, API/Auth rate limiting, XSS sanitization, parameterized Prisma queries preventing SQL injection.",
        "Accessibility & SEO: Semantic HTML landmarks, WCAG AA color contrast (#0F766E on white), keyboard focus rings, dynamic page titles/meta tags, sitemap.xml, and robots.txt disallowing private portal indexing.",
        "Responsiveness: Mobile-first Tailwind breakpoints with collapsible desktop sidebar and mobile bottom navigation.",
        "Maintainability: Strict layered separation across routes, controllers, services, validators, and Prisma schema."
    ])

    add_chapter(story, styles, 17, "Software Requirements Specification", [
        "The Software Requirements Specification (SRS) establishes clear interface contracts between the React frontend and Express API via OpenAPI 3.0 (served live at /api/docs). All API responses follow a uniform JSON envelope containing success, message, data, and standardized HTTP status codes (200, 201, 400, 401, 403, 404, 409, 429, 500). External SMTP delivery is strictly optional and decoupled via SMTP_ENABLED=false so in-app notifications operate reliably without external mail dependencies.",
        "Table 3 summarizes the standardized error handling and HTTP status specification enforced globally by Express error middleware (backend/src/middleware/error.middleware.ts)."
    ])
    story.append(make_table(
        ["HTTP Status", "Error Code", "Trigger Condition in LifeBridge API"],
        [
            ["400 Bad Request", "VALIDATION_ERROR / UNDERAGE_DONOR_RESTRICTED", "Zod payload failure or donor age under 18"],
            ["401 Unauthorized", "UNAUTHORIZED / SESSION_EXPIRED", "Missing, expired, or revoked JWT cookie/token"],
            ["403 Forbidden", "FORBIDDEN / ACCOUNT_RESTRICTED", "Cross-hospital access or suspended user account"],
            ["404 Not Found", "NOT_FOUND", "Unknown route or non-existent entity UUID"],
            ["409 Conflict", "DUPLICATE_RECORD / DUPLICATE_EMAIL", "Prisma P2002 unique constraint or duplicate account"],
            ["429 Too Many Requests", "RATE_LIMIT_EXCEEDED", "Exceeded auth (30/15m) or API (500/15m) window"],
            ["500 Internal Error", "INTERNAL_SERVER_ERROR", "Unhandled server exception (sanitized in production)"],
        ],
        col_widths=[1.25 * inch, 2.55 * inch, 2.4 * inch],
    ))
    story.append(Paragraph("Table 3: Standardized API HTTP Status and Error Code Specification", styles["CaptionStyle"]))
    story.append(PageBreak())

    # Chapters 18 - 26 (Diagrams!)
    diagrams = [
        (18, "System Architecture", "system_architecture.png", "LifeBridge Layered System Architecture",
         "LifeBridge follows a four-tier architecture separating the React presentation tier, Express API & RBAC security middleware, modular domain service layer, and Prisma ORM connected to Neon PostgreSQL."),
        (19, "System Block Diagram", "system_block_diagram.png", "LifeBridge Functional System Block Diagram",
         "The system block diagram illustrates the seven interacting functional subsystems—Public Awareness Web, Auth/RBAC Engine, CMS & Notifications, Donor/Recipient Portals, Hospital Coordination, Rule-Based Simulator, and Analytics Engine."),
        (20, "Use Case Diagram", "use_case_diagram.png", "LifeBridge Multi-Role Use Case Diagram",
         "Seven actor groups interact with scoped system boundaries, demonstrating clear separation between public browsing, donor pledging, recipient case tracking, institutional verification, and administrative governance."),
        (21, "Class Diagram", "class_diagram.png", "LifeBridge Domain Class Diagram",
         "Core domain classes encapsulate state and behavior across User, DonorProfile, RecipientProfile, Hospital, CaseRecord, CompatibilitySimulation, and CMS entities."),
        (22, "Activity Diagram", "activity_diagram.png", "End-to-End Activity Diagram with Age & Verification Guards",
         "The activity diagram highlights critical decision gates including the 18+ donor age guard, hospital approval gate, verification steps, and PDF card generation."),
        (23, "Sequence Diagram", "sequence_diagram.png", "Authentication, Donor Registration, Verification & Card Issuance Sequence",
         "The sequence diagram traces chronological message exchanges across the browser, React SPA, Express RBAC middleware, service layer transactions, and PostgreSQL."),
        (24, "Data Flow Diagram Level 0", "dfd_level0.png", "Context-Level Data Flow Diagram (DFD Level 0)",
         "DFD Level 0 models LifeBridge as a unified central process exchanging validated requests, notifications, and reports with six external stakeholder groups."),
        (25, "Data Flow Diagram Level 1", "dfd_level1.png", "Decomposed Data Flow Diagram (DFD Level 1)",
         "DFD Level 1 decomposes the system into six core processes (Authentication, Donor Cards, Recipient Cases, Hospital Coordination, Rule Simulation, CMS/Analytics) connected to three logical data stores."),
        (26, "Entity Relationship Diagram", "er_diagram.png", "LifeBridge Relational Entity Relationship Diagram (ERD)",
         "The ERD depicts foreign-key cardinalities across the 39 normalized PostgreSQL tables, enforcing referential integrity and soft-delete audit preservation."),
    ]

    for idx, (ch_num, title, fname, cap, desc) in enumerate(diagrams, start=1):
        add_chapter(story, styles, ch_num, title, [desc])
        add_figure(story, styles, os.path.join(DIAG_DIR, fname), cap, idx, max_w=6.2 * inch, max_h=4.3 * inch)
        story.append(PageBreak())

    # Chapter 27: Database Schema
    add_chapter(story, styles, 27, "Database Schema", [
        "The PostgreSQL database schema defined in backend/prisma/schema.prisma models 39 relational tables grouped into seven functional domains. Every primary entity uses UUID primary keys, creation and modification timestamps, status fields, foreign key constraints, and targeted B-tree indexes."
    ])
    story.append(make_table(
        ["Domain Group", "Relational Tables (39 Total)", "Key Integrity & Indexing Rules"],
        [
            ["Auth & RBAC (9)", "users, roles, permissions, role_permissions, user_roles, user_sessions, refresh_tokens, password_reset_tokens, email_verification_tokens", "Unique email & token_hash, cascaded user deletion, session status index"],
            ["Hospitals & Staff (4)", "hospitals, hospital_departments, doctors, coordinators", "Unique registration_reference, state/district index, PENDING default"],
            ["Donors & Recipients (6)", "organ_categories, donor_profiles, donor_preferences, donor_consent_records, recipient_profiles, recipient_requests", "Unique donor_code & case_reference_number, blood_group indexes"],
            ["Case Workflow (7)", "hospital_verifications, case_records, case_status_history, compatibility_simulations, appointments, referrals, case_documents", "Unique case_number & referral_code, full status history trail"],
            ["Notifications (2)", "notifications, announcements", "Composite index (user_id, is_read), target_role index"],
            ["CMS & Support (7)", "awareness_campaigns, cms_pages, cms_categories, cms_posts, faqs, support_tickets, support_messages", "Unique slugs, ContentStatus enum (DRAFT/PUBLISHED/HIDDEN/ARCHIVED)"],
            ["Audit & Config (4)", "generated_reports, audit_logs, login_logs, system_settings", "Timestamp indexes on audit_logs & login_logs, unique setting keys"],
        ],
        col_widths=[1.4 * inch, 2.8 * inch, 2.0 * inch],
    ))
    story.append(Paragraph("Table 4: Complete 39-Table PostgreSQL Schema Summary", styles["CaptionStyle"]))
    story.append(Spacer(1, 8))
    story.append(Paragraph("27.1 Core Table Field Specifications", styles["SubHeading"]))
    story.append(make_table(
        ["Table Name", "Primary & Unique Keys", "Core Domain Columns"],
        [
            ["users", "id (UUID PK), email (UK)", "password_hash, full_name, phone, email_verified, status, last_login_at, deleted_at"],
            ["donor_profiles", "id (UUID PK), user_id (UK), donor_code (UK)", "full_name, date_of_birth, blood_group, state, district, preferred_hospital_id, verification_status, consent_status"],
            ["recipient_profiles", "id (UUID PK), recipient_code (UK), case_reference_number (UK)", "full_name, age, blood_group, organ_category_id, hospital_id, assigned_doctor_id, assigned_coordinator_id"],
            ["hospitals", "id (UUID PK), registration_reference (UK), email (UK)", "name, hospital_type, contact_number, state, district, verification_status, verified_at"],
            ["case_records", "id (UUID PK), case_number (UK)", "recipient_profile_id, organ_category_id, hospital_id, doctor_id, coordinator_id, doctor_notes, status"],
            ["compatibility_simulations", "id (UUID PK)", "donor_blood_group, recipient_blood_group, organ_category_slug, record_complete, hospital_verified, outcome"],
            ["audit_logs", "id (UUID PK)", "user_id, action, entity_type, entity_id, details, ip_address, created_at"],
        ],
        col_widths=[1.4 * inch, 2.0 * inch, 2.8 * inch],
    ))
    story.append(Paragraph("Table 5: Key Relational Table Field Specifications", styles["CaptionStyle"]))
    story.append(PageBreak())

    # Chapters 28 - 33
    add_chapter(story, styles, 28, "Frontend Implementation", [
        "The frontend application in frontend/src/ is built with React 19, TypeScript, and Vite 6. Tailwind CSS v4 provides responsive healthcare theming centered on Teal (#0F766E), Cyan (#0891B2), and Slate backgrounds (#F8FAFC light / #0F172A dark). Custom UI primitives in components/ui.tsx implement accessible Buttons, Cards, Badges, Inputs, Selects, Skeleton loaders, EmptyStates, and ConfirmDialogs.",
        "Client-side routing in App.tsx uses React Router v7 with a ProtectedRoute guard that validates user authentication state and role membership before mounting any portal component. TanStack Query manages API caching, background refresh for notifications, and optimistic cache invalidation after mutations. Recharts renders interactive line, bar, and pie analytics charts inside AdminAnalytics.tsx."
    ])
    story.append(make_table(
        ["Portal / Zone", "Implemented Routes", "Primary Components & Features"],
        [
            ["Public Healthcare Web", "/, /about, /awareness, /organs, /how-it-works, /eligibility, /hospitals, /campaigns, /faq, /news, /contact, /privacy-policy, /terms", "Animated Hero, Live Demo Stats, 10 Organ Cards, Verified Directory, Support Form"],
            ["Auth & Onboarding", "/login, /register, /register/donor, /register/recipient, /register/hospital, /forgot-password, /reset-password", "Zod Forms, Password Toggle, Demo Role Quick-Fill, 18+ Age Check"],
            ["Donor Portal", "/donor/dashboard, /donor/preferences, /donor/organs, /donor/settings", "Donor ID, QR PDF Card Download, Consent Update, Withdrawal, Sessions"],
            ["Recipient Portal", "/recipient/dashboard, /recipient/documents, /recipient/support", "Case Timeline, Synthetic File Upload, Assistance Requests, Summary PDF"],
            ["Hospital Portal", "/hospital/dashboard, /hospital/verifications, /hospital/staff, /hospital/cases, /hospital/simulation", "Doctor/Coordinator CRUD, Donor & Case Verification, Appointments, Reports"],
            ["Doctor & Coordinator", "/doctor/*, /coordinator/*", "Case Review & Internal Notes, Document Verification, Referrals, Simulator"],
            ["Super Admin & CMS", "/admin/dashboard, /users, /hospitals, /registries, /cases, /organs, /cms, /communications, /logs, /settings", "10 KPIs, Recharts Analytics, Bulk User Actions, CMS, Audit & Login Logs"],
        ],
        col_widths=[1.4 * inch, 2.4 * inch, 2.4 * inch],
    ))
    story.append(Paragraph("Table 6: Frontend Route Architecture and Role-Based Portal Mapping", styles["CaptionStyle"]))

    add_chapter(story, styles, 29, "Backend Implementation", [
        "The Express.js backend in backend/src/ cleanly separates concerns across config/, middleware/, validators/, services/, controllers/, and routes/. Startup environment validation (config/env.ts) enforces required secrets and connection URLs via Zod. All incoming payloads pass through validateBody/validateQuery Zod middleware and XSS text sanitization (utils/sanitize.ts).",
        "Binary document exports are generated server-side using PDFKit and QRCode. The donor card generator (utils/pdfGenerator.ts) renders vector LifeBridge branding, registration metadata, an explicit academic disclaimer banner, and a scannable QR code containing exclusively non-private demonstration verification JSON."
    ])
    story.append(make_table(
        ["API Module", "Base Endpoint", "Implemented REST Operations"],
        [
            ["System & Docs", "/api/v1/health, /api/docs", "Live DB health check & Swagger/OpenAPI 3.0 interactive explorer"],
            ["Authentication", "/api/v1/auth/*", "register, login, refresh, logout, forgot-password, reset-password, verify-email, me, sessions"],
            ["Donors", "/api/v1/donors/*", "GET list, POST create (18+), GET/PATCH :id, POST :id/verify, :id/withdraw, GET :id/card"],
            ["Recipients", "/api/v1/recipients/*", "GET list, POST create, GET/PATCH :id, POST :id/verify, GET :id/status, :id/summary-pdf, requests"],
            ["Hospitals & Staff", "/api/v1/hospitals, /doctors, /coordinators", "Hospital registration (PENDING), approve/suspend, dashboard stats, staff & department CRUD"],
            ["Case Operations", "/api/v1/cases, /appointments, /referrals, /documents", "Case transitions + history, scheduling, inter-hospital referrals, Multer synthetic uploads"],
            ["Simulator & CMS", "/api/v1/simulations, /cms/*, /organ-categories", "Rule-based ABO simulation, public CMS bundle, admin posts/pages/FAQs/campaigns CRUD"],
            ["Analytics & Admin", "/api/v1/analytics, /reports, /notifications, /support, /admin", "Recharts aggregations, PDF/CSV exports, notifications, tickets, bulk users, audit & login logs"],
        ],
        col_widths=[1.3 * inch, 1.9 * inch, 3.0 * inch],
    ))
    story.append(Paragraph("Table 7: Versioned REST API Endpoint Summary (/api/v1)", styles["CaptionStyle"]))
    story.append(PageBreak())

    add_chapter(story, styles, 30, "Authentication Implementation", [
        "Authentication combines Bcrypt (salt rounds = 12) password hashing with dual-token JWT issuance stored in HTTP-only cookies (accessToken valid 15m, refreshToken valid 7d). Each login creates a database record in user_sessions and stores a SHA-256 hash of the refresh token in refresh_tokens. Token refresh performs rotation, revoking the prior token and issuing a fresh pair.",
        "Every login attempt—successful or failed—is persisted in login_logs. Role-based middleware (requireRole) and service-layer object-level checks verify that hospital personnel can access only records linked to their hospital, while donors and recipients access only their own profiles."
    ])
    story.append(make_table(
        ["Role", "Demo Account Email", "Scoped Permissions & Isolation Boundaries"],
        [
            ["Super Administrator", "admin@lifebridge.demo", "Full governance, hospital approvals, CMS, analytics, audit/login logs, settings"],
            ["Organ Donor", "donor@lifebridge.demo", "Own donor profile, preferences, consent withdrawal, QR PDF card, appointments"],
            ["Organ Recipient", "recipient@lifebridge.demo", "Own recipient case, synthetic documents, assistance requests, summary PDF, support"],
            ["Hospital Admin", "hospital@lifebridge.demo", "Own hospital doctors, coordinators, donor/recipient verifications, appointments, reports"],
            ["Doctor", "doctor@lifebridge.demo", "Hospital-scoped recipient profiles, case review status, internal notes, referrals, sim"],
            ["Transplant Coordinator", "coordinator@lifebridge.demo", "Hospital-scoped case progress, document verification, referrals, scheduling (no allocation)"],
        ],
        col_widths=[1.4 * inch, 1.7 * inch, 3.1 * inch],
    ))
    story.append(Paragraph("Table 8: Role-Based Access Control (RBAC) Matrix & Demo Accounts (Password: Demo@1234)", styles["CaptionStyle"]))

    add_chapter(story, styles, 31, "Module Descriptions", [
        "LifeBridge is modularized into six distinct authenticated role portals alongside a public CMS-powered awareness website. Each module enforces independent authorization middleware, tailored navigation menus, and database-backed state transitions."
    ])
    module_details = [
        ("31.1 Public Website & Hospital Directory Module",
         "Serves 17 SEO-friendly public routes rendered inside PublicLayout.tsx. The homepage features an animated Framer Motion hero section, database-driven awareness metrics from /api/v1/analytics/public, all 10 organ and tissue category cards, a four-step workflow summary, and featured educational articles. The Hospital Directory filters exclusively verified hospitals (verificationStatus = VERIFIED), ensuring unapproved institutions remain hidden until reviewed by the Super Administrator."),
        ("31.2 Organ Donor Portal Module",
         "Allows prospective adult donors (18+) to submit synthetic demonstration pledges, select preferred organs and tissues, acknowledge non-legal academic disclaimers, view their unique Donor Code (e.g., LBD-2026-1001), track hospital verification and counseling appointments, update permitted contact details, withdraw consent voluntarily, and download a landscape A5 PDF Donor Registration Card containing a non-private QR verification payload."),
        ("31.3 Organ Recipient Portal Module",
         "Enables synthetic recipient case registration producing both a Recipient ID and a unique Case Reference Number (e.g., CASE-2026-5001). Recipients observe hospital verification status, assigned doctor and coordinator details, appointment schedules, and chronological case status timelines. Users can upload synthetic supporting documents (PDF/PNG/JPG/TXT), submit or cancel assistance demonstration requests, download case summary PDFs, and raise support tickets without any direct donor-recipient communication channel."),
        ("31.4 Hospital Management Portal Module",
         "Newly registered hospitals remain in PENDING status until approved by a Super Administrator. Once verified, Hospital Administrators manage institution-scoped doctors and transplant coordinators, verify donor and recipient records belonging to their hospital, review uploaded case documents, schedule counseling or evaluation appointments, coordinate referrals, and export hospital-specific PDF and CSV reports."),
        ("31.5 Doctor & Transplant Coordinator Modules",
         "Doctors inspect assigned synthetic recipient profiles, update case review statuses, record internal demonstration notes, review scheduled appointments, and run the educational compatibility simulator. Transplant Coordinators oversee case progress transitions, document verification queues, and inter-hospital referrals while an explicit governance guard prohibits coordinators from independently authorizing organ allocation or surgery."),
        ("31.6 Super Administrator, CMS & Notification Modules",
         "The Super Administrator dashboard aggregates 10 live KPIs, interactive Recharts visualizations with multi-criteria filtering, bulk user activation/suspension, hospital approval/suspension controls, organ category management, full CMS publishing (Draft/Published/Hidden/Archived), role-targeted and global notifications, support ticket resolution, and immutable audit/login log inspection."),
    ]
    for sub_t, sub_p in module_details:
        story.append(Paragraph(sub_t, styles["SubHeading"]))
        story.append(Paragraph(sub_p, styles["BodyTNR"]))

    add_chapter(story, styles, 32, "Educational Compatibility Simulation", [
        "The compatibility simulation service (backend/src/services/simulation.service.ts) implements deterministic ABO blood-group compatibility rules alongside tissue-specific educational notes and workflow completeness checks. It outputs exactly one of four statuses: EDUCATIONAL_COMPATIBLE, FURTHER_REVIEW_REQUIRED, EDUCATIONAL_INCOMPATIBLE, or INCOMPLETE_INFORMATION.",
        "By design, no machine learning or AI ranking model is permitted to score patients, predict survival, or allocate organs. Every simulation persists its result in compatibility_simulations accompanied by a mandatory academic non-medical disclaimer. Table 9 outlines the deterministic ABO rule matrix."
    ])
    story.append(make_table(
        ["Donor Blood Group", "Educational Compatible Recipient Groups (Solid Organs)", "Tissue Category Rule (Cornea/Skin/Bone/Valves)"],
        [
            ["O-", "O-, O+, A-, A+, B-, B+, AB-, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["O+", "O+, A+, B+, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["A-", "A-, A+, AB-, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["A+", "A+, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["B-", "B-, B+, AB-, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["B+", "B+, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["AB-", "AB-, AB+", "Hospital verification checked; non-ABO educational rule"],
            ["AB+", "AB+ only", "Hospital verification checked; non-ABO educational rule"],
        ],
        col_widths=[1.3 * inch, 2.6 * inch, 2.3 * inch],
    ))
    story.append(Paragraph("Table 9: Deterministic Rule-Based Educational Compatibility Matrix", styles["CaptionStyle"]))

    add_chapter(story, styles, 33, "Security and Privacy", [
        "Security controls implemented across the stack include Helmet HTTP security headers, strict CORS origin allowlisting, Express Rate Limiting (30 auth requests per 15 min; 500 general API requests per 15 min), Multer MIME/size upload filtering (PDF/PNG/JPG/WEBP/TXT up to 5 MB), CSV formula-injection escaping, soft deletes preserving audit integrity, and robots.txt + meta noindex directives preventing search indexing of private dashboards."
    ])
    story.append(PageBreak())

    # Chapters 34 - 35: Testing Methodology & Actual Test Results
    add_chapter(story, styles, 34, "Testing Methodology", [
        "LifeBridge was verified through multi-layer automated testing: (1) static TypeScript compilation across both backend (tsc) and frontend (tsc -b && vite build); (2) API integration testing using Vitest and Supertest executed against a live PostgreSQL instance seeded with synthetic data; (3) frontend unit validation via Vitest; and (4) full-stack browser end-to-end verification using headless Chromium via Playwright across all six user portals and mobile viewports."
    ])

    add_chapter(story, styles, 35, "Test Cases and Actual Results", [
        "Table 10 documents the executed automated test cases and their verified results obtained directly from Vitest, Supertest, and Playwright runs after final code builds."
    ])
    story.append(make_table(
        ["Test ID", "Scenario Tested", "Expected Behavior", "Actual Verified Result"],
        [
            ["TC-01", "GET /api/v1/health", "200 OK & database connected", "PASS (200 OK, database: connected)"],
            ["TC-02", "Invalid login credentials", "401 Unauthorized + login_logs entry", "PASS (401 INVALID_CREDENTIALS)"],
            ["TC-03", "Login across seeded roles", "200 OK + HTTP-only cookies set", "PASS (Admin, Donor, Recipient, Hospital)"],
            ["TC-04", "Duplicate email registration", "409 Conflict", "PASS (409 DUPLICATE_EMAIL)"],
            ["TC-05", "Unauthorized admin route access", "401 unauth / 403 non-admin", "PASS (401 & 403 enforced)"],
            ["TC-06", "Underage (<18) donor registration", "400 UNDERAGE_DONOR_RESTRICTED", "PASS (Blocked underage workflow)"],
            ["TC-07", "Adult donor, QR card PDF & withdraw", "201 create, PDF stream, WITHDRAWN", "PASS (PDF binary & consent withdrawn)"],
            ["TC-08", "Hospital pending & Super Admin approve", "Starts PENDING, transitions VERIFIED", "PASS (201 PENDING -> 200 VERIFIED)"],
            ["TC-09", "Recipient assistance request", "201 Submitted request record", "PASS (Created & linked to profile)"],
            ["TC-10", "Appointment, notifications & PDF/CSV", "201 apt, PDF & CSV exports", "PASS (PDF & CSV streams verified)"],
            ["TC-11", "CMS publish & ABO compatibility sim", "Published post & deterministic outcome", "PASS (Compatible & Incompatible)"],
            ["TC-12", "Unknown endpoint & invalid payload", "404 Not Found & 400 Validation", "PASS (404 & 400 returned cleanly)"],
            ["TC-13", "Playwright E2E across 6 portals", "UI loads, logins, charts, mobile view", "PASS (11 screenshots captured)"],
        ],
        col_widths=[0.65 * inch, 1.85 * inch, 1.85 * inch, 1.85 * inch],
    ))
    story.append(Paragraph("Table 10: Automated API and End-to-End Test Results", styles["CaptionStyle"]))
    story.append(PageBreak())

    # Chapter 36: Actual Application Screenshots
    add_chapter(story, styles, 36, "Application Screenshots", [
        "Figures 10 through 20 present unedited screenshots captured directly from the running LifeBridge web application via headless Playwright Chromium across desktop (1440x900) and mobile (390x844) viewports."
    ])
    shot_descriptions = {
        "01_homepage": "Public Homepage showing the animated hero banner, live database-driven demonstration statistics, and navigation bar.",
        "02_organs_directory": "Organ & Tissue Educational Directory displaying filterable cards for all 10 supported categories.",
        "03_login_page": "Role-based Login page featuring Zod validation, password visibility toggle, and quick-fill demo credentials.",
        "04_admin_dashboard": "Super Administrator Analytics Dashboard rendering live KPI cards and interactive Recharts visualizations.",
        "05_donor_portal": "Organ Donor Portal displaying Donor ID LBD-2026-1001, verification status, preferences, and QR PDF export.",
        "06_recipient_portal": "Organ Recipient Portal showing Case Reference CASE-2026-5001, coordinator assignment, and timeline.",
        "07_hospital_portal": "Hospital Administrator Portal with institutional donor/recipient counts and upcoming appointments.",
        "08_doctor_portal": "Doctor Demonstration Portal presenting assigned synthetic recipient profiles and scheduled reviews.",
        "09_compatibility_simulator": "Rule-based Educational Compatibility Simulator displaying deterministic ABO output and disclaimer.",
        "10_coordinator_portal": "Transplant Coordinator Portal showing governance guard, case counts, and coordination hub.",
        "11_mobile_homepage": "Responsive mobile layout (390x844) verifying clean typography and mobile navigation.",
    }
    shot_files = sorted(glob.glob(os.path.join(SHOT_DIR, "*.png")))
    fig_counter = 10
    for idx, spath in enumerate(shot_files):
        stem = os.path.basename(spath).replace(".png", "")
        cap = shot_descriptions.get(stem, stem.replace("_", " ").title())
        story.append(Paragraph(f"36.{idx + 1} {stem.replace('_', ' ').title()}", styles["SubHeading"]))
        story.append(Paragraph(cap, styles["BodyTNR"]))
        add_figure(story, styles, spath, cap, fig_counter, max_w=5.8 * inch, max_h=3.2 * inch)
        fig_counter += 1
        if idx < 5 or (idx >= 5 and (idx - 5) % 2 == 1):
            story.append(PageBreak())
    if (len(shot_files) - 5) % 2 != 0:
        story.append(PageBreak())

    # Chapters 37 - 40
    add_chapter(story, styles, 37, "Results and Discussion", [
        "Execution of the complete LifeBridge stack confirmed seamless interoperability between the React SPA, Express REST API, and PostgreSQL database. All 39 relational tables migrated cleanly, synthetic seed data populated every role and analytics dimension, and automated tests verified security boundaries, PDF/QR card generation, CMS publishing, and deterministic compatibility rules without errors.",
        "Live browser verification across 1440x900 desktop and 390x844 mobile viewports confirmed high-contrast readability, responsive navigation, and dynamic chart rendering via Recharts."
    ])
    story.append(Paragraph("37.1 Cloud Deployment Architecture & Environment Configuration", styles["SubHeading"]))
    story.append(Paragraph(
        "LifeBridge is structured for zero-Docker, free-tier cloud deployment across Vercel (frontend SPA), Render or a standard Linux Node.js host (backend REST API), and Neon Serverless PostgreSQL (database). Table 11 documents the validated environment variables defined in .env.example.",
        styles["BodyTNR"]
    ))
    story.append(make_table(
        ["Variable Key", "Target Service", "Purpose in Production / Demonstration"],
        [
            ["DATABASE_URL", "Backend / Neon", "Pooled Neon PostgreSQL connection string for runtime queries"],
            ["DIRECT_DATABASE_URL", "Backend / Neon", "Direct unpooled Neon URL required for Prisma schema migrations"],
            ["JWT_ACCESS_SECRET / REFRESH", "Backend Auth", "Cryptographic signing keys for 15m access & 7d refresh JWTs"],
            ["FRONTEND_URL / API_URL", "CORS & Swagger", "Strict origin allowlisting and OpenAPI server configuration"],
            ["SMTP_ENABLED", "Notification Service", "Optional email relay toggle (defaults false; in-app always active)"],
            ["COOKIE_SECURE / SAME_SITE", "Auth Cookies", "Set true & none for cross-domain HTTPS Vercel-to-Render cookies"],
            ["VITE_API_URL", "Frontend (Vercel)", "Backend API origin used by Axios client in production builds"],
        ],
        col_widths=[1.8 * inch, 1.4 * inch, 3.0 * inch],
    ))
    story.append(Paragraph("Table 11: Deployment Environment Variable Specification", styles["CaptionStyle"]))

    add_chapter(story, styles, 38, "Limitations and Future Enhancements", [
        "As an academic demonstration system, LifeBridge operates strictly on synthetic data and omits integration with government identity providers, HL7/FHIR clinical messaging buses, and accredited organ procurement networks. Compatibility simulation is intentionally limited to educational ABO and completeness rules.",
        "Future enhancements for institutional research include: (1) optional HL7 FHIR R4 interoperability adapters for academic sandbox testing; (2) multilingual localization across regional Indian languages; (3) granular field-level audit diffing; and (4) automated scheduled database backup verification scripts."
    ])

    add_chapter(story, styles, 39, "Conclusion", [
        "LifeBridge – Organ Donor Management System successfully demonstrates how modern full-stack web engineering—combining React, TypeScript, Express, Prisma ORM, and Neon Serverless PostgreSQL—can unify public organ donation awareness, verified hospital workflows, and transparent multi-role administration within a secure, privacy-respecting academic framework. Through rigorous role isolation, synthetic data safeguards, automated testing, and reproducible documentation, the project fulfills all academic and technical objectives."
    ])

    add_chapter(story, styles, 40, "References", [
        "1. World Health Organization (WHO). Guiding Principles on Human Cell, Tissue and Organ Transplantation.",
        "2. National Organ & Tissue Transplant Organisation (NOTTO), Ministry of Health & Family Welfare, Government of India — Educational Guidelines.",
        "3. React Documentation (https://react.dev) & TypeScript Handbook (https://www.typescriptlang.org/docs).",
        "4. Prisma ORM & Neon Serverless PostgreSQL Integration Guides (https://www.prisma.io/docs, https://neon.tech/docs).",
        "5. Express.js Security Best Practices & OWASP Cheat Sheet Series (Authentication, RBAC, XSS, CSRF).",
        "6. Tailwind CSS, Recharts, Zod, Vitest, Supertest, ReportLab, and python-pptx Official Documentation."
    ])

    doc.multiBuild(story)
    print(f"Generated documentation PDF: {OUT_PDF}")


if __name__ == "__main__":
    build_pdf()
