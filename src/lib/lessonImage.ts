const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024; // 12 MB upload limit
const MAX_DIMENSION_PX = 1280; // Crisp on retina/mobile without bloating payload
const TARGET_MAX_BYTES = 260 * 1024; // ~260 KB target for fast mobile loading

export interface ProcessedLessonImage {
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  finalBytes: number;
  wasOptimized: boolean;
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function estimateDataUrlBytes(url: string): number | null {
  if (!url.startsWith("data:image/")) return null;
  const commaIdx = url.indexOf(",");
  if (commaIdx === -1) return null;
  const base64 = url.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("تعذر قراءة ملف الصورة."));
      }
    };
    reader.onerror = () => reject(new Error("وقع خطأ أثناء قراءة الصورة."));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("الصورة غير صالحة أو تعذر فتحها."));
    img.src = src;
  });
}

function canvasEncode(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): string {
  return canvas.toDataURL(mimeType, quality);
}

export async function processLocalLessonImage(file: File): Promise<ProcessedLessonImage> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error("الصيغ المدعومة فقط هي: PNG, JPG, WEBP, GIF.");
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error("حجم الصورة كبير بزاف (الحد الأقصى قبل الضغط هو 12 MB).");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageDimensions(rawDataUrl);
  const origW = img.naturalWidth || 0;
  const origH = img.naturalHeight || 0;

  if (origW <= 0 || origH <= 0) {
    throw new Error("أبعاد الصورة غير صالحة.");
  }

  // Keep already-small GIFs or already-compact <= 1280px images intact
  const needsResize = origW > MAX_DIMENSION_PX || origH > MAX_DIMENSION_PX;
  if (file.type === "image/gif" && !needsResize && file.size <= TARGET_MAX_BYTES * 2) {
    return {
      dataUrl: rawDataUrl,
      width: origW,
      height: origH,
      originalBytes: file.size,
      finalBytes: file.size,
      wasOptimized: false,
    };
  }

  if (!needsResize && file.size <= 160 * 1024) {
    return {
      dataUrl: rawDataUrl,
      width: origW,
      height: origH,
      originalBytes: file.size,
      finalBytes: file.size,
      wasOptimized: false,
    };
  }

  // Scale proportionally so longest side <= MAX_DIMENSION_PX
  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(origW, origH));
  const targetW = Math.max(1, Math.round(origW * scale));
  const targetH = Math.max(1, Math.round(origH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("المتصفح ما قدرش يعالج أبعاد الصورة.");
  }

  // White backdrop avoids black background artifacts if PNG transparency converts to JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Prefer WebP; fall back to JPEG if browser returns PNG from toDataURL("image/webp")
  const supportsWebp = canvas.toDataURL("image/webp", 0.85).startsWith("data:image/webp");
  const mimeType: "image/webp" | "image/jpeg" = supportsWebp ? "image/webp" : "image/jpeg";

  let bestUrl = canvasEncode(canvas, mimeType, 0.86);
  let bestBytes = estimateDataUrlBytes(bestUrl) ?? file.size;

  const qualities = [0.78, 0.68, 0.56];
  for (const q of qualities) {
    if (bestBytes <= TARGET_MAX_BYTES) break;
    bestUrl = canvasEncode(canvas, mimeType, q);
    bestBytes = estimateDataUrlBytes(bestUrl) ?? bestBytes;
  }

  return {
    dataUrl: bestUrl,
    width: targetW,
    height: targetH,
    originalBytes: file.size,
    finalBytes: bestBytes,
    wasOptimized: true,
  };
}
