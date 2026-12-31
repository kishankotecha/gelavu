import { useEffect, type RefObject } from "react";
import { initGelavuScene, type SceneHandle } from "../gelavuScene";
import {
  type ActiveBolt,
  type BoltPath,
  drawBoltPaths,
  makeCenterBolt,
  makeHorizontalBolt,
} from "./boltCanvas";

const smoothstep = (e: number, s: number, r: number) => {
  const i = Math.max(0, Math.min(1, (r - e) / (s - e)));
  return i * i * (3 - 2 * i);
};

export function useLandingMotion(
  rootRef: RefObject<HTMLDivElement | null>,
  sceneCanvasRef: RefObject<HTMLCanvasElement | null>
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const qAll = <T extends HTMLElement | SVGElement>(sel: string) =>
      Array.from(root.querySelectorAll<T>(sel));

    const mqDesktop = window.matchMedia("(min-width: 1080px)");
    let isDesktop = mqDesktop.matches;

    const morphEls = qAll<HTMLElement>("[data-morph]");
    const flexItems = qAll<HTMLElement>("[data-flex]").map((el) => ({
      el,
      v: (el.dataset.flex || "70,640,95,700").split(",").map(Number),
      last: -1 as number | "m",
    }));

    const onMqChange = (ev: MediaQueryListEvent) => {
      isDesktop = ev.matches;
      flexItems.forEach((f) => {
        f.last = -1;
      });
    };
    mqDesktop.addEventListener("change", onMqChange);

    const pillars = qAll<HTMLElement>("[data-pillar]");
    const railItems = qAll<HTMLElement>("[data-rail]");
    const tabItems = qAll<HTMLElement>("[data-tab]");
    const marqueeEl = root.querySelector<HTMLElement>("[data-marquee]");
    const heroLines = qAll<HTMLElement>("[data-hero-line]");
    const heroSub = root.querySelector<HTMLElement>("[data-hero-sub]");
    const railInd = root.querySelector<HTMLElement>("[data-rail-ind]");
    const railFill = root.querySelector<HTMLElement>("[data-rail-fill]");
    const neonEl = root.querySelector<HTMLElement>("[data-neon]");
    const ecgHead = root.querySelector<SVGPathElement>("[data-ecg-head]");
    const ecgLen = ecgHead ? ecgHead.getTotalLength() : 0;

    const centerBoltState = {
      canvas: root.querySelector<HTMLCanvasElement>("[data-bolt]"),
      dot: root.querySelector<HTMLElement>("[data-bolt-dot]"),
      bolts: [] as ActiveBolt[],
      next: 0,
      flash: 0,
    };

    const hBolts = qAll<HTMLCanvasElement>("[data-hbolt]").map((cv) => ({
      cv,
      t0: null as number | null,
      paths: null as BoltPath[] | null,
      maxD: 0,
      drawnW: 0,
      done: false,
    }));

    const triads = qAll<HTMLElement>("[data-triad]").map((el) => ({
      el,
      line: el.querySelector<HTMLElement>("[data-t-line]"),
      rot: el.querySelector<SVGGElement>("[data-m-rot]"),
      ca: el.querySelector<SVGCircleElement>("[data-m-a]"),
      cb: el.querySelector<SVGCircleElement>("[data-m-b]"),
      rays: Array.from(el.querySelectorAll<SVGLineElement>("[data-m-ray]")),
      last: -1,
    }));

    const scrubItems = qAll<HTMLElement>("[data-scrub]").map((el) => {
      const original = el.dataset.raw || el.textContent?.trim() || "";
      el.dataset.raw = original;
      const words = original.split(/\s+/);
      el.textContent = "";
      const spans = words.map((w) => {
        const s = document.createElement("span");
        s.textContent = `${w} `;
        s.style.transition = "opacity .3s linear";
        s.style.opacity = "0.14";
        el.appendChild(s);
        return s;
      });
      return { el, words: spans, last: [] as number[] };
    });

    const vhInit = window.innerHeight;
    type RevealEl = HTMLElement & {
      __pending?: boolean;
      __target?: number;
      __counted?: boolean;
    };

    const revealEls = qAll<RevealEl>("[data-reveal]").filter(
      (el) => el.getBoundingClientRect().top >= vhInit * 0.95
    );
    revealEls.forEach((el) => {
      const d = el.dataset.delay || "0";
      el.style.opacity = "0";
      el.style.transform = "translate3d(0, 28px, 0)";
      el.style.willChange = "opacity, transform";
      el.style.transition = `opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) ${d}ms, transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) ${d}ms`;
      el.__pending = true;
    });

    const countEls = qAll<RevealEl>("[data-count]");
    countEls.forEach((el) => {
      el.__target = Number(el.dataset.count || 0);
      el.textContent = "0";
    });

    const pendingSet = new Set<RevealEl>([...revealEls, ...countEls]);

    const triggerReveal = (el: RevealEl) => {
      pendingSet.delete(el);
      if (el.__pending) {
        el.style.opacity = "1";
        el.style.transform = "translate3d(0, 0, 0)";
        el.__pending = false;
        const delayMs = Number(el.dataset.delay || 0);
        setTimeout(() => {
          el.style.willChange = "auto";
        }, 900 + delayMs);
      }
      if (el.__target != null && !el.__counted) {
        el.__counted = true;
        const start = performance.now();
        const dur = 1600;
        const target = el.__target;
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = Math.round(target * eased).toLocaleString("en-US");
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    };

    const checkPendingFallback = (vh: number) => {
      if (pendingSet.size === 0) return;
      for (const el of Array.from(pendingSet)) {
        if (el.getBoundingClientRect().top <= vh * 0.98) {
          triggerReveal(el);
          revealObserver?.unobserve(el);
        }
      }
    };

    let revealObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as RevealEl;
            triggerReveal(el);
            revealObserver?.unobserve(el);
          }
        },
        { rootMargin: "0px 0px 50px 0px", threshold: 0 }
      );
      for (const el of pendingSet) {
        revealObserver.observe(el);
      }
    } else {
      for (const el of Array.from(pendingSet)) {
        triggerReveal(el);
      }
    }

    const tickBolts = (elapsed: number) => {
      const cv = centerBoltState.canvas;
      if (!cv) return;
      const rect = cv.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight || !rect.width) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
      }

      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const size = Math.min(rect.width, rect.height);

      if (elapsed > centerBoltState.next) {
        centerBoltState.bolts.push(makeCenterBolt(cx, cy, size, elapsed));
        centerBoltState.next = elapsed + 5.2 + Math.random() * 3.2;
      }

      let peak = 0;
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      centerBoltState.bolts = centerBoltState.bolts.filter((b) => {
        const age = elapsed - b.t0;
        if (age > b.grow + b.fade) return false;
        const p = Math.min(1, age / b.grow);
        const reach = (1 - Math.pow(1 - p, 2.2)) * b.maxD;
        const alpha = age < b.grow ? 1 : 1 - (age - b.grow) / b.fade;
        peak = Math.max(peak, age < b.grow ? 0.6 + 0.4 * p : alpha);
        const flick = b.flicks.some((ft) => Math.abs(age - ft) < 0.045) ? 0.4 : 1;
        drawBoltPaths(ctx, b.paths, reach, alpha, flick);
        return true;
      });

      ctx.globalCompositeOperation = "source-over";
      centerBoltState.flash += (peak - centerBoltState.flash) * 0.12;
      const f = centerBoltState.flash;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 110);
      grad.addColorStop(0, `rgba(255,205,60,${0.1 + f * 0.28})`);
      grad.addColorStop(1, "rgba(255,205,60,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 110, cy - 110, 220, 220);

      if (centerBoltState.dot) {
        centerBoltState.dot.style.boxShadow = `0 0 ${18 + f * 30}px rgba(255,195,0,.8), 0 0 4px #ffc300`;
        centerBoltState.dot.style.transform = `scale(${1 + f * 0.5})`;
      }
    };

    const tickHorizontalBolts = (elapsed: number) => {
      for (const hb of hBolts) {
        const rect = hb.cv.getBoundingClientRect();
        if (!rect.width || rect.bottom < 0 || rect.top > window.innerHeight) continue;
        if (hb.t0 == null) {
          if (rect.top < window.innerHeight * 0.75) hb.t0 = elapsed;
          else continue;
        }
        const age = elapsed - hb.t0;
        if (hb.done && hb.drawnW === rect.width) continue;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.round(rect.width * dpr);
        const ch = Math.round(rect.height * dpr);
        if (hb.cv.width !== cw || hb.cv.height !== ch) {
          hb.cv.width = cw;
          hb.cv.height = ch;
        }

        const cx = rect.width / 2;
        const cy = rect.height / 2;
        if (!hb.paths || hb.drawnW !== rect.width) {
          const gen = makeHorizontalBolt(cx, cy, rect.width / 2);
          hb.paths = gen.paths;
          hb.maxD = gen.maxD;
        }
        hb.drawnW = rect.width;

        const ctx = hb.cv.getContext("2d");
        if (!ctx) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);

        const grow = 1.4;
        const p = Math.min(1, age / grow);
        const reach = (1 - Math.pow(1 - p, 2.2)) * hb.maxD;
        const alpha = age < grow ? 1 : Math.max(0, 1 - (age - grow) / 1.5);
        const flick = Math.abs(age - 0.6) < 0.045 || Math.abs(age - grow - 0.25) < 0.05 ? 0.4 : 1;

        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        drawBoltPaths(ctx, hb.paths, reach, alpha, flick, alpha);
        ctx.globalCompositeOperation = "source-over";

        if (age > grow + 1.6) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, hb.cv.width, hb.cv.height);
          hb.done = true;
        }
      }
    };

    let stageValue = 0;
    let activePillarIdx = -1;
    let neonStart = 0;
    let lastNeonVal = -1;
    let lastSy = -1;
    let lastVh = -1;
    const closingEl = root.querySelector<HTMLElement>("#contact");
    const startT = performance.now();
    let rafId = 0;

    const frame = () => {
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const elapsed = (performance.now() - startT) / 1000;
      const scrollChanged = sy !== lastSy || vh !== lastVh;
      lastSy = sy;
      lastVh = vh;

      tickBolts(elapsed);
      tickHorizontalBolts(elapsed);

      if (scrollChanged) {
        checkPendingFallback(vh);
        let stage = smoothstep(vh * 0.03, vh * 0.5, sy) + smoothstep(vh * 0.5, vh * 1.5, sy);
        morphEls.forEach((el, idx) => {
          if (idx === 0) return;
          const endY = idx === morphEls.length - 1 ? vh * 0.55 : vh * 0.2;
          stage += smoothstep(vh * 0.95, endY, el.getBoundingClientRect().top);
        });
        stageValue = stage;

        if (closingEl && sceneCanvasRef.current) {
          const cRect = closingEl.getBoundingClientRect();
          const lockY = Math.min(0, cRect.bottom - vh * 0.92);
          sceneCanvasRef.current.style.transform = lockY < 0 ? `translate3d(0,${lockY}px,0)` : "";
        }

        if (heroLines.length) {
          const t = Math.min(1, Math.max(0, sy / vh));
          const [line1, line2] = heroLines;
          if (line1) {
            line1.style.transform = `translate3d(${-t * 18}vw,0,0)`;
            line1.style.opacity = String(1 - t * 0.9);
            if (isDesktop) line1.style.fontVariationSettings = `'wdth' ${88 + t * 60}, 'opsz' 144`;
          }
          if (line2) {
            line2.style.transform = `translate3d(${t * 10}vw,0,0)`;
            line2.style.opacity = String(1 - t * 0.9);
            if (isDesktop) line2.style.fontVariationSettings = `'wdth' ${88 - t * 30}, 'opsz' 144`;
          }
          if (heroSub) {
            heroSub.style.opacity = String(Math.max(0, 1 - t * 1.6));
            heroSub.style.transform = `translate3d(0,${-t * 60}px,0)`;
          }
        }

        for (const f of flexItems) {
          if (!isDesktop) {
            if (f.last !== "m") {
              f.last = "m";
              f.el.style.fontVariationSettings = `'wdth' ${f.v[2]}, 'wght' ${f.v[3]}, 'opsz' 144`;
              f.el.style.opacity = "1";
            }
            continue;
          }
          const rect = f.el.getBoundingClientRect();
          if (rect.bottom < -200 || rect.top > vh + 200) continue;
          const p = Math.round(smoothstep(vh * 1, vh * 0.45, rect.top) * 200) / 200;
          if (p === f.last) continue;
          f.last = p;
          const [w0, wt0, w1, wt1] = f.v;
          f.el.style.fontVariationSettings = `'wdth' ${w0 + (w1 - w0) * p}, 'wght' ${wt0 + (wt1 - wt0) * p}, 'opsz' 144`;
          f.el.style.opacity = String(0.25 + 0.75 * p);
        }

        for (const sc of scrubItems) {
          const rect = sc.el.getBoundingClientRect();
          if (rect.bottom < -100 || rect.top > vh + 100) continue;
          const p = Math.max(0, Math.min(1, (vh * 0.85 - rect.top) / (rect.height + vh * 0.25)));
          const nWords = sc.words.length;
          const cursor = p * (nWords + 2);
          sc.words.forEach((span, idx) => {
            const val = Math.round((0.14 + 0.86 * Math.max(0, Math.min(1, cursor - idx))) * 50) / 50;
            if (sc.last[idx] !== val) {
              sc.last[idx] = val;
              span.style.opacity = String(val);
            }
          });
        }
      }

      if (marqueeEl) {
        const half = marqueeEl.scrollWidth / 2 || 1;
        marqueeEl.style.transform = `translate3d(${-((elapsed * 45 + sy * 0.25) % half)}px,0,0)`;
      }

      if (neonEl) {
        const rect = neonEl.getBoundingClientRect();
        if (!neonStart && rect.top < vh * 0.78 && rect.bottom > 0) {
          neonStart = performance.now();
        }
        let glow = 0.06;
        if (neonStart) {
          const dtNeon = (performance.now() - neonStart) / 1000;
          const seq = [0.06, 1, 0.1, 0.06, 0.9, 0.25, 1, 0.1, 1, 1];
          glow = dtNeon < 1 ? seq[Math.floor(dtNeon * 10)] : 0.9 + 0.1 * Math.sin(elapsed * 2.6);
        }
        glow = Math.round(glow * 50) / 50;
        if (glow !== lastNeonVal) {
          lastNeonVal = glow;
          neonEl.style.color = `rgba(${Math.round(47 + 110 * glow)},255,${Math.round(112 + 40 * glow)},${0.2 + 0.8 * glow})`;
          neonEl.style.textShadow =
            glow > 0.12
              ? `0 0 ${0.03 * glow}em rgba(210,255,225,${glow}), 0 0 ${0.12 * glow}em rgba(57,255,122,${0.85 * glow}), 0 0 ${0.4 * glow}em rgba(57,255,122,${0.4 * glow})`
              : "none";
          if (ecgHead) ecgHead.style.opacity = String(Math.max(0.12, glow));
        }
      }

      if (ecgHead && ecgLen) {
        const dash = ecgLen * 0.3;
        const p = (elapsed * 0.42) % 1;
        ecgHead.style.strokeDasharray = `${dash} ${ecgLen * 2}`;
        ecgHead.style.strokeDashoffset = String(dash - p * (ecgLen + dash));
      }

      for (const tr of triads) {
        const top = tr.el.getBoundingClientRect().top;
        if (top > vh + 100 || top < -vh) continue;
        const d = Math.round(smoothstep(vh * 0.95, vh * 0.4, top) * 300) / 300;
        if (d === tr.last) continue;
        tr.last = d;
        if (tr.line) tr.line.style.transform = `scaleX(${d})`;
        if (tr.rot) tr.rot.setAttribute("transform", `rotate(${-120 + 120 * d} 40 40)`);
        if (tr.ca && tr.cb) {
          tr.ca.setAttribute("cx", String(18 + 12 * d));
          tr.cb.setAttribute("cx", String(62 - 12 * d));
        }
        tr.rays.forEach((ray, idx) => {
          const rProg = Math.max(0, Math.min(1, d * 1.6 - idx * 0.08));
          ray.style.strokeDashoffset = String(24 * (1 - rProg));
        });
      }

      if (pillars.length) {
        let active = 0;
        pillars.forEach((el, idx) => {
          if (el.getBoundingClientRect().top < vh * 0.55) active = idx;
        });

        if (active !== activePillarIdx) {
          activePillarIdx = active;
          railItems.forEach((el, idx) => {
            const on = idx === active;
            el.style.color = on ? "#ffc300" : "#6d737c";
            el.style.fontVariationSettings = on ? "'wght' 720" : "'wght' 400";
            el.style.transform = on ? "translateX(10px)" : "none";
          });
          tabItems.forEach((el, idx) => {
            const on = idx === active;
            el.style.color = on ? "#ffc300" : "#6d737c";
            el.style.borderBottomColor = on ? "#ffc300" : "transparent";
          });
          const activeRail = railItems[active];
          if (railInd && activeRail) {
            railInd.style.transform = `translateY(${activeRail.offsetTop}px)`;
            railInd.style.height = `${activeRail.offsetHeight}px`;
          }
        }

        if (railFill) {
          const top = pillars[0].getBoundingClientRect().top;
          const bottom = pillars[pillars.length - 1].getBoundingClientRect().bottom;
          const fill = Math.max(0, Math.min(1, (vh * 0.5 - top) / (bottom - top)));
          railFill.style.transform = `scaleY(${fill})`;
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    let sceneHandle: SceneHandle | null = null;
    let sceneCancelled = false;
    const canvas = sceneCanvasRef.current;

    if (canvas && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const startScene = () => {
        if (sceneCancelled) return;
        initGelavuScene(canvas, {
          logo: "/Logo.png",
          density: 1,
          getStage: () => stageValue,
          getTurb: () => 1.1,
          accentColor: "#ffc300",
        })
          .then((handle) => {
            if (sceneCancelled) handle.destroy();
            else sceneHandle = handle;
          })
          .catch((err) => {
            console.warn("WebGL scene skipped:", err);
          });
      };

      if ("requestIdleCallback" in window) {
        (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
          startScene,
          { timeout: 1200 }
        );
      } else {
        setTimeout(startScene, 250);
      }
    }

    return () => {
      sceneCancelled = true;
      cancelAnimationFrame(rafId);
      revealObserver?.disconnect();
      mqDesktop.removeEventListener("change", onMqChange);
      sceneHandle?.destroy();
    };
  }, [rootRef, sceneCanvasRef]);
}
