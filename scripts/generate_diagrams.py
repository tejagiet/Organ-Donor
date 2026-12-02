"""Generate high-resolution academic diagrams for LifeBridge documentation using Pillow."""
import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "documentation", "diagrams")
os.makedirs(OUT_DIR, exist_ok=True)

TEAL = (15, 118, 110)
CYAN = (8, 145, 178)
DARK = (15, 23, 42)
SLATE = (71, 85, 105)
LIGHT_BG = (248, 250, 252)
TEAL_BG = (240, 253, 250)
CYAN_BG = (236, 254, 255)
AMBER_BG = (255, 251, 235)
AMBER_BORDER = (217, 119, 6)
WHITE = (255, 255, 255)
BORDER = (203, 213, 225)
RED = (220, 38, 38)


def get_font(size=20, bold=False):
    candidates = [
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE = get_font(30, bold=True)
F_HEAD = get_font(20, bold=True)
F_BODY = get_font(16, bold=False)
F_SMALL = get_font(14, bold=False)


def new_canvas(title, subtitle, w=1600, h=1000):
    img = Image.new("RGB", (w, h), LIGHT_BG)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, w, 92], fill=TEAL)
    draw.text((40, 18), title, fill=WHITE, font=F_TITLE)
    draw.text((40, 56), subtitle, fill=(204, 251, 241), font=F_SMALL)
    return img, draw


def box(draw, xy, title, lines=None, fill=WHITE, outline=TEAL, width=3, title_color=DARK):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle([x1, y1, x2, y2], radius=14, fill=fill, outline=outline, width=width)
    draw.text((x1 + 16, y1 + 12), title, fill=title_color, font=F_HEAD)
    if lines:
        y = y1 + 44
        for line in lines:
            draw.text((x1 + 16, y), line, fill=SLATE, font=F_BODY)
            y += 24


def arrow(draw, p1, p2, label=None, color=SLATE, width=3):
    draw.line([p1, p2], fill=color, width=width)
    x1, y1 = p1
    x2, y2 = p2
    import math
    angle = math.atan2(y2 - y1, x2 - x1)
    size = 12
    p_left = (x2 - size * math.cos(angle - 0.45), y2 - size * math.sin(angle - 0.45))
    p_right = (x2 - size * math.cos(angle + 0.45), y2 - size * math.sin(angle + 0.45))
    draw.polygon([p2, p_left, p_right], fill=color)
    if label:
        mx, my = (x1 + x2) // 2, (y1 + y2) // 2
        draw.rectangle([mx - 70, my - 14, mx + 70, my + 14], fill=LIGHT_BG)
        draw.text((mx - 62, my - 10), label, fill=DARK, font=F_SMALL)


def gen_system_architecture():
    img, draw = new_canvas(
        "LifeBridge – Layered System Architecture",
        "Client Presentation Layer, Security & API Middleware, Domain Services, Prisma ORM & Neon PostgreSQL"
    )
    box(draw, (80, 130, 1520, 260), "Presentation Layer – React 19 + TypeScript + Vite + Tailwind CSS + Shadcn UI",
        ["Public Website (17 routes) | Donor Portal | Recipient Portal | Hospital Portal | Doctor Portal | Coordinator Portal | Super Admin & CMS"],
        fill=TEAL_BG, outline=TEAL)
    arrow(draw, (800, 260), (800, 310), "HTTPS / REST + JWT Cookies")
    box(draw, (80, 310, 1520, 445), "API Gateway & Security Middleware – Express.js + Helmet + CORS + Rate Limiter + Zod",
        ["Authentication (JWT Access & Refresh Rotation) | RBAC (6 Roles) | Object-Level Authorization | Input Sanitization | Swagger /api/docs"],
        fill=CYAN_BG, outline=CYAN)
    arrow(draw, (800, 445), (800, 495), "Validated Service Calls")

    services = [
        ("Auth & RBAC", ["Login / Register", "Sessions & Tokens", "Audit & Login Logs"]),
        ("Donor & Recipient", ["18+ Pledge Rules", "QR Card PDF Gen", "Case Tracking"]),
        ("Hospital & Staff", ["Pending Approval", "Doctors & Coords", "Verifications"]),
        ("Operations & Sim", ["Cases & Referrals", "Appointments", "Rule-Based Sim"]),
        ("CMS & Analytics", ["Pages, Posts, FAQs", "Recharts Metrics", "PDF / CSV Export"]),
    ]
    sx = 80
    for name, lines in services:
        box(draw, (sx, 495, sx + 272, 650), name, lines, fill=WHITE, outline=TEAL)
        arrow(draw, (sx + 136, 650), (sx + 136, 705), color=CYAN)
        sx += 292

    box(draw, (80, 705, 1520, 815), "Data Access Layer – Prisma ORM (Schema Validation, Transactions, Connection Pooling)",
        ["39 Normalized Relational Models | UUID Primary Keys | Foreign Key Cascading | Indexed Queries"],
        fill=AMBER_BG, outline=AMBER_BORDER)
    arrow(draw, (800, 815), (800, 860), "TLS Pooled & Direct")
    box(draw, (80, 860, 1520, 960), "Database Layer – Neon Serverless PostgreSQL",
        ["Pooled DATABASE_URL (Runtime) | DIRECT_DATABASE_URL (Prisma Migrations) | Synthetic Academic Dataset"],
        fill=TEAL_BG, outline=TEAL)
    img.save(os.path.join(OUT_DIR, "system_architecture.png"))


def gen_block_diagram():
    img, draw = new_canvas(
        "LifeBridge – System Block Diagram",
        "Core Functional Subsystems and Data Flow Across Academic Demonstration Portals"
    )
    box(draw, (80, 150, 430, 340), "1. Public Awareness Web", ["Organ & Tissue Guide", "Verified Hospital Directory", "Campaigns, News & FAQs"], fill=TEAL_BG)
    box(draw, (600, 150, 1000, 340), "2. Auth & RBAC Engine", ["JWT HTTP-Only Cookies", "6-Role Access Matrix", "Rate Limiting & Audit"], fill=CYAN_BG, outline=CYAN)
    box(draw, (1170, 150, 1520, 340), "3. CMS & Notifications", ["Dynamic Pages & Posts", "In-App Notification Bell", "Optional SMTP Relay"], fill=TEAL_BG)

    box(draw, (80, 440, 430, 640), "4. Donor & Recipient", ["18+ Donor Registration", "PDF QR Card Generator", "Synthetic Case & Docs"], fill=WHITE)
    box(draw, (600, 440, 1000, 640), "5. Hospital & Coordination", ["Pending Hospital Review", "Donor/Case Verification", "Appointments & Referrals"], fill=WHITE)
    box(draw, (1170, 440, 1520, 640), "6. Rule-Based Simulator", ["ABO Compatibility Rules", "Verification Completeness", "Non-Clinical Disclaimers"], fill=AMBER_BG, outline=AMBER_BORDER)

    box(draw, (300, 760, 1300, 930), "7. Neon PostgreSQL Database + Recharts Analytics & Reporting Engine",
        ["39 Relational Tables | Monthly Trends | Blood Group & Organ Distributions | PDF & CSV Exports"], fill=CYAN_BG, outline=CYAN)

    arrow(draw, (430, 245), (600, 245))
    arrow(draw, (1000, 245), (1170, 245))
    arrow(draw, (255, 340), (255, 440))
    arrow(draw, (800, 340), (800, 440))
    arrow(draw, (1345, 340), (1345, 440))
    arrow(draw, (255, 640), (500, 760))
    arrow(draw, (800, 640), (800, 760))
    arrow(draw, (1345, 640), (1100, 760))
    img.save(os.path.join(OUT_DIR, "system_block_diagram.png"))


def gen_use_case():
    img, draw = new_canvas(
        "LifeBridge – Use Case Diagram",
        "Actors and Role-Scoped System Capabilities (Academic Demonstration)"
    )
    draw.rounded_rectangle([380, 120, 1220, 950], radius=24, fill=WHITE, outline=TEAL, width=4)
    draw.text((660, 135), "LifeBridge System Boundary", fill=TEAL, font=F_HEAD)

    ucs = [
        (450, 190, "UC1: Browse Awareness, Organs & Verified Directory"),
        (450, 265, "UC2: Register Account & Authenticate (JWT + RBAC)"),
        (450, 340, "UC3: Submit 18+ Donor Pledge & Download QR PDF Card"),
        (450, 415, "UC4: Withdraw Donor Registration & Consent"),
        (450, 490, "UC5: Register Recipient Case & Upload Synthetic Docs"),
        (450, 565, "UC6: Register Hospital (Pending) & Verify Records"),
        (450, 640, "UC7: Manage Doctors, Coordinators & Appointments"),
        (450, 715, "UC8: Review Cases, Notes & Coordinate Referrals"),
        (450, 790, "UC9: Run Rule-Based Educational Compatibility Sim"),
        (450, 865, "UC10: Approve Hospitals, Manage CMS, Export Reports"),
    ]
    for x, y, label in ucs:
        draw.ellipse([x, y, x + 700, y + 54], fill=TEAL_BG, outline=CYAN, width=2)
        draw.text((x + 30, y + 16), label, fill=DARK, font=F_BODY)

    left_actors = [
        ("Public Visitor", 180),
        ("Organ Donor", 350),
        ("Organ Recipient", 520),
        ("Doctor", 700),
    ]
    for name, y in left_actors:
        box(draw, (40, y, 280, y + 80), name, ["Authenticated / Public"], fill=CYAN_BG, outline=CYAN)
        arrow(draw, (280, y + 40), (450, y + 35), color=SLATE, width=2)

    right_actors = [
        ("Hospital Admin", 280),
        ("Transplant Coord.", 540),
        ("Super Admin", 800),
    ]
    for name, y in right_actors:
        box(draw, (1320, y, 1560, y + 80), name, ["Authorized Role"], fill=AMBER_BG, outline=AMBER_BORDER)
        arrow(draw, (1320, y + 40), (1150, y + 35), color=SLATE, width=2)

    img.save(os.path.join(OUT_DIR, "use_case_diagram.png"))


def gen_class_diagram():
    img, draw = new_canvas(
        "LifeBridge – Domain Class Diagram",
        "Core Entities, Attributes, Key Methods, and Object Relationships"
    )
    classes = [
        ((60, 140, 440, 390), "User", ["+ id: UUID", "+ email: String", "+ passwordHash: String", "+ status: UserStatus", "------------------", "+ register(), login()", "+ rotateSession()"]),
        ((580, 140, 1020, 390), "DonorProfile", ["+ id: UUID", "+ donorCode: String", "+ bloodGroup: BloodGroup", "+ verificationStatus: Status", "------------------", "+ checkAge18Plus()", "+ generateQrCardPdf()", "+ withdrawConsent()"]),
        ((1140, 140, 1540, 390), "Hospital", ["+ id: UUID", "+ registrationRef: String", "+ verificationStatus: Status", "+ state, district: String", "------------------", "+ approve(), suspend()", "+ verifyDonorOrCase()"]),
        ((60, 480, 440, 740), "RecipientProfile", ["+ id: UUID", "+ caseReferenceNumber: String", "+ bloodGroup: BloodGroup", "+ verificationStatus: Status", "------------------", "+ submitRequest()", "+ downloadSummaryPdf()"]),
        ((580, 480, 1020, 740), "CaseRecord", ["+ id: UUID", "+ caseNumber: String", "+ status: CaseStatus", "+ doctorNotes, coordNotes", "------------------", "+ transitionStatus()", "+ attachDocument()"]),
        ((1140, 480, 1540, 740), "CompatibilitySimulation", ["+ id: UUID", "+ donorBloodGroup", "+ recipientBloodGroup", "+ outcome: SimOutcome", "------------------", "+ evaluateAboRules()", "+ attachDisclaimer()"]),
        ((380, 800, 1220, 950), "CMS & Governance (CmsPost, AwarenessCampaign, Notification, AuditLog)",
         ["Manages public educational articles, FAQs, campaigns, real-time notifications, and immutable audit trails."]),
    ]
    for coords, title, lines in classes:
        box(draw, coords, title, lines, fill=WHITE, outline=TEAL)

    arrow(draw, (440, 240), (580, 240), "1..1")
    arrow(draw, (1020, 240), (1140, 240), "preferred")
    arrow(draw, (250, 390), (250, 480), "1..1")
    arrow(draw, (440, 600), (580, 600), "1..*")
    arrow(draw, (1020, 600), (1140, 600), "evaluates")
    arrow(draw, (1340, 390), (880, 480), "verifies")
    img.save(os.path.join(OUT_DIR, "class_diagram.png"))


def gen_activity_diagram():
    img, draw = new_canvas(
        "LifeBridge – Activity Diagram",
        "End-to-End Academic Demonstration Workflow with Age & Verification Guards"
    )
    steps = [
        (550, 125, "Start: User Visits Public Website", TEAL_BG),
        (550, 215, "Select Role & Register Account (Bcrypt + JWT)", WHITE),
        (550, 305, "Guard Check: Donor Age >= 18 & Consent Checked?", AMBER_BG),
        (550, 395, "Submit Donor Pledge / Synthetic Recipient Case", WHITE),
        (550, 485, "Super Admin Approves Hospital (PENDING -> VERIFIED)", CYAN_BG),
        (550, 575, "Hospital Verifies Donor / Recipient & Assigns Staff", WHITE),
        (550, 665, "Doctor & Coordinator Manage Notes, Docs, Referrals", WHITE),
        (550, 755, "Run Educational Simulation & Schedule Appointments", CYAN_BG),
        (550, 845, "End: Download QR Card PDF, Notifications & Analytics", TEAL_BG),
    ]
    for i, (x, y, text, fill) in enumerate(steps):
        box(draw, (x - 220, y, x + 720, y + 60), text, fill=fill, outline=TEAL)
        if i < len(steps) - 1:
            arrow(draw, (x + 250, y + 60), (x + 250, steps[i + 1][1]))
    box(draw, (50, 295, 300, 375), "Under 18 Blocked", ["Educational Access Only"], fill=(254, 242, 242), outline=RED)
    arrow(draw, (330, 335), (300, 335), "No", color=RED)
    img.save(os.path.join(OUT_DIR, "activity_diagram.png"))


def gen_sequence_diagram():
    img, draw = new_canvas(
        "LifeBridge – Sequence Diagram",
        "Authentication, Verification, Case Coordination, and PDF Card Issuance Flow"
    )
    actors = [("User / Browser", 160), ("React Frontend", 460), ("Express API + RBAC", 800), ("Service Layer", 1120), ("Neon PostgreSQL", 1440)]
    for name, x in actors:
        box(draw, (x - 110, 120, x + 110, 175), name, fill=TEAL_BG, outline=TEAL)
        draw.line([(x, 175), (x, 950)], fill=BORDER, width=3)

    msgs = [
        (220, 160, 460, "1. Submit Login / Form"),
        (280, 460, 800, "2. POST /api/v1/auth/login"),
        (340, 800, 1440, "3. Verify Bcrypt Hash & Create Session"),
        (400, 800, 460, "4. Set HTTP-Only Access & Refresh Cookies"),
        (480, 460, 800, "5. POST /api/v1/donors (Age >= 18)"),
        (540, 800, 1120, "6. Validate Zod & Consent Acknowledgements"),
        (600, 1120, 1440, "7. Transaction: DonorProfile + Preferences"),
        (680, 160, 800, "8. Hospital Admin POST /donors/:id/verify"),
        (750, 800, 1440, "9. Update Verification + Dispatch Notification"),
        (830, 160, 800, "10. GET /donors/:id/card -> QR PDF Stream"),
    ]
    for y, x1, x2, label in msgs:
        arrow(draw, (x1, y), (x2, y), color=CYAN if x1 < x2 else TEAL)
        tx = min(x1, x2) + 20
        draw.text((tx, y - 22), label, fill=DARK, font=F_SMALL)
    img.save(os.path.join(OUT_DIR, "sequence_diagram.png"))


def gen_dfd_level0():
    img, draw = new_canvas(
        "LifeBridge – Data Flow Diagram (Level 0 / Context Diagram)",
        "External Entities Interacting with the Centralized LifeBridge Platform"
    )
    draw.ellipse([580, 350, 1020, 670], fill=TEAL_BG, outline=TEAL, width=4)
    draw.text((665, 470), "0.0 LifeBridge", fill=TEAL, font=F_TITLE)
    draw.text((635, 515), "Organ Donor Management", fill=DARK, font=F_HEAD)
    draw.text((665, 545), "System (Academic)", fill=SLATE, font=F_BODY)

    entities = [
        ((80, 160, 400, 260), "Organ Donor", "Pledge, Consent, Card PDF"),
        ((1200, 160, 1520, 260), "Organ Recipient", "Synthetic Case & Docs"),
        ((80, 460, 400, 560), "Hospital & Staff", "Verifications & Appointments"),
        ((1200, 460, 1520, 560), "Transplant Coordinator", "Referrals & Case Progress"),
        ((80, 760, 400, 860), "Public Visitor", "Awareness & Directory"),
        ((1200, 760, 1520, 860), "Super Administrator", "Approvals, CMS & Analytics"),
    ]
    centers = [(580, 420), (1020, 420), (580, 510), (1020, 510), (580, 600), (1020, 600)]
    for (coords, title, desc), target in zip(entities, centers):
        box(draw, coords, title, [desc], fill=WHITE, outline=CYAN)
        sx = coords[2] if coords[0] < 500 else coords[0]
        sy = (coords[1] + coords[3]) // 2
        arrow(draw, (sx, sy), target, color=TEAL)
    img.save(os.path.join(OUT_DIR, "dfd_level0.png"))


def gen_dfd_level1():
    img, draw = new_canvas(
        "LifeBridge – Data Flow Diagram (Level 1)",
        "Decomposition into Core Sub-Processes and Relational Data Stores"
    )
    procs = [
        (100, 160, 480, 290, "1.0 Authentication & RBAC", ["JWT Issue, Refresh & Session Audit"]),
        (580, 160, 980, 290, "2.0 Donor & Card Management", ["18+ Check, Preferences, QR PDF"]),
        (1080, 160, 1480, 290, "3.0 Recipient & Case Tracking", ["Case Reg, Synthetic Docs, Timeline"]),
        (100, 430, 480, 560, "4.0 Hospital & Coordination", ["Approvals, Verifications, Referrals"]),
        (580, 430, 980, 560, "5.0 Rule-Based Simulation", ["ABO & Completeness Rules"]),
        (1080, 430, 1480, 560, "6.0 CMS, Notifications & Reports", ["Pages, Alerts, Recharts, PDF/CSV"]),
    ]
    for x1, y1, x2, y2, t, l in procs:
        box(draw, (x1, y1, x2, y2), t, l, fill=TEAL_BG, outline=TEAL)

    stores = [
        (100, 730, 480, 860, "D1: users, roles, sessions"),
        (580, 730, 980, 860, "D2: donors, recipients, cases"),
        (1080, 730, 1480, 860, "D3: cms, notifications, logs"),
    ]
    for x1, y1, x2, y2, t in stores:
        box(draw, (x1, y1, x2, y2), t, ["Neon PostgreSQL Tables"], fill=AMBER_BG, outline=AMBER_BORDER)

    arrow(draw, (290, 290), (290, 430))
    arrow(draw, (780, 290), (780, 430))
    arrow(draw, (1280, 290), (1280, 430))
    arrow(draw, (290, 560), (290, 730))
    arrow(draw, (780, 560), (780, 730))
    arrow(draw, (1280, 560), (1280, 730))
    img.save(os.path.join(OUT_DIR, "dfd_level1.png"))


def gen_er_diagram():
    img, draw = new_canvas(
        "LifeBridge – Entity Relationship Diagram (ERD)",
        "Normalized 39-Table Relational Architecture (Core Entities & Foreign Keys)"
    )
    entities = [
        (60, 140, 380, 310, "users & user_roles", ["PK id (UUID)", "UK email", "status, password_hash"]),
        (440, 140, 780, 310, "donor_profiles", ["PK id (UUID)", "FK user_id, preferred_hospital_id", "UK donor_code, blood_group"]),
        (840, 140, 1180, 310, "hospitals & staff", ["PK id (UUID)", "UK registration_reference", "doctors, coordinators, depts"]),
        (1220, 140, 1540, 310, "organ_categories", ["PK id (UUID)", "UK slug, name", "category_type (ORGAN/TISSUE)"]),
        (60, 420, 380, 600, "recipient_profiles", ["PK id (UUID)", "FK user_id, hospital_id", "UK case_reference_number"]),
        (440, 420, 780, 600, "case_records & history", ["PK id (UUID)", "FK recipient_id, doctor_id", "status, case_documents"]),
        (840, 420, 1180, 600, "appointments & referrals", ["PK id (UUID)", "FK hospital_id, case_id", "scheduled_at, status"]),
        (1220, 420, 1540, 600, "compatibility_simulations", ["PK id (UUID)", "FK donor_id, recipient_id", "outcome, disclaimer"]),
        (200, 710, 740, 890, "CMS & Support Tables", ["cms_pages, cms_posts, cms_categories", "faqs, awareness_campaigns, support_tickets"]),
        (860, 710, 1400, 890, "Governance & Security Tables", ["notifications, announcements, generated_reports", "audit_logs, login_logs, system_settings"]),
    ]
    for x1, y1, x2, y2, t, l in entities:
        box(draw, (x1, y1, x2, y2), t, l, fill=WHITE, outline=TEAL)

    arrow(draw, (380, 220), (440, 220), "1:1")
    arrow(draw, (780, 220), (840, 220), "N:1")
    arrow(draw, (220, 310), (220, 420), "1:1")
    arrow(draw, (380, 510), (440, 510), "1:N")
    arrow(draw, (780, 510), (840, 510), "1:N")
    arrow(draw, (1180, 510), (1220, 510), "N:1")
    img.save(os.path.join(OUT_DIR, "er_diagram.png"))


if __name__ == "__main__":
    gen_system_architecture()
    gen_block_diagram()
    gen_use_case()
    gen_class_diagram()
    gen_activity_diagram()
    gen_sequence_diagram()
    gen_dfd_level0()
    gen_dfd_level1()
    gen_er_diagram()
    print(f"Generated 9 diagrams in {OUT_DIR}")
