import * as THREE from 'three';

/**
 * Scientific Instrument PBR Material Library
 * Provides high-fidelity MeshStandardMaterial and MeshPhysicalMaterial instances
 * configured for precision optics, brushed alloys, and biological specimens.
 */

// Procedural micro-noise roughness / normal maps
function createMicroBumpMap(size = 256, intensity = 0.5): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() * 255 * intensity + (1 - intensity) * 128) | 0;
    data[i] = noise;
    data[i + 1] = noise;
    data[i + 2] = noise;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

const sharedMicroBump = typeof document !== 'undefined' ? createMicroBumpMap(128, 0.25) : null;

export const ScientificMaterials = {
  // Brushed Aluminum / Aerospace Alloy
  brushedAluminum: () =>
    new THREE.MeshStandardMaterial({
      color: 0xd8dde4,
      metalness: 0.88,
      roughness: 0.26,
      bumpMap: sharedMicroBump || undefined,
      bumpScale: 0.002,
    }),

  // Anodized Dark Metal / Carbon Body
  anodizedObsidian: () =>
    new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.72,
      roughness: 0.38,
    }),

  // Precision Optical Glass (Refraction + Dispersion)
  opticalGlass: (tint = 0xffffff) =>
    new THREE.MeshPhysicalMaterial({
      color: tint,
      metalness: 0.05,
      roughness: 0.06,
      transmission: 0.94,
      ior: 1.52, // Crown glass
      thickness: 1.2,
      transparent: true,
      opacity: 0.98,
      reflectivity: 0.5,
    }),

  // Pure Copper Coils / Conductors
  copperCoil: () =>
    new THREE.MeshStandardMaterial({
      color: 0xc87d4a,
      metalness: 0.92,
      roughness: 0.24,
    }),

  // Polished Chrome / Mirror Joint
  chromeMirror: () =>
    new THREE.MeshStandardMaterial({
      color: 0xe8eef5,
      metalness: 0.98,
      roughness: 0.1,
    }),

  // Organic Tissue / Membrane (Biomedical with Sheen)
  organicTissue: (baseColor = 0xdc586d) =>
    new THREE.MeshPhysicalMaterial({
      color: baseColor,
      metalness: 0.02,
      roughness: 0.35,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xff88a3),
    }),

  // Cellular Lipids / Translucent Membrane
  cellularMembrane: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x58c0c4,
      metalness: 0.05,
      roughness: 0.2,
      transmission: 0.65,
      thickness: 0.8,
      transparent: true,
      opacity: 0.85,
      clearcoat: 0.3,
    }),

  // Laser / Photonic Beam (Glow Material)
  photonicLaser: (hex = 0x60a5fa, intensity = 2.5) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: intensity,
      toneMapped: false,
    }),

  // Scientific Force Vector (Semantics: Velocity=Cyan, Force=Amber, Acceleration=Violet)
  vectorArrow: (type: 'velocity' | 'force' | 'field' = 'force') => {
    const colors = {
      velocity: 0x38bdf8, // Cyan
      force: 0xf59e0b,    // Amber/Gold
      field: 0xa855f7,    // Violet
    };
    return new THREE.MeshStandardMaterial({
      color: colors[type],
      emissive: new THREE.Color(colors[type]),
      emissiveIntensity: 0.7,
      metalness: 0.3,
      roughness: 0.2,
    });
  },
};

/**
 * Helper to dynamically attach clipping planes to any mesh hierarchy.
 */
export function setHierarchyClipping(root: THREE.Object3D, planes: THREE.Plane[]) {
  root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          m.clippingPlanes = planes;
          m.clipShadows = true;
          m.needsUpdate = true;
        });
      } else if (mesh.material) {
        mesh.material.clippingPlanes = planes;
        mesh.material.clipShadows = true;
        mesh.material.needsUpdate = true;
      }
    }
  });
}

/**
 * Helper to smoothly translate children outward for Exploded View.
 * Computes original positions if not already cached in userData.
 */
export function applyExplodedView(root: THREE.Object3D, explodeFactor: number) {
  root.children.forEach((child) => {
    if (!child.userData.originalPosition) {
      child.userData.originalPosition = child.position.clone();
      const radial = child.position.clone();
      if (radial.lengthSq() < 0.001) {
        // Fallback outward vector
        radial.set(
          (Math.random() - 0.5) * 2,
          Math.random() + 0.5,
          (Math.random() - 0.5) * 2
        );
      }
      child.userData.radialDirection = radial.normalize();
    }

    const orig = child.userData.originalPosition as THREE.Vector3;
    const dir = child.userData.radialDirection as THREE.Vector3;
    const distance = explodeFactor * 3.5;

    child.position.copy(orig).addScaledVector(dir, distance);
  });
}
