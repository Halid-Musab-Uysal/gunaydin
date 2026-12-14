"use client";

import React, { useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  useFlowerAssets,
  LilyFlower,
  JasmineFlower,
  createSoftGlowTexture,
  createSunbeamTexture,
} from "./ProceduralFlowers";

function createSeededRandom(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface BurstItem {
  id: number;
  kind: "lily" | "jasmine" | "petal";
  targetPos: [number, number, number];
  baseRot: [number, number, number];
  rotSpeed: [number, number, number];
  targetScale: number;
  floatSpeed: number;
  floatAmp: number;
  phaseOffset: number;
  delay: number;
}

function Sunbeams({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef<number | null>(null);
  const beamTex = useMemo(() => createSunbeamTexture(), []);

  const beams = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2,
      width: 1.4 + (i % 3) * 0.55,
      length: 9 + (i % 2) * 3,
      opacity: 0.28 + (i % 3) * 0.08,
    }));
  }, []);

  useEffect(() => {
    if (!active) {
      startTimeRef.current = null;
      if (groupRef.current) {
        groupRef.current.scale.setScalar(0.01);
      }
    }
  }, [active]);

  useFrame((state, delta) => {
    if (!groupRef.current || !active) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const t = state.clock.elapsedTime - startTimeRef.current;
    const expand = 1 - Math.exp(-t * 2.8);
    groupRef.current.scale.setScalar(expand);
    groupRef.current.rotation.z += delta * 0.06;
  });

  return (
    <group ref={groupRef} position={[0, 0.3, -3.5]} scale={0.01}>
      {beams.map((b, i) => (
        <group key={i} rotation={[0, 0, b.angle]}>
          <mesh position={[0, b.length * 0.5, 0]}>
            <planeGeometry args={[b.width, b.length]} />
            <meshBasicMaterial
              map={beamTex}
              transparent
              opacity={b.opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PollenParticles({ active }: { active: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const startTimeRef = useRef<number | null>(null);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const { viewport } = useThree();

  const count = 200;

  const { initialDirs, speeds, phases, positions } = useMemo(() => {
    const rand = createSeededRandom(20261213);
    const dirs = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);
    const pos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 1.2 + rand() * 3.8;

      dirs[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r * 1.25;
      dirs[i * 3 + 2] = (rand() - 0.35) * 4.5;

      spd[i] = 0.35 + rand() * 0.65;
      phs[i] = rand() * Math.PI * 2;

      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;
    }

    return {
      initialDirs: dirs,
      speeds: spd,
      phases: phs,
      positions: pos,
    };
  }, []);

  useEffect(() => {
    if (!active) {
      startTimeRef.current = null;
    }
  }, [active]);

  useFrame((state) => {
    if (!pointsRef.current || !active) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }

    const t = state.clock.elapsedTime - startTimeRef.current;
    const burst = 1 - Math.exp(-t * 2.2);
    const spreadX = Math.max(1, viewport.width / 4.5);
    const spreadY = Math.max(1, viewport.height / 5.5);

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const phase = phases[i];
      const spd = speeds[i];

      const baseX = initialDirs[ix] * spreadX * burst;
      const baseY = initialDirs[ix + 1] * spreadY * burst;
      const baseZ = initialDirs[ix + 2] * burst;

      // Gentle upward drift and shimmer after burst
      const driftY = ((t * 0.22 * spd + phase) % 3) - 1.5;
      arr[ix] = baseX + Math.sin(t * 0.9 * spd + phase) * 0.28;
      arr[ix + 1] =
        baseY + Math.cos(t * 0.75 * spd + phase) * 0.22 + driftY * 0.25;
      arr[ix + 2] = baseZ + Math.sin(t * 0.6 + phase) * 0.15;
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        map={glowTex}
        size={0.28}
        transparent
        opacity={active ? 0.9 : 0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
        color="#fff4b8"
      />
    </points>
  );
}

type DensityMode = "light" | "normal" | "dense";

function FlowerBurstGroup({
  active,
  density = "normal",
}: {
  active: boolean;
  density?: DensityMode;
}) {
  const assets = useFlowerAssets();
  const { viewport } = useThree();
  const itemRefs = useRef<(THREE.Group | null)[]>([]);
  const startTimeRef = useRef<number | null>(null);

  const items: BurstItem[] = useMemo(() => {
    const rand = createSeededRandom(987654);
    const list: BurstItem[] = [];
    let id = 0;

    const lilyCount = density === "light" ? 8 : density === "dense" ? 18 : 13;
    const jasmineCount =
      density === "light" ? 12 : density === "dense" ? 28 : 20;
    const petalCount = density === "light" ? 16 : density === "dense" ? 36 : 26;

    // Lilies (zambak) framing the scene
    for (let i = 0; i < lilyCount; i++) {
      const angle = (i / lilyCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      // Keep slightly away from dead-center text while still filling screen
      const radius = 0.65 + rand() * 0.85;
      const x = Math.cos(angle) * radius * 2.2;
      const y = Math.sin(angle) * radius * 3.1;
      const z = -1.8 + rand() * 3.2;

      list.push({
        id: id++,
        kind: "lily",
        targetPos: [x, y, z],
        baseRot: [
          0.4 + (rand() - 0.5) * 1.1,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.9,
        ],
        rotSpeed: [
          (rand() - 0.5) * 0.25,
          (rand() - 0.5) * 0.3,
          (rand() - 0.5) * 0.2,
        ],
        targetScale: 0.58 + rand() * 0.42,
        floatSpeed: 0.6 + rand() * 0.5,
        floatAmp: 0.16 + rand() * 0.14,
        phaseOffset: rand() * Math.PI * 2,
        delay: rand() * 0.14,
      });
    }

    // Jasmines (yasemin)
    for (let i = 0; i < jasmineCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 0.45 + rand() * 1.1;
      const x = Math.cos(angle) * radius * 2.4;
      const y = Math.sin(angle) * radius * 3.4;
      const z = -2.2 + rand() * 3.8;

      list.push({
        id: id++,
        kind: "jasmine",
        targetPos: [x, y, z],
        baseRot: [
          0.5 + (rand() - 0.5) * 1.4,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 1.2,
        ],
        rotSpeed: [
          (rand() - 0.5) * 0.35,
          (rand() - 0.5) * 0.4,
          (rand() - 0.5) * 0.3,
        ],
        targetScale: 0.52 + rand() * 0.42,
        floatSpeed: 0.75 + rand() * 0.55,
        floatAmp: 0.18 + rand() * 0.16,
        phaseOffset: rand() * Math.PI * 2,
        delay: rand() * 0.18,
      });
    }

    // Floating petals
    for (let i = 0; i < petalCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 0.35 + rand() * 1.25;
      const x = Math.cos(angle) * radius * 2.5;
      const y = Math.sin(angle) * radius * 3.5;
      const z = -2.0 + rand() * 4.0;

      list.push({
        id: id++,
        kind: "petal",
        targetPos: [x, y, z],
        baseRot: [
          rand() * Math.PI,
          rand() * Math.PI * 2,
          rand() * Math.PI,
        ],
        rotSpeed: [
          (rand() - 0.5) * 0.9,
          (rand() - 0.5) * 0.9,
          (rand() - 0.5) * 0.7,
        ],
        targetScale: 0.6 + rand() * 0.5,
        floatSpeed: 0.8 + rand() * 0.7,
        floatAmp: 0.22 + rand() * 0.2,
        phaseOffset: rand() * Math.PI * 2,
        delay: rand() * 0.22,
      });
    }

    return list;
  }, [density]);

  useEffect(() => {
    if (!active) {
      startTimeRef.current = null;
      itemRefs.current.forEach((group) => {
        if (group) {
          group.position.set(0, 0, 0);
          group.scale.setScalar(0.001);
        }
      });
    }
  }, [active]);

  useFrame((state) => {
    if (!active) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }

    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    // Scale horizontal/vertical spread to fit both portrait mobile & desktop nicely
    const scaleX = Math.min(1.45, Math.max(0.72, viewport.width / 5.2));
    const scaleY = Math.min(1.35, Math.max(0.85, viewport.height / 7.5));

    items.forEach((item, idx) => {
      const group = itemRefs.current[idx];
      if (!group) return;

      const localT = Math.max(0, elapsed - item.delay);
      // Fast joyful burst outward (0 -> 1)
      const burst = 1 - Math.exp(-localT * 2.65);

      // Gentle pop-in bloom scale
      const scaleEase = Math.min(
        1,
        1 - Math.exp(-localT * 3.8) + Math.sin(Math.min(localT, 0.8) * Math.PI) * 0.1
      );
      group.scale.setScalar(Math.max(0.001, item.targetScale * scaleEase));

      const tx = item.targetPos[0] * scaleX * burst;
      const ty = item.targetPos[1] * scaleY * burst;
      const tz = item.targetPos[2] * burst;

      // Graceful floating sway
      const swayX =
        Math.sin(localT * item.floatSpeed + item.phaseOffset) * item.floatAmp;
      const swayY =
        Math.cos(localT * item.floatSpeed * 0.85 + item.phaseOffset) *
        item.floatAmp;

      group.position.set(tx + swayX, ty + swayY, tz);

      group.rotation.set(
        item.baseRot[0] + localT * item.rotSpeed[0],
        item.baseRot[1] + localT * item.rotSpeed[1],
        item.baseRot[2] + localT * item.rotSpeed[2]
      );
    });
  });

  return (
    <group>
      {items.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          scale={0.001}
        >
          {item.kind === "lily" && <LilyFlower assets={assets} />}
          {item.kind === "jasmine" && <JasmineFlower assets={assets} />}
          {item.kind === "petal" && (
            <mesh
              geometry={assets.floatingPetalGeo}
              material={assets.floatingPetalMaterial}
            />
          )}
        </group>
      ))}
    </group>
  );
}

interface MorningSurpriseSceneProps {
  active: boolean;
  density?: DensityMode;
}

export default function MorningSurpriseScene({
  active,
  density = "normal",
}: MorningSurpriseSceneProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 h-dvh w-screen">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8.5], fov: 50 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        {/* Warm morning sunlight */}
        <ambientLight intensity={1.15} color="#fff3e0" />
        <directionalLight
          position={[3, 5, 6]}
          intensity={1.65}
          color="#ffe082"
        />
        <pointLight
          position={[0, 0, 3]}
          intensity={2.2}
          distance={16}
          color="#ffecb3"
        />
        <pointLight
          position={[-4, -3, 2]}
          intensity={0.9}
          distance={14}
          color="#f8bbd0"
        />

        <Sunbeams active={active} />
        <FlowerBurstGroup active={active} density={density} />
        <PollenParticles active={active} />
      </Canvas>
    </div>
  );
}
