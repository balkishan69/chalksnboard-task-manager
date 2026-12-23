import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import * as THREE from 'three';
import { WORLDS, type WorldSpec } from '../../three/worldConfig';
import { INK_FLOOD_FRAG, INK_FLOOD_VERT } from '../../three/shaders';
import { buildWorldModel, type WorldModelHandle } from '../../three/buildWorldModels';
import {
  addStudioLighting,
  attachRoomEnvironment,
  createConfiguredRenderer,
} from '../../three/envSetup';
import { useReducedMotion } from '../../three/useReducedMotion';
import type { DashboardStats } from '../../lib/types';

interface StatusUniverseCarouselProps {
  /** Real database counts when user is authenticated; undefined when signed out */
  stats?: DashboardStats | null;
}

function getWorldCount(world: WorldSpec, stats?: DashboardStats | null): number | null {
  if (!stats) return null;
  switch (world.id) {
    case 'all':
      return stats.totalTasks;
    case 'pending':
      return stats.pendingTasks;
    case 'in-progress':
      return stats.inProgressTasks;
    case 'completed':
      return stats.completedTasks;
    case 'overdue':
      return stats.overdueTasks;
  }
}

function shortestArcDelta(fromIdx: number, toIdx: number, count: number): number {
  let diff = toIdx - fromIdx;
  while (diff > count / 2) diff -= count;
  while (diff < -count / 2) diff += count;
  return diff;
}

/** Multi-world status showcase with WebGL shader backdrop and 3D sculpture orbit. */
export function StatusUniverseCarousel({ stats }: StatusUniverseCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [webglActive, setWebglActive] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [fallbackErrors, setFallbackErrors] = useState<Record<string, boolean>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  const activeWorld = WORLDS[activeIndex];
  const liveCount = getWorldCount(activeWorld, stats);

  const targetIndexRef = useRef(0);
  const prevIndexRef = useRef(0);
  const transitionDirRef = useRef(1);
  const floodStartRef = useRef(-10);
  const wakeLoopRef = useRef<() => void>(() => {});

  const selectWorld = useCallback((nextIdx: number) => {
    const count = WORLDS.length;
    const wrapped = ((nextIdx % count) + count) % count;
    if (wrapped === targetIndexRef.current) return;

    const arc = shortestArcDelta(targetIndexRef.current, wrapped, count);
    prevIndexRef.current = targetIndexRef.current;
    targetIndexRef.current = wrapped;
    transitionDirRef.current = arc >= 0 ? 1 : -1;
    floodStartRef.current = performance.now() / 1000;
    setActiveIndex(wrapped);
    wakeLoopRef.current();
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectWorld(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectWorld(activeIndex - 1);
    }
  };

  const dragStartXRef = useRef<number | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 48) {
      selectWorld(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: '150px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport || reducedMotion) return;
    const host = canvasHostRef.current;
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!host || !bgCanvas || !fgCanvas) return;

    let bgRenderer: THREE.WebGLRenderer | null = null;
    let fgRenderer: THREE.WebGLRenderer | null = null;
    let disposeEnv: (() => void) | null = null;
    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let contextLost = false;
    let scheduleRender: () => void = () => {};

    const isMobile = window.innerWidth < 768;

    try {
      bgRenderer = createConfiguredRenderer(bgCanvas, { alpha: false, isMobile });
      fgRenderer = createConfiguredRenderer(fgCanvas, { alpha: true, isMobile });
      fgRenderer.setClearColor(0x000000, 0);
    } catch {
      bgRenderer?.dispose();
      setWebglActive(false);
      return;
    }

    // Background OrthographicCamera + fullscreen liquid ink-flood shader
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initialWorld = WORLDS[targetIndexRef.current];
    const shaderUniforms = {
      uColorFrom: { value: new THREE.Color(initialWorld.inkHex) },
      uColorFromDeep: { value: new THREE.Color(initialWorld.deepHex) },
      uColorTo: { value: new THREE.Color(initialWorld.inkHex) },
      uColorToDeep: { value: new THREE.Color(initialWorld.deepHex) },
      uProgress: { value: 1.0 },
      uDirection: { value: 1.0 },
      uTime: { value: 0.0 },
      uAspect: { value: 1.6 },
    };

    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      uniforms: shaderUniforms,
      vertexShader: INK_FLOOD_VERT,
      fragmentShader: INK_FLOOD_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    bgScene.add(new THREE.Mesh(bgGeo, bgMat));

    // Transparent foreground PerspectiveCamera + 5 procedural 3D sculptures
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0.88, 9.8);
    camera.lookAt(0, -0.58, 0);

    addStudioLighting(scene);
    disposeEnv = attachRoomEnvironment(fgRenderer, scene);

    const models: WorldModelHandle[] = WORLDS.map((world) => {
      const handle = buildWorldModel(world.id);
      scene.add(handle.group);
      return handle;
    });

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe0b65e,
      transparent: true,
      opacity: 0.28,
    });
    const orbitRingGeo = new THREE.TorusGeometry(1, 0.006, 8, 128);
    const outerOrbit = new THREE.Mesh(orbitRingGeo, ringMat);
    outerOrbit.rotation.x = Math.PI / 2;
    outerOrbit.position.y = 0.25;
    scene.add(outerOrbit);

    const resize = () => {
      if (!bgRenderer || !fgRenderer || !host) return;
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      bgRenderer.setSize(w, h, false);
      fgRenderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      const mobile = w < 768;
      camera.position.set(0, mobile ? 0.55 : 0.72, mobile ? 10.6 : 9.8);
      camera.lookAt(0, mobile ? -0.95 : -0.78, 0);
      camera.updateProjectionMatrix();
      shaderUniforms.uAspect.value = aspect;

      const rx = mobile ? 2.8 : 4.55;
      const rz = mobile ? 1.65 : 2.1;
      outerOrbit.scale.set(rx, rz, 1);
      scheduleRender();
    };

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = host.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    };

    let orbitOffset = targetIndexRef.current;
    let lastTime = performance.now() / 1000;
    const startTime = lastTime;

    const renderFrame = () => {
      rafId = 0;
      if (disposed || contextLost || !isVisible || !bgRenderer || !fgRenderer) return;

      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;
      const elapsed = now - startTime;

      const count = WORLDS.length;
      const target = targetIndexRef.current;
      const prev = prevIndexRef.current;
      const fromWorld = WORLDS[prev];
      const toWorld = WORLDS[target];

      const floodElapsed = now - floodStartRef.current;
      const floodProgress = floodElapsed < 0 ? 1.0 : Math.min(1.0, floodElapsed / 0.72);
      shaderUniforms.uColorFrom.value.set(fromWorld.inkHex);
      shaderUniforms.uColorFromDeep.value.set(fromWorld.deepHex);
      shaderUniforms.uColorTo.value.set(toWorld.inkHex);
      shaderUniforms.uColorToDeep.value.set(toWorld.deepHex);
      shaderUniforms.uProgress.value = floodProgress;
      shaderUniforms.uDirection.value = transitionDirRef.current;
      shaderUniforms.uTime.value = elapsed;

      const arcDelta = shortestArcDelta(orbitOffset, target, count);
      orbitOffset += arcDelta * (1 - Math.exp(-10.5 * dt));

      const mobile = window.innerWidth < 768;
      const rx = mobile ? 2.8 : 4.55;
      const rz = mobile ? 1.65 : 2.1;

      if (!mobile) {
        camera.position.x += (pointer.x * 0.36 - camera.position.x) * (1 - Math.exp(-5 * dt));
        camera.position.y += (0.72 - pointer.y * 0.18 - camera.position.y) * (1 - Math.exp(-5 * dt));
        camera.lookAt(0, -0.78, 0);
      }

      models.forEach((handle, i) => {
        const angle = ((i - orbitOffset) / count) * Math.PI * 2;
        const x = Math.sin(angle) * rx;
        const z = Math.cos(angle) * rz - rz * 0.72;
        const depthNorm = (Math.cos(angle) + 1) * 0.5;
        const scale = (mobile ? 0.36 : 0.42) + depthNorm * (mobile ? 0.48 : 0.62);
        const y = 0.25 + Math.sin(elapsed * 1.1 + i * 1.3) * 0.07 + (1 - depthNorm) * 0.32;

        handle.group.position.set(x, y, z);
        handle.group.scale.setScalar(scale);
        handle.group.rotation.y = Math.sin(elapsed * 0.45 + i) * 0.28 + angle * 0.22;
        handle.update(elapsed, i === target);
      });

      bgRenderer.render(bgScene, bgCam);
      fgRenderer.render(scene, camera);

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    scheduleRender = () => {
      if (!rafId && !disposed && isVisible && !contextLost && !document.hidden) {
        lastTime = performance.now() / 1000;
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    wakeLoopRef.current = scheduleRender;

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) scheduleRender();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '150px 0px' }
    );
    io.observe(host);

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglActive(false);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglActive(true);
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

    fgCanvas.addEventListener('webglcontextlost', onContextLost);
    fgCanvas.addEventListener('webglcontextrestored', onContextRestored);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    resize();
    setWebglActive(true);
    scheduleRender();

    return () => {
      disposed = true;
      wakeLoopRef.current = () => {};
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      fgCanvas.removeEventListener('webglcontextlost', onContextLost);
      fgCanvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      models.forEach((m) => m.dispose());
      bgGeo.dispose();
      bgMat.dispose();
      orbitRingGeo.dispose();
      ringMat.dispose();
      disposeEnv?.();
      bgRenderer?.dispose();
      fgRenderer?.dispose();
    };
  }, [nearViewport, reducedMotion]);

  return (
    <section
      id="worlds"
      ref={sectionRef}
      aria-label="Five task worlds"
      onKeyDown={handleKeyDown}
      style={{
        backgroundColor: activeWorld.inkHex,
        color: activeWorld.textHex,
      }}
      className="relative min-h-[780px] w-full scroll-mt-16 overflow-hidden transition-colors duration-500 lg:min-h-[840px]"
    >
      {/* Drag target & z-0 background liquid ink-flood shader */}
      <div
        ref={canvasHostRef}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
      >
        {!reducedMotion && nearViewport && (
          <canvas
            ref={bgCanvasRef}
            aria-hidden="true"
            className={`block h-full w-full transition-opacity duration-500 ${
              webglActive ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Concentric hairline disc guide (behind wordmark & 3D) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[38%] left-1/2 z-[5] h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border sm:h-[440px] sm:w-[440px]"
        style={{
          borderColor: activeWorld.isLightInk
            ? 'rgba(17,17,16,0.16)'
            : 'rgba(224,182,94,0.22)',
        }}
      />

      {/* z-10: Giant real HTML wordmark strictly BEHIND the central 3D sculpture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[35%] z-10 flex -translate-y-1/2 select-none justify-center overflow-hidden sm:top-[36%]"
      >
        <span
          className="font-display-tight text-center text-[clamp(5.2rem,19vw,17.5rem)] font-extrabold uppercase transition-colors duration-500"
          style={{ color: activeWorld.watermarkHex }}
        >
          {activeWorld.giantWord}
        </span>
      </div>

      {/* z-20: Transparent WebGL 3D Orbit Canvas (sculptures float IN FRONT of wordmark!) */}
      {!reducedMotion && nearViewport && (
        <canvas
          ref={fgCanvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 block h-full w-full transition-opacity duration-500 ${
            webglActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Static transparent WebP fallback when WebGL is inactive / reduced motion */}
      {(!webglActive || reducedMotion) && !fallbackErrors[activeWorld.id] && (
        <div className="pointer-events-none absolute inset-x-0 top-[20%] z-20 flex justify-center sm:top-[17%]">
          <img
            src={activeWorld.fallbackImage}
            alt={`${activeWorld.label} 3D sculpture`}
            onError={() =>
              setFallbackErrors((prev) => ({ ...prev, [activeWorld.id]: true }))
            }
            className="h-[250px] w-[250px] object-contain sm:h-[340px] sm:w-[340px]"
          />
        </div>
      )}

      {/* z-30: Interactive UI Layer cleanly separated in top & bottom zones */}
      <div className="pointer-events-none relative z-30 mx-auto flex min-h-[780px] max-w-[1440px] flex-col justify-between px-5 py-8 sm:px-10 lg:min-h-[840px] lg:py-10">
        {/* Top role="tablist" world switcher */}
        <div
          className="flex flex-col items-start justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center"
          style={{
            borderColor: activeWorld.isLightInk
              ? 'rgba(17,17,16,0.2)'
              : 'rgba(250,250,247,0.18)',
          }}
        >
          <p
            className="font-mono text-[11px] uppercase tracking-[0.18em]"
            style={{ color: activeWorld.mutedHex }}
          >
            Five task worlds
          </p>
          <div
            role="tablist"
            aria-label="Task status worlds"
            className="pointer-events-auto flex flex-wrap items-center gap-2"
          >
            {WORLDS.map((world, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={world.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => selectWorld(idx)}
                  className="border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors"
                  style={{
                    borderColor: selected
                      ? activeWorld.textHex
                      : activeWorld.isLightInk
                        ? 'rgba(17,17,16,0.28)'
                        : 'rgba(250,250,247,0.28)',
                    backgroundColor: selected ? activeWorld.textHex : 'transparent',
                    color: selected ? activeWorld.inkHex : activeWorld.textHex,
                  }}
                >
                  {world.index} · {world.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom editorial block (left) + vertical ledger (right), clear of upper 3D band */}
        <div className="mt-auto grid grid-cols-1 items-end gap-8 pt-[310px] sm:pt-[360px] lg:grid-cols-12 lg:pt-[390px]">
          <div className="pointer-events-auto lg:col-span-6">
            <p
              className="font-mono text-[11px] uppercase tracking-[0.18em]"
              style={{ color: activeWorld.accentHex }}
            >
              {activeWorld.index} — {activeWorld.label}
              {liveCount !== null ? ` · ${liveCount} ${liveCount === 1 ? 'TASK' : 'TASKS'}` : ''}
            </p>
            <h2 className="font-display-tight mt-2 text-[clamp(2.4rem,5vw,4.2rem)] font-bold uppercase">
              {activeWorld.tagline}
            </h2>
            <p
              className="mt-3 max-w-lg text-[17px] leading-relaxed"
              style={{ color: activeWorld.mutedHex }}
            >
              {activeWorld.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to={`/dashboard${activeWorld.filterQuery}`}
                className="inline-flex items-center gap-2.5 border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: activeWorld.textHex,
                  color: activeWorld.inkHex,
                  borderColor: activeWorld.textHex,
                }}
              >
                {activeWorld.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span
                className="font-mono text-[11px] uppercase tracking-[0.14em]"
                style={{ color: activeWorld.mutedHex }}
              >
                {activeWorld.metaStrip}
              </span>
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
            <p
              className="border-b pb-2 font-mono text-[11px] uppercase tracking-[0.16em]"
              style={{
                color: activeWorld.accentHex,
                borderColor: activeWorld.isLightInk
                  ? 'rgba(17,17,16,0.22)'
                  : 'rgba(250,250,247,0.2)',
              }}
            >
              {activeWorld.ledgerTitle}
            </p>
            <ul className="mt-3 space-y-2.5">
              {activeWorld.ledgerItems.map((item) => (
                <li
                  key={item.code}
                  className="flex items-baseline gap-3 border-b pb-2 text-sm"
                  style={{
                    borderColor: activeWorld.isLightInk
                      ? 'rgba(17,17,16,0.14)'
                      : 'rgba(250,250,247,0.12)',
                  }}
                >
                  <span
                    className="font-mono text-[11px]"
                    style={{ color: activeWorld.accentHex }}
                  >
                    {item.code}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em]">
                    {item.label}
                  </span>
                  <span
                    className="ml-auto text-right text-[13px]"
                    style={{ color: activeWorld.mutedHex }}
                  >
                    {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom chrome */}
        <div
          className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-5"
          style={{
            borderColor: activeWorld.isLightInk
              ? 'rgba(17,17,16,0.2)'
              : 'rgba(250,250,247,0.18)',
          }}
        >
          <span
            className="font-mono text-[11px] uppercase tracking-[0.16em]"
            style={{ color: activeWorld.mutedHex }}
          >
            Drag or use arrows to explore
          </span>

          <div className="pointer-events-auto flex items-center gap-3">
            <button
              type="button"
              aria-label="Previous world"
              onClick={() => selectWorld(activeIndex - 1)}
              className="flex h-9 w-9 items-center justify-center border transition-opacity hover:opacity-80"
              style={{
                borderColor: activeWorld.isLightInk
                  ? 'rgba(17,17,16,0.4)'
                  : 'rgba(250,250,247,0.4)',
                color: activeWorld.textHex,
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="font-mono-tab min-w-[60px] text-center text-[12px]">
              {activeWorld.index} / 0{WORLDS.length}
            </span>

            <div className="flex items-center gap-1.5" aria-hidden="true">
              {WORLDS.map((w, idx) => (
                <button
                  key={w.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => selectWorld(idx)}
                  className="h-2.5 w-2.5 rounded-full border transition-transform"
                  style={{
                    borderColor: activeWorld.textHex,
                    backgroundColor: idx === activeIndex ? activeWorld.textHex : 'transparent',
                    transform: idx === activeIndex ? 'scale(1.18)' : 'scale(1)',
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              aria-label="Next world"
              onClick={() => selectWorld(activeIndex + 1)}
              className="flex h-9 w-9 items-center justify-center border transition-opacity hover:opacity-80"
              style={{
                borderColor: activeWorld.isLightInk
                  ? 'rgba(17,17,16,0.4)'
                  : 'rgba(250,250,247,0.4)',
                color: activeWorld.textHex,
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
