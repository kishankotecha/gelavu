export interface BoltPath {
  pts: Array<[number, number]>;
  cum: number[];
  w: number;
}

export interface ActiveBolt {
  paths: BoltPath[];
  maxD: number;
  t0: number;
  grow: number;
  fade: number;
  flicks: number[];
}

export function makeCenterBolt(cx: number, cy: number, size: number, t0: number): ActiveBolt {
  const paths: BoltPath[] = [];
  let maxD = 0;

  const branch = (
    x0: number,
    y0: number,
    ang0: number,
    len: number,
    w: number,
    depth: number,
    dist0: number
  ) => {
    const pts: Array<[number, number]> = [[x0, y0]];
    const cum: number[] = [dist0];
    const steps = 7 + Math.floor(len / 14);
    const step = len / steps;
    let x = x0;
    let y = y0;
    let a = ang0;
    let d = dist0;

    for (let i = 1; i <= steps; i++) {
      a += (Math.random() - 0.5) * 1.1;
      a = a * 0.7 + ang0 * 0.3;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      d += step;
      pts.push([x, y]);
      cum.push(d);
      if (depth < 2 && Math.random() < 0.16) {
        branch(
          x,
          y,
          a + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7),
          len * (0.22 + Math.random() * 0.3) * (1 - i / steps),
          w * 0.55,
          depth + 1,
          d
        );
      }
    }
    if (d > maxD) maxD = d;
    paths.push({ pts, cum, w });
  };

  const arms = 12 + Math.floor(Math.random() * 5);
  const baseA = Math.random() * 6.283;
  for (let i = 0; i < arms; i++) {
    branch(
      cx,
      cy,
      baseA + (i / arms) * 6.283 + (Math.random() - 0.5) * 0.35,
      size * (0.2 + Math.random() * 0.32),
      0.7 + Math.random() * 0.3,
      0,
      0
    );
  }

  return {
    paths,
    maxD,
    t0,
    grow: 2.2,
    fade: 1.8,
    flicks: [0.5 + Math.random() * 1.2, 2.3 + Math.random() * 0.8],
  };
}

export function makeHorizontalBolt(cx: number, cy: number, halfW: number) {
  const paths: BoltPath[] = [];
  let maxD = 0;

  const branch = (
    x0: number,
    y0: number,
    ang0: number,
    len: number,
    w: number,
    depth: number,
    dist0: number
  ) => {
    const pts: Array<[number, number]> = [[x0, y0]];
    const cum: number[] = [dist0];
    const steps = 10 + Math.floor(len / 12);
    const step = len / steps;
    let x = x0;
    let y = y0;
    let a = ang0;
    let d = dist0;

    for (let i = 1; i <= steps; i++) {
      a += (Math.random() - 0.5) * 0.9;
      a = a * 0.45 + ang0 * 0.55;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      y = cy + (y - cy) * 0.85;
      d += step;
      pts.push([x, y]);
      cum.push(d);
      if (depth < 1 && i > 2 && Math.random() < 0.07) {
        branch(
          x,
          y,
          a + (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35),
          len * (0.12 + Math.random() * 0.16),
          w * 0.5,
          depth + 1,
          d
        );
      }
    }
    if (d > maxD) maxD = d;
    paths.push({ pts, cum, w });
  };

  branch(cx, cy, 0, halfW * 0.96, 1, 0, 0);
  branch(cx, cy, Math.PI, halfW * 0.96, 1, 0, 0);
  return { paths, maxD };
}

export function drawBoltPaths(
  ctx: CanvasRenderingContext2D,
  paths: BoltPath[],
  reach: number,
  alpha: number,
  flick: number,
  headAlpha = 1
) {
  for (const p of paths) {
    if (p.cum[0] >= reach) continue;
    ctx.beginPath();
    ctx.moveTo(p.pts[0][0], p.pts[0][1]);
    let head: [number, number] | null = null;
    for (let i = 1; i < p.pts.length; i++) {
      if (p.cum[i] <= reach) {
        ctx.lineTo(p.pts[i][0], p.pts[i][1]);
        continue;
      }
      const t = (reach - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1]);
      head = [
        p.pts[i - 1][0] + (p.pts[i][0] - p.pts[i - 1][0]) * t,
        p.pts[i - 1][1] + (p.pts[i][1] - p.pts[i - 1][1]) * t,
      ];
      ctx.lineTo(head[0], head[1]);
      break;
    }

    ctx.strokeStyle = `rgba(255,190,40,${alpha * p.w * 0.26 * flick})`;
    ctx.lineWidth = p.w * 6;
    ctx.stroke();

    ctx.strokeStyle = `rgba(255,246,210,${alpha * p.w * 0.9 * flick})`;
    ctx.lineWidth = p.w * 1.3;
    ctx.stroke();

    if (head) {
      ctx.fillStyle = `rgba(255,240,190,${0.85 * p.w * headAlpha})`;
      ctx.beginPath();
      ctx.arc(head[0], head[1], 2.2 * p.w, 0, 6.283);
      ctx.fill();
    }
  }
}
