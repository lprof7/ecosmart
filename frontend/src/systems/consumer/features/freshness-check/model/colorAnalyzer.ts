export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

export type AnalyzedStatus = "green" | "yellow" | "red" | "inconclusive";

export interface ColorAnalysisResult {
  status: AnalyzedStatus;
  confidence: number;
  source: "auto";
  distances: {
    green: number;
    yellow: number;
    red: number;
  };
}

export const COLOR_ANALYZER_CONFIG = {
  maxDeltaE: 38,
  minConfidence: 0.6,
  maxCanvasWidth: 640,
  // Normalized sampling coordinates relative to the circular guide (0..1)
  regions: {
    indicator: { cx: 0.5, cy: 0.5, radius: 0.08 },
    refGreen: { cx: 0.5, cy: 0.22, radius: 0.045 },
    refYellow: { cx: 0.75, cy: 0.64, radius: 0.045 },
    refRed: { cx: 0.25, cy: 0.64, radius: 0.045 }
  }
} as const;

export function rgbToLab({ r, g, b }: RgbColor): LabColor {
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });

  const x = (srgb[0]! * 0.4124564 + srgb[1]! * 0.3575761 + srgb[2]! * 0.1804375) / 0.95047;
  const y = (srgb[0]! * 0.2126729 + srgb[1]! * 0.7151522 + srgb[2]! * 0.072175) / 1.0;
  const z = (srgb[0]! * 0.0193339 + srgb[1]! * 0.119192 + srgb[2]! * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}

/**
 * CIEDE2000 perceptual color difference (Delta E 2000).
 */
export function deltaE2000(lab1: LabColor, lab2: LabColor): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const deg = (r: number) => (r * 180) / Math.PI;

  const C1 = Math.hypot(lab1.a, lab1.b);
  const C2 = Math.hypot(lab2.a, lab2.b);
  const Cbar = (C1 + C2) / 2;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1p = (1 + G) * lab1.a;
  const a2p = (1 + G) * lab2.a;
  const C1p = Math.hypot(a1p, lab1.b);
  const C2p = Math.hypot(a2p, lab2.b);

  const hAngle = (b: number, ap: number) => {
    if (b === 0 && ap === 0) return 0;
    const angle = deg(Math.atan2(b, ap));
    return angle >= 0 ? angle : angle + 360;
  };
  const h1p = hAngle(lab1.b, a1p);
  const h2p = hAngle(lab2.b, a2p);

  const dLp = lab2.L - lab1.L;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) dhp = diff;
    else if (diff > 180) dhp = diff - 360;
    else dhp = diff + 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));

  const Lbarp = (lab1.L + lab2.L) / 2;
  const Cbarp = (C1p + C2p) / 2;

  let hbarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2;
    else hbarp = (h1p + h2p - 360) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos(rad(hbarp - 30)) +
    0.24 * Math.cos(rad(2 * hbarp)) +
    0.32 * Math.cos(rad(3 * hbarp + 6)) -
    0.2 * Math.cos(rad(4 * hbarp - 63));

  const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
  const Cbarp7 = Math.pow(Cbarp, 7);
  const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + Math.pow(25, 7)));

  const LbarpMinus50Sq = Math.pow(Lbarp - 50, 2);
  const SL = 1 + (0.015 * LbarpMinus50Sq) / Math.sqrt(20 + LbarpMinus50Sq);
  const SC = 1 + 0.045 * Cbarp;
  const SH = 1 + 0.015 * Cbarp * T;
  const RT = -Math.sin(rad(2 * dTheta)) * RC;

  return Math.sqrt(
    Math.pow(dLp / SL, 2) +
      Math.pow(dCp / SC, 2) +
      Math.pow(dHp / SH, 2) +
      RT * (dCp / SC) * (dHp / SH)
  );
}

export function classifyIndicatorAgainstReferences(
  indicator: RgbColor,
  references: { green: RgbColor; yellow: RgbColor; red: RgbColor }
): ColorAnalysisResult {
  const indLab = rgbToLab(indicator);
  const distances = {
    green: deltaE2000(indLab, rgbToLab(references.green)),
    yellow: deltaE2000(indLab, rgbToLab(references.yellow)),
    red: deltaE2000(indLab, rgbToLab(references.red))
  };

  const sorted = (Object.entries(distances) as ["green" | "yellow" | "red", number][]).sort(
    (a, b) => a[1] - b[1]
  );
  const [winner, dMin] = sorted[0]!;
  const [, dSecond] = sorted[1]!;

  const confidence = dMin + dSecond === 0 ? 0 : 1 - dMin / (dMin + dSecond);

  if (dMin > COLOR_ANALYZER_CONFIG.maxDeltaE || confidence < COLOR_ANALYZER_CONFIG.minConfidence) {
    return {
      status: "inconclusive",
      confidence: Number(confidence.toFixed(3)),
      source: "auto",
      distances
    };
  }

  return {
    status: winner,
    confidence: Number(confidence.toFixed(3)),
    source: "auto",
    distances
  };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

export function sampleCircularRegionMedian(
  imageData: ImageData,
  cxNorm: number,
  cyNorm: number,
  radiusNorm: number
): RgbColor {
  const { width, height, data } = imageData;
  const cx = Math.round(cxNorm * width);
  const cy = Math.round(cyNorm * height);
  const rPx = Math.max(2, Math.round(radiusNorm * Math.min(width, height)));
  const rSq = rPx * rPx;

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  for (let y = Math.max(0, cy - rPx); y <= Math.min(height - 1, cy + rPx); y++) {
    for (let x = Math.max(0, cx - rPx); x <= Math.min(width - 1, cx + rPx); x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rSq) {
        const idx = (y * width + x) * 4;
        rs.push(data[idx]!);
        gs.push(data[idx + 1]!);
        bs.push(data[idx + 2]!);
      }
    }
  }

  return {
    r: Math.round(median(rs)),
    g: Math.round(median(gs)),
    b: Math.round(median(bs))
  };
}

export function analyzeVideoFrame(video: HTMLVideoElement): ColorAnalysisResult {
  const scale = Math.min(1, COLOR_ANALYZER_CONFIG.maxCanvasWidth / (video.videoWidth || 640));
  const width = Math.max(160, Math.round((video.videoWidth || 640) * scale));
  const height = Math.max(160, Math.round((video.videoHeight || 480) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { status: "inconclusive", confidence: 0, source: "auto", distances: { green: 99, yellow: 99, red: 99 } };
  }
  ctx.drawImage(video, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  const { indicator, refGreen, refYellow, refRed } = COLOR_ANALYZER_CONFIG.regions;
  const indColor = sampleCircularRegionMedian(imageData, indicator.cx, indicator.cy, indicator.radius);
  const greenColor = sampleCircularRegionMedian(imageData, refGreen.cx, refGreen.cy, refGreen.radius);
  const yellowColor = sampleCircularRegionMedian(imageData, refYellow.cx, refYellow.cy, refYellow.radius);
  const redColor = sampleCircularRegionMedian(imageData, refRed.cx, refRed.cy, refRed.radius);

  return classifyIndicatorAgainstReferences(indColor, {
    green: greenColor,
    yellow: yellowColor,
    red: redColor
  });
}
