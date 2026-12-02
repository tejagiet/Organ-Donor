import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface DonorCardData {
  donorName: string;
  donorCode: string;
  registrationDate: Date;
  preferences: string[];
  verificationStatus: string;
  consentStatus: string;
}

export async function generateDonorCardPdf(data: DonorCardData): Promise<Buffer> {
  // QR code intentionally excludes private PII (no email, phone, address, DOB)
  const qrPayload = JSON.stringify({
    platform: 'LifeBridge Organ Donor Management System (Academic Demo)',
    registrationId: data.donorCode,
    verificationStatus: data.verificationStatus,
    consentStatus: data.consentStatus,
    disclaimer: 'Academic demonstration card only. Not an official medical or legal organ donation authorization.',
  });

  const qrBuffer = await QRCode.toBuffer(qrPayload, {
    width: 140,
    margin: 1,
    color: { dark: '#0F766E', light: '#FFFFFF' },
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 28 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width;
    const h = doc.page.height;

    // Background card border
    doc.rect(14, 14, w - 28, h - 28).lineWidth(1.5).strokeColor('#0F766E').stroke();
    doc.rect(14, 14, w - 28, 64).fill('#0F766E');

    // Vector LifeBridge Logo (bridge arc + heart/cross motif)
    doc.save();
    doc.circle(44, 46, 16).fill('#FFFFFF');
    doc.moveTo(35, 48).bezierCurveTo(40, 38, 48, 38, 53, 48).lineWidth(2.5).strokeColor('#0F766E').stroke();
    doc.circle(44, 42, 3).fill('#EF4444');
    doc.restore();

    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text('LifeBridge', 70, 29);
    doc.font('Helvetica').fontSize(9).text('Organ Donor Management System • Academic Demonstration Card', 70, 50);

    // Status pill
    doc.roundedRect(w - 145, 31, 115, 24, 12).fill('#0891B2');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9).text(`STATUS: ${data.verificationStatus}`, w - 140, 39, {
      width: 105,
      align: 'center',
    });

    // Main Details
    const leftX = 32;
    let y = 96;

    doc.fillColor('#64748B').font('Helvetica').fontSize(8).text('PROSPECTIVE DONOR NAME', leftX, y);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(15).text(data.donorName, leftX, y + 11);

    y += 38;
    doc.fillColor('#64748B').font('Helvetica').fontSize(8).text('UNIQUE REGISTRATION NUMBER', leftX, y);
    doc.fillColor('#0F766E').font('Helvetica-Bold').fontSize(13).text(data.donorCode, leftX, y + 11);

    doc.fillColor('#64748B').font('Helvetica').fontSize(8).text('REGISTRATION DATE', leftX + 200, y);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11).text(data.registrationDate.toISOString().split('T')[0], leftX + 200, y + 11);

    y += 38;
    doc.fillColor('#64748B').font('Helvetica').fontSize(8).text('DONATION PREFERENCES (EDUCATIONAL PLEDGE)', leftX, y);
    const prefText = data.preferences.length > 0 ? data.preferences.join(', ') : 'General Educational Pledge';
    doc.fillColor('#0F172A').font('Helvetica').fontSize(10).text(prefText, leftX, y + 12, { width: 320 });

    y += 42;
    doc.fillColor('#64748B').font('Helvetica').fontSize(8).text('CONSENT RECORD STATUS', leftX, y);
    doc.fillColor('#16A34A').font('Helvetica-Bold').fontSize(10).text(data.consentStatus, leftX, y + 11);

    // QR Code on Right
    doc.image(qrBuffer, w - 165, 96, { width: 125, height: 125 });
    doc.fillColor('#475569').font('Helvetica').fontSize(7).text('Scan for non-private demo verification metadata', w - 170, 226, {
      width: 135,
      align: 'center',
    });

    // Academic Disclaimer Footer
    doc.rect(22, h - 62, w - 44, 38).fill('#FEF2F2');
    doc.fillColor('#991B1B').font('Helvetica-Bold').fontSize(8).text('ACADEMIC DEMONSTRATION DISCLAIMER', 32, h - 55);
    doc.fillColor('#7F1D1D').font('Helvetica').fontSize(7.5).text(
      'This card is generated strictly for academic simulation in the LifeBridge Organ Donor Management System. It does not constitute official medical authorization, legal organ donation consent, or clinical transplant priority.',
      32,
      h - 44,
      { width: w - 64 }
    );

    doc.end();
  });
}

export interface TableReportOptions {
  title: string;
  subtitle: string;
  dateRangeLabel: string;
  headers: string[];
  rows: (string | number)[][];
}

export async function generateTableReportPdf(options: TableReportOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header banner
    doc.rect(40, 40, doc.page.width - 80, 56).fill('#0F766E');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(16).text('LifeBridge – Organ Donor Management System', 54, 50);
    doc.font('Helvetica').fontSize(9).text(options.title, 54, 72);

    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text(options.subtitle, 40, 112);
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(`Filter / Date Range: ${options.dateRangeLabel}`, 40, 128);
    doc.text(`Generated Timestamp: ${new Date().toISOString()}`, 40, 141);
    doc.fillColor('#B91C1C').font('Helvetica-Bold').fontSize(8.5).text('Note: Contains synthetic academic demonstration data only.', 40, 155);

    const colWidth = (doc.page.width - 80) / Math.max(options.headers.length, 1);
    let y = 178;

    const drawHeader = () => {
      doc.rect(40, y, doc.page.width - 80, 22).fill('#0891B2');
      options.headers.forEach((h, i) => {
        doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5).text(String(h), 44 + i * colWidth, y + 7, {
          width: colWidth - 8,
          ellipsis: true,
        });
      });
      y += 24;
    };

    drawHeader();

    options.rows.forEach((row, idx) => {
      if (y > doc.page.height - 75) {
        doc.addPage();
        y = 50;
        drawHeader();
      }
      if (idx % 2 === 1) {
        doc.rect(40, y - 2, doc.page.width - 80, 20).fill('#F8FAFC');
      }
      row.forEach((cell, i) => {
        doc.fillColor('#0F172A').font('Helvetica').fontSize(8).text(String(cell ?? ''), 44 + i * colWidth, y + 3, {
          width: colWidth - 8,
          ellipsis: true,
        });
      });
      y += 20;
    });

    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.fillColor('#64748B').font('Helvetica').fontSize(8).text(
        `LifeBridge Academic Demonstration Report | Page ${i + 1} of ${pages.count}`,
        40,
        doc.page.height - 32,
        { align: 'center', width: doc.page.width - 80 }
      );
    }

    doc.end();
  });
}
