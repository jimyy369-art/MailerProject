import { Platform } from 'react-native';
import { Template, EditorElement, PRINT_SIZES, PrintSize } from '@/types';

const WEB_DPI = 300;
const MOBILE_DPI = 150;

export function getExportDPI(): number {
  return Platform.OS === 'web' ? WEB_DPI : MOBILE_DPI;
}

export function getDPIInfo(): { dpi: number; label: string; description: string } {
  const dpi = getExportDPI();
  return {
    dpi,
    label: `${dpi} DPI`,
    description: dpi >= 300
      ? 'Print-ready quality suitable for professional printing'
      : 'Good quality output. For best print results, export from a desktop browser.',
  };
}

function inchesToPixels(inches: number, dpi: number): number {
  return Math.round(inches * dpi);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function elementToSVG(el: EditorElement, dpi: number): string {
  const x = inchesToPixels(el.x, dpi);
  const y = inchesToPixels(el.y, dpi);
  const w = inchesToPixels(el.width, dpi);
  const h = inchesToPixels(el.height, dpi);

  switch (el.type) {
    case 'text': {
      const fontSizePx = (el.fontSize || 14) * dpi / 72;
      const fontWeight = el.fontWeight === 'bold' ? 'bold' : 'normal';
      const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start';
      const textX = el.textAlign === 'center' ? x + w / 2 : el.textAlign === 'right' ? x + w : x;
      const lineHeight = el.lineHeight || 1.4;
      const lines = (el.text || '').split('\n');
      const tspans = lines
        .map((line, i) => {
          const dy = i === 0 ? fontSizePx : fontSizePx * lineHeight;
          return `<tspan x="${textX}" dy="${dy}">${escapeHtml(line)}</tspan>`;
        })
        .join('');
      return `<text x="${textX}" y="${y + fontSizePx}" font-family="Inter, Arial, sans-serif" font-size="${fontSizePx}" font-weight="${fontWeight}" fill="${el.color || '#000000'}" text-anchor="${anchor}">${tspans}</text>`;
    }
    case 'image': {
      if (el.imageUri) {
        const radius = el.borderRadius || 0;
        const clipId = `clip-${el.id}`;
        const clipDef = radius > 0 ? `<defs><clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius * dpi / 72}"/></clipPath></defs>` : '';
        const clipAttr = radius > 0 ? ` clip-path="url(#${clipId})"` : '';
        return `${clipDef}<image href="${el.imageUri}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${el.objectFit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'}"${clipAttr} />`;
      }
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e5e5e5" stroke="#a3a3a3" stroke-width="1" stroke-dasharray="8,4" />`;
    }
    case 'shape': {
      const rx = (el.borderRadius || 0) * dpi / 72;
      if (el.shapeType === 'circle') {
        return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${el.fill || '#000000'}" />`;
      }
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${el.fill || '#000000'}" />`;
    }
    case 'divider': {
      return `<rect x="${x}" y="${y}" width="${w}" height="${(el.height || 2) * dpi / 72}" fill="${el.fill || '#000000'}" />`;
    }
    default:
      return '';
  }
}

export function generateSVG(template: Template, elements: EditorElement[]): string {
  const dpi = getExportDPI();
  const widthPx = inchesToPixels(template.widthInches, dpi);
  const heightPx = inchesToPixels(template.heightInches, dpi);

  const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const svgContent = sortedElements.map((el) => elementToSVG(el, dpi)).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${widthPx}" height="${heightPx}" viewBox="0 0 ${widthPx} ${heightPx}">
<rect width="${widthPx}" height="${heightPx}" fill="${template.bgColor}" />
${svgContent}
</svg>`;
}

export async function downloadPDF(template: Template, elements: EditorElement[]): Promise<{ success: boolean; error?: string; dataUrl?: string }> {
  if (Platform.OS !== 'web') {
    return { success: false, error: 'PDF export is currently available on web. On mobile, use the preview image export.' };
  }

  try {
    const svgString = generateSVG(template, elements);
    const dpi = getExportDPI();
    const widthPt = template.widthInches * 72;
    const heightPt = template.heightInches * 72;

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const img = new Image();
    const canvas = document.createElement('canvas');
    canvas.width = inchesToPixels(template.widthInches, dpi);
    canvas.height = inchesToPixels(template.heightInches, dpi);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { success: false, error: 'Could not create canvas context' };

    ctx.fillStyle = template.bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await new Promise<void>((resolve, reject) => {
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load SVG for rendering'));
      img.src = svgUrl;
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    URL.revokeObjectURL(svgUrl);

    // Create PDF using simple structure: embed JPEG in a PDF
    const pdfBytes = createSimplePDF(dataUrl, widthPt, heightPt, canvas.width, canvas.height);
    const pdfBlob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
    const pdfUrl = URL.createObjectURL(pdfBlob);

    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `${template.name.replace(/[^a-zA-Z0-9]/g, '_')}_${dpi}dpi.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(pdfUrl);

    return { success: true, dataUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during PDF export';
    return { success: false, error: message };
  }
}

// Minimal PDF generator: embeds a PNG as a full-page image in a PDF
function createSimplePDF(pngDataUrl: string, widthPt: number, heightPt: number, imgWidthPx: number, imgHeightPx: number): Uint8Array {
  // Extract base64 from data URL
  const base64Data = pngDataUrl.split(',')[1];
  const pngBytes = base64ToBytes(base64Data);

  // Build PDF objects
  const objects: string[] = [];
  objects.push(''); // index 0 unused

  // Object 1: Catalog
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: Page
  objects.push(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt} ${heightPt}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  // Object 4: Image XObject (stream with PNG bytes)
  const imgHeader = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pngBytes.length} >>\nstream\n`;
  const imgFooter = '\nendstream\nendobj\n';

  // Object 5: Content stream
  const contentStream = `q\n${widthPt} 0 0 ${heightPt} 0 0 cm\n/Im1 Do\nQ\n`;
  objects.push(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

  // Build the PDF
  const encoder = new TextEncoder();
  const header = '%PDF-1.4\n';

  let offset = header.length;
  const offsets: number[] = [0]; // for object 0

  const parts: Uint8Array[] = [];
  parts.push(encoder.encode(header));

  // Objects 1-3 and 5 are text
  for (let i = 1; i <= 3; i++) {
    offsets.push(offset);
    const encoded = encoder.encode(objects[i]);
    parts.push(encoded);
    offset += encoded.length;
  }

  // Object 4 is binary (image) - need to handle carefully
  offsets.push(offset);
  const imgHeaderBytes = encoder.encode(imgHeader);
  const imgFooterBytes = encoder.encode(imgFooter);
  parts.push(imgHeaderBytes);
  offset += imgHeaderBytes.length;
  parts.push(pngBytes);
  offset += pngBytes.length;
  parts.push(imgFooterBytes);
  offset += imgFooterBytes.length;

  // Object 5
  offsets.push(offset);
  const obj5Bytes = encoder.encode(objects[5]);
  parts.push(obj5Bytes);
  offset += obj5Bytes.length;

  // Cross-reference table
  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) {
    xref += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`;
  }

  parts.push(encoder.encode(xref));

  // Trailer
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  parts.push(encoder.encode(trailer));

  // Combine all parts
  const totalLength = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of parts) {
    result.set(part, pos);
    pos += part.length;
  }

  return result;
}

function base64ToBytes(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function downloadPNG(template: Template, elements: EditorElement[]): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS !== 'web') {
    return { success: false, error: 'PNG export is available on web only.' };
  }

  try {
    const svgString = generateSVG(template, elements);
    const dpi = getExportDPI();

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const img = new Image();
    const canvas = document.createElement('canvas');
    canvas.width = inchesToPixels(template.widthInches, dpi);
    canvas.height = inchesToPixels(template.heightInches, dpi);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { success: false, error: 'Could not create canvas context' };

    ctx.fillStyle = template.bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await new Promise<void>((resolve, reject) => {
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load SVG'));
      img.src = svgUrl;
    });

    URL.revokeObjectURL(svgUrl);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${template.name.replace(/[^a-zA-Z0-9]/g, '_')}_${dpi}dpi.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}

export function getPrintSizeById(id: string): PrintSize | undefined {
  return PRINT_SIZES.find((s) => s.id === id);
}
