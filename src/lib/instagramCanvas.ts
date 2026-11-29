export type InstagramFormatId = "post_portrait" | "post_square" | "reels_cover";
export type InstagramThemeId = "vip_navy" | "brand_blue" | "gold_languages" | "emerald_pro";
export type InstagramLayoutId = "tip_card" | "roadmap" | "versus_trap" | "reels_hook";

export interface InstagramFormatSpec {
  id: InstagramFormatId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  ratioLabel: string;
}

export const INSTAGRAM_FORMATS: Record<InstagramFormatId, InstagramFormatSpec> = {
  post_portrait: {
    id: "post_portrait",
    label: "بوست عمودي (الأفضل للتفاعل)",
    shortLabel: "بوست 4:5",
    width: 1080,
    height: 1350,
    ratioLabel: "1080 × 1350",
  },
  post_square: {
    id: "post_square",
    label: "بوست مربع كلاسيكي",
    shortLabel: "مربع 1:1",
    width: 1080,
    height: 1080,
    ratioLabel: "1080 × 1080",
  },
  reels_cover: {
    id: "reels_cover",
    label: "غلاف ريلز / ستوري",
    shortLabel: "ريلز 9:16",
    width: 1080,
    height: 1920,
    ratioLabel: "1080 × 1920",
  },
};

export interface InstagramThemePalette {
  id: InstagramThemeId;
  label: string;
  bgStart: string;
  bgEnd: string;
  gridColor: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  ctaBg: string;
  ctaText: string;
  isDark: boolean;
}

export const INSTAGRAM_THEMES: Record<InstagramThemeId, InstagramThemePalette> = {
  vip_navy: {
    id: "vip_navy",
    label: "ليلي VIP (كحل وذهبي)",
    bgStart: "#0f172a",
    bgEnd: "#1e293b",
    gridColor: "rgba(255,255,255,0.045)",
    cardBg: "rgba(255,255,255,0.06)",
    cardBorder: "rgba(251,191,36,0.35)",
    textPrimary: "#ffffff",
    textMuted: "#cbd5e1",
    accent: "#fbbf24",
    accentText: "#0f172a",
    badgeBg: "rgba(251,191,36,0.16)",
    badgeText: "#fde68a",
    ctaBg: "#10b981",
    ctaText: "#ffffff",
    isDark: true,
  },
  brand_blue: {
    id: "brand_blue",
    label: "الأبيض الأزرق الرسمي",
    bgStart: "#f8fafc",
    bgEnd: "#eff6ff",
    gridColor: "rgba(37,99,235,0.055)",
    cardBg: "#ffffff",
    cardBorder: "#cbd5e1",
    textPrimary: "#0f172a",
    textMuted: "#475569",
    accent: "#2563eb",
    accentText: "#ffffff",
    badgeBg: "#dbeafe",
    badgeText: "#1d4ed8",
    ctaBg: "#0f172a",
    ctaText: "#ffffff",
    isDark: false,
  },
  gold_languages: {
    id: "gold_languages",
    label: "ذهبي اللغات المهنية",
    bgStart: "#fef3c7",
    bgEnd: "#fde68a",
    gridColor: "rgba(180,83,9,0.06)",
    cardBg: "#ffffff",
    cardBorder: "#f59e0b",
    textPrimary: "#0f172a",
    textMuted: "#475569",
    accent: "#b45309",
    accentText: "#ffffff",
    badgeBg: "#0f172a",
    badgeText: "#fde68a",
    ctaBg: "#059669",
    ctaText: "#ffffff",
    isDark: false,
  },
  emerald_pro: {
    id: "emerald_pro",
    label: "أخضر النجاح",
    bgStart: "#064e3b",
    bgEnd: "#065f46",
    gridColor: "rgba(255,255,255,0.05)",
    cardBg: "rgba(255,255,255,0.08)",
    cardBorder: "rgba(110,231,183,0.35)",
    textPrimary: "#ffffff",
    textMuted: "#d1fae5",
    accent: "#34d399",
    accentText: "#064e3b",
    badgeBg: "rgba(255,255,255,0.14)",
    badgeText: "#ecfdf5",
    ctaBg: "#fbbf24",
    ctaText: "#0f172a",
    isDark: true,
  },
};

export interface InstagramDesignState {
  format: InstagramFormatId;
  theme: InstagramThemeId;
  layout: InstagramLayoutId;
  badgeText: string;
  headline: string;
  highlightBox: string;
  point1: string;
  point2: string;
  point3: string;
  point4: string;
  ctaText: string;
  handleText: string;
  showSafeZone: boolean;
}

export interface InstagramPreset {
  id: string;
  label: string;
  state: Omit<InstagramDesignState, "format" | "showSafeZone">;
}

export const INSTAGRAM_PRESETS: InstagramPreset[] = [
  {
    id: "cohorts_vip",
    label: "عرض أفواج 5 متدربين",
    state: {
      theme: "vip_navy",
      layout: "roadmap",
      badgeText: "OFPPT · مقاعد محدودة (5 متدربين)",
      headline: "كيفاش تفهم التسيير واللغات وتنجح فـ الامتحان بلا تعقيد؟",
      highlightBox: "ابتداءً من 50 درهم / للموديل · التسجيل مفتوح الآن",
      point1: "دروس بالدارجة + المصطلحات الفرنسية جاهزة للامتحان",
      point2: "فوج مصغّر من 5 متدربين فقط للمتابعة القريبة",
      point3: "الفرنسية والإنجليزية المهنية فابور للمشتركين",
      point4: "حصة أسبوعية مباشرة للتطبيق وتصحيح التمارين",
      ctaText: "صيفط لينا «بغيت ننضم» فـ الخاص ولا واتساب",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "bilan_tip",
    label: "قاعدة Le Bilan (M104)",
    state: {
      theme: "brand_blue",
      layout: "tip_card",
      badgeText: "M104 · المحاسبة العامة 1",
      headline: "القاعدة الذهبية ديال Le Bilan لي ديما كتنسى فـ الفرض",
      highlightBox: "TOTAL ACTIF = TOTAL PASSIF",
      point1: "Actif (اليسار) = فين مشاو الفلوس: المحل، السلعة، البنكة",
      point2: "Passif (اليمين) = منين جاو الفلوس: راس المال والكريدي",
      point3: "الفرق بيناتهم قبل النتيجة هو الربح أو الخسارة (Résultat)",
      point4: "",
      ctaText: "سجّل المنشور وخليه للمراجعة · الرابط فـ البايو",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "exam_trap_m103",
    label: "فخ Efficacité vs Efficience",
    state: {
      theme: "emerald_pro",
      layout: "versus_trap",
      badgeText: "M103 · فخ الامتحان",
      headline: "عمرك تخلط بين Efficacité و Efficience نهار الفرض!",
      highlightBox: "سؤال كيتعاود فـ 90% ديال امتحانات الـ Management",
      point1: "خلط المصطلحين كينقص النقط فـ تحليل الحالة",
      point2: "Efficacité = حققنا الهدف فقط (بغض النظر عن التكلفة)",
      point3: "Efficience = حققنا الهدف بأقل تكلفة ووقت وموارد",
      point4: "",
      ctaText: "جرّب الدرس التفاعلي كامل فـ منصة Gestion Bdarija",
      handleText: "@gestionbdarija",
    },
  },
  {
    id: "reels_english",
    label: "غلاف ريلز: إنجليزية الشغل",
    state: {
      theme: "gold_languages",
      layout: "reels_hook",
      badgeText: "EN-PRO · Business English",
      headline: "3 جمل بالإنجليزية كيخليوك تبان محترف فـ أي شركة",
      highlightBox: "Could you please confirm...?",
      point1: "بدل ما تبقى ساكت فـ الإيميلات والمقابلات",
      point2: "جمل واجدة + نطق واضح بالدارجة",
      point3: "حصة تطبيقية كل أسبوع فـ المجموعة",
      point4: "",
      ctaText: "تبع الفيديو للآخر وسجّل الجمل عندك",
      handleText: "@gestionbdarija",
    },
  },
];

export function parseInstagramDesignJson(
  rawJson: string,
  fallback: InstagramDesignState
): InstagramDesignState {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("ملف JSON خاص يكون عبارة عن Object صالح.");
  }

  const src = parsed as Record<string, unknown>;
  const validFormats = Object.keys(INSTAGRAM_FORMATS) as InstagramFormatId[];
  const validThemes = Object.keys(INSTAGRAM_THEMES) as InstagramThemeId[];
  const validLayouts: InstagramLayoutId[] = ["tip_card", "roadmap", "versus_trap", "reels_hook"];

  const format =
    typeof src.format === "string" && validFormats.includes(src.format as InstagramFormatId)
      ? (src.format as InstagramFormatId)
      : fallback.format;

  const theme =
    typeof src.theme === "string" && validThemes.includes(src.theme as InstagramThemeId)
      ? (src.theme as InstagramThemeId)
      : fallback.theme;

  const layout =
    typeof src.layout === "string" && validLayouts.includes(src.layout as InstagramLayoutId)
      ? (src.layout as InstagramLayoutId)
      : fallback.layout;

  const pointsArr = Array.isArray(src.points)
    ? src.points.map((p) => (typeof p === "string" ? p : String(p ?? "")))
    : null;

  const str = (val: unknown, alt: string) =>
    typeof val === "string" ? val : val === null || val === undefined ? alt : String(val);

  const headline = str(src.headline, fallback.headline);
  if (!headline.trim()) {
    throw new Error("خاص يكون حقل 'headline' موجود وعامر.");
  }

  return {
    format,
    theme,
    layout,
    showSafeZone:
      typeof src.showSafeZone === "boolean" ? src.showSafeZone : fallback.showSafeZone,
    badgeText: str(src.badgeText, fallback.badgeText),
    headline,
    highlightBox: src.highlightBox !== undefined ? str(src.highlightBox, "") : fallback.highlightBox,
    point1: pointsArr ? (pointsArr[0] ?? "") : str(src.point1, fallback.point1),
    point2: pointsArr ? (pointsArr[1] ?? "") : str(src.point2, fallback.point2),
    point3: pointsArr ? (pointsArr[2] ?? "") : str(src.point3, fallback.point3),
    point4: pointsArr ? (pointsArr[3] ?? "") : src.point4 !== undefined ? str(src.point4, "") : fallback.point4,
    ctaText: str(src.ctaText, fallback.ctaText),
    handleText: str(src.handleText, fallback.handleText),
  };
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) continue;
    const words = trimmedPara.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

function drawLinesRtl(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number,
  align: CanvasTextAlign = "right"
): number {
  ctx.textAlign = align;
  ctx.direction = "rtl";
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function renderInstagramPostToCanvas(
  canvas: HTMLCanvasElement,
  design: InstagramDesignState,
  options?: { includeSafeZoneOverlay?: boolean }
): void {
  const format = INSTAGRAM_FORMATS[design.format];
  const theme = INSTAGRAM_THEMES[design.theme];
  const W = format.width;
  const H = format.height;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.textBaseline = "top";

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, theme.bgStart);
  bgGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle architectural grid
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1.5;
  const gridStep = 90;
  for (let gx = gridStep; gx < W; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < H; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // 3. Soft decorative corner glow (subtle, editorial)
  const glowGrad = ctx.createRadialGradient(W * 0.15, H * 0.14, 20, W * 0.15, H * 0.14, 460);
  glowGrad.addColorStop(0, theme.isDark ? "rgba(251,191,36,0.16)" : "rgba(37,99,235,0.10)");
  glowGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, W, H);

  // Determine safe padding depending on format (Reels needs extra top/bottom breathing room)
  const isReels = design.format === "reels_cover";
  const isSquare = design.format === "post_square";
  const padX = 76;
  const topPad = isReels ? 245 : isSquare ? 68 : 78;
  const bottomPad = isReels ? 295 : isSquare ? 68 : 78;
  const contentW = W - padX * 2;
  const rightX = W - padX;

  // 4. Top Brand Lockup ("GB" mark + "Gestion Bdarija" + Module/Kicker tag)
  const brandY = topPad;
  const logoSize = 62;
  drawRoundedRect(ctx, rightX - logoSize, brandY, logoSize, logoSize, 16);
  ctx.fillStyle = theme.accent;
  ctx.fill();

  ctx.fillStyle = theme.accentText;
  ctx.font = "900 28px 'Cairo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.fillText("GB", rightX - logoSize / 2, brandY + 15);

  ctx.fillStyle = theme.textPrimary;
  ctx.font = "900 30px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "ltr";
  ctx.fillText("Gestion Bdarija", rightX - logoSize - 18, brandY + 4);

  ctx.fillStyle = theme.textMuted;
  ctx.font = "700 20px 'Cairo', sans-serif";
  ctx.direction = "rtl";
  ctx.fillText("التسيير والمحاسبة بالدارجة", rightX - logoSize - 18, brandY + 38);

  // Module / Kicker badge on left side of header
  if (design.badgeText.trim()) {
    ctx.font = "800 22px 'Cairo', sans-serif";
    ctx.direction = "rtl";
    const badgeLabel = design.badgeText.trim();
    const badgeW = Math.min(contentW * 0.5, ctx.measureText(badgeLabel).width + 44);
    const badgeH = 48;
    const badgeX = padX;
    const badgeY = brandY + 7;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = theme.badgeBg;
    ctx.fill();

    ctx.fillStyle = theme.badgeText;
    ctx.textAlign = "center";
    ctx.fillText(badgeLabel, badgeX + badgeW / 2, badgeY + 11, badgeW - 20);
  }

  // Hairline divider under header
  const headerBottomY = brandY + 86;
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, headerBottomY);
  ctx.lineTo(rightX, headerBottomY);
  ctx.stroke();

  // 5. Bottom Footer / CTA Bar (anchored cleanly above bottomPad)
  const footerH = 92;
  const footerY = H - bottomPad - footerH;
  drawRoundedRect(ctx, padX, footerY, contentW, footerH, 22);
  ctx.fillStyle = theme.ctaBg;
  ctx.fill();

  ctx.fillStyle = theme.ctaText;
  ctx.font = "800 26px 'Cairo', sans-serif";
  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillText(
    design.ctaText.trim() || "ابدأ دابا فـ منصة Gestion Bdarija",
    rightX - 30,
    footerY + 30,
    contentW - 280
  );

  if (design.handleText.trim()) {
    ctx.font = "700 24px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    ctx.fillText(design.handleText.trim(), padX + 28, footerY + 32, 240);
  }

  // 6. Main Content Zone (between headerBottomY and footerY)
  let cursorY = headerBottomY + (isSquare ? 34 : 44);
  const maxContentBottomY = footerY - 30;

  if (design.layout === "reels_hook") {
    // REELS HOOK LAYOUT: Vertically centered inside the 1080x1080 / 4:5 center safe area!
    const safeCenterTop = Math.max(cursorY, H * 0.25);
    const safeCenterBottom = Math.min(maxContentBottomY, H * 0.74);
    const safeSpan = safeCenterBottom - safeCenterTop;

    ctx.font = "900 58px 'Cairo', sans-serif";
    const headlineLines = wrapTextLines(ctx, design.headline, contentW);
    const headlineH = headlineLines.length * 78;

    const hasHighlight = Boolean(design.highlightBox.trim());
    const highlightH = hasHighlight ? 104 : 0;

    const bullets = [design.point1, design.point2, design.point3]
      .map((p) => p.trim())
      .filter(Boolean);
    const bulletsH = bullets.length * 56;

    const totalBlockH =
      headlineH + (hasHighlight ? 28 + highlightH : 0) + (bullets.length ? 30 + bulletsH : 0);
    let y = safeCenterTop + Math.max(0, (safeSpan - totalBlockH) / 2);

    ctx.fillStyle = theme.textPrimary;
    ctx.font = "900 58px 'Cairo', sans-serif";
    y = drawLinesRtl(ctx, headlineLines, rightX, y, 78, "right");

    if (hasHighlight) {
      y += 22;
      drawRoundedRect(ctx, padX, y, contentW, highlightH, 22);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = "800 32px 'Cairo', sans-serif";
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillText(design.highlightBox.trim(), W / 2, y + 32, contentW - 56);
      y += highlightH;
    }

    if (bullets.length > 0) {
      y += 28;
      ctx.font = "700 28px 'Cairo', sans-serif";
      for (const b of bullets) {
        if (y + 44 > maxContentBottomY) break;
        drawRoundedRect(ctx, rightX - 18, y + 12, 14, 14, 4);
        ctx.fillStyle = theme.accent;
        ctx.fill();

        ctx.fillStyle = theme.textMuted;
        ctx.textAlign = "right";
        ctx.direction = "rtl";
        ctx.fillText(b, rightX - 36, y, contentW - 44);
        y += 56;
      }
    }
  } else {
    // HEADLINE (shared across tip_card, roadmap, versus_trap)
    const headlineSize = isSquare ? 44 : 50;
    const headlineLH = isSquare ? 62 : 70;
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `900 ${headlineSize}px 'Cairo', sans-serif`;
    const headlineLines = wrapTextLines(ctx, design.headline, contentW);
    cursorY = drawLinesRtl(ctx, headlineLines, rightX, cursorY, headlineLH, "right");
    cursorY += isSquare ? 18 : 26;

    // HIGHLIGHT BOX
    if (design.highlightBox.trim()) {
      ctx.font = "800 29px 'Cairo', sans-serif";
      const hLines = wrapTextLines(ctx, design.highlightBox, contentW - 64);
      const boxH = Math.max(76, hLines.length * 42 + 34);
      drawRoundedRect(ctx, padX, cursorY, contentW, boxH, 20);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? theme.badgeText : theme.accent;
      drawLinesRtl(
        ctx,
        hLines,
        W / 2,
        cursorY + (boxH - hLines.length * 42) / 2 + 2,
        42,
        "center"
      );
      cursorY += boxH + (isSquare ? 20 : 28);
    }

    if (design.layout === "versus_trap") {
      // TWO SIDE-BY-SIDE CARDS: TRAP / MISTAKE vs RIGHT ANSWER
      const gap = 24;
      const colW = (contentW - gap) / 2;
      const boxH = Math.min(360, Math.max(220, maxContentBottomY - cursorY - 10));

      // Right column (in RTL: first concept / common mistake)
      const rightColX = padX + colW + gap;
      drawRoundedRect(ctx, rightColX, cursorY, colW, boxH, 22);
      ctx.fillStyle = theme.isDark ? "rgba(239,68,68,0.12)" : "#fef2f2";
      ctx.fill();
      ctx.strokeStyle = theme.isDark ? "rgba(248,113,113,0.45)" : "#fca5a5";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? "#fca5a5" : "#b91c1c";
      ctx.font = "900 26px 'Cairo', sans-serif";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText("✕ الخطأ الشائع", rightColX + colW - 28, cursorY + 28);

      ctx.fillStyle = theme.textPrimary;
      ctx.font = "700 25px 'Cairo', sans-serif";
      const errLines = wrapTextLines(ctx, design.point1, colW - 56);
      drawLinesRtl(ctx, errLines, rightColX + colW - 28, cursorY + 84, 38, "right");

      // Left column (in RTL: second concept / correct rule)
      const leftColX = padX;
      drawRoundedRect(ctx, leftColX, cursorY, colW, boxH, 22);
      ctx.fillStyle = theme.isDark ? "rgba(16,185,129,0.14)" : "#ecfdf5";
      ctx.fill();
      ctx.strokeStyle = theme.isDark ? "rgba(52,211,153,0.45)" : "#6ee7b7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.isDark ? "#6ee7b7" : "#047857";
      ctx.font = "900 26px 'Cairo', sans-serif";
      ctx.textAlign = "right";
      ctx.direction = "rtl";
      ctx.fillText("✓ القاعدة الصحيحة", leftColX + colW - 28, cursorY + 28);

      const okText = [design.point2, design.point3].filter((s) => s.trim()).join("\n");
      ctx.fillStyle = theme.textPrimary;
      ctx.font = "700 25px 'Cairo', sans-serif";
      const okLines = wrapTextLines(ctx, okText, colW - 56);
      drawLinesRtl(ctx, okLines, leftColX + colW - 28, cursorY + 84, 38, "right");
    } else if (design.layout === "roadmap") {
      // NUMBERED ROADMAP NODES WITH CONNECTING VERTICAL LINE
      const items = [design.point1, design.point2, design.point3, design.point4]
        .map((p) => p.trim())
        .filter(Boolean);
      const count = items.length;
      if (count > 0) {
        const availH = maxContentBottomY - cursorY;
        const stepGap = Math.min(22, Math.max(12, Math.floor(availH * 0.04)));
        const rowH = Math.min(112, Math.floor((availH - stepGap * (count - 1)) / count));
        const badgeSize = 52;
        const lineX = rightX - badgeSize / 2;

        if (count > 1) {
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(lineX, cursorY + rowH / 2);
          ctx.lineTo(lineX, cursorY + (rowH + stepGap) * (count - 1) + rowH / 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        items.forEach((item, idx) => {
          const itemY = cursorY + idx * (rowH + stepGap);
          // Card
          drawRoundedRect(ctx, padX, itemY, contentW - badgeSize - 20, rowH, 18);
          ctx.fillStyle = theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = theme.cardBorder;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Step circle/badge
          drawRoundedRect(
            ctx,
            rightX - badgeSize,
            itemY + (rowH - badgeSize) / 2,
            badgeSize,
            badgeSize,
            15
          );
          ctx.fillStyle = theme.accent;
          ctx.fill();

          ctx.fillStyle = theme.accentText;
          ctx.font = "900 24px 'IBM Plex Mono', monospace";
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText(
            `0${idx + 1}`,
            rightX - badgeSize / 2,
            itemY + (rowH - badgeSize) / 2 + 13
          );

          // Step text
          ctx.fillStyle = theme.textPrimary;
          ctx.font = `700 ${isSquare ? 24 : 26}px 'Cairo', sans-serif`;
          const textLines = wrapTextLines(ctx, item, contentW - badgeSize - 76);
          const lh = 36;
          const textStartY = itemY + (rowH - textLines.length * lh) / 2 + 2;
          drawLinesRtl(
            ctx,
            textLines,
            rightX - badgeSize - 42,
            textStartY,
            lh,
            "right"
          );
        });
      }
    } else {
      // TIP CARD: CLEAN CARDS WITH CHECK MARKS
      const items = [design.point1, design.point2, design.point3, design.point4]
        .map((p) => p.trim())
        .filter(Boolean);
      const count = items.length;
      if (count > 0) {
        const availH = maxContentBottomY - cursorY;
        const gap = 16;
        const rowH = Math.min(120, Math.floor((availH - gap * (count - 1)) / count));

        items.forEach((item, idx) => {
          const itemY = cursorY + idx * (rowH + gap);
          drawRoundedRect(ctx, padX, itemY, contentW, rowH, 18);
          ctx.fillStyle = theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = theme.cardBorder;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Check badge
          const checkSize = 36;
          drawRoundedRect(
            ctx,
            rightX - 24 - checkSize,
            itemY + (rowH - checkSize) / 2,
            checkSize,
            checkSize,
            10
          );
          ctx.fillStyle = theme.badgeBg;
          ctx.fill();

          ctx.fillStyle = theme.badgeText;
          ctx.font = "900 22px 'Cairo', sans-serif";
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText(
            "✓",
            rightX - 24 - checkSize / 2,
            itemY + (rowH - checkSize) / 2 + 6
          );

          // Text
          ctx.fillStyle = theme.textPrimary;
          ctx.font = `700 ${isSquare ? 24 : 26}px 'Cairo', sans-serif`;
          const textLines = wrapTextLines(ctx, item, contentW - 106);
          const lh = 36;
          const textStartY = itemY + (rowH - textLines.length * lh) / 2 + 2;
          drawLinesRtl(ctx, textLines, rightX - 80, textStartY, lh, "right");
        });
      }
    }
  }

  // 7. Optional Safe-Zone Overlay for Preview Only (never exported!)
  if (options?.includeSafeZoneOverlay && design.format === "reels_cover") {
    ctx.save();
    // Shade top & bottom Instagram Reels UI zones
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.fillRect(0, 0, W, 220);
    ctx.fillRect(0, H - 270, W, 270);

    // Center 4:5 profile grid crop guide (1080 x 1350 centered in 1080 x 1920)
    const cropTop = (H - 1350) / 2;
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(16, cropTop, W - 32, 1350);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "800 22px 'Cairo', sans-serif";
    ctx.textAlign = "right";
    ctx.direction = "rtl";
    ctx.fillText("حدود شبكة البروفايل (4:5)", W - 36, cropTop + 12);

    ctx.fillStyle = "#fecaca";
    ctx.fillText("منطقة واجهة الريلز الفوقانية", W - 36, 170);
    ctx.fillText("منطقة الوصف والأزرار التحتانية", W - 36, H - 255);
    ctx.restore();
  }

  ctx.restore();
}
