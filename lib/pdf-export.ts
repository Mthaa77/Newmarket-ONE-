import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface PdfExportOptions {
  title: string;
  subtitle: string;
  centreName: string;
  metadata: Array<{ label: string; value: string }>;
  sections: Array<{ heading: string; body: string }>;
  filename?: string;
}

/**
 * Generates and downloads a branded 'NEWMARKET ONE' executive performance summary or compliance PDF.
 */
export async function generateNewmarketPdf({
  title,
  subtitle,
  centreName,
  metadata,
  sections,
  filename = 'Newmarket_ONE_Report.pdf',
}: PdfExportOptions): Promise<void> {
  // Create a hidden styled container for crisp high-res rendering
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '794px'; // A4 width at 96 DPI
  container.style.backgroundColor = '#09121E';
  container.style.color = '#F7F0E5';
  container.style.padding = '48px';
  container.style.fontFamily = 'system-ui, -apple-system, sans-serif';
  container.style.boxSizing = 'border-box';
  container.style.zIndex = '99999';

  container.innerHTML = `
    <div style="border-bottom: 2px solid #D2B17C; padding-bottom: 24px; margin-bottom: 32px; display: flex; justify-content: space-between; align-items: flex-end;">
      <div>
        <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.18em; color: #D2B17C; text-transform: uppercase; margin-bottom: 6px;">
          ${centreName} · Executive Governance
        </div>
        <h1 style="font-size: 28px; font-weight: 700; color: #F7F0E5; margin: 0; line-height: 1.15;">
          ${title}
        </h1>
        <p style="font-size: 13px; color: #9CB0C6; margin: 6px 0 0 0;">
          ${subtitle}
        </p>
      </div>
      <div style="text-align: right; font-size: 11px; color: #D2B17C; font-family: monospace;">
        NEWMARKET ONE v2<br/>
        Generated: ${new Date().toLocaleDateString('en-ZA')}
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 32px; background: rgba(25, 39, 58, 0.7); border: 1px solid rgba(210, 177, 124, 0.25); border-radius: 12px; padding: 20px;">
      ${metadata
        .map(
          (m) => `
        <div>
          <div style="font-size: 11px; color: #9CB0C6; text-transform: uppercase; letter-spacing: 0.05em;">${m.label}</div>
          <div style="font-size: 15px; font-weight: 600; color: #F7F0E5; margin-top: 2px;">${m.value}</div>
        </div>
      `
        )
        .join('')}
    </div>

    <div style="space-y: 24px;">
      ${sections
        .map(
          (s) => `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 16px; font-weight: 600; color: #D2B17C; border-bottom: 1px solid rgba(210, 177, 124, 0.15); padding-bottom: 6px; margin-bottom: 8px;">
            ${s.heading}
          </h3>
          <p style="font-size: 13px; color: #CBD5E1; line-height: 1.6; margin: 0;">
            ${s.body}
          </p>
        </div>
      `
        )
        .join('')}
    </div>

    <div style="margin-top: 48px; pt-24px; border-top: 1px solid rgba(210, 177, 124, 0.2); display: flex; justify-content: space-between; font-size: 11px; color: #64748B;">
      <div>Carter Retail OS · Official Centre Copy</div>
      <div>Confidential &amp; Proprietary</div>
    </div>
  `;

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#09121E',
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
}
