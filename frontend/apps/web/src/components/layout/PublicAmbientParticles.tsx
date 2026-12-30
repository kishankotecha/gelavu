"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  attribute float aSize;
  attribute float aSeed;
  attribute float aDepth;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 p = position;

    // Continuous autonomous background drift + gentle wave
    float speed = 0.14 + 0.18 * aDepth;
    p.x = mod(p.x + uTime * speed + 8.0, 16.0) - 8.0;
    p.y = mod(p.y + uTime * (0.05 + 0.06 * aSeed) + 5.0, 10.0) - 5.0;
    p.x += sin(uTime * 0.35 + aSeed * 12.0) * 0.18;
    p.y += cos(uTime * 0.28 + aSeed * 9.0) * 0.16;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;

    // Smooth radial repulsion: particles move away from the mouse cursor
    vec2 ndc = clipPos.xy / max(0.001, clipPos.w);
    vec2 diff = (ndc - uMouse) * vec2(uAspect, 1.0);
    float mDist = length(diff);
    float radius = 0.32;
    float repel = smoothstep(radius, 0.0, mDist) * uMouseActive;
    repel = repel * repel * 0.28;
    vec2 dir = mDist > 0.0001 ? diff / mDist : vec2(0.0, 1.0);
    clipPos.xy += dir * vec2(1.0 / max(0.5, uAspect), 1.0) * repel * clipPos.w;

    gl_Position = clipPos;
    float dist = max(1.5, -mvPos.z);
    gl_PointSize = min(2.3 * (0.55 + aSize) * uPixelRatio * (9.0 / dist), 14.0 * uPixelRatio);

    float twinkle = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.6) + aSeed * 50.0);
    vAlpha = twinkle * (0.65 + 0.45 * aDepth);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(vColor * vAlpha, a * vAlpha);
  }
`;

export function PublicAmbientParticles({ pathname }: { pathname: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const count = width < 700 ? 750 : 1500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const depth = new Float32Array(count);

    const cGold = new THREE.Color("#ffc300");
    const cSilver = new THREE.Color("#dfe4ea");

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;

      const c = Math.random() < 0.14 ? cGold : cSilver;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;

      const d = 0.35 + Math.random() * 0.65;
      depth[i] = d;
      size[i] = Math.pow(Math.random(), 3) * 1.4;
      seed[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geometry.setAttribute("aDepth", new THREE.BufferAttribute(depth, 1));

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uAspect: { value: width / height },
      uMouse: { value: new THREE.Vector2(99, 99) },
      uMouseActive: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let targetX = 0;
    let targetY = 0;
    let targetActive = 0;
    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = -((e.clientY / window.innerHeight) * 2 - 1);
      targetActive = 1;
    };
    const onPointerLeave = () => {
      targetActive = 0;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uniforms.uAspect.value = w / h;
      renderer.setSize(w, h);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("resize", onResize);

    let raf = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      const t = clock.getElapsedTime();
      uniforms.uTime.value = t;
      uniforms.uMouse.value.x += (targetX - uniforms.uMouse.value.x) * 0.14;
      uniforms.uMouse.value.y += (targetY - uniforms.uMouse.value.y) * 0.14;
      uniforms.uMouseActive.value += (targetActive - uniforms.uMouseActive.value) * 0.08;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [pathname]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] opacity-100"
    />
  );
}
