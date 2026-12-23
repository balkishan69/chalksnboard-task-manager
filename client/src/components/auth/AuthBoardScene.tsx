import { Component, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AuthBoardIllustration } from './AuthBoardIllustration';

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function makeChalkCanvasTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1F3D36';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle chalk smudges
    ctx.fillStyle = 'rgba(242, 244, 239, 0.05)';
    ctx.fillRect(34, 48, 220, 44);
    ctx.fillRect(190, 140, 260, 56);
    ctx.fillRect(60, 210, 180, 32);

    // Hand-drawn chalk lines & checkmarks
    ctx.strokeStyle = '#F2F4EF';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(56, 86);
    ctx.lineTo(182, 84);
    ctx.moveTo(56, 128);
    ctx.lineTo(154, 131);
    ctx.stroke();

    ctx.strokeStyle = '#F6D35B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(58, 184);
    ctx.lineTo(74, 200);
    ctx.lineTo(106, 164);
    ctx.stroke();

    ctx.strokeStyle = '#8CC7E8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(386, 108, 42, 0.2, Math.PI * 1.9);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function StickyNote({
  position,
  rotation,
  color,
  pinColor,
  phase,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  pinColor: string;
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = position[1] + Math.sin(t * 1.15 + phase) * 0.06;
    ref.current.rotation.z = rotation[2] + Math.sin(t * 0.75 + phase) * 0.03;
  });

  return (
    <group ref={ref} position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.92, 0.78, 0.03]} />
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      {/* Simple drawn ink lines on the note */}
      <mesh position={[-0.08, 0.1, 0.02]}>
        <boxGeometry args={[0.52, 0.055, 0.01]} />
        <meshStandardMaterial color="#1E2A28" roughness={0.9} />
      </mesh>
      <mesh position={[-0.14, -0.06, 0.02]}>
        <boxGeometry args={[0.4, 0.05, 0.01]} />
        <meshStandardMaterial color="#1E2A28" roughness={0.9} />
      </mesh>
      {/* Thumbtack pin */}
      <mesh position={[0, 0.3, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.065, 0.05, 20]} />
        <meshStandardMaterial color={pinColor} roughness={0.35} metalness={0.12} />
      </mesh>
    </group>
  );
}

function ClassroomBoard() {
  const groupRef = useRef<THREE.Group>(null);
  const chalkTex = useMemo(() => makeChalkCanvasTexture(), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const targetRotY = state.pointer.x * 0.24;
    const targetRotX = -state.pointer.y * 0.14;
    const k = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * k;
    groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * k;
  });

  return (
    <group ref={groupRef} position={[0, -0.05, 0]}>
      {/* Wooden outer frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[4.2, 2.75, 0.18]} />
        <meshStandardMaterial color="#7B5636" roughness={0.78} />
      </mesh>

      {/* Chalkboard surface */}
      <mesh position={[0, 0.02, 0.096]} receiveShadow>
        <planeGeometry args={[3.86, 2.38]} />
        <meshStandardMaterial map={chalkTex} roughness={0.92} />
      </mesh>

      {/* Wooden chalk tray */}
      <mesh position={[0, -1.42, 0.22]} castShadow receiveShadow>
        <boxGeometry args={[4.38, 0.16, 0.34]} />
        <meshStandardMaterial color="#5A3D24" roughness={0.8} />
      </mesh>

      {/* Resting chalk sticks */}
      <mesh position={[-1.25, -1.3, 0.26]} rotation={[0, 0.12, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.62, 16]} />
        <meshStandardMaterial color="#F2F4EF" roughness={0.96} />
      </mesh>
      <mesh position={[-0.45, -1.3, 0.25]} rotation={[0, -0.08, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.56, 16]} />
        <meshStandardMaterial color="#F6D35B" roughness={0.96} />
      </mesh>
      <mesh position={[0.3, -1.3, 0.28]} rotation={[0, 0.18, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.52, 16]} />
        <meshStandardMaterial color="#F08A8A" roughness={0.96} />
      </mesh>
      <mesh position={[0.92, -1.3, 0.22]} rotation={[0, -0.14, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.44, 16]} />
        <meshStandardMaterial color="#8CC7E8" roughness={0.96} />
      </mesh>

      {/* Wooden & felt eraser */}
      <group position={[1.55, -1.24, 0.25]} rotation={[0, -0.15, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.58, 0.14, 0.2]} />
          <meshStandardMaterial color="#3A2B1D" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.09, 0]}>
          <boxGeometry args={[0.58, 0.06, 0.2]} />
          <meshStandardMaterial color="#D6D8D0" roughness={0.96} />
        </mesh>
      </group>

      {/* Three gently floating sticky notes */}
      <StickyNote
        position={[0.72, 0.56, 0.36]}
        rotation={[0.04, -0.1, 0.1]}
        color="#FAFBF7"
        pinColor="#F08A8A"
        phase={0}
      />
      <StickyNote
        position={[-0.95, 0.18, 0.42]}
        rotation={[-0.03, 0.12, -0.11]}
        color="#F6D35B"
        pinColor="#8CC7E8"
        phase={1.8}
      />
      <StickyNote
        position={[0.15, -0.35, 0.38]}
        rotation={[0.05, 0.05, 0.06]}
        color="#8CC7E8"
        pinColor="#F6D35B"
        phase={3.1}
      />
    </group>
  );
}

/** Lazy-loaded react-three-fiber classroom chalkboard scene for Login & Register. */
export default function AuthBoardScene() {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return <AuthBoardIllustration />;
  }

  return (
    <SceneErrorBoundary fallback={<AuthBoardIllustration />}>
      <div className="h-[310px] w-full max-w-[460px]">
        <Canvas
          shadows
          dpr={[1, 1.8]}
          camera={{ position: [0, 0.15, 6.2], fov: 36 }}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', onLost, { once: true });
          }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 6, 5]} intensity={1.6} castShadow />
          <directionalLight position={[-4, 2, 3]} intensity={0.55} color="#F6D35B" />
          <ClassroomBoard />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
