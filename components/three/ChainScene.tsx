"use client";
/**
 * "THE CHAIN" — real-time hero scene.
 * Instanced chain (inner plates, outer plates, rollers, pins) running around two sprockets.
 * - Load: links fly in from scattered positions and lock into the loop (staggered, ease-out)
 * - Scroll (progress 0→1): chain drives around the sprockets, camera dollies in + orbits,
 *   then pulls back for the SECTOR 46 wordmark (wordmark itself is an HTML overlay in <Hero>)
 * - Mouse: subtle parallax tilt
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { isLowPower } from "@/lib/gpu";

/**
 * Offline capture mode (tools/capture_sequence.py): renders the scene deterministically from
 * `progress` alone — no idle drive, no fly-in, no particles, no pointer — at full quality, so the
 * frames can be exported as the phone hero image sequence.
 */
const CAPTURE = typeof window !== "undefined" && !!(window as Window & { __heroCapture?: boolean }).__heroCapture;
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { buildChainPath, plateGeometry, sprocketGeometry } from "./chainPath";
import type { ProgressRef } from "@/lib/heroProgress";

const LIME = new THREE.Color("#EFF952");
const BLUE = new THREE.Color("#1B56E2");

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutBack = (x: number) => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

/* ───────────────────────────── Chain ───────────────────────────── */

interface Fly {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  delay: number;
}

function Chain({ progress, reduced, startAt, lite }: { progress: ProgressRef; reduced: boolean; startAt: React.RefObject<number | null>; lite: boolean }) {
  const path = useMemo(() => buildChainPath({ pitch: 0.5, rearTeeth: 28, frontTeeth: 14, approxDistance: 5.6 }), []);
  const N = path.links;
  const P = path.pitch;

  const geo = useMemo(() => {
    const roller = new THREE.CylinderGeometry(0.13, 0.13, 0.34, 24, 1);
    roller.rotateX(Math.PI / 2);
    const pin = new THREE.CylinderGeometry(0.055, 0.055, 0.8, 12, 1);
    pin.rotateX(Math.PI / 2);
    return {
      inner: plateGeometry(P, 0.19, 0.13, 0.05),
      outer: plateGeometry(P, 0.21, 0.145, 0.05),
      roller,
      pin,
      rear: sprocketGeometry(path.rear.teeth, path.rear.r, 0.14, 0.13, 6),
      front: sprocketGeometry(path.front.teeth, path.front.r, 0.14, 0.13, 5),
    };
  }, [P, path]);

  const mat = useMemo(
    () => lite
      ? {
          // phones: standard PBR (no clearcoat pass) — visually close, far cheaper
          plate: new THREE.MeshStandardMaterial({ color: "#b9bec8", metalness: 1, roughness: 0.3 }),
          roller: new THREE.MeshStandardMaterial({ color: "#d4d7de", metalness: 1, roughness: 0.22 }),
          pin: new THREE.MeshStandardMaterial({ color: "#e6e8ec", metalness: 1, roughness: 0.18 }),
          sprocket: new THREE.MeshStandardMaterial({ color: "#9ea3ad", metalness: 1, roughness: 0.32 }),
        }
      : ({
      plate: new THREE.MeshPhysicalMaterial({ color: "#b9bec8", metalness: 1, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
      roller: new THREE.MeshPhysicalMaterial({ color: "#d4d7de", metalness: 1, roughness: 0.22 }),
      pin: new THREE.MeshPhysicalMaterial({ color: "#e6e8ec", metalness: 1, roughness: 0.18 }),
      sprocket: new THREE.MeshPhysicalMaterial({ color: "#9ea3ad", metalness: 1, roughness: 0.32, clearcoat: 0.3 }),
    }),
    [lite]
  );

  const innerRef = useRef<THREE.InstancedMesh>(null);
  const outerRef = useRef<THREE.InstancedMesh>(null);
  const rollerRef = useRef<THREE.InstancedMesh>(null);
  const pinRef = useRef<THREE.InstancedMesh>(null);
  const rearRef = useRef<THREE.Mesh>(null);
  const frontRef = useRef<THREE.Mesh>(null);

  // scattered start states, one per link (plates/roller/pin of a link travel together)
  const fly = useMemo<Fly[]>(() => {
    const rnd = mulberry(46);
    return Array.from({ length: N }, (_, i) => {
      const dir = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 1.6 - 0.3).normalize();
      const dist = 7 + rnd() * 9;
      return {
        pos: dir.multiplyScalar(dist),
        quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)),
        delay: (i / N) * 0.9 + rnd() * 0.35,
      };
    });
  }, [N]);

  const tmp = useMemo(
    () => ({
      pins: Array.from({ length: N }, () => new THREE.Vector2()),
      tan: new THREE.Vector2(),
      m: new THREE.Matrix4(),
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      tq: new THREE.Quaternion(),
      s: new THREE.Vector3(1, 1, 1),
      z: new THREE.Vector3(0, 0, 1),
    }),
    [N]
  );

  const drive = useRef(0);

  useFrame((state, dt) => {
    const t0 = startAt.current;
    if (t0 == null) return;
    const t = state.clock.elapsedTime - t0;
    const p = progress.value;

    // chain drive: gentle idle + scroll-coupled travel
    const idle = reduced || CAPTURE ? 0 : Math.min(dt, 0.05) * 0.35;
    drive.current += idle;
    const offset = drive.current + p * path.length * 1.15;

    for (let i = 0; i < N; i++) path.sample(offset + i * P, tmp.pins[i], tmp.tan);

    const assemble = (i: number) => (reduced || CAPTURE ? 1 : easeOutExpo(clamp01((t - fly[i].delay) / 1.5)));

    const place = (
      mesh: THREE.InstancedMesh,
      idx: number,
      link: number,
      x: number,
      y: number,
      z: number,
      angle: number
    ) => {
      const k = assemble(link);
      tmp.tq.setFromAxisAngle(tmp.z, angle);
      if (k < 1) {
        const f = fly[link];
        tmp.p.set(f.pos.x + (x - f.pos.x) * k, f.pos.y + (y - f.pos.y) * k, f.pos.z + (z - f.pos.z) * k);
        tmp.q.copy(f.quat).slerp(tmp.tq, k);
      } else {
        tmp.p.set(x, y, z);
        tmp.q.copy(tmp.tq);
      }
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(idx, tmp.m);
    };

    const inner = innerRef.current!;
    const outer = outerRef.current!;
    const roller = rollerRef.current!;
    const pin = pinRef.current!;
    let ii = 0;
    let oi = 0;
    for (let j = 0; j < N; j++) {
      const a = tmp.pins[j];
      const b = tmp.pins[(j + 1) % N];
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (j % 2 === 0) {
        place(inner, ii++, j, cx, cy, 0.215, ang);
        place(inner, ii++, j, cx, cy, -0.215, ang);
      } else {
        place(outer, oi++, j, cx, cy, 0.3, ang);
        place(outer, oi++, j, cx, cy, -0.3, ang);
      }
      place(roller, j, j, a.x, a.y, 0, ang);
      place(pin, j, j, a.x, a.y, 0, ang);
    }
    inner.instanceMatrix.needsUpdate = true;
    outer.instanceMatrix.needsUpdate = true;
    roller.instanceMatrix.needsUpdate = true;
    pin.instanceMatrix.needsUpdate = true;

    // sprockets: scale/spin in, then stay meshed with the chain
    const ks = reduced ? 1 : easeOutBack(clamp01(t / 1.1));
    const spinIn = (1 - (reduced ? 1 : easeOutExpo(clamp01(t / 1.6)))) * 2.4;
    if (rearRef.current) {
      rearRef.current.rotation.z = path.rearAngle(offset) + spinIn;
      rearRef.current.scale.setScalar(Math.max(0.001, ks));
    }
    if (frontRef.current) {
      frontRef.current.rotation.z = path.frontAngle(offset) - spinIn * 1.6;
      frontRef.current.scale.setScalar(Math.max(0.001, ks));
    }
  });

  return (
    <group>
      <instancedMesh ref={innerRef} args={[geo.inner, mat.plate, N]} frustumCulled={false} />
      <instancedMesh ref={outerRef} args={[geo.outer, mat.plate, N]} frustumCulled={false} />
      <instancedMesh ref={rollerRef} args={[geo.roller, mat.roller, N]} frustumCulled={false} />
      <instancedMesh ref={pinRef} args={[geo.pin, mat.pin, N]} frustumCulled={false} />
      <mesh ref={rearRef} geometry={geo.rear} material={mat.sprocket} position={[path.rear.c.x, path.rear.c.y, 0]} scale={0.001} />
      <mesh ref={frontRef} geometry={geo.front} material={mat.sprocket} position={[path.front.c.x, path.front.c.y, 0]} scale={0.001} />
      {/* hubs */}
      <mesh position={[path.rear.c.x, path.rear.c.y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.pin}>
        <cylinderGeometry args={[path.rear.r * 0.17, path.rear.r * 0.17, 0.6, 32]} />
      </mesh>
      <mesh position={[path.front.c.x, path.front.c.y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.pin}>
        <cylinderGeometry args={[path.front.r * 0.17, path.front.r * 0.17, 0.6, 32]} />
      </mesh>
    </group>
  );
}

/* ─────────────────────────── Particles ─────────────────────────── */

function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speed } = useMemo(() => {
    const rnd = mulberry(7);
    const positions = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rnd() * 2 - 1) * 14;
      positions[i * 3 + 1] = (rnd() * 2 - 1) * 8;
      positions[i * 3 + 2] = (rnd() * 2 - 1) * 7;
      speed[i] = 0.04 + rnd() * 0.12;
    }
    return { positions, speed };
  }, [count]);

  useFrame((s, dt) => {
    const g = ref.current?.geometry;
    if (!g) return;
    const a = g.attributes.position.array as Float32Array;
    const d = Math.min(dt, 0.05);
    for (let i = 0; i < count; i++) {
      a[i * 3 + 1] += speed[i] * d;
      a[i * 3] += Math.sin(s.clock.elapsedTime * 0.3 + i) * 0.02 * d;
      if (a[i * 3 + 1] > 8) a[i * 3 + 1] = -8;
    }
    g.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#9a9a9a" transparent opacity={0.55} depthWrite={false} sizeAttenuation />
    </points>
  );
}

function Sparks({ count, origin }: { count: number; origin: [number, number, number] }) {
  const ref = useRef<THREE.Points>(null);
  const state = useMemo(() => {
    const rnd = mulberry(99);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    for (let i = 0; i < count; i++) life[i] = rnd() * 1.5;
    return { pos, col, vel, life, rnd };
  }, [count]);

  useFrame((_, dt) => {
    const g = ref.current?.geometry;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const { pos, col, vel, life, rnd } = state;
    for (let i = 0; i < count; i++) {
      life[i] -= d;
      if (life[i] <= 0) {
        life[i] = 0.6 + rnd() * 1.2;
        pos[i * 3] = origin[0] + (rnd() - 0.5) * 0.6;
        pos[i * 3 + 1] = origin[1] + (rnd() - 0.5) * 0.3;
        pos[i * 3 + 2] = origin[2] + (rnd() - 0.5) * 0.6;
        vel[i * 3] = 0.8 + rnd() * 2.2;
        vel[i * 3 + 1] = 0.4 + rnd() * 1.8;
        vel[i * 3 + 2] = (rnd() - 0.5) * 1.5;
      }
      vel[i * 3 + 1] -= 2.2 * d; // gravity
      pos[i * 3] += vel[i * 3] * d;
      pos[i * 3 + 1] += vel[i * 3 + 1] * d;
      pos[i * 3 + 2] += vel[i * 3 + 2] * d;
      const b = Math.min(1, life[i]) * 1.6;
      const lime = i % 3 !== 0;
      col[i * 3] = (lime ? LIME.r : 1) * b;
      col[i * 3 + 1] = (lime ? LIME.g : 0.85) * b;
      col[i * 3 + 2] = (lime ? LIME.b : 0.6) * b;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[state.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[state.col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </points>
  );
}

/* ─────────────────────────── Camera rig ─────────────────────────── */

interface Key {
  at: number;
  pos: [number, number, number];
  look: [number, number, number];
}

const KEYS_DESKTOP: Key[] = [
  { at: 0, pos: [-2.2, 1.8, 13.5], look: [-6.4, 0.4, 0] },
  { at: 0.48, pos: [-6.8, 3.6, 3.2], look: [-2.6, 1.2, 0] },
  { at: 1, pos: [0.2, -1.4, 17.5], look: [-0.2, 2.9, 0] },
];
const KEYS_MOBILE: Key[] = [
  { at: 0, pos: [-0.4, 3.4, 27], look: [-0.4, -7.4, 0] },
  { at: 0.48, pos: [-5.8, 3.4, 4.6], look: [-2.6, 1.0, 0] },
  { at: 1, pos: [-0.4, -2, 30], look: [-0.4, 3.6, 0] },
];

function CameraRig({ progress, mobile, reduced }: { progress: ProgressRef; mobile: boolean; reduced: boolean }) {
  const { camera } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const eased = useRef({ x: 0, y: 0, p: 0 });
  const v = useMemo(
    () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), la: new THREE.Vector3(), lb: new THREE.Vector3(), rel: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }),
    []
  );

  useEffect(() => {
    if (mobile || reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mobile, reduced]);

  useFrame((_, dt) => {
    const keys = mobile ? KEYS_MOBILE : KEYS_DESKTOP;
    const e = eased.current;
    const d = Math.min(dt, 0.05);
    if (reduced || CAPTURE) e.p = progress.value;
    else e.p += (progress.value - e.p) * Math.min(1, d * 6);
    e.x += (pointer.current.x - e.x) * Math.min(1, d * 3);
    e.y += (pointer.current.y - e.y) * Math.min(1, d * 3);

    const p = e.p;
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].at) i++;
    const k0 = keys[i];
    const k1 = keys[i + 1];
    const f = smooth(clamp01((p - k0.at) / (k1.at - k0.at)));
    v.a.set(...k0.pos).lerp(v.b.set(...k1.pos), f);
    v.la.set(...k0.look).lerp(v.lb.set(...k1.look), f);

    // orbit sweep while dollying in (adds rotational motion through the middle of the scroll)
    const orbit = Math.sin(Math.PI * clamp01(p / 0.75)) * 0.55;
    v.rel.copy(v.a).sub(v.la).applyAxisAngle(v.up, orbit);
    v.a.copy(v.la).add(v.rel);

    // mouse parallax
    v.a.x += e.x * 0.6;
    v.a.y += -e.y * 0.35;

    camera.position.copy(v.a);
    camera.lookAt(v.la);
  });
  return null;
}

/** In on-demand mode (reduced motion / software GL) re-render only when the page scrolls. */
function ScrollInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => invalidate());
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [invalidate]);
  return null;
}

/* ─────────────────────────── Scene root ─────────────────────────── */

function Scene({
  progress,
  mobile,
  reduced,
  fx,
  lite,
  onReady,
}: {
  progress: ProgressRef;
  mobile: boolean;
  reduced: boolean;
  fx: boolean;
  lite: boolean;
  onReady?: () => void;
}) {
  const startAt = useRef<number | null>(null);
  const tilt = useRef<THREE.Group>(null);
  const frames = useRef(0);

  useFrame((s) => {
    if (startAt.current == null) startAt.current = s.clock.elapsedTime + 0.15;
    frames.current++;
    if (frames.current === (reduced ? 1 : 3)) onReady?.();
    if (tilt.current) tilt.current.rotation.y = CAPTURE ? 0 : Math.sin(s.clock.elapsedTime * 0.25) * 0.04;
  });

  return (
    <>
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#000000", 12, 34]} />

      <ambientLight intensity={0.06} />
      {/* lime rim from the left, blue fill from the right */}
      <spotLight position={[-10, 5, 3]} angle={0.55} penumbra={1} intensity={420} distance={40} color={LIME} />
      <pointLight position={[9, -3, 6]} intensity={90} distance={30} color={BLUE} />
      <spotLight position={[3, 9, 9]} angle={0.7} penumbra={1} intensity={260} distance={40} color="#ffffff" />
      <directionalLight position={[2, 8, 6]} intensity={0.6} />

      {/* Studio HDRI built from light-formers (no network fetch) */}
      <Environment resolution={lite ? 64 : 256} frames={1} background={false} environmentIntensity={1.5}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[14, 2, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-7, 1, 3]} rotation-y={Math.PI / 2} scale={[8, 0.6, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[7, -1, 3]} rotation-y={-Math.PI / 2} scale={[8, 0.6, 1]} />
        <Lightformer form="rect" intensity={3} color={LIME} position={[-6, 2, -4]} scale={[6, 1, 1]} />
        <Lightformer form="rect" intensity={3} color={BLUE} position={[6, -2, -4]} scale={[6, 1, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[0, 0, 8]} scale={6} />
      </Environment>

      <CameraRig progress={progress} mobile={mobile} reduced={reduced} />
      {reduced && <ScrollInvalidator />}

      <group ref={tilt} rotation={[0.12, -0.32, 0.02]}>
        <Chain progress={progress} reduced={reduced} startAt={startAt} lite={lite} />
        {!reduced && !CAPTURE && <Sparks count={lite ? 18 : 70} origin={[2.9, -1.0, 0.2]} />}
      </group>
      {!reduced && !CAPTURE && <Dust count={lite ? 90 : 520} />}

      {fx && !reduced && !lite && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.55} luminanceSmoothing={0.25} />
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={new THREE.Vector2(mobile ? 0 : 0.0007, mobile ? 0 : 0.0007)}
            radialModulation={false}
            modulationOffset={0}
          />
          <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.04} />
          <Vignette offset={0.28} darkness={0.85} />
        </EffectComposer>
      )}
    </>
  );
}

export default function ChainCanvas({
  progress,
  active,
  mobile,
  reduced,
  onReady,
  onTooSlow,
}: {
  progress: ProgressRef;
  active: boolean;
  mobile: boolean;
  reduced: boolean;
  onReady?: () => void;
  onTooSlow?: () => void;
}) {
  const [lite] = useState(() => !CAPTURE && (mobile || isLowPower()));
  const [dpr, setDpr] = useState(CAPTURE ? 2 : lite ? 1 : 1.5);
  const [fx, setFx] = useState(true);

  useLayoutEffect(() => setDpr(CAPTURE ? 2 : lite ? 1 : 1.5), [lite]);

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={reduced ? "demand" : active ? "always" : "never"}
      camera={{ fov: mobile ? 42 : 34, near: 0.1, far: 80, position: [0, 0, 12] }}
      gl={{ antialias: lite, alpha: false, powerPreference: "high-performance", stencil: false, depth: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerformanceMonitor
        onDecline={() => {
          if (CAPTURE) return;
          setDpr(1);
          setFx(false);
        }}
        onIncline={() => {
          setDpr(lite ? 1.25 : 1.5);
          setFx(true);
        }}
        flipflops={3}
        onFallback={() => {
          if (CAPTURE) return;
          setDpr(1);
          setFx(false);
        }}
      >
        <Scene progress={progress} mobile={mobile} reduced={reduced} fx={fx} lite={lite} onReady={onReady} />
        {lite && onTooSlow && <FpsGuard onTooSlow={onTooSlow} />}
      </PerformanceMonitor>
    </Canvas>
  );
}

/* deterministic random so the assembly looks the same every load */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Last-resort switch for very weak phones: ignores the first 6 s (shader compile,
 * image decoding, fly-in), then only gives up if the frame rate stays under 18 fps
 * for 8 s straight. Normal phones never hit this, so the chain keeps moving.
 */
function FpsGuard({ onTooSlow }: { onTooSlow: () => void }) {
  const t0 = useRef<number | null>(null);
  const win = useRef({ start: 0, frames: 0, bad: 0, done: false, last: 0 });
  useFrame((s) => {
    const now = s.clock.elapsedTime;
    if (t0.current == null) t0.current = now;
    const w = win.current;
    // render loop was paused (hero off-screen / tab hidden) → start a fresh window
    if (now - w.last > 0.5) w.start = 0;
    w.last = now;
    if (w.done || now - t0.current < 6 || document.hidden) return;
    if (!w.start) w.start = now;
    w.frames++;
    if (now - w.start >= 2) {
      const fps = w.frames / (now - w.start);
      w.bad = fps < 18 ? w.bad + 1 : 0;
      w.start = now;
      w.frames = 0;
      if (w.bad >= 4) {
        w.done = true;
        onTooSlow();
      }
    }
  });
  return null;
}
