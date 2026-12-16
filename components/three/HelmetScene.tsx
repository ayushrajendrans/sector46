"use client";
/**
 * Featured product viewer — procedural full-face helmet (placeholder until a real .glb arrives).
 * Drag to rotate (PresentationControls). Swap <ProceduralHelmet/> for <Model url={product.model3d}/> later.
 */
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PresentationControls, useGLTF } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { isLowPower, isSoftwareGL } from "@/lib/gpu";

function carbonTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0d";
  g.fillRect(0, 0, 256, 256);
  const s = 16;
  for (let y = 0; y < 256; y += s) {
    for (let x = 0; x < 256; x += s) {
      const odd = (x / s + y / s) % 2 === 0;
      const grad = odd ? g.createLinearGradient(x, y, x + s, y) : g.createLinearGradient(x, y, x, y + s);
      grad.addColorStop(0, "#141417");
      grad.addColorStop(0.5, "#2a2b30");
      grad.addColorStop(1, "#111113");
      g.fillStyle = grad;
      g.fillRect(x + 1, y + 1, s - 2, s - 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function ProceduralHelmet() {
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const carbon = carbonTexture();
    return {
      shell: new THREE.MeshPhysicalMaterial({ map: carbon, metalness: 0.35, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 }),
      visor: new THREE.MeshPhysicalMaterial({
        color: "#08090d",
        metalness: 0.55,
        roughness: 0.06,
        clearcoat: 1,
        iridescence: 0.35,
        iridescenceIOR: 1.4,
        iridescenceThicknessRange: [300, 480],
      }),
      rubber: new THREE.MeshStandardMaterial({ color: "#020202", roughness: 1 }),
      lime: new THREE.MeshStandardMaterial({ color: "#EFF952", emissive: "#EFF952", emissiveIntensity: 0.35, roughness: 0.4 }),
      alu: new THREE.MeshPhysicalMaterial({ color: "#c7cad1", metalness: 1, roughness: 0.25 }),
    };
  }, []);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += Math.min(dt, 0.05) * 0.25;
  });

  const geo = useMemo(() => {
    const shell = deform(new THREE.SphereGeometry(1, 160, 120), 1);
    const visor = deform(new THREE.SphereGeometry(1, 120, 40, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.37, Math.PI * 0.19), 1.014);
    return { shell, visor };
  }, []);

  return (
    <group ref={group} rotation={[0, -0.7, 0]}>
      <mesh geometry={geo.shell} material={mats.shell} castShadow />
      <mesh geometry={geo.visor} material={mats.visor} />
      {/* neck opening */}
      <mesh material={mats.rubber} position={[0, -0.775, -0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[0.86, 1.08, 1]}>
        <torusGeometry args={[0.6, 0.06, 12, 64]} />
      </mesh>
      {/* visor pivots */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.alu} position={[s * 0.905, 0.02, 0.16]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 0.04, 32]} />
        </mesh>
      ))}
      {/* rear spoiler */}
      <mesh material={mats.shell} position={[0, 0.4, -1.08]} rotation={[-0.55, 0, 0]}>
        <boxGeometry args={[0.62, 0.045, 0.24]} />
      </mesh>
      <mesh material={mats.lime} position={[0, 0.455, -1.19]} rotation={[-0.55, 0, 0]}>
        <boxGeometry args={[0.56, 0.012, 0.02]} />
      </mesh>
      {/* top vents */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} material={mats.rubber} position={[x, 0.95, 0.42]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.1, 0.035, 0.22]} />
        </mesh>
      ))}
      {/* chin vent */}
      <mesh material={mats.rubber} position={[0, -0.5, 1.2]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.32, 0.05, 0.06]} />
      </mesh>
    </group>
  );
}

/** Morph a unit sphere into a full-face helmet shell: elongated, chin bar forward, flat neck opening. */
function deform(g: THREE.SphereGeometry, k: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const ss = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const front = ss(0.05, 0.85, z);
    const lower = 1 - ss(-0.75, -0.05, y);
    let X = x * 0.93 * (1 - 0.14 * front * lower);
    let Y = y;
    let Z = z * 1.12 + 0.22 * front * lower;
    Y -= 0.04 * front * lower;
    Z -= 0.06 * ss(0.5, 0.9, -z) * ss(0.0, 0.5, y); // tail
    if (Y < -0.78) Y = -0.78 + (Y + 0.78) * 0.12;
    X *= k;
    Y *= k;
    Z *= k;
    pos.setXYZ(i, X, Y, Z);
  }
  g.computeVertexNormals();
  return g;
}

function GLBModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export default function HelmetScene({ model, active }: { model?: string | null; active: boolean }) {
  const useGlb = !!model && model.endsWith(".glb");
  const [low] = useState(() => isSoftwareGL());
  const [lite] = useState(() => isLowPower());
  return (
    <Canvas
      dpr={[1, lite ? 1.25 : 1.5]}
      frameloop={low ? "demand" : active ? "always" : "never"}
      camera={{ position: [0, 0.5, 4.8], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <ambientLight intensity={0.1} />
      <spotLight position={[-5, 3, 2]} angle={0.5} penumbra={1} intensity={70} color="#EFF952" />
      <spotLight position={[5, 1, -2]} angle={0.6} penumbra={1} intensity={60} color="#1B56E2" />
      <directionalLight position={[2, 5, 5]} intensity={1.2} />
      <Environment resolution={lite ? 64 : 256} frames={1} environmentIntensity={1.2}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} rotation-x={Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={2} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 0.5, 1]} />
        <Lightformer form="rect" intensity={4} color="#EFF952" position={[-4, 1, -3]} scale={[4, 0.6, 1]} />
        <Lightformer form="rect" intensity={4} color="#1B56E2" position={[4, -1, -3]} scale={[4, 0.6, 1]} />
      </Environment>
      <PresentationControls global={false} cursor={false} snap={false} speed={1.6} polar={[-0.35, 0.35]} azimuth={[-Infinity, Infinity]}>
        <group position={[0, 0.12, 0]}>
          <Suspense fallback={null}>{useGlb ? <GLBModel url={model!} /> : <ProceduralHelmet />}</Suspense>
        </group>
      </PresentationControls>
      <ContactShadows frames={1} resolution={lite ? 256 : 512} position={[0, -1.05, 0]} opacity={0.7} scale={5} blur={2.6} far={2} />
    </Canvas>
  );
}
