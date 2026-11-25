import QRCode from 'qrcode';
import { Certificate } from '@/types';

// Load image helper
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
};

/**
 * Generates a flat, tamper-proof, high-resolution A4 Landscape Certificate Image
 * strictly following the V13 Al-Muntazir Template specifications (Part 9.2).
 */
export async function generateFlatCertificateImage(
  cert: Certificate,
  verifyBaseUrl: string = 'https://almuntazirttc.com/verify'
): Promise<string> {
  // Check for canvas in environment
  if (typeof window === 'undefined') {
    throw new Error('Canvas rendering must be executed in browser context or using node canvas');
  }

  // Base A4 dimensions in pt: 841.89 x 595.28
  // High-Res print scale (2.85x scale => ~2400 x 1697 px)
  const BASE_WIDTH = 841.89;
  const BASE_HEIGHT = 595.28;
  const SCALE = 2.85;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(BASE_WIDTH * SCALE);
  canvas.height = Math.round(BASE_HEIGHT * SCALE);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Failed to get 2D context from canvas');
  }

  // Enable high-quality image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Crisp White Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Scaled coordinates helper
  const s = (pt: number) => pt * SCALE;

  // 2. Double Frame (Part 9.2)
  // Outer Border: Gold #B08D2A, 2.4 pt width, 26 pt margin
  const outerMargin = s(26);
  ctx.strokeStyle = '#B08D2A';
  ctx.lineWidth = s(2.4);
  ctx.strokeRect(
    outerMargin,
    outerMargin,
    canvas.width - 2 * outerMargin,
    canvas.height - 2 * outerMargin
  );

  // Inner Border: Navy #0B2C4D, 1.1 pt width, 36 pt margin
  const innerMargin = s(36);
  ctx.strokeStyle = '#0B2C4D';
  ctx.lineWidth = s(1.1);
  ctx.strokeRect(
    innerMargin,
    innerMargin,
    canvas.width - 2 * innerMargin,
    canvas.height - 2 * innerMargin
  );

  // 4 Corner Gold Diamonds (10x10 pt, 45 degree rotated)
  const diamondSize = s(10);
  const corners = [
    { x: innerMargin, y: innerMargin },
    { x: canvas.width - innerMargin, y: innerMargin },
    { x: innerMargin, y: canvas.height - innerMargin },
    { x: canvas.width - innerMargin, y: canvas.height - innerMargin },
  ];

  ctx.fillStyle = '#B08D2A';
  for (const corner of corners) {
    ctx.save();
    ctx.translate(corner.x, corner.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-diamondSize / 2, -diamondSize / 2, diamondSize, diamondSize);
    ctx.restore();
  }

  // 3. Central Watermark (Institute Logo, 330x330 pt, ~9% subtle opacity)
  try {
    const logoImg = await loadImage('/assets/logo.png');
    ctx.save();
    ctx.globalAlpha = 0.09;
    const wmSize = s(330);
    const wmX = (canvas.width - wmSize) / 2;
    const wmY = (canvas.height - wmSize) / 2 + s(10);
    ctx.drawImage(logoImg, wmX, wmY, wmSize, wmSize);
    ctx.restore();
  } catch (e) {
    console.warn('Could not load watermark logo:', e);
  }

  // 4. Logo Top-Left (76x76 pt)
  try {
    const logoImg = await loadImage('/assets/logo.png');
    const logoSize = s(76);
    const logoX = s(46);
    const logoY = s(44);
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
  } catch (e) {
    console.warn('Could not load header logo:', e);
  }

  // 5. QR Code Top-Right with Styled Certificate ID (opposite logo)
  const verifyUrl = `${verifyBaseUrl}/${cert.certificate_id}`;
  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: s(72),
      color: {
        dark: '#0B2C4D',
        light: '#FFFFFF',
      },
    });
    const qrImg = await loadImage(qrDataUrl);
    const qrSize = s(72);
    const qrX = canvas.width - s(46) - qrSize;
    const qrY = s(44);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

    // Certificate ID styled below QR code
    ctx.save();
    ctx.fillStyle = '#0B2C4D';
    ctx.font = `bold ${s(10)}px "Times New Roman", Times, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(cert.certificate_id, qrX + qrSize / 2, qrY + qrSize + s(12));

    ctx.fillStyle = '#B08D2A';
    ctx.font = `600 ${s(7.5)}px "Times New Roman", Times, serif`;
    ctx.fillText('VERIFY ONLINE', qrX + qrSize / 2, qrY + qrSize + s(21));
    ctx.restore();
  } catch (e) {
    console.warn('Could not generate QR code:', e);
  }

  // 6. Header Texts (Strictly Centered across page width!)
  const centerX = canvas.width / 2;

  // Institute Name: Times-Bold 25 pt, Navy #0B2C4D
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B2C4D';
  ctx.font = `bold ${s(24)}px "Times New Roman", Times, serif`;
  ctx.fillText('AL-MUNTAZIR TECHNICAL TRAINING & TRADE CENTER', centerX, s(70));

  // Address: Times-Roman 13 pt, Grey #555555
  ctx.fillStyle = '#555555';
  ctx.font = `${s(12.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(
    'Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu',
    centerX,
    s(91)
  );
  ctx.restore();

  // Thin dividing line under header
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = s(0.8);
  ctx.beginPath();
  ctx.moveTo(s(160), s(102));
  ctx.lineTo(canvas.width - s(160), s(102));
  ctx.stroke();

  // 7. Body Text (Part 9.2 Exact Specs)
  ctx.save();
  ctx.textAlign = 'center';

  // "This is to certify that" - Times-Italic 17 pt, #1A1A1A
  ctx.font = `italic ${s(16.5)}px "Times New Roman", Times, serif`;
  ctx.fillStyle = '#1A1A1A';
  ctx.fillText('This is to certify that', centerX, s(126));

  // "Mr. [Student Name] S/o [Father Name]" - Times-BoldItalic 17 pt, #1A1A1A
  ctx.font = `bold italic ${s(17)}px "Times New Roman", Times, serif`;
  ctx.fillStyle = '#1A1A1A';
  ctx.fillText(`Mr. ${cert.student_name}   S/o ${cert.father_name}`, centerX, s(152));

  // "having N.I.C. No: [CNIC]" - Times-Italic 14 pt, #1A1A1A (No File No.)
  ctx.font = `italic ${s(13.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(`having N.I.C. No: ${cert.cnic}`, centerX, s(174));

  // Course Name: "[Course Name] Training Program" - Times-BoldItalic 32 pt, Navy #0B2C4D
  const courseFullName = cert.course_name.endsWith('Training Program')
    ? cert.course_name
    : `${cert.course_name} Training Program`;
  ctx.font = `bold italic ${s(30)}px "Times New Roman", Times, serif`;
  ctx.fillStyle = '#0B2C4D';
  ctx.fillText(courseFullName, centerX, s(214));

  // "Held from [Date] to [Date]" - Times-Italic 14 pt, #1A1A1A
  ctx.font = `italic ${s(13.5)}px "Times New Roman", Times, serif`;
  ctx.fillStyle = '#1A1A1A';
  const heldString = cert.held_from && cert.held_to
    ? `Held from ${cert.held_from} to ${cert.held_to}`
    : `Duration: ${cert.duration}`;
  ctx.fillText(heldString, centerX, s(242));

  // "has attended and qualified the above intensive course" - Times-Italic 14 pt
  ctx.fillText('has attended and qualified the above intensive course', centerX, s(264));

  // "marks obtained 89 % Grade “ A ”" - Times-Italic 14 pt
  const marks = cert.marks || '89';
  const grade = cert.grade || 'A';
  ctx.fillText(`marks obtained ${marks} % Grade “ ${grade} ”`, centerX, s(285));
  ctx.restore();

  // 8. Subjects Grid Box (4 Columns x 5 Rows = 20 Subjects)
  const boxX = s(55);
  const boxY = s(302);
  const boxW = canvas.width - 2 * boxX;
  const boxH = s(118);

  // Border around subjects
  ctx.strokeStyle = '#0B2C4D';
  ctx.lineWidth = s(1.1);
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // "Subjects" Header inside Box
  ctx.fillStyle = '#0B2C4D';
  ctx.font = `bold ${s(13)}px "Times New Roman", Times, serif`;
  ctx.textAlign = 'left';
  ctx.fillText('Subjects', boxX + s(14), boxY + s(16));

  // Divide into 4 columns
  const colWidth = boxW / 4;
  const subjectsList = cert.subjects && cert.subjects.length > 0 ? cert.subjects : [];

  ctx.font = `${s(10.5)}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = '#1A1A1A';

  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 5; row++) {
      const idx = col * 5 + row;
      const subject = subjectsList[idx] || '';
      if (subject) {
        const itemX = boxX + s(14) + col * colWidth;
        const itemY = boxY + s(36) + row * s(17);
        // Truncate if too long for column
        const maxTextW = colWidth - s(20);
        let displayText = subject;
        if (ctx.measureText(displayText).width > maxTextW) {
          while (displayText.length > 3 && ctx.measureText(displayText + '...').width > maxTextW) {
            displayText = displayText.slice(0, -1);
          }
          displayText += '...';
        }
        ctx.fillText(displayText, itemX, itemY);
      }
    }
  }

  // 9. Signatories & Stamp
  const sigY = s(496);
  const leftX = s(165);
  const rightX = canvas.width - s(165);

  // Left Line (Workshop Incharge)
  ctx.strokeStyle = '#0B2C4D';
  ctx.lineWidth = s(1.2);
  ctx.beginPath();
  ctx.moveTo(leftX - s(80), sigY);
  ctx.lineTo(leftX + s(80), sigY);
  ctx.stroke();

  // Right Line (Project Incharge)
  ctx.beginPath();
  ctx.moveTo(rightX - s(80), sigY);
  ctx.lineTo(rightX + s(80), sigY);
  ctx.stroke();

  // Load and Draw Signatures & Stamp
  // Left Signature: Talha Hussain (bright blue, 86x53 pt)
  try {
    const sigLeftImg = await loadImage(cert.left_signature_url || '/assets/signature_talha.png');
    const sigW = s(86);
    const sigH = s(50);
    ctx.drawImage(sigLeftImg, leftX - sigW / 2, sigY - sigH + s(10), sigW, sigH);
  } catch (e) {
    console.warn('Could not load left signature:', e);
  }

  // Right Signature: Imdad Hussain (bright blue, 64x28 pt)
  try {
    const sigRightImg = await loadImage(cert.right_signature_url || '/assets/signature_imdad.png');
    const sigW = s(70);
    const sigH = s(34);
    ctx.drawImage(sigRightImg, rightX - sigW / 2, sigY - sigH + s(8), sigW, sigH);
  } catch (e) {
    console.warn('Could not load right signature:', e);
  }

  // Stamp: Blue transparent circular stamp (115x115 pt box), overlapping right signature
  try {
    const stampImg = await loadImage(cert.stamp_url || '/assets/stamp.png');
    const stampSize = s(115);
    const stampX = rightX - stampSize / 2 + s(10);
    const stampY = sigY - stampSize + s(30);
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(stampImg, stampX, stampY, stampSize, stampSize);
    ctx.restore();
  } catch (e) {
    console.warn('Could not load stamp:', e);
  }

  // Left Signatory Texts
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `bold ${s(11.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(cert.left_signatory_name || 'TALHA HUSSAIN', leftX, sigY + s(17));

  ctx.font = `italic ${s(10.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(cert.left_signatory_title || 'Workshop Incharge', leftX, sigY + s(31));

  // Right Signatory Texts
  ctx.font = `bold ${s(11.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(cert.right_signatory_name || 'IMDAD HUSSAIN', rightX, sigY + s(17));

  ctx.font = `italic ${s(10.5)}px "Times New Roman", Times, serif`;
  ctx.fillText(cert.right_signatory_title || 'Project Incharge', rightX, sigY + s(31));

  // 10. Footer (Part 9.2)
  // "Trade Mark No. 909294 | Ph: 0662240999" - Times-Roman 10 pt, Grey #555555
  ctx.fillStyle = '#555555';
  ctx.font = `${s(10)}px "Times New Roman", Times, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('Trade Mark No. 909294   |   Ph: 0662240999', centerX, s(548));

  // If Revoked, draw an official REVOKED watermark banner
  if (cert.status === 'revoked') {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 8);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.2)';
    ctx.fillRect(-s(300), -s(50), s(600), s(100));
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = s(3);
    ctx.strokeRect(-s(300), -s(50), s(600), s(100));
    ctx.fillStyle = '#DC2626';
    ctx.font = `bold ${s(44)}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('REVOKED - INVALID', 0, s(16));
    ctx.restore();
  }

  // Export as flat PNG image data URL
  return canvas.toDataURL('image/png', 1.0);
}
