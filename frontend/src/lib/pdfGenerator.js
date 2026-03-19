import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';

const BRAND = {
  primary: [109, 40, 217],
  primaryLight: [124, 58, 237],
  indigo: [79, 70, 229],
  amber: [245, 158, 11],
  white: [255, 255, 255],
  dark: [30, 27, 58],
  gray: [107, 94, 154],
  lightGray: [243, 240, 255],
  success: [16, 185, 129],
  danger: [239, 68, 68],
};

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

/**
 * Generate a premium invoice/quotation PDF for Vidya Printers
 */
export function generateOrderPDF(order, items, clientName, clientPhone) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.width;
  const H = doc.internal.pageSize.height;

  // ── GRADIENT HEADER ──
  for (let i = 0; i < 55; i++) {
    const t = i / 55;
    const r = Math.round(BRAND.primary[0] * (1 - t) + BRAND.indigo[0] * t);
    const g = Math.round(BRAND.primary[1] * (1 - t) + BRAND.indigo[1] * t);
    const b = Math.round(BRAND.primary[2] * (1 - t) + BRAND.indigo[2] * t);
    doc.setFillColor(r, g, b);
    doc.rect(0, i, W, 1, 'F');
  }

  // ── LOGO AREA ──
  doc.setFillColor(...BRAND.white);
  doc.circle(20, 22, 10, 'F');
  doc.setTextColor(...BRAND.primary);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('VP', 20, 25, { align: 'center' });

  // ── COMPANY NAME ──
  doc.setTextColor(...BRAND.white);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('VIDYA PRINTERS', 35, 20);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Commercial Printing Press', 35, 27);
  doc.setFontSize(8);
  doc.text('Contact: vidyaprinters@gmail.com', 35, 33);

  // ── DOCUMENT TYPE BADGE ──
  const docType = order.order_type === 'Quotation' ? 'QUOTATION' : 'INVOICE';
  doc.setFillColor(...BRAND.amber);
  doc.roundedRect(W - 50, 12, 40, 14, 4, 4, 'F');
  doc.setTextColor(...BRAND.dark);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(docType, W - 30, 21, { align: 'center' });

  // ── DIVIDER ──
  doc.setFillColor(...BRAND.amber);
  doc.rect(0, 55, W, 2.5, 'F');

  // ── INVOICE META ──
  let y = 68;
  doc.setTextColor(...BRAND.dark);

  // Left: Bill To
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND.gray);
  doc.text('BILL TO', 15, y);
  y += 5;
  doc.setTextColor(...BRAND.dark);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(clientName || 'Client', 15, y);
  y += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.gray);
  if (clientPhone) doc.text(`Phone: ${clientPhone}`, 15, y);

  // Right: Invoice Details
  const rightX = W - 15;
  let ry = 68;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND.gray);
  doc.text('ORDER DETAILS', rightX, ry, { align: 'right' });
  ry += 5;

  const details = [
    ['Order ID:', order.display_id || `#${order.id?.split('-')[0]?.toUpperCase() || 'N/A'}`],
    ['Date:', format(new Date(order.created_at || new Date()), 'dd MMM yyyy')],
    ['Status:', order.status || 'Pending'],
  ];

  details.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BRAND.gray);
    doc.text(label, rightX - 40, ry, { align: 'left' });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND.dark);
    doc.text(value, rightX, ry, { align: 'right' });
    ry += 5;
  });

  // ── LINE ITEMS TABLE ──
  y = 100;
  doc.autoTable({
    startY: y,
    head: [['#', 'Description', 'Qty', 'Unit Price', 'GST%', 'Amount']],
    body: (items || []).map((item, i) => [
      i + 1,
      item.custom_service_name || item.description || 'Item',
      item.quantity || 1,
      `₹${Number(item.unit_price || 0).toLocaleString('en-IN')}`,
      `${item.gst_rate || 0}%`,
      `₹${Number(item.total_line_amount || 0).toLocaleString('en-IN')}`,
    ]),
    theme: 'plain',
    headStyles: {
      fillColor: BRAND.primary,
      textColor: BRAND.white,
      fontStyle: 'bold',
      fontSize: 9,
      cellPadding: 5,
    },
    bodyStyles: {
      textColor: BRAND.dark,
      fontSize: 9,
      cellPadding: 5,
    },
    alternateRowStyles: { fillColor: BRAND.lightGray },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 70 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 30, halign: 'right' },
    },
    margin: { left: 15, right: 15 },
  });

  // ── TOTALS SECTION ──
  let finalY = doc.lastAutoTable.finalY + 8;

  // Totals box (right aligned)
  const totalsX = W - 85;
  const totalsW = 70;

  const totals = [
    { label: 'Subtotal', value: `₹${Number(order.total_amount - order.gst_amount).toLocaleString('en-IN')}`, bold: false },
    { label: `GST`, value: `₹${Number(order.gst_amount || 0).toLocaleString('en-IN')}`, bold: false },
    ...(order.discount_amount > 0 ? [{ label: 'Discount', value: `-₹${Number(order.discount_amount || 0).toLocaleString('en-IN')}`, bold: false }] : []),
    { label: 'GRAND TOTAL', value: `₹${Number(order.total_amount || 0).toLocaleString('en-IN')}`, bold: true, highlight: true },
    { label: 'Amount Paid', value: `₹${Number(order.amount_paid || 0).toLocaleString('en-IN')}`, bold: false, success: true },
    ...((order.total_amount - order.amount_paid) > 0 ? [{ label: 'Balance Due', value: `₹${Number((order.total_amount || 0) - (order.amount_paid || 0)).toLocaleString('en-IN')}`, bold: true, danger: true }] : []),
  ];

  totals.forEach((row) => {
    if (row.highlight) {
      doc.setFillColor(...BRAND.primary);
      doc.roundedRect(totalsX - 5, finalY - 4, totalsW + 10, 10, 2, 2, 'F');
      doc.setTextColor(...BRAND.white);
    } else if (row.success) {
      doc.setTextColor(...BRAND.success);
    } else if (row.danger) {
      doc.setTextColor(...BRAND.danger);
    } else {
      doc.setTextColor(...BRAND.gray);
    }

    doc.setFontSize(9);
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.text(row.label, totalsX, finalY + 2);
    doc.text(row.value, totalsX + totalsW, finalY + 2, { align: 'right' });

    if (row.highlight) doc.setTextColor(...BRAND.dark);
    finalY += 11;
  });

  // ── NOTES ──
  if (order.job_notes) {
    finalY += 5;
    doc.setFillColor(...BRAND.lightGray);
    doc.roundedRect(15, finalY, W - 30, 18, 3, 3, 'F');
    doc.setTextColor(...BRAND.gray);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('NOTES:', 20, finalY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BRAND.dark);
    doc.text(order.job_notes.substring(0, 120), 20, finalY + 12);
    finalY += 25;
  }

  // ── FOOTER ──
  const footerY = H - 22;
  doc.setFillColor(...BRAND.lightGray);
  doc.rect(0, footerY - 4, W, 26, 'F');

  doc.setFillColor(...BRAND.amber);
  doc.rect(0, footerY - 4, W, 2, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.gray);
  doc.text('Thank you for your business! · Vidya Printers · Commercial Printing Press', W / 2, footerY + 4, { align: 'center' });
  doc.text(`Generated on ${format(new Date(), 'dd MMM yyyy, hh:mm a')} · ${order.display_id || ''}`, W / 2, footerY + 10, { align: 'center' });

  // QR placeholder
  doc.setDrawColor(...BRAND.border || [200,200,200]);
  doc.roundedRect(W/2 - 12, footerY - 2, 24, 16, 2, 2);
  doc.setTextColor(...BRAND.gray);
  doc.setFontSize(6);
  doc.text('Scan to Pay', W/2, footerY + 17, { align: 'center' });

  return doc;
}

export function downloadOrderPDF(order, items, clientName, clientPhone) {
  const doc = generateOrderPDF(order, items, clientName, clientPhone);
  const filename = `${order.order_type === 'Quotation' ? 'Quote' : 'Invoice'}-${order.display_id || order.id?.split('-')[0]}-VidyaPrinters.pdf`;
  doc.save(filename);
}
