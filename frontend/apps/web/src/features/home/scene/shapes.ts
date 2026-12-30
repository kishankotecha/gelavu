export const rand = () => Math.random();

export const gauss = () => {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v);
};

export const smoothstep = (a: number, b: number, t: number) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export const rotZ = (p: [number, number, number], a: number): [number, number, number] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
};

export const rotX = (p: [number, number, number], a: number): [number, number, number] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]];
};

export const rotY = (p: [number, number, number], a: number): [number, number, number] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
};

/**
 * Volumetric 3D Championship Trophy + Twin Handles + Pedestal + Floating Crown Star.
 * Clean, iconic, and immediately recognizable for sports tournaments on #06070a.
 */
export function buildTrophyCloud(count: number) {
  const pos = new Float32Array(count * 3);
  const lum = new Float32Array(count);

  const push = (idx: number, x: number, y: number, z: number, l: number) => {
    pos[idx * 3] = x;
    pos[idx * 3 + 1] = y;
    pos[idx * 3 + 2] = z;
    lum[idx] = l;
  };

  let cursor = 0;
  const take = (frac: number) => Math.min(count - cursor, Math.round(count * frac));

  const bowlN = take(0.44);
  for (let i = 0; i < bowlN; i++) {
    const t = Math.pow(rand(), 0.72);
    const y = -0.15 + t * 1.48;
    const rBase = 0.22 + 0.92 * Math.pow(t, 0.62) + 0.1 * Math.sin(t * Math.PI);
    const shell = rand() < 0.85 ? 1 : 0.88 + 0.12 * rand();
    const a = rand() * 6.2832;
    const r = rBase * shell;
    const rimGlow = t > 0.93 ? 1.25 : 0.65 + 0.35 * t;
    push(cursor++, Math.cos(a) * r, y + gauss() * 0.012, Math.sin(a) * r, rimGlow);
  }

  const handleN = take(0.16);
  for (let i = 0; i < handleN; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const t = rand();
    const theta = (t - 0.15) * Math.PI * 1.08;
    const cx = 1.02;
    const cy = 0.74;
    const rx = 0.44;
    const ry = 0.46;
    const tubeA = rand() * 6.2832;
    const tubeR = 0.065 * Math.sqrt(rand());
    const x = side * (cx + Math.cos(theta) * rx + Math.cos(tubeA) * tubeR);
    const y = cy + Math.sin(theta) * ry + Math.sin(tubeA) * tubeR;
    const z = Math.sin(tubeA) * tubeR * 1.3 + gauss() * 0.01;
    push(cursor++, x, y, z, 0.85 + 0.25 * Math.sin(t * Math.PI));
  }

  const stemN = take(0.12);
  for (let i = 0; i < stemN; i++) {
    const t = rand();
    const y = -0.92 + t * 0.78;
    const collar = Math.exp(-Math.pow((t - 0.52) / 0.08, 2)) * 0.16;
    const flare = (1 - t) * 0.18 + t * 0.12;
    const r = 0.14 + flare + collar;
    const a = rand() * 6.2832;
    push(cursor++, Math.cos(a) * r, y, Math.sin(a) * r, collar > 0.05 ? 1.15 : 0.78);
  }

  const baseN = take(0.16);
  for (let i = 0; i < baseN; i++) {
    const tier = rand();
    const y = tier < 0.45 ? -1.42 + rand() * 0.26 : -1.16 + rand() * 0.24;
    const maxR = tier < 0.45 ? 0.76 : 0.54;
    const r = rand() < 0.72 ? maxR : maxR * Math.sqrt(rand());
    const a = rand() * 6.2832;
    push(cursor++, Math.cos(a) * r, y, Math.sin(a) * r, 0.72 + (tier > 0.45 ? 0.2 : 0));
  }

  const starN = count - cursor;
  for (let i = 0; i < starN; i++) {
    if (i < starN * 0.72) {
      const k = Math.floor(rand() * 5);
      const a0 = (k / 5) * 6.2832 - Math.PI / 2;
      const a1 = ((k + 0.5) / 5) * 6.2832 - Math.PI / 2;
      const a2 = ((k + 1) / 5) * 6.2832 - Math.PI / 2;
      const u = rand();
      const outer = 0.34;
      const inner = 0.14;
      const seg = rand() < 0.5;
      const pa = seg ? a0 : a2;
      const x = Math.cos(pa) * outer * (1 - u) + Math.cos(a1) * inner * u;
      const y = 1.72 + Math.sin(pa) * outer * (1 - u) + Math.sin(a1) * inner * u;
      push(cursor++, x + gauss() * 0.012, y + gauss() * 0.012, gauss() * 0.05, 1.35);
    } else {
      const a = rand() * 6.2832;
      const r = 1.15 + rand() * 0.55;
      push(cursor++, Math.cos(a) * r, 0.4 + (rand() - 0.5) * 1.8, Math.sin(a) * r, 0.9);
    }
  }

  return { pos, lum };
}

function sampleCanvasShape(
  draw: (ctx: CanvasRenderingContext2D, size: number) => boolean | void,
  count: number,
  scale = 4.4,
  size = 400
): Float32Array | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  if (draw(ctx, size) === false) return null;

  const data = ctx.getImageData(0, 0, size, size).data;
  const pts: number[] = [];
  let minX = size;
  let maxX = 0;
  let minY = size;
  let maxY = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 110) {
        pts.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const n = pts.length / 2;
  if (n < 50) return null;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const out = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const k = Math.floor(rand() * n) * 2;
    out[i * 3] = ((pts[k] + rand() - cx) / size) * scale;
    out[i * 3 + 1] = -((pts[k + 1] + rand() - cy) / size) * scale;
    out[i * 3 + 2] = gauss() * 0.05;
  }

  return out;
}

export async function ensureIconFonts() {
  if (!document.querySelector("link[data-nh-icons]")) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.setAttribute("data-nh-icons", "");
    link.href =
      "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@48,300,0,0&display=block";
    document.head.appendChild(link);
  }

  const waitFont = async (font: string, text: string) => {
    for (let i = 0; i < 30; i++) {
      try {
        if ((await document.fonts.load(font, text)).length) return true;
      } catch {
        // ignore
      }
      await new Promise((r) => setTimeout(r, 120));
    }
    return false;
  };

  await Promise.all([
    waitFont('300px "Material Symbols Rounded"', "handshake"),
    waitFont('700 200px "Google Sans Flex"', "₹AI"),
  ]);
}

export function buildIconShapes(count: number) {
  const court = sampleCanvasShape(
    (ctx, s) => {
      const m = s * 0.14;
      const w = s - m * 2;
      const h = s * 0.58;
      const y0 = (s - h) / 2;
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = s * 0.03;
      ctx.strokeRect(m, y0, w, h);
      ctx.lineWidth = s * 0.016;
      ctx.strokeRect(m, y0 + h * 0.12, w, h * 0.76);
      ctx.lineWidth = s * 0.034;
      ctx.beginPath();
      ctx.moveTo(s / 2, y0 - s * 0.04);
      ctx.lineTo(s / 2, y0 + h + s * 0.04);
      ctx.stroke();
      ctx.lineWidth = s * 0.016;
      ctx.beginPath();
      ctx.moveTo(m + w * 0.32, y0);
      ctx.lineTo(m + w * 0.32, y0 + h);
      ctx.moveTo(m + w * 0.68, y0);
      ctx.lineTo(m + w * 0.68, y0 + h);
      ctx.moveTo(m, s / 2);
      ctx.lineTo(m + w * 0.32, s / 2);
      ctx.moveTo(m + w * 0.68, s / 2);
      ctx.lineTo(m + w, s / 2);
      ctx.stroke();
    },
    count,
    4.5
  );

  const bracket = sampleCanvasShape(
    (ctx, s) => {
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = s * 0.026;

      const x0 = s * 0.12;
      const x1 = s * 0.38;
      const x2 = s * 0.62;
      const x3 = s * 0.82;

      const pairs: Array<[number, number]> = [
        [0.18, 0.34],
        [0.66, 0.82],
      ];
      const r2y: number[] = [];
      for (const [a, b] of pairs) {
        const ya = s * a;
        const yb = s * b;
        const ym = (ya + yb) / 2;
        r2y.push(ym);
        ctx.beginPath();
        ctx.moveTo(x0, ya);
        ctx.lineTo(x1, ya);
        ctx.lineTo(x1, yb);
        ctx.lineTo(x0, yb);
        ctx.moveTo(x1, ym);
        ctx.lineTo(x2, ym);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x2, r2y[0]);
      ctx.lineTo(x2, r2y[1]);
      ctx.moveTo(x2, s * 0.5);
      ctx.lineTo(x3, s * 0.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x3 + s * 0.04, s * 0.5, s * 0.065, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x1, r2y[0], s * 0.032, 0, 6.283);
      ctx.arc(x1, r2y[1], s * 0.032, 0, 6.283);
      ctx.fill();
    },
    count,
    4.5
  );

  const chip = sampleCanvasShape(
    (ctx, s) => {
      const c = s / 2;
      const o = s * 0.26;
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const box = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else ctx.rect(x, y, w, h);
        ctx.stroke();
      };

      ctx.lineWidth = s * 0.024;
      box(c - o, c - o, 2 * o, 2 * o, s * 0.04);
      ctx.lineWidth = s * 0.012;
      box(c - o * 0.58, c - o * 0.58, o * 1.16, o * 1.16, s * 0.02);

      ctx.font = `700 ${s * 0.15}px "Google Sans Flex", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("AI", c, c + s * 0.008);

      const pins = 7;
      const step = (2 * o) / pins;
      for (let side = 0; side < 4; side++) {
        for (let d = 0; d < pins; d++) {
          const m = -o + step * (d + 0.5);
          const g = o + s * 0.02;
          const S = o + s * 0.075;
          const p = o + s * (0.11 + (((d * 37 + side * 11) % 5) * 0.022));
          const rot = (px: number, py: number): [number, number] => {
            const pts: Array<[number, number]> = [
              [px, py],
              [-py, px],
              [-px, -py],
              [py, -px],
            ];
            return [c + pts[side][0], c + pts[side][1]];
          };
          ctx.lineWidth = s * 0.016;
          const a = rot(m, g);
          const b = rot(m, S);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();

          if (d % 2 === 0) {
            ctx.lineWidth = s * 0.007;
            const e = rot(m, p);
            ctx.beginPath();
            ctx.moveTo(b[0], b[1]);
            ctx.lineTo(e[0], e[1]);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(e[0], e[1], s * 0.013, 0, 6.283);
            ctx.fill();
          }
        }
      }
    },
    count,
    4.6
  );

  const coin = sampleCanvasShape(
    (ctx, s) => {
      const c = s / 2;
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.arc(c, c, s * 0.4, 0, 6.283);
      ctx.stroke();

      ctx.lineWidth = s * 0.008;
      ctx.beginPath();
      ctx.arc(c, c, s * 0.34, 0, 6.283);
      ctx.stroke();

      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * 6.283;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * s * 0.43, c + Math.sin(a) * s * 0.43);
        ctx.lineTo(c + Math.cos(a) * s * 0.465, c + Math.sin(a) * s * 0.465);
        ctx.stroke();
      }

      ctx.font = `700 ${s * 0.46}px "Google Sans Flex", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("₹", c, c + s * 0.02);
    },
    count,
    4.6
  );

  return { court, bracket, chip, coin };
}

const gaussianPeak = (x: number, mu: number, sigma: number) =>
  Math.exp(-((x - mu) * (x - mu)) / (2 * sigma * sigma));

function ecgWave(x: number) {
  const e = ((((x + 20) % 4.6) + 4.6) % 4.6) / 4.6;
  return (
    0.14 * gaussianPeak(e, 0.2, 0.03) -
    0.22 * gaussianPeak(e, 0.455, 0.012) +
    1.45 * gaussianPeak(e, 0.5, 0.013) -
    0.42 * gaussianPeak(e, 0.545, 0.012) +
    0.28 * gaussianPeak(e, 0.76, 0.05)
  );
}

/** Soaring Eagle / Hawk particle cloud with articulated wings, primary feathers, tail fan, and golden eyes. */
export function buildEagleCloud(count: number) {
  const pos: number[] = [];
  const lum: number[] = [];
  const wing: number[] = [];
  const eye: number[] = [];

  const push = (x: number, y: number, z: number, l: number, w: number, isEye: boolean) => {
    pos.push(x, y, z);
    lum.push(l);
    wing.push(w);
    eye.push(isEye ? 1 : 0);
  };

  const sign = () => (rand() < 0.5 ? -1 : 1);
  const frac = (k: number) => Math.round(count * k);
  const dihedral = (x: number) => 0.075 * Math.max(0, x - 0.2);
  const leadEdge = (x: number) => 0.46 + 0.2 * smoothstep(0.2, 1.75, x);
  const trailEdge = (x: number) =>
    -0.86 -
    0.06 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 0.2) / 1.75))) -
    0.05 * Math.sqrt(Math.max(0, Math.sin(Math.PI * ((((x - 0.2) / 0.15) % 1 + 1) % 1))));

  // Eyes (golden accent points)
  for (let i = 0; i < 48; i++) {
    const side = i % 2 ? 1 : -1;
    push(side * 0.1 + gauss() * 0.01, 0.1 + gauss() * 0.01, 1 + gauss() * 0.01, 1.35, 0, true);
  }

  // Head
  for (let i = 0, n = frac(0.06); i < n; i++) {
    let x = gauss();
    let y = gauss();
    let z = gauss();
    const len = Math.hypot(x, y, z) || 1;
    x /= len;
    y /= len;
    z /= len;
    const shell = rand() < 0.85 ? 1 : Math.cbrt(rand());
    push(x * 0.155 * shell, 0.05 + y * 0.16 * shell, 0.9 + z * 0.24 * shell, 0.5 + 0.28 * Math.max(0, y), 0, false);
  }

  // Brow ridges
  for (let i = 0, n = frac(0.008); i < n; i++) {
    const side = sign();
    const t = rand();
    push(side * (0.06 + 0.07 * t) + gauss() * 0.007, 0.17 - 0.04 * t + gauss() * 0.007, 1.1 - 0.22 * t, 1, 0, false);
  }

  // Hooked beak
  for (let i = 0, n = frac(0.018); i < n; i++) {
    const t = Math.pow(rand(), 0.8);
    const a = rand() * 6.283;
    const r = 0.08 * Math.pow(1 - t, 0.8) + 0.007;
    push(Math.cos(a) * r * 0.65, 0.04 - 0.22 * Math.pow(t, 1.8) + Math.sin(a) * r, 1.08 + 0.32 * t - 0.1 * t * t * t, 1, 0, false);
  }

  // Torso
  const torsoProfile = (t: number) =>
    t < 0.55 ? 0.36 + 0.64 * Math.sin((Math.PI / 2) * (t / 0.55)) : 0.62 + 0.38 * Math.cos((Math.PI / 2) * ((t - 0.55) / 0.45));
  for (let i = 0, n = frac(0.16); i < n; i++) {
    let t: number;
    do t = rand();
    while (rand() > torsoProfile(t));
    const rad = 0.33 * torsoProfile(t);
    const a = rand() * 6.283;
    const shell = rand() < 0.82 ? 1 : Math.sqrt(rand());
    push(
      Math.cos(a) * rad * 1.05 * shell,
      -0.04 * Math.sin(Math.PI * t) + Math.sin(a) * rad * 0.88 * shell,
      -0.95 + t * 1.67,
      0.42 + 0.22 * Math.max(0, Math.sin(a)) + (shell === 1 ? 0.08 : 0),
      0,
      false
    );
  }

  // Tail feathers (12 fanned rectrices)
  for (let i = 0, n = frac(0.055); i < n; i++) {
    const fIdx = Math.floor(rand() * 12);
    const ang = -0.42 + (0.84 * fIdx) / 11;
    const len = 1.05 - (0.06 * Math.abs(fIdx - 5.5)) / 5.5;
    const t = rand();
    const w = 0.12 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.8) / 0.2, 2)));
    const lat = (rand() * 2 - 1) * w;
    const sa = Math.sin(ang);
    const ca = Math.cos(ang);
    const band = t > 0.72 && t < 0.82 ? -0.16 : t > 0.9 ? 0.14 : 0;
    push(t * len * sa + lat * ca, -0.02 - 0.04 * t + gauss() * 0.006, -0.88 - t * len * ca + lat * sa, 0.38 + (Math.abs(lat) < 0.012 ? 0.4 : 0) + band, 0, false);
  }

  // Wing leading bones
  const bonePts: Array<[number, number]> = [
    [0.2, 0.46],
    [1.72, 0.66],
    [2.5, 0.36],
  ];
  for (let i = 0, n = frac(0.05); i < n; i++) {
    const side = sign();
    const u = rand();
    const pA = u < 0.7 ? bonePts[0] : bonePts[1];
    const pB = u < 0.7 ? bonePts[1] : bonePts[2];
    const t = u < 0.7 ? u / 0.7 : (u - 0.7) / 0.3;
    const x = pA[0] + (pB[0] - pA[0]) * t;
    const z = pA[1] + (pB[1] - pA[1]) * t;
    const a = rand() * 6.283;
    const r = 0.035 * Math.sqrt(rand());
    push(side * x, dihedral(x) + 0.03 + Math.sin(a) * r, z + Math.cos(a) * r, 0.9, 1, false);
  }

  // Alula / outer wrist coverts
  const wA: [number, number] = [1.72, 0.66];
  const wB: [number, number] = [2.5, 0.36];
  const wC: [number, number] = [2.45, 0.12];
  const wD: [number, number] = [1.7, 0.28];
  for (let i = 0, n = frac(0.03); i < n; i++) {
    const side = sign();
    const u = rand();
    const v = rand();
    const x1 = wA[0] + (wB[0] - wA[0]) * u;
    const z1 = wA[1] + (wB[1] - wA[1]) * u;
    const x2 = wD[0] + (wC[0] - wD[0]) * u;
    const z2 = wD[1] + (wC[1] - wD[1]) * u;
    const x = x1 + (x2 - x1) * v;
    const z = z1 + (z2 - z1) * v;
    push(side * x, dihedral(x) + 0.05 * (1 - v) + gauss() * 0.008, z, 0.44 + 0.2 * (1 - v), 1, false);
  }

  // 7 Slotted primary wingtip feathers
  const tips: Array<[number, number]> = [
    [2.12, -0.88],
    [2.55, -0.88],
    [2.92, -0.84],
    [3.28, -0.72],
    [3.64, -0.46],
    [3.9, -0.12],
    [3.92, 0.22],
  ];
  const tipWidths = [0.3, 0.28, 0.25, 0.16, 0.14, 0.125, 0.11];
  const primaries = tips.map(([tx, tz], idx) => {
    const f = idx / 6;
    const bx = 1.7 + 0.75 * f;
    const bz = 0.4 - 0.22 * f;
    const vx = tx - bx;
    const vz = tz - bz;
    const L = Math.hypot(vx, vz);
    return { bx, bz, dx: vx / L, dz: vz / L, L, W: tipWidths[idx], em: idx >= 3, k: idx, ar: L * tipWidths[idx] };
  });
  const totalArea = primaries.reduce((acc, p) => acc + p.ar, 0);
  for (let i = 0, n = frac(0.33); i < n; i++) {
    let pick = rand() * totalArea;
    let p = primaries[0];
    for (const cand of primaries) {
      pick -= cand.ar;
      if (pick <= 0) {
        p = cand;
        break;
      }
    }
    let t: number;
    let w: number;
    do {
      t = rand();
      w = p.W * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.35) / 0.65, 2))) * (p.em ? 1 - 0.4 * smoothstep(0.3, 0.6, t) : 1);
    } while (rand() > w / p.W);
    const lat = rand() < 0.3 ? (rand() < 0.5 ? -1 : 1) * w * (0.88 + 0.12 * rand()) : (rand() * 2 - 1) * w;
    const side = sign();
    const x = p.bx + p.dx * p.L * t - p.dz * lat;
    const z = p.bz + p.dz * p.L * t + p.dx * lat;
    const edge = Math.abs(lat) / (w || 1);
    const l = Math.abs(lat) < 0.012 ? 0.9 : edge > 0.85 ? 0.62 : 0.36 + 0.1 * t;
    push(side * x, dihedral(x) + 0.11 * t * t * smoothstep(2.7, 3.8, x) - 0.006 * p.k + gauss() * 0.006, z, l, 1, false);
  }

  // Trailing edge highlight
  for (let i = 0, n = frac(0.035); i < n; i++) {
    const side = sign();
    const x = 0.2 + rand() * 1.9;
    push(side * x, dihedral(x) + gauss() * 0.008, trailEdge(Math.min(x, 1.95)) + 0.015 + gauss() * 0.012, 0.75, 1, false);
  }

  // Inner wing secondary feathers
  for (let i = 0, n = count - lum.length; i < n; i++) {
    const side = sign();
    const x = 0.18 + rand() * 1.72;
    const chord = rand();
    const zLead = leadEdge(x);
    const zTrail = trailEdge(x);
    const z = zTrail + (zLead - zTrail) * chord;
    const stripe = (((x - 0.2) / 0.15) % 1 + 1) % 1;
    const rib = Math.exp(-Math.pow((stripe - 0.5) / 0.07, 2)) * (chord < 0.5 ? 1 - chord / 0.5 : 0);
    const y = dihedral(x) + 0.075 * Math.sin(Math.PI * Math.pow(chord, 0.7)) * (1 - (0.35 * (x - 0.2)) / 1.7) + gauss() * 0.008;
    push(side * x, y, z, 0.34 + 0.4 * Math.pow(chord, 4) + 0.28 * rib + 0.26 * Math.exp(-Math.pow((chord - 0.52) / 0.03, 2)), 1, false);
  }

  return { pos, lum, wing, eye };
}

export function pairHawkToHero(
  count: number,
  hawk: ReturnType<typeof buildEagleCloud>,
  heroProj: Float32Array,
  hawkProj: Float32Array,
  isAccent: (i: number) => boolean
) {
  const pos = new Float32Array(count * 3);
  const attr = new Float32Array(count * 2);

  const assign = (dst: number, src: number) => {
    pos[dst * 3] = hawk.pos[src * 3];
    pos[dst * 3 + 1] = hawk.pos[src * 3 + 1];
    pos[dst * 3 + 2] = hawk.pos[src * 3 + 2];
    attr[dst * 2] = hawk.lum[src];
    attr[dst * 2 + 1] = hawk.wing[src];
  };

  const used = new Uint8Array(count);
  const eyeIdx: number[] = [];
  const restIdx: number[] = [];
  for (let i = 0; i < count; i++) {
    if (hawk.eye[i]) eyeIdx.push(i);
    else restIdx.push(i);
  }

  let eCursor = 0;
  for (let i = 0; i < count && eCursor < eyeIdx.length; i++) {
    if (isAccent(i)) {
      assign(i, eyeIdx[eCursor++]);
      used[i] = 1;
    }
  }
  while (eCursor < eyeIdx.length) restIdx.push(eyeIdx[eCursor++]);

  const dstIdx: number[] = [];
  for (let i = 0; i < count; i++) {
    if (!used[i]) dstIdx.push(i);
  }

  const sort2D = (indices: number[], coords: Float32Array) => {
    indices.sort((a, b) => coords[a * 2] - coords[b * 2]);
    const bucket = Math.ceil(indices.length / 56);
    const out: number[] = [];
    for (let i = 0; i < indices.length; i += bucket) {
      out.push(...indices.slice(i, i + bucket).sort((a, b) => coords[b * 2 + 1] - coords[a * 2 + 1]));
    }
    return out;
  };

  const sortedDst = sort2D(dstIdx, heroProj);
  const sortedSrc = sort2D(restIdx.slice(0, dstIdx.length), hawkProj);

  for (let i = 0; i < sortedDst.length; i++) {
    assign(sortedDst[i], sortedSrc[i]);
  }

  return { pos, attr };
}

export function buildStages(count: number, heroCloud: { pos: Float32Array; lum: Float32Array }) {
  const make = (fn: (i: number) => [number, number, number]) => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const p = fn(i);
      arr[i * 3] = p[0];
      arr[i * 3 + 1] = p[1];
      arr[i * 3 + 2] = p[2];
    }
    return arr;
  };

  const stages: Float32Array[] = [];
  stages.push(heroCloud.pos);
  stages.push(
    make((i) => {
      const lane = i % 13;
      const x = rand() * 16 - 8;
      const y = (lane / 12 - 0.5) * 3.4 + Math.sin(x * 0.55 + lane) * 0.16;
      return [x, y + gauss() * 0.012, ((lane % 3) - 1) * 0.7 + gauss() * 0.02];
    })
  );
  stages.push(
    make((i) => {
      if (i % 10 < 7) {
        const x = rand() * 14 - 7;
        return [x, ecgWave(x) * 1.25 - 0.2 + gauss() * 0.018, gauss() * 0.05];
      }
      const gx = Math.round((rand() * 14 - 7) / 0.5) * 0.5;
      const gy = Math.round((rand() * 5 - 2.5) / 0.5) * 0.5;
      return [gx + gauss() * 0.01, gy + gauss() * 0.01, -1.2];
    })
  );
  stages.push(heroCloud.pos, heroCloud.pos, heroCloud.pos);
  stages.push(make(() => [rand() * 15 - 7.5, rand() * 9 - 4.5, rand() * 6 - 4]));
  stages.push(
    make((i) => {
      const a = rand() * 6.283;
      const r = i % 6 === 0 ? 3.55 + gauss() * 0.02 : 3.05 + gauss() * 0.09;
      return [Math.cos(a) * r, gauss() * 0.06, Math.sin(a) * r];
    })
  );
  stages.push(
    make(() => {
      const row = Math.floor(rand() * 46);
      return [rand() * 26 - 13, 0, -24 + row * (28 / 46)];
    })
  );
  stages.push(heroCloud.pos);
  return stages;
}
