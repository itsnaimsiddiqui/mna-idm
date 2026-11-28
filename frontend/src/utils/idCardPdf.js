import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Exports a DOM element as a high-resolution, printable PDF for PVC or paper card printing.
 * Uses 3x scaling for 300+ DPI print-ready clarity.
 * 
 * @param {HTMLElement|string} target - The DOM element or its element ID
 * @param {string} filename - The downloaded file name (without .pdf)
 * @param {Object} options - Custom options (orientation, unit, format)
 */
export const downloadCardPdf = async (target, filename = 'MNA_IDM_ID_Card', options = {}) => {
  const element = typeof target === 'string' ? document.getElementById(target) : target;
  if (!element) {
    throw new Error(`Target element for PDF generation not found.`);
  }

  // Generate canvas with 3x scale for crisp 300 DPI text & graphics
  const canvas = await html2canvas(element, {
    scale: 3,
    useCORS: true,
    allowTaint: true,
    logging: false,
    backgroundColor: '#ffffff',
    scrollX: 0,
    scrollY: 0
  });

  const imgData = canvas.toDataURL('image/png');

  // Check orientation based on element dimensions
  const isLandscape = options.orientation === 'landscape' || (canvas.width > canvas.height);
  
  // Calculate PDF dimensions
  let pdfWidth, pdfHeight;
  if (canvas.width > 500 && canvas.width > canvas.height * 1.1) {
    // Both sides side-by-side (approx 180mm x 105mm or scaled appropriately)
    pdfWidth = 180;
    pdfHeight = Math.round((180 * canvas.height) / canvas.width);
  } else {
    // Standard CR-80 PVC Card dimensions in mm: 54mm x 85.6mm (portrait) or 85.6mm x 54mm (landscape)
    pdfWidth = isLandscape ? 85.6 : 54;
    pdfHeight = isLandscape ? 54 : 85.6;
  }

  // Initialize jsPDF with exact card dimensions
  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [pdfWidth, pdfHeight]
  });

  // Add the high-res image to fill the exact card canvas
  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');

  // Trigger browser download
  pdf.save(`${filename}.pdf`);
};

/**
 * Prints a card DOM element with exact background colors, gradients, and fonts
 * using an isolated print iframe to prevent modal clipping, page breaking, and browser color stripping.
 * 
 * @param {HTMLElement|string} target - The DOM element or element ID
 * @param {string} title - Page title for the print job
 */
export const printCard = (target, title = 'MNA-IDM ID Card') => {
  const element = typeof target === 'string' ? document.getElementById(target) : target;
  if (!element) {
    console.error(`Target element ${target} for printing not found.`);
    window.print();
    return;
  }

  // Remove any previous print iframe
  const existingIframe = document.getElementById('print-card-iframe-sandbox');
  if (existingIframe) {
    existingIframe.remove();
  }

  // Create an isolated hidden iframe
  const iframe = document.createElement('iframe');
  iframe.id = 'print-card-iframe-sandbox';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();

  // Extract all existing stylesheets and style tags from current document
  let stylesHtml = '';
  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    stylesHtml += node.outerHTML;
  });

  const cardHtml = element.outerHTML;

  doc.write(`
    <!DOCTYPE html>
    <html lang="bn">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        ${stylesHtml}
        <style>
          @page {
            size: auto;
            margin: 10mm;
          }
          *, *::before, *::after {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            box-sizing: border-box;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            width: 100%;
            height: 100%;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          }
          .print-center-container {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 10px;
            background: #ffffff;
          }
          #printable-id-card, #printable-teacher-id-card, .printable-card-target {
            box-shadow: none !important;
            margin: 0 auto !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        </style>
      </head>
      <body>
        <div class="print-center-container">
          ${cardHtml}
        </div>
      </body>
    </html>
  `);
  doc.close();

  // Function to execute print once document resources are ready
  const triggerPrintWhenReady = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.error('Iframe print failed, falling back to window.print():', e);
      window.print();
    } finally {
      setTimeout(() => {
        if (iframe && iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 3000);
    }
  };

  // Wait for all images inside iframe to decode/load before printing
  const images = Array.from(doc.images);
  if (images.length === 0) {
    setTimeout(triggerPrintWhenReady, 250);
  } else {
    Promise.all(
      images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
          img.onload = img.onerror = resolve;
        });
      })
    ).then(() => {
      setTimeout(triggerPrintWhenReady, 250);
    });
  }
};
