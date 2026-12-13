"use client";

import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Creates a curved, cupped, pointed petal BufferGeometry with vertex colors.
 * Optimized segment counts for mobile 60fps.
 */
export function createPetalGeometry(options: {
  length: number;
  maxWidth: number;
  arch: number;
  reflex: number;
  cupDepth: number;
  baseColor: THREE.Color;
  tipColor: THREE.Color;
  uSegs?: number;
  vSegs?: number;
}): THREE.BufferGeometry {
  const {
    length,
    maxWidth,
    arch,
    reflex,
    cupDepth,
    baseColor,
    tipColor,
    uSegs = 10,
    vSegs = 6,
  } = options;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const tempColor = new THREE.Color();

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs; // 0 (base) -> 1 (tip)
    // Organic petal silhouette: narrow base, wide belly around u=0.45, pointed tip
    const widthFactor = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const halfWidth = (maxWidth * 0.5) * widthFactor;

    // Outward radial extension & graceful reflexed tip
    const zPos = u * length;
    const yArch = Math.sin(u * Math.PI * 0.85) * arch - Math.pow(u, 2.6) * reflex;

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = (iv / vSegs) * 2 - 1; // -1 -> 1 across width
      const xPos = v * halfWidth;

      // Cupped cross-section + subtle central midrib ridge
      const cup = (1 - v * v) * cupDepth * Math.sin(u * Math.PI);
      const yPos = yArch - cup;

      positions.push(xPos, yPos, zPos);

      // Blend base color (richer near base & midrib) to tip color
      const colorMix = Math.min(1, Math.pow(u, 0.65) + Math.abs(v) * 0.25);
      tempColor.copy(baseColor).lerp(tipColor, colorMix);
      colors.push(tempColor.r, tempColor.g, tempColor.b);
    }
  }

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * (vSegs + 1) + iv;
      const b = a + vSegs + 1;
      const c = a + 1;
      const d = b + 1;

      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export interface FlowerAssets {
  lilyOuterPetal: THREE.BufferGeometry;
  lilyInnerPetal: THREE.BufferGeometry;
  jasminePetal: THREE.BufferGeometry;
  floatingPetalGeo: THREE.BufferGeometry;
  stamenStemGeo: THREE.BufferGeometry;
  antherGeo: THREE.BufferGeometry;
  jasmineCenterGeo: THREE.BufferGeometry;
  petalMaterial: THREE.MeshStandardMaterial;
  jasmineMaterial: THREE.MeshStandardMaterial;
  floatingPetalMaterial: THREE.MeshStandardMaterial;
  stamenMaterial: THREE.MeshStandardMaterial;
  antherMaterial: THREE.MeshStandardMaterial;
  jasmineCenterMaterial: THREE.MeshStandardMaterial;
}

export function useFlowerAssets(): FlowerAssets {
  return useMemo(() => {
    const lilyOuterPetal = createPetalGeometry({
      length: 0.92,
      maxWidth: 0.44,
      arch: 0.24,
      reflex: 0.34,
      cupDepth: 0.08,
      baseColor: new THREE.Color("#f48fb1"), // warm pastel rose base
      tipColor: new THREE.Color("#fff7f2"), // creamy sunlit white tip
      uSegs: 10,
      vSegs: 6,
    });

    const lilyInnerPetal = createPetalGeometry({
      length: 0.84,
      maxWidth: 0.38,
      arch: 0.28,
      reflex: 0.26,
      cupDepth: 0.09,
      baseColor: new THREE.Color("#f06292"),
      tipColor: new THREE.Color("#fffaf5"),
      uSegs: 10,
      vSegs: 6,
    });

    const jasminePetal = createPetalGeometry({
      length: 0.48,
      maxWidth: 0.24,
      arch: 0.09,
      reflex: 0.06,
      cupDepth: 0.035,
      baseColor: new THREE.Color("#ffe082"), // warm golden throat
      tipColor: new THREE.Color("#ffffff"), // pure ivory-white star petal
      uSegs: 7,
      vSegs: 4,
    });

    const floatingPetalGeo = createPetalGeometry({
      length: 0.34,
      maxWidth: 0.2,
      arch: 0.08,
      reflex: 0.05,
      cupDepth: 0.05,
      baseColor: new THREE.Color("#f8bbd0"),
      tipColor: new THREE.Color("#fff5f7"),
      uSegs: 6,
      vSegs: 4,
    });

    const stamenStemGeo = new THREE.CylinderGeometry(0.01, 0.015, 0.52, 5);
    stamenStemGeo.translate(0, 0.26, 0);

    const antherGeo = new THREE.SphereGeometry(0.034, 6, 5);
    antherGeo.scale(1.4, 0.65, 0.65);

    const jasmineCenterGeo = new THREE.CylinderGeometry(0.04, 0.028, 0.14, 7);

    const petalMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
      emissive: new THREE.Color("#ffb74d"),
      emissiveIntensity: 0.08,
    });

    const jasmineMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.02,
      side: THREE.DoubleSide,
      emissive: new THREE.Color("#fff3e0"),
      emissiveIntensity: 0.14,
    });

    const floatingPetalMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.02,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      emissive: new THREE.Color("#ffd1dc"),
      emissiveIntensity: 0.1,
    });

    const stamenMaterial = new THREE.MeshStandardMaterial({
      color: "#d4e157",
      roughness: 0.5,
    });

    const antherMaterial = new THREE.MeshStandardMaterial({
      color: "#ff8f00",
      roughness: 0.4,
      emissive: new THREE.Color("#ffb300"),
      emissiveIntensity: 0.25,
    });

    const jasmineCenterMaterial = new THREE.MeshStandardMaterial({
      color: "#ffd54f",
      roughness: 0.35,
      emissive: new THREE.Color("#ffca28"),
      emissiveIntensity: 0.3,
    });

    return {
      lilyOuterPetal,
      lilyInnerPetal,
      jasminePetal,
      floatingPetalGeo,
      stamenStemGeo,
      antherGeo,
      jasmineCenterGeo,
      petalMaterial,
      jasmineMaterial,
      floatingPetalMaterial,
      stamenMaterial,
      antherMaterial,
      jasmineCenterMaterial,
    };
  }, []);
}

const LILY_ANGLES_OUTER = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
const LILY_ANGLES_INNER = [
  Math.PI / 3,
  Math.PI,
  (Math.PI * 5) / 3,
];
const STAMEN_ANGLES = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3);
const JASMINE_ANGLES = Array.from(
  { length: 5 },
  (_, i) => (i * Math.PI * 2) / 5
);

export const LilyFlower = React.memo(function LilyFlower({
  assets,
}: {
  assets: FlowerAssets;
}) {
  return (
    <group>
      {/* Outer 3 petals */}
      {LILY_ANGLES_OUTER.map((angle, i) => (
        <group key={`outer-${i}`} rotation={[0, angle, 0]}>
          <mesh
            geometry={assets.lilyOuterPetal}
            material={assets.petalMaterial}
            rotation={[-0.35, 0, 0]}
          />
        </group>
      ))}

      {/* Inner 3 petals */}
      {LILY_ANGLES_INNER.map((angle, i) => (
        <group key={`inner-${i}`} rotation={[0, angle, 0]}>
          <mesh
            geometry={assets.lilyInnerPetal}
            material={assets.petalMaterial}
            rotation={[-0.55, 0, 0]}
            position={[0, 0.03, 0]}
          />
        </group>
      ))}

      {/* 6 Golden-tipped Stamens */}
      {STAMEN_ANGLES.map((angle, i) => (
        <group key={`stamen-${i}`} rotation={[0, angle + 0.15, 0]}>
          <group rotation={[0.32, 0, 0]}>
            <mesh
              geometry={assets.stamenStemGeo}
              material={assets.stamenMaterial}
            />
            <mesh
              geometry={assets.antherGeo}
              material={assets.antherMaterial}
              position={[0, 0.53, 0]}
            />
          </group>
        </group>
      ))}
    </group>
  );
});

export const JasmineFlower = React.memo(function JasmineFlower({
  assets,
}: {
  assets: FlowerAssets;
}) {
  return (
    <group>
      {JASMINE_ANGLES.map((angle, i) => (
        <group key={`jas-${i}`} rotation={[0, angle, 0]}>
          <mesh
            geometry={assets.jasminePetal}
            material={assets.jasmineMaterial}
            rotation={[-0.18, 0, 0]}
          />
        </group>
      ))}
      <mesh
        geometry={assets.jasmineCenterGeo}
        material={assets.jasmineCenterMaterial}
        position={[0, 0.03, 0]}
      />
    </group>
  );
});

/**
 * Generates a soft circular radial glow texture for pollen dust & sunbeams.
 */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(255, 252, 220, 1)");
    grad.addColorStop(0.35, "rgba(255, 224, 130, 0.75)");
    grad.addColorStop(0.7, "rgba(255, 193, 7, 0.2)");
    grad.addColorStop(1, "rgba(255, 193, 7, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft sunbeam ray texture for additive light rays.
 */
export function createSunbeamTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "rgba(255, 245, 180, 0.55)");
    grad.addColorStop(0.4, "rgba(255, 220, 130, 0.22)");
    grad.addColorStop(1, "rgba(255, 210, 120, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soften horizontal edges
    const hGrad = ctx.createLinearGradient(0, 0, w, 0);
    hGrad.addColorStop(0, "rgba(0,0,0,1)");
    hGrad.addColorStop(0.5, "rgba(0,0,0,0)");
    hGrad.addColorStop(1, "rgba(0,0,0,1)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
