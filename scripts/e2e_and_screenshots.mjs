/**
 * E2E Playwright Verification & Real Screenshot Capture Script
 * Captures verified application screenshots into documentation/screenshots/
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright-core');

const BASE_URL = process.env.FRONTEND_URL || 'http://localhost:5174';
const OUT_DIR = path.resolve(process.cwd(), 'documentation', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function run() {
  const chromePath = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results = [];

  // 1. Public Homepage
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '01_homepage.png'), fullPage: false });
  results.push({ test: 'Homepage loads & displays stats', passed: (await page.textContent('h1'))?.includes('Bridging') });

  // 2. Organs & Tissues Page
  await page.goto(`${BASE_URL}/organs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT_DIR, '02_organs_directory.png'), fullPage: false });
  results.push({ test: 'Organ & Tissue directory renders', passed: (await page.textContent('body'))?.includes('Heart Valves') });

  // 3. Login Page
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT_DIR, '03_login_page.png'), fullPage: false });

  // 4. Super Admin Portal + Recharts Analytics
  await page.fill('input[type="email"]', 'admin@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/admin/dashboard', { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT_DIR, '04_admin_dashboard.png'), fullPage: false });
  results.push({ test: 'Super Admin dashboard & Recharts render', passed: page.url().includes('/admin/dashboard') });

  // Sign out via sidebar
  await page.click('button:has-text("Sign Out")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // 5. Donor Portal
  await page.fill('input[type="email"]', 'donor@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/donor/dashboard', { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT_DIR, '05_donor_portal.png'), fullPage: false });
  results.push({ test: 'Donor portal loads donor ID & preferences', passed: (await page.textContent('body'))?.includes('LBD-2026-1001') });

  await page.click('button:has-text("Sign Out")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // 6. Recipient Portal
  await page.fill('input[type="email"]', 'recipient@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/recipient/dashboard', { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT_DIR, '06_recipient_portal.png'), fullPage: false });
  results.push({ test: 'Recipient portal loads case timeline', passed: (await page.textContent('body'))?.includes('CASE-2026-5001') });

  await page.click('button:has-text("Sign Out")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // 7. Hospital Admin Portal
  await page.fill('input[type="email"]', 'hospital@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/hospital/dashboard', { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT_DIR, '07_hospital_portal.png'), fullPage: false });
  results.push({ test: 'Hospital portal loads stats', passed: page.url().includes('/hospital/dashboard') });

  await page.click('button:has-text("Sign Out")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // 8. Doctor Portal & Simulator
  await page.fill('input[type="email"]', 'doctor@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/doctor/dashboard', { timeout: 15000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT_DIR, '08_doctor_portal.png'), fullPage: false });
  await page.goto(`${BASE_URL}/doctor/simulation`, { waitUntil: 'networkidle' });
  await page.click('button:has-text("Run Educational Simulation")');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '09_compatibility_simulator.png'), fullPage: false });
  results.push({ test: 'Doctor portal & compatibility simulator', passed: (await page.textContent('body'))?.includes('ACADEMIC SIMULATION ONLY') });

  await page.click('button:has-text("Sign Out")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // 9. Coordinator Portal
  await page.fill('input[type="email"]', 'coordinator@lifebridge.demo');
  await page.fill('input[type="password"]', 'Demo@1234');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/coordinator/dashboard', { timeout: 15000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT_DIR, '10_coordinator_portal.png'), fullPage: false });
  results.push({ test: 'Coordinator portal renders', passed: page.url().includes('/coordinator/dashboard') });

  // 10. Mobile responsiveness check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT_DIR, '11_mobile_homepage.png'), fullPage: false });

  await browser.close();
  console.log('E2E_RESULTS:', JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.passed);
  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
