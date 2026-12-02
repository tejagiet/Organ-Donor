"""
Reproducible 15-Slide Academic PowerPoint Presentation Generator (16:9 Widescreen)
Project: LifeBridge - Organ Donor Management System
"""
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIAG_DIR = os.path.join(ROOT, "documentation", "diagrams")
SHOT_DIR = os.path.join(ROOT, "documentation", "screenshots")
OUT_PPTX = os.path.join(ROOT, "documentation", "LifeBridge_Project_Presentation.pptx")

TEAL = RGBColor(15, 118, 110)
CYAN = RGBColor(8, 145, 178)
DARK = RGBColor(15, 23, 42)
SLATE = RGBColor(71, 85, 105)
WHITE = RGBColor(255, 255, 255)
LIGHT_BG = RGBColor(248, 250, 252)
TEAL_LIGHT = RGBColor(240, 253, 250)


def add_chrome(slide, title, slide_num, total=15):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = LIGHT_BG

    # Top teal header bar
    bar = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(13.333), Inches(1.05))
    bar.fill.solid()
    bar.fill.fore_color.rgb = TEAL
    bar.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(0.6), Inches(0.22), Inches(11.5), Inches(0.65))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.text = title
    p.font.size = Pt(26)
    p.font.bold = True
    p.font.color.rgb = WHITE

    # Footer bar
    foot = slide.shapes.add_textbox(Inches(0.6), Inches(7.05), Inches(10.0), Inches(0.35))
    fp = foot.text_frame.paragraphs[0]
    fp.text = "LifeBridge - Organ Donor Management System | GIET Polytechnic College (Dept. of AI)"
    fp.font.size = Pt(11)
    fp.font.color.rgb = SLATE

    num_box = slide.shapes.add_textbox(Inches(11.6), Inches(7.05), Inches(1.1), Inches(0.35))
    np = num_box.text_frame.paragraphs[0]
    np.text = f"{slide_num} / {total}"
    np.alignment = PP_ALIGN.RIGHT
    np.font.size = Pt(11)
    np.font.bold = True
    np.font.color.rgb = TEAL


def add_bullets(slide, items, left=0.7, top=1.4, width=11.9, height=5.3, font_size=18):
    card = slide.shapes.add_shape(5, Inches(left - 0.15), Inches(top - 0.15), Inches(width + 0.3), Inches(height + 0.1))
    card.fill.solid()
    card.fill.fore_color.rgb = WHITE
    card.line.color.rgb = RGBColor(226, 232, 240)

    tb = slide.shapes.add_textbox(Inches(left + 0.1), Inches(top + 0.05), Inches(width - 0.2), Inches(height - 0.15))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, text in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = f"•  {text}"
        p.font.size = Pt(font_size)
        p.font.color.rgb = DARK
        p.space_after = Pt(12)


def add_image_fit(slide, img_path, left, top, max_w, max_h):
    if os.path.exists(img_path):
        from PIL import Image
        with Image.open(img_path) as im:
            iw, ih = im.size
        scale = min(max_w / iw, max_h / ih)
        w = iw * scale
        h = ih * scale
        slide.shapes.add_picture(img_path, Inches(left + (max_w - w) / 2), Inches(top + (max_h - h) / 2), Inches(w), Inches(h))


def build_pptx():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # Slide 1: Project Title
    s1 = prs.slides.add_slide(blank)
    bg = s1.background
    bg.fill.solid()
    bg.fill.fore_color.rgb = TEAL
    accent = s1.shapes.add_shape(1, Inches(0), Inches(5.8), Inches(13.333), Inches(1.7))
    accent.fill.solid()
    accent.fill.fore_color.rgb = CYAN
    accent.line.fill.background()

    tb = s1.shapes.add_textbox(Inches(1.0), Inches(1.4), Inches(11.3), Inches(3.8))
    tf = tb.text_frame
    tf.word_wrap = True
    p0 = tf.paragraphs[0]
    p0.text = "GIET POLYTECHNIC COLLEGE • DEPARTMENT OF ARTIFICIAL INTELLIGENCE"
    p0.font.size = Pt(15)
    p0.font.bold = True
    p0.font.color.rgb = RGBColor(204, 251, 241)

    p1 = tf.add_paragraph()
    p1.text = "LifeBridge – Organ Donor Management System"
    p1.font.size = Pt(42)
    p1.font.bold = True
    p1.font.color.rgb = WHITE
    p1.space_before = Pt(18)

    p2 = tf.add_paragraph()
    p2.text = "Centralized Full-Stack Platform for Organ Donation Awareness, Verification, Coordination & Administration"
    p2.font.size = Pt(20)
    p2.font.color.rgb = RGBColor(240, 253, 250)
    p2.space_before = Pt(14)

    tb_foot = s1.shapes.add_textbox(Inches(1.0), Inches(6.15), Inches(11.3), Inches(0.9))
    pf = tb_foot.text_frame.paragraphs[0]
    pf.text = "Academic Demonstration System (Synthetic Data Only) • Medical decisions remain with authorized transplant authorities."
    pf.font.size = Pt(15)
    pf.font.color.rgb = WHITE

    # Slide 2: Abstract
    s2 = prs.slides.add_slide(blank)
    add_chrome(s2, "2. Abstract", 2)
    add_bullets(s2, [
        "LifeBridge provides a centralized digital platform for organ donation awareness, donor pledges, recipient case tracking, hospital verification, and transplant coordination.",
        "Built as a full-stack academic project using React, TypeScript, Express.js, Prisma ORM, and Neon Serverless PostgreSQL.",
        "Implements 6 strictly isolated role portals (Super Admin, Donor, Recipient, Hospital Admin, Coordinator, Doctor) across 39 relational tables.",
        "Features QR-coded PDF donor cards, Recharts analytics, built-in CMS, database notifications, and a deterministic educational compatibility simulator.",
        "Operates strictly with synthetic data; real organ allocation remains solely with authorized medical institutions."
    ])

    # Slide 3: Introduction
    s3 = prs.slides.add_slide(blank)
    add_chrome(s3, "3. Introduction", 3)
    add_bullets(s3, [
        "Organ and tissue donation saves lives, yet public awareness and inter-institutional workflows often remain fragmented.",
        "LifeBridge unifies a 17-route public healthcare awareness website with authenticated multi-role operational portals.",
        "Supports 10 vital organ & tissue categories: Heart, Kidneys, Liver, Lungs, Pancreas, Intestines, Cornea, Skin, Bone, and Heart Valves.",
        "Demonstrates production-grade healthcare engineering: HTTP-only JWT cookies, audit logs, input sanitization, and WCAG-focused responsive UI."
    ])

    # Slide 4: Problem Statement
    s4 = prs.slides.add_slide(blank)
    add_chrome(s4, "4. Problem Statement", 4)
    add_bullets(s4, [
        "Fragmented Awareness: Static websites educate visitors but fail to demonstrate hospital verification or coordination workflows.",
        "Weak Role Isolation: Academic prototypes frequently lack object-level checks, risking cross-hospital data visibility.",
        "Hardcoded Content & Stats: Traditional demos require code changes to update articles, FAQs, campaigns, or metrics.",
        "Privacy & Ethics Risks: Unregulated prototypes may expose PII in QR codes, allow underage pledges, or misuse AI for medical ranking."
    ])

    # Slide 5: Project Objectives
    s5 = prs.slides.add_slide(blank)
    add_chrome(s5, "5. Project Objectives", 5)
    add_bullets(s5, [
        "Deliver a responsive public website with live database-driven awareness statistics and verified hospital directory.",
        "Enforce 6-role RBAC authentication with JWT refresh rotation, Bcrypt hashing, rate limiting, and session management.",
        "Provide 18+ donor registration with voluntary withdrawal and non-private QR PDF registration cards.",
        "Enable hospital verification queues, doctor case notes, coordinator referrals, appointments, and rule-based educational simulations.",
        "Build a complete CMS, notification bell, filtered PDF/CSV reporting, automated test suite, and academic documentation."
    ])

    # Slide 6: Existing & Proposed System
    s6 = prs.slides.add_slide(blank)
    add_chrome(s6, "6. Existing System vs. Proposed System", 6)
    add_bullets(s6, [
        "Existing System: Static brochure sites, disconnected spreadsheets, manual status updates, no audit logs, hardcoded content.",
        "Proposed System: Unified React + Express + Neon PostgreSQL platform with live RBAC, transactional status history, and dynamic CMS.",
        "Hospital Isolation: Hospitals manage only their own doctors, coordinators, donor verifications, and recipient cases.",
        "Ethical Guardrails: Under-18 workflow block, no direct donor-recipient contact, and deterministic non-AI compatibility simulator."
    ])

    # Slide 7: Technology Stack
    s7 = prs.slides.add_slide(blank)
    add_chrome(s7, "7. Technology Stack", 7)
    add_bullets(s7, [
        "Frontend: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons, Framer Motion, React Router, TanStack Query, Recharts, Zod.",
        "Backend: Node.js, Express.js, TypeScript, REST API (/api/v1), Prisma ORM, JWT + Bcrypt, Helmet, Multer, PDFKit, QRCode, Swagger.",
        "Database: Neon Serverless PostgreSQL (39 relational tables, UUID PKs, indexes, pooled runtime + direct migration URLs).",
        "Testing & Deployment: Vitest, Supertest, Playwright, Vercel (Frontend), Render/Linux (Backend), ReportLab & python-pptx."
    ])

    # Slide 8: System Architecture
    s8 = prs.slides.add_slide(blank)
    add_chrome(s8, "8. System Architecture", 8)
    add_image_fit(s8, os.path.join(DIAG_DIR, "system_architecture.png"), 0.6, 1.25, 12.1, 5.65)

    # Slide 9: Database Design
    s9 = prs.slides.add_slide(blank)
    add_chrome(s9, "9. Database Design (39 Relational Tables)", 9)
    add_image_fit(s9, os.path.join(DIAG_DIR, "er_diagram.png"), 0.6, 1.25, 12.1, 5.65)

    # Slide 10: Application Modules
    s10 = prs.slides.add_slide(blank)
    add_chrome(s10, "10. Application Modules", 10)
    add_bullets(s10, [
        "Public Website & Directory: 17 responsive pages, 10 organ/tissue guides, verified hospitals, campaigns, FAQs, contact desk.",
        "Donor & Recipient Portals: 18+ pledge & QR PDF card; synthetic case registration, document uploads & assistance requests.",
        "Hospital, Doctor & Coordinator Portals: Pending hospital approval, verifications, staff CRUD, notes, appointments, referrals.",
        "Super Admin, CMS & Simulator: 10 KPIs, Recharts analytics, PDF/CSV exports, CMS publishing, notifications, audit logs."
    ])

    # Slide 11: Application Workflow
    s11 = prs.slides.add_slide(blank)
    add_chrome(s11, "11. Application Workflow", 11)
    add_image_fit(s11, os.path.join(DIAG_DIR, "activity_diagram.png"), 0.6, 1.25, 12.1, 5.65)

    # Slide 12: Dashboard Screenshots
    s12 = prs.slides.add_slide(blank)
    add_chrome(s12, "12. Live Application Dashboard Screenshots", 12)
    add_image_fit(s12, os.path.join(SHOT_DIR, "01_homepage.png"), 0.4, 1.3, 6.1, 2.75)
    add_image_fit(s12, os.path.join(SHOT_DIR, "04_admin_dashboard.png"), 6.8, 1.3, 6.1, 2.75)
    add_image_fit(s12, os.path.join(SHOT_DIR, "05_donor_portal.png"), 0.4, 4.2, 6.1, 2.75)
    add_image_fit(s12, os.path.join(SHOT_DIR, "09_compatibility_simulator.png"), 6.8, 4.2, 6.1, 2.75)

    # Slide 13: Security & Testing
    s13 = prs.slides.add_slide(blank)
    add_chrome(s13, "13. Security Architecture & Automated Testing", 13)
    add_bullets(s13, [
        "Security Controls: Bcrypt cost-12 hashing, HTTP-only JWT cookies, refresh rotation, Helmet, CORS, rate limiting, XSS/CSV sanitization.",
        "Privacy & Ethics: Zero PII in QR codes, underage donor guard, noindex on portals, no AI organ allocation, no direct donor-recipient contact.",
        "Automated Backend Tests: 12/12 Vitest + Supertest integration tests passing against PostgreSQL (auth, RBAC, PDF, CMS, sim).",
        "Browser E2E & Builds: Frontend Vitest (2/2), TypeScript builds (0 errors), and Playwright multi-portal verification across desktop & mobile."
    ])

    # Slide 14: Future Enhancements
    s14 = prs.slides.add_slide(blank)
    add_chrome(s14, "14. Limitations & Future Enhancements", 14)
    add_bullets(s14, [
        "Current Academic Scope: Uses synthetic data only; compatibility simulator demonstrates deterministic ABO and verification rules.",
        "HL7 FHIR R4 Adapters: Future sandbox integration for standardized clinical resource interoperability.",
        "Multilingual Support: Regional Indian language localization for broader community awareness outreach.",
        "Enhanced Audit Diffing: Field-level before/after JSON change logs and automated scheduled database backup verification."
    ])

    # Slide 15: Conclusion
    s15 = prs.slides.add_slide(blank)
    add_chrome(s15, "15. Conclusion", 15)
    add_bullets(s15, [
        "LifeBridge delivers a complete, production-structured full-stack Organ Donor Management System tailored for academic excellence.",
        "Successfully bridges public awareness with verified multi-role hospital coordination and transparent administrative analytics.",
        "Demonstrates responsible healthcare software engineering through strict RBAC, privacy safeguards, and reproducible testing.",
        "Thank You — Questions & Live Demonstration"
    ], font_size=20)

    prs.save(OUT_PPTX)
    print(f"Generated presentation PPTX: {OUT_PPTX}")


if __name__ == "__main__":
    build_pptx()
