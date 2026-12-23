import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import * as THREE from 'three';
import { WORLDS } from '../../three/worldConfig';
import { buildWorldModel } from '../../three/buildWorldModels';
import { createWalnutTextures } from '../../three/textures';
import {
  addStudioLighting,
  attachRoomEnvironment,
  createConfiguredRenderer,
} from '../../three/envSetup';
import { useReducedMotion } from '../../three/useReducedMotion';

/** Fluted walnut tray displaying all five 3D task-state models. */
export function TaskTrayTurntable() {
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [webglActive, setWebglActive] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const reducedMotion = useReducedMotion();

  const targetYawRef = useRef(0);

  const rotateTo = (idx: number) => {
    setFocusedIdx(idx);
    targetYawRef.current = -(idx / WORLDS.length) * Math.PI * 2;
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
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let disposeEnv: (() => void) | null = null;
    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let contextLost = false;
    let scheduleRender: () => void = () => {};

    const isMobile = window.innerWidth < 768;

    try {
      renderer = createConfiguredRenderer(canvas, { alpha: true, isMobile });
    } catch {
      setWebglActive(false);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1.8, 0.1, 60);
    camera.position.set(0, 4.4, 9.8);
    camera.lookAt(0, -0.1, 0);

    addStudioLighting(scene);
    disposeEnv = attachRoomEnvironment(renderer, scene);

    const walnut = createWalnutTextures(512);
    const platterMat = new THREE.MeshStandardMaterial({
      map: walnut.map,
      roughnessMap: walnut.roughnessMap,
      roughness: 0.68,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9ad55,
      metalness: 0.9,
      roughness: 0.26,
    });
    const feltMat = new THREE.MeshStandardMaterial({
      color: 0x182620,
      roughness: 0.95,
      metalness: 0.0,
    });

    const trayGroup = new THREE.Group();
    scene.add(trayGroup);

    // Fluted dark-walnut wooden platter
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.02, 0.42, 72), platterMat);
    baseDisc.position.y = -0.34;
    baseDisc.receiveShadow = true;
    trayGroup.add(baseDisc);

    // Brass rim trim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.22, 0.045, 16, 120), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.14;
    trayGroup.add(rim);

    // 48 fluted vertical walnut ribs around platter perimeter
    const ribGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.36, 10);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, platterMat);
      rib.position.set(Math.cos(a) * 4.18, -0.35, Math.sin(a) * 4.18);
      trayGroup.add(rib);
    }

    // Orbiting champagne-gold elliptical wire guide
    const orbitGuide = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.012, 10, 120),
      brassMat
    );
    orbitGuide.rotation.x = Math.PI / 2;
    orbitGuide.position.y = -0.11;
    trayGroup.add(orbitGuide);

    // Felt pads + all 5 live 3D sculptures
    const handles = WORLDS.map((world, idx) => {
      const angle = (idx / WORLDS.length) * Math.PI * 2;
      const px = Math.sin(angle) * 3.05;
      const pz = Math.cos(angle) * 3.05;

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.05, 36), feltMat);
      pad.position.set(px, -0.1, pz);
      trayGroup.add(pad);

      const handle = buildWorldModel(world.id);
      handle.group.scale.setScalar(0.58);
      handle.group.position.set(px, 0.82, pz);
      trayGroup.add(handle.group);
      return handle;
    });

    const resize = () => {
      if (!renderer || !host) return;
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(0, w < 768 ? 5.2 : 4.2, w < 768 ? 11.4 : 9.4);
      camera.lookAt(0, -0.05, 0);
      camera.updateProjectionMatrix();
      scheduleRender();
    };

    let currentYaw = 0;
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYawRef.current += dx * 0.008;
    };
    const onUp = () => {
      dragging = false;
    };

    let lastSec = performance.now() / 1000;
    const startSec = lastSec;

    const renderFrame = () => {
      rafId = 0;
      if (disposed || contextLost || !isVisible || !renderer) return;

      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastSec));
      lastSec = now;
      const elapsed = now - startSec;

      currentYaw += (targetYawRef.current - currentYaw) * (1 - Math.exp(-7.5 * dt));
      trayGroup.rotation.y = currentYaw;
      handles.forEach((h, i) => {
        h.update(elapsed + i * 0.5, i === focusedIdx);
      });

      renderer.render(scene, camera);

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    scheduleRender = () => {
      if (!rafId && !disposed && isVisible && !contextLost && !document.hidden) {
        lastSec = performance.now() / 1000;
        rafId = requestAnimationFrame(renderFrame);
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
      { rootMargin: '150px 0px' }
    );
    io.observe(host);

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglActive(false);
    };
    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        scheduleRender();
      }
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    setWebglActive(true);
    scheduleRender();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      document.removeEventListener('visibilitychange', onVisibility);
      handles.forEach((h) => h.dispose());
      platterMat.dispose();
      brassMat.dispose();
      feltMat.dispose();
      walnut.dispose();
      disposeEnv?.();
      renderer?.dispose();
    };
  }, [nearViewport, reducedMotion, focusedIdx]);

  const activeWorld = WORLDS[focusedIdx];

  return (
    <section
      id="turntable"
      ref={sectionRef}
      aria-label="Walnut platter turntable showcase"
      className="relative scroll-mt-16 overflow-hidden border-b border-[#FAFAF7]/10 bg-[#111110] text-[#FAFAF7]"
    >
      {/* Subtle sun disc peeking at top center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 left-1/2 h-[320px] w-[320px] -translate-x-1/2 rounded-full bg-[#9A2818]/45"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 py-16 sm:px-10 lg:py-20">
        <div className="text-center">
          <h2 className="font-display-tight text-[clamp(2.8rem,7vw,6.2rem)] font-extrabold uppercase">
            <span className="block text-[#FAFAF7]">Every task.</span>
            <span className="block text-[#E0B65E]">A different world.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] text-[#D6DAD5]">
            Drag the fluted walnut tray or select any state below to inspect its procedural
            sculpture and open that filtered slice of your board.
          </p>
        </div>

        <div
          ref={hostRef}
          className="relative mx-auto mt-8 h-[320px] w-full max-w-5xl cursor-grab active:cursor-grabbing sm:h-[420px]"
        >
          {!reducedMotion && nearViewport && (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`block h-full w-full transition-opacity duration-500 ${
                webglActive ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
          {(!webglActive || reducedMotion) && (
            <div className="flex h-full items-center justify-center">
              <img
                src={activeWorld.fallbackImage}
                alt={`${activeWorld.label} sculpture`}
                className="h-60 w-60 object-contain sm:h-72 sm:w-72"
              />
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {WORLDS.map((w, idx) => {
            const active = idx === focusedIdx;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => rotateTo(idx)}
                className={`border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'border-[#E0B65E] bg-[#E0B65E] text-[#111110]'
                    : 'border-[#FAFAF7]/25 text-[#FAFAF7] hover:border-[#E0B65E]'
                }`}
              >
                {w.index} · {w.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          <Link
            to={`/dashboard${activeWorld.filterQuery}`}
            className="inline-flex items-center gap-2 border border-[#FAFAF7]/35 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7] transition-colors hover:border-[#E0B65E] hover:text-[#E0B65E]"
          >
            Inspect {activeWorld.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
