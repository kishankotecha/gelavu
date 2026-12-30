import * as THREE from "three";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./scene/shaders";
import {
  buildEagleCloud,
  buildIconShapes,
  buildStages,
  buildTrophyCloud,
  ensureIconFonts,
  pairHawkToHero,
  rand,
  rotX,
  rotY,
  rotZ,
  smoothstep,
} from "./scene/shapes";

export interface SceneOptions {
  logo?: string;
  density?: number;
  getStage?: () => number;
  getTurb?: () => number;
  getOpacity?: () => number;
  accentColor?: string;
}

export interface SceneHandle {
  destroy: () => void;
}

export async function initGelavuScene(
  canvas: HTMLCanvasElement,
  opts: SceneOptions = {}
): Promise<SceneHandle> {
  let destroyed = false;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: "high-performance",
  });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const density = opts.density || 1;
  const count = Math.round((window.innerWidth < 700 ? 6500 : 12000) * density);
  const heroCloud = buildTrophyCloud(count);

  const stages = buildStages(count, heroCloud);
  const iconsNow = buildIconShapes(count);
  if (iconsNow.court) stages[1] = iconsNow.court;
  if (iconsNow.bracket) stages[3] = iconsNow.bracket;
  if (iconsNow.chip) stages[4] = iconsNow.chip;
  if (iconsNow.coin) stages[5] = iconsNow.coin;

  const HAWK_IDX = 10;
  // Maps 1:1 to Hero (0->2), Trusted (3), 4 Pillars (4..7), Thesis (8), Triad (9), Always On (10), Testimonial (11), Closing (12)
  const stageSeq = [0, HAWK_IDX, 6, 8, 1, 4, 3, 5, 6, 8, 8, 7, 9];
  // Indexed by shape idx (0..10): 1=Court, 3=Bracket, 4=AI Chip, 5=Rupee Coin all share -0.34 left placement
  const stageOffX = [0.48, -0.34, 0, -0.34, -0.34, -0.34, 0, 0, 0, 0, 0];
  const stageScale = [1.06, 0.74, 0.85, 0.74, 0.74, 0.74, 1, 1.12, 1, 0.95, 1];
  const stageOffY = [0.06, 0.04, 0, 0.04, 0.04, 0.04, 0, 0, 0, 0, 0];

  const geom = new THREE.BufferGeometry();
  const aRand = new Float32Array(count);
  const aSize = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    aRand[i] = rand();
    aSize[i] = Math.pow(rand(), 3) * 1.4;
  }
  const isAccent = (i: number) => (aRand[i] * 13.7) % 1 >= 0.9;

  let viewW = 5;
  let viewH = 3;
  let isPortrait = false;

  const updateViewport = () => {
    const aspect = window.innerWidth / window.innerHeight;
    viewH = Math.tan(THREE.MathUtils.degToRad(17.5)) * 10;
    viewW = viewH * aspect;
    isPortrait = aspect < 1.05;
    return aspect;
  };
  updateViewport();

  const flightCurves = () => {
    const sc = isPortrait ? Math.min(1, (viewW / viewH) * 1.25) : 1;
    const P: Array<[number, number, number]> = isPortrait
      ? [
          [0, 0.3 * viewH, 0],
          [-0.15 * viewW, 0.5 * viewH, 1],
          [-0.7 * viewW, 0.05 * viewH, 1.2],
          [-1.5 * viewW, -0.15 * viewH, 0.2],
        ]
      : [
          [0.22 * viewW, 0.14 * viewH, 0],
          [-0.08 * viewW, 0.22 * viewH, 1.2],
          [-0.5 * viewW, -0.02 * viewH, 1.4],
          [-1.1 * viewW, -0.2 * viewH, 0.2],
        ];
    const R: Array<[number, number, number]> = [
      [-0.6, -0.8, 0.15],
      [-0.3, -1, 0.45],
      [0.5, -1.2, 0.5],
      [0.9, -1.3, 0.2],
    ];
    const S: [number, number, number, number] = [1.05 * sc, 1.1 * sc, 1 * sc, 0.9 * sc];
    return { P, R, S };
  };

  {
    const hawk = buildEagleCloud(count);
    const curves = flightCurves();
    const project = (pt: [number, number, number]): [number, number] => {
      const f = 10 / (10 - pt[2]);
      return [pt[0] * f, pt[1] * f];
    };
    const heroProj = new Float32Array(count * 2);
    const hawkProj = new Float32Array(count * 2);
    const ox = isPortrait ? 0 : stageOffX[0] * viewW;
    const oy = stageOffY[0] * viewH * (isPortrait ? 1.4 : 1);

    for (let i = 0; i < count; i++) {
      const lp = project([
        heroCloud.pos[i * 3] * stageScale[0] + ox,
        heroCloud.pos[i * 3 + 1] * stageScale[0] + oy,
        heroCloud.pos[i * 3 + 2] * stageScale[0],
      ]);
      heroProj[i * 2] = lp[0];
      heroProj[i * 2 + 1] = lp[1];

      let hp: [number, number, number] = [hawk.pos[i * 3], hawk.pos[i * 3 + 1], hawk.pos[i * 3 + 2]];
      hp = rotY(rotX(rotZ(hp, curves.R[0][2]), curves.R[0][0]), curves.R[0][1]);
      const hProj = project([
        hp[0] * curves.S[0] + curves.P[0][0],
        hp[1] * curves.S[0] + curves.P[0][1],
        hp[2] * curves.S[0] + curves.P[0][2],
      ]);
      hawkProj[i * 2] = hProj[0];
      hawkProj[i * 2 + 1] = hProj[1];
    }

    const paired = pairHawkToHero(count, hawk, heroProj, hawkProj, isAccent);
    stages[HAWK_IDX] = paired.pos;
    geom.setAttribute("aHawk", new THREE.BufferAttribute(paired.attr, 2));
  }

  const fromArr = new Float32Array(stages[0]);
  const toArr = new Float32Array(stages[HAWK_IDX]);
  geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geom.setAttribute("aFrom", new THREE.BufferAttribute(fromArr, 3));
  geom.setAttribute("aTo", new THREE.BufferAttribute(toArr, 3));
  geom.setAttribute("aRand", new THREE.BufferAttribute(aRand, 1));
  geom.setAttribute("aLum", new THREE.BufferAttribute(heroCloud.lum, 1));
  geom.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const uniforms: Record<string, { value: unknown }> = {
    uTime: { value: 0 },
    uMix: { value: 0 },
    uFromIdx: { value: 0 },
    uToIdx: { value: HAWK_IDX },
    uSize: { value: 2.9 },
    uDpr: { value: dpr },
    uTurb: { value: 1.1 },
    uOpacity: { value: 0 },
    uOffA: { value: new THREE.Vector3() },
    uOffB: { value: new THREE.Vector3() },
    uScaleA: { value: 1 },
    uScaleB: { value: 1 },
    uBase: { value: new THREE.Color("#dfe4ea") },
    uAccent: { value: new THREE.Color(opts.accentColor || "#ffc300") },
    uFlap: { value: 1 },
    uHawk: { value: HAWK_IDX },
    uS: { value: new THREE.Vector4(1, 1, 1, 1) },
  };

  for (const key of ["P", "R"] as const) {
    for (let i = 0; i < 4; i++) {
      uniforms[`u${key}${i}`] = { value: new THREE.Vector3() };
    }
  }

  const syncCurves = () => {
    const curves = flightCurves();
    for (let i = 0; i < 4; i++) {
      (uniforms[`uP${i}`].value as THREE.Vector3).fromArray(curves.P[i]);
      (uniforms[`uR${i}`].value as THREE.Vector3).fromArray(curves.R[i]);
    }
    (uniforms.uS.value as THREE.Vector4).fromArray(curves.S);
  };
  syncCurves();

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geom, material);
  scene.add(points);

  const onResize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = updateViewport();
    camera.updateProjectionMatrix();
    syncCurves();
  };
  onResize();
  window.addEventListener("resize", onResize);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointerMove = (e: PointerEvent) => {
    ptr.tx = e.clientX / window.innerWidth - 0.5;
    ptr.ty = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  let curStage = opts.getStage ? opts.getStage() : 0;
  let activeSeg = -1;
  let rafId = 0;
  let lastT = performance.now();
  let fadeIn = 0;

  const setSegment = (seg: number) => {
    activeSeg = seg;
    fromArr.set(stages[stageSeq[seg]]);
    toArr.set(stages[stageSeq[seg + 1]]);
    (geom.attributes.aFrom as THREE.BufferAttribute).needsUpdate = true;
    (geom.attributes.aTo as THREE.BufferAttribute).needsUpdate = true;
    uniforms.uFromIdx.value = stageSeq[seg];
    uniforms.uToIdx.value = stageSeq[seg + 1];
  };

  const applyTransform = (idx: number, offVec: THREE.Vector3, scaleKey: "uScaleA" | "uScaleB") => {
    const ox = isPortrait ? 0 : stageOffX[idx];
    offVec.set(ox * viewW, stageOffY[idx] * viewH * (isPortrait ? 1.4 : 1), 0);
    uniforms[scaleKey].value = stageScale[idx] * (isPortrait ? Math.min(1, camera.aspect * 1.25) : 1);
  };

  const tick = (now: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    uniforms.uTime.value = (uniforms.uTime.value as number) + dt;
    fadeIn = Math.min(1, fadeIn + dt * 0.6);

    const targetStage = opts.getStage ? opts.getStage() : 0;
    curStage += (targetStage - curStage) * Math.min(1, dt * 3.2);

    const maxSeg = stageSeq.length - 2;
    const seg = Math.max(0, Math.min(maxSeg, Math.floor(curStage)));
    if (seg !== activeSeg) setSegment(seg);

    uniforms.uMix.value = Math.max(0, Math.min(1, curStage - seg));
    applyTransform(stageSeq[seg], uniforms.uOffA.value as THREE.Vector3, "uScaleA");
    applyTransform(stageSeq[seg + 1], uniforms.uOffB.value as THREE.Vector3, "uScaleB");

    uniforms.uTurb.value = opts.getTurb ? opts.getTurb() : 1.1;
    uniforms.uOpacity.value = (1 - Math.pow(1 - fadeIn, 3)) * (opts.getOpacity ? opts.getOpacity() : 1);

    ptr.x += (ptr.tx - ptr.x) * dt * 2;
    ptr.y += (ptr.ty - ptr.y) * dt * 2;
    camera.position.x = ptr.x * 0.9;
    camera.position.y = -ptr.y * 0.5;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };

  ensureIconFonts()
    .catch(() => {})
    .then(() => {
      if (destroyed) return;
      const icons = buildIconShapes(count);
      if (icons.court) stages[1] = icons.court;
      if (icons.bracket) stages[3] = icons.bracket;
      if (icons.chip) stages[4] = icons.chip;
      if (icons.coin) stages[5] = icons.coin;
      activeSeg = -1;
    });

  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      geom.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
