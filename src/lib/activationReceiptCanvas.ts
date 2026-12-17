import QRCode from "qrcode";
import { MODULES_CATALOG } from "../data/curriculum";

export interface ActivationReceiptData {
  receiptNumber: string;
  activatedDateLabel: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  unlockedModuleCodes: string[];
  totalCatalogCount: number;
  paidUntilLabel: string;
  amountPaid: string;
  paymentMethod: string;
  noteText: string;
  whatsappDisplay: string;
  portalUrl: string;
}

export function buildReceiptReference(userId: string, now = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const cleanId = userId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const suffix = (cleanId.slice(0, 4) || "0001").padEnd(4, "0");
  return `GB-${yy}${mm}-${suffix}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load QR image"));
    img.src = src;
  });
}

function drawDigitalStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dateLabel: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-8 * Math.PI) / 180);

  // Outer dashed/double ring
  ctx.strokeStyle = "rgba(5, 150, 105, 0.72)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(5, 150, 105, 0.42)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();

  // Horizontal stamp band
  ctx.fillStyle = "rgba(236, 253, 245, 0.92)";
  ctx.fillRect(-78, -20, 156, 40);
  ctx.strokeStyle = "rgba(5, 150, 105, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-78, -20);
  ctx.lineTo(78, -20);
  ctx.moveTo(-78, 20);
  ctx.lineTo(78, 20);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Top label
  ctx.direction = "ltr";
  ctx.fillStyle = "#047857";
  ctx.font = "800 13px 'IBM Plex Mono', monospace";
  ctx.fillText("GESTION BDARIJA", 0, -40);

  // Center verified status
  ctx.direction = "rtl";
  ctx.fillStyle = "#065f46";
  ctx.font = "900 20px 'Cairo', sans-serif";
  ctx.fillText("مفعّل رسمياً", 0, 1);

  // Bottom date/verified
  ctx.direction = "ltr";
  ctx.fillStyle = "#047857";
  ctx.font = "700 12px 'IBM Plex Mono', monospace";
  ctx.fillText(`VALIDÉ · ${dateLabel}`, 0, 41);

  ctx.restore();
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = text.trim();
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let result = clean;
  while (result.length > 3 && ctx.measureText(`${result}...`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}...`;
}

export async function renderActivationReceiptToCanvas(
  canvas: HTMLCanvasElement,
  data: ActivationReceiptData
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const qrDataUrl = await QRCode.toDataURL(data.portalUrl || "https://gestionbdarija.com", {
    width: 240,
    margin: 1,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
  const qrImage = await loadImage(qrDataUrl);

  const W = 1080;
  const H = 1350;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.textBaseline = "top";

  // 1. Outer soft slate backdrop
  const outerBg = ctx.createLinearGradient(0, 0, W, H);
  outerBg.addColorStop(0, "#e2e8f0");
  outerBg.addColorStop(1, "#eff6ff");
  ctx.fillStyle = outerBg;
  ctx.fillRect(0, 0, W, H);

  // 2. Main Official Receipt Sheet Card
  const cardX = 44;
  const cardY = 44;
  const cardW = W - 88;
  const cardH = H - 88;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clip inside card for clean corners & subtle watermark
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.clip();

  // Subtle diagonal security watermark across white paper body
  ctx.save();
  ctx.translate(W / 2, H / 2 + 120);
  ctx.rotate((-24 * Math.PI) / 180);
  ctx.fillStyle = "rgba(37, 99, 235, 0.026)";
  ctx.font = "900 38px 'Cairo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  for (let wy = -460; wy <= 460; wy += 130) {
    for (let wx = -520; wx <= 520; wx += 420) {
      ctx.fillText("GESTION BDARIJA · OFFICIEL", wx, wy);
    }
  }
  ctx.restore();

  // 3. Top Header Band
  const headerH = 248;
  const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  headerGrad.addColorStop(0, "#0f172a");
  headerGrad.addColorStop(0.6, "#172554");
  headerGrad.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle decorative glow in header
  const headerGlow = ctx.createRadialGradient(
    cardX + cardW * 0.85,
    cardY + 40,
    10,
    cardX + cardW * 0.85,
    cardY + 40,
    340
  );
  headerGlow.addColorStop(0, "rgba(16, 185, 129, 0.22)");
  headerGlow.addColorStop(1, "rgba(16, 185, 129, 0)");
  ctx.fillStyle = headerGlow;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Accent strip at bottom of header
  ctx.fillStyle = "#10b981";
  ctx.fillRect(cardX, cardY + headerH - 5, cardW, 5);

  const innerPadX = 48;
  const rightEdge = cardX + cardW - innerPadX;
  const leftEdge = cardX + innerPadX;
  const contentW = cardW - innerPadX * 2;

  // Brand lockup (Top-right RTL)
  const logoSize = 64;
  const brandY = cardY + 36;
  drawRoundedRect(ctx, rightEdge - logoSize, brandY, logoSize, logoSize, 16);
  ctx.fillStyle = "#2563eb";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px 'Cairo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.fillText("GB", rightEdge - logoSize / 2, brandY + 15);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "ltr";
  ctx.fillText("Gestion Bdarija", rightEdge - logoSize - 18, brandY + 2);

  ctx.fillStyle = "#93c5fd";
  ctx.font = "700 18px 'Cairo', sans-serif";
  ctx.direction = "rtl";
  ctx.fillText("منصة التسيير والمحاسبة بالدارجة · OFPPT", rightEdge - logoSize - 18, brandY + 38);

  // Verified Status Pill (Top-left)
  const pillW = 216;
  const pillH = 44;
  drawRoundedRect(ctx, leftEdge, brandY + 4, pillW, pillH, 999);
  ctx.fillStyle = "#10b981";
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 20px 'Cairo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "rtl";
  ctx.fillText("✓ تم التفعيل رسمياً", leftEdge + pillW / 2, brandY + 11);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 15px 'IBM Plex Mono', monospace";
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.fillText(`Réf: ${data.receiptNumber}`, leftEdge + 6, brandY + 56);

  // Document Main Title inside Header
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillText("وصل تأكيد تفعيل الاشتراك", rightEdge, cardY + 132);

  ctx.fillStyle = "#bfdbfe";
  ctx.font = "600 16px 'IBM Plex Mono', monospace";
  ctx.textAlign = "right";
  ctx.direction = "ltr";
  ctx.fillText("REÇU OFFICIEL D'ACTIVATION D'ABONNEMENT", rightEdge, cardY + 190);

  // 4. Three-Column Metadata Strip
  let cursorY = cardY + headerH + 28;
  const metaH = 92;
  drawRoundedRect(ctx, leftEdge, cursorY, contentW, metaH, 16);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = contentW / 3;
  // Vertical dividers
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(leftEdge + colW, cursorY + 16);
  ctx.lineTo(leftEdge + colW, cursorY + metaH - 16);
  ctx.moveTo(leftEdge + colW * 2, cursorY + 16);
  ctx.lineTo(leftEdge + colW * 2, cursorY + metaH - 16);
  ctx.stroke();

  // Right column: Date
  const colRightCenter = leftEdge + colW * 2.5;
  const colMidCenter = leftEdge + colW * 1.5;
  const colLeftCenter = leftEdge + colW * 0.5;

  ctx.textAlign = "center";
  ctx.direction = "rtl";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 16px 'Cairo', sans-serif";
  ctx.fillText("تاريخ التفعيل", colRightCenter, cursorY + 16);
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 22px 'IBM Plex Mono', monospace";
  ctx.direction = "ltr";
  ctx.fillText(data.activatedDateLabel, colRightCenter, cursorY + 46);

  // Center column: Status
  ctx.direction = "rtl";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 16px 'Cairo', sans-serif";
  ctx.fillText("حالة الحساب", colMidCenter, cursorY + 16);
  ctx.fillStyle = "#047857";
  ctx.font = "900 21px 'Cairo', sans-serif";
  ctx.fillText("مفعّل · نشط", colMidCenter, cursorY + 45);

  // Left column: Validity
  ctx.direction = "rtl";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 16px 'Cairo', sans-serif";
  ctx.fillText("صالح إلى غاية", colLeftCenter, cursorY + 16);
  ctx.fillStyle = "#1d4ed8";
  ctx.font = "800 21px 'Cairo', sans-serif";
  ctx.fillText(data.paidUntilLabel || "مفتوح", colLeftCenter, cursorY + 45);

  // 5. Student Information Card
  cursorY += metaH + 24;
  const studentBoxH = data.studentPhone.trim() ? 186 : 148;
  drawRoundedRect(ctx, leftEdge, cursorY, contentW, studentBoxH, 18);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Right accent bar
  drawRoundedRect(ctx, rightEdge - 7, cursorY + 18, 7, studentBoxH - 36, 4);
  ctx.fillStyle = "#2563eb";
  ctx.fill();

  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillStyle = "#2563eb";
  ctx.font = "800 18px 'Cairo', sans-serif";
  ctx.fillText("بيانات المتدرب المستفيد", rightEdge - 24, cursorY + 18);

  // Name Row
  ctx.fillStyle = "#64748b";
  ctx.font = "700 19px 'Cairo', sans-serif";
  ctx.fillText("الاسم الكامل:", rightEdge - 24, cursorY + 56);
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 24px 'Cairo', sans-serif";
  const safeName = truncateTextToWidth(
    ctx,
    data.studentName.trim() || "متدرب(ة) مسجل بالمنصة",
    contentW - 220
  );
  ctx.fillText(safeName, rightEdge - 165, cursorY + 53);

  // Email Row
  ctx.fillStyle = "#64748b";
  ctx.font = "700 19px 'Cairo', sans-serif";
  ctx.fillText("حساب الدخول:", rightEdge - 24, cursorY + 98);
  ctx.fillStyle = "#0f172a";
  ctx.font = "600 21px 'IBM Plex Mono', monospace";
  ctx.direction = "ltr";
  ctx.textAlign = "right";
  const safeEmail = truncateTextToWidth(ctx, data.studentEmail, contentW - 220);
  ctx.fillText(safeEmail, rightEdge - 165, cursorY + 99);

  // Optional Phone Row
  if (data.studentPhone.trim()) {
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.fillStyle = "#64748b";
    ctx.font = "700 19px 'Cairo', sans-serif";
    ctx.fillText("رقم الهاتف:", rightEdge - 24, cursorY + 138);
    ctx.fillStyle = "#0f172a";
    ctx.font = "600 21px 'IBM Plex Mono', monospace";
    ctx.direction = "ltr";
    ctx.fillText(data.studentPhone.trim(), rightEdge - 165, cursorY + 139);
  }

  // 6. Unlocked Modules Section
  cursorY += studentBoxH + 24;
  const hasPaymentStrip = Boolean(
    data.amountPaid.trim() || data.paymentMethod.trim() || data.noteText.trim()
  );
  const footerReservedH = 264;
  const paymentStripH = hasPaymentStrip ? 94 : 0;
  const paymentGap = hasPaymentStrip ? 20 : 0;
  const availableModulesBoxH =
    cardY + cardH - footerReservedH - paymentStripH - paymentGap - cursorY - 24;
  const modulesBoxH = Math.max(220, availableModulesBoxH);

  drawRoundedRect(ctx, leftEdge, cursorY, contentW, modulesBoxH, 18);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#bfdbfe";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const isAllModules = data.unlockedModuleCodes.length >= data.totalCatalogCount;
  const modulesCount = data.unlockedModuleCodes.length;

  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "900 21px 'Cairo', sans-serif";
  ctx.fillText(
    isAllModules
      ? `الباقة الشاملة — جميع الموديلات مفعّلة (${modulesCount}/${data.totalCatalogCount})`
      : `الموديلات المفعّلة فالحساب (${modulesCount} ${modulesCount === 1 ? "موديل" : "موديلات"})`,
    rightEdge - 24,
    cursorY + 20
  );

  ctx.fillStyle = "#047857";
  ctx.font = "800 16px 'Cairo', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("✓ ولوج فوري للدروس و PDF", leftEdge + 24, cursorY + 23);

  // Module items inside box
  const modAreaX = leftEdge + 22;
  const modAreaY = cursorY + 64;
  const modAreaW = contentW - 44;

  if (modulesCount === 0) {
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    ctx.fillStyle = "#64748b";
    ctx.font = "700 20px 'Cairo', sans-serif";
    ctx.fillText(
      "اشتراك مفعل عبر الحساب الشخصي",
      leftEdge + contentW / 2,
      modAreaY + 60
    );
  } else if (modulesCount <= 6) {
    // Detailed 1 or 2 columns cards
    const cols = modulesCount <= 3 ? 1 : 2;
    const gap = 14;
    const itemW = (modAreaW - gap * (cols - 1)) / cols;
    const itemH = cols === 1 ? 66 : 62;

    data.unlockedModuleCodes.forEach((code, idx) => {
      const modInfo = MODULES_CATALOG.find(
        (m) => m.code.toUpperCase() === code.toUpperCase()
      );
      const colIdx = cols === 1 ? 0 : idx % 2;
      const rowIdx = cols === 1 ? idx : Math.floor(idx / 2);
      // Fill from right to left for 2 cols
      const itemX =
        cols === 1
          ? modAreaX
          : modAreaX + (1 - colIdx) * (itemW + gap);
      const itemY = modAreaY + rowIdx * (itemH + 12);
      if (itemY + itemH > cursorY + modulesBoxH - 16) return;

      drawRoundedRect(ctx, itemX, itemY, itemW, itemH, 12);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Code badge on right inside item
      const codeW = 92;
      drawRoundedRect(ctx, itemX + itemW - codeW - 10, itemY + 11, codeW, itemH - 22, 9);
      ctx.fillStyle = "#ecfdf5";
      ctx.fill();

      ctx.textAlign = "center";
      ctx.direction = "ltr";
      ctx.fillStyle = "#047857";
      ctx.font = "700 17px 'IBM Plex Mono', monospace";
      ctx.fillText(code, itemX + itemW - codeW / 2 - 10, itemY + itemH / 2 - 9);

      // Module Name
      const titleText = modInfo ? `${modInfo.name_ar}` : code;
      const subText = modInfo ? modInfo.name : "";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 18px 'Cairo', sans-serif";
      ctx.fillText(
        truncateTextToWidth(ctx, titleText, itemW - codeW - 44),
        itemX + itemW - codeW - 22,
        subText ? itemY + 10 : itemY + itemH / 2 - 11
      );

      if (subText) {
        ctx.direction = "ltr";
        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.font = "600 13px 'Cairo', sans-serif";
        ctx.fillText(
          truncateTextToWidth(ctx, subText, itemW - codeW - 44),
          itemX + itemW - codeW - 22,
          itemY + 37
        );
      }
    });
  } else {
    // Compact 3-column grid for 7..12 modules
    const cols = 3;
    const gap = 12;
    const itemW = (modAreaW - gap * (cols - 1)) / cols;
    const itemH = 54;

    data.unlockedModuleCodes.slice(0, 12).forEach((code, idx) => {
      const modInfo = MODULES_CATALOG.find(
        (m) => m.code.toUpperCase() === code.toUpperCase()
      );
      const colIdx = idx % cols;
      const rowIdx = Math.floor(idx / cols);
      const itemX = modAreaX + (cols - 1 - colIdx) * (itemW + gap);
      const itemY = modAreaY + rowIdx * (itemH + 10);
      if (itemY + itemH > cursorY + modulesBoxH - 12) return;

      drawRoundedRect(ctx, itemX, itemY, itemW, itemH, 11);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.direction = "ltr";
      ctx.fillStyle = "#047857";
      ctx.font = "700 15px 'IBM Plex Mono', monospace";
      ctx.fillText(`✓ ${code}`, itemX + itemW - 12, itemY + 7);

      ctx.direction = "rtl";
      ctx.fillStyle = "#334155";
      ctx.font = "700 14px 'Cairo', sans-serif";
      ctx.fillText(
        truncateTextToWidth(ctx, modInfo?.name_ar || modInfo?.name || code, itemW - 24),
        itemX + itemW - 12,
        itemY + 28
      );
    });
  }

  // 7. Optional Payment Details Strip (Amount / Method / Notes)
  cursorY += modulesBoxH + paymentGap;
  if (hasPaymentStrip) {
    drawRoundedRect(ctx, leftEdge, cursorY, contentW, paymentStripH, 16);
    ctx.fillStyle = "#ecfdf5";
    ctx.fill();
    ctx.strokeStyle = "#a7f3d0";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const parts: Array<{ label: string; value: string }> = [];
    if (data.amountPaid.trim()) {
      parts.push({ label: "المبلغ المؤدى", value: data.amountPaid.trim() });
    }
    if (data.paymentMethod.trim()) {
      parts.push({ label: "طريقة الأداء", value: data.paymentMethod.trim() });
    }
    if (data.noteText.trim()) {
      parts.push({ label: "ملاحظة", value: data.noteText.trim() });
    }

    const pColW = contentW / parts.length;
    parts.forEach((part, i) => {
      const centerX = leftEdge + contentW - pColW * (i + 0.5);
      if (i > 0) {
        ctx.strokeStyle = "#a7f3d0";
        ctx.beginPath();
        ctx.moveTo(leftEdge + contentW - pColW * i, cursorY + 16);
        ctx.lineTo(leftEdge + contentW - pColW * i, cursorY + paymentStripH - 16);
        ctx.stroke();
      }
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillStyle = "#065f46";
      ctx.font = "700 15px 'Cairo', sans-serif";
      ctx.fillText(part.label, centerX, cursorY + 16);

      ctx.fillStyle = "#0f172a";
      ctx.font = "900 20px 'Cairo', sans-serif";
      ctx.fillText(
        truncateTextToWidth(ctx, part.value, pColW - 28),
        centerX,
        cursorY + 46
      );
    });
  }

  // 8. Official Verification Footer (QR Code + Digital Stamp + Support Info)
  const footerY = cardY + cardH - footerReservedH;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftEdge, footerY + 10);
  ctx.lineTo(rightEdge, footerY + 10);
  ctx.stroke();

  // QR Box on bottom-left
  const qrBoxW = 186;
  const qrBoxH = 204;
  const qrBoxX = leftEdge;
  const qrBoxY = footerY + 34;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 16);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const qrDrawSize = 144;
  ctx.drawImage(qrImage, qrBoxX + (qrBoxW - qrDrawSize) / 2, qrBoxY + 14, qrDrawSize, qrDrawSize);

  ctx.textAlign = "center";
  ctx.direction = "rtl";
  ctx.fillStyle = "#475569";
  ctx.font = "800 13px 'Cairo', sans-serif";
  ctx.fillText("امسح للدخول للمنصة", qrBoxX + qrBoxW / 2, qrBoxY + 168);

  // Digital Stamp in center-left
  drawDigitalStamp(ctx, leftEdge + 340, footerY + 136, data.activatedDateLabel);

  // Official Signature & Support Info on bottom-right
  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 22px 'Cairo', sans-serif";
  ctx.fillText("توثيق الإدارة — Gestion Bdarija", rightEdge, footerY + 46);

  ctx.fillStyle = "#475569";
  ctx.font = "700 17px 'Cairo', sans-serif";
  ctx.fillText(
    "هاد الوصل كيأكد تفعيل اشتراكك رسمياً فالحساب.",
    rightEdge,
    footerY + 86
  );
  ctx.fillText(
    "يمكنك الدخول مباشرة وبدء المراجعة الآن.",
    rightEdge,
    footerY + 116
  );

  // Support WhatsApp Pill
  const waPillW = 310;
  const waPillH = 44;
  const waPillX = rightEdge - waPillW;
  const waPillY = footerY + 162;
  drawRoundedRect(ctx, waPillX, waPillY, waPillW, waPillH, 12);
  ctx.fillStyle = "#f1f5f9";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.direction = "rtl";
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 16px 'Cairo', sans-serif";
  ctx.fillText(
    `دعم الواتساب الرسمي: ${data.whatsappDisplay || "0647400201"}`,
    waPillX + waPillW / 2,
    waPillY + 11
  );

  ctx.restore(); // end card clip
  ctx.restore();
}
