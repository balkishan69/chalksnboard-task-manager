import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { WorldId } from '../../lib/types';
import { WORLD_BY_ID } from '../../three/worldConfig';
import { buildWorldModel } from '../../three/buildWorldModels';
import {
  addStudioLighting,
  attachRoomEnvironment,
  createConfiguredRenderer,
} from '../../three/envSetup';
import { useReducedMotion } from '../../three/useReducedMotion';

interface WorldMastheadCanvasProps {
  worldId: WorldId;
  className?: string;
}

/** Compact 3D sculpture masthead for status, auth, and task detail headers. */
export function WorldMastheadCanvas({ worldId, className = '' }: WorldMastheadCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);
  const reducedMotion = useReducedMotion();
  const world = WORLD_BY_ID[worldId];

  useEffect(() => {
    setFallbackError(false);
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
    camera.position.set(0, 0.65, 5.65);
    camera.lookAt(0, 0, 0);

    addStudioLighting(scene);
    disposeEnv = attachRoomEnvironment(renderer, scene);

    const model = buildWorldModel(worldId);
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

    const startSec = performance.now() / 1000;
    const renderFrame = () => {
      rafId = 0;
      if (disposed || !isVisible || !renderer) return;
      const elapsed = performance.now() / 1000 - startSec;
      model.group.rotation.y = elapsed * 0.34;
      model.group.position.y = Math.sin(elapsed * 1.1) * 0.06;
      model.update(elapsed, true);
      renderer.render(scene, camera);
      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    scheduleRender = () => {
      if (!rafId && !disposed && isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const io = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible) scheduleRender();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(host);

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    resize();
    setWebglReady(true);
    scheduleRender();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      model.dispose();
      disposeEnv?.();
      renderer?.dispose();
    };
  }, [worldId, reducedMotion]);

  return (
    <div ref={hostRef} className={`relative ${className}`}>
      {!fallbackError && (
        <img
          src={world.fallbackImage}
          alt={`${world.label} 3D emblem`}
          onError={() => setFallbackError(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
            webglReady && !reducedMotion ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`block h-full w-full transition-opacity duration-300 ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
