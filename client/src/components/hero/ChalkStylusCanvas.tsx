import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  addStudioLighting,
  attachRoomEnvironment,
  createConfiguredRenderer,
} from '../../three/envSetup';
import { buildHeroChalkStamp } from '../../three/buildWorldModels';
import { useReducedMotion } from '../../three/useReducedMotion';

interface ChalkStylusCanvasProps {
  /** Monotonically incremented ONLY on explicit button click or Enter press */
  stampTrigger: number;
  className?: string;
}

export function ChalkStylusCanvas({ stampTrigger, className = '' }: ChalkStylusCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const stampStartRef = useRef<number>(-10);
  const lastTriggerRef = useRef<number>(stampTrigger);
  const scheduleRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (stampTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = stampTrigger;
      stampStartRef.current = performance.now() / 1000;
      scheduleRenderRef.current();
    }
  }, [stampTrigger]);

  useEffect(() => {
    if (reducedMotion) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let disposeEnv: (() => void) | null = null;
    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let scheduleRender: () => void = () => {};

    const isMobile = window.innerWidth < 768;

    try {
      renderer = createConfiguredRenderer(canvas, { alpha: true, isMobile });
    } catch {
      setWebglReady(false);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0.4, 1.15, 5.65);
    camera.lookAt(0, 0.02, 0);

    addStudioLighting(scene);
    disposeEnv = attachRoomEnvironment(renderer, scene);

    const model = buildHeroChalkStamp();
    model.group.position.set(0, 0.1, 0);
    model.group.rotation.set(0.16, -0.4, -0.08);
    scene.add(model.group);

    const resize = () => {
      if (!renderer || !host) return;
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      scheduleRender();
    };

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = host.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    };

    let startSec = performance.now() / 1000;
    let contextLost = false;

    const renderFrame = () => {
      rafId = 0;
      if (disposed || contextLost || !isVisible || !renderer) return;

      const nowSec = performance.now() / 1000;
      const elapsed = nowSec - startSec;

      // Explicit stamp strike animation curve (presses down sharply, springs back)
      const sinceStamp = nowSec - stampStartRef.current;
      let stampOffsetY = 0;
      let stampTiltX = 0;
      let stampScale = 1;
      if (sinceStamp >= 0 && sinceStamp < 0.72) {
        if (sinceStamp < 0.16) {
          const k = sinceStamp / 0.16;
          stampOffsetY = -0.62 * (k * k);
          stampTiltX = 0.24 * k;
          stampScale = 1 + 0.04 * k;
        } else {
          const k = (sinceStamp - 0.16) / 0.56;
          const decay = Math.exp(-5.4 * k) * Math.cos(k * Math.PI * 2.2);
          stampOffsetY = -0.62 * decay;
          stampTiltX = 0.24 * decay;
          stampScale = 1 + 0.04 * Math.max(0, decay);
        }
      }

      model.update(elapsed, true);
      model.group.position.y = 0.1 + Math.sin(elapsed * 0.95) * 0.055 + stampOffsetY;
      model.group.rotation.y = -0.4 + Math.sin(elapsed * 0.45) * 0.18 + pointer.x * 0.18;
      model.group.rotation.x = 0.16 + stampTiltX + pointer.y * 0.08;
      model.group.scale.setScalar(stampScale);

      renderer.render(scene, camera);

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    scheduleRender = () => {
      if (!rafId && !disposed && isVisible && !contextLost && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    scheduleRenderRef.current = scheduleRender;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglReady(false);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglReady(true);
      scheduleRender();
    };
    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        scheduleRender();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) scheduleRender();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(host);

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    resize();
    setWebglReady(true);
    scheduleRender();

    return () => {
      disposed = true;
      scheduleRenderRef.current = () => {};
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      model.dispose();
      disposeEnv?.();
      renderer?.dispose();
    };
  }, [reducedMotion]);

  return (
    <div ref={hostRef} className={`relative h-full w-full ${className}`}>
      {!fallbackFailed && (
        <img
          src="/assets/chalk-stamp-desktop.webp"
          alt="Turned brass and walnut ChalksNBoard drafting stamp sculpture"
          onError={() => setFallbackFailed(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
            webglReady && !reducedMotion ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className={`block h-full w-full transition-opacity duration-500 ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
