import * as THREE from 'three';
import type { ProceduralSurfaceTexture } from '../types/simulation';
import {
  createBrushedMetalTexture,
  createEarthSurfaceTexture,
  createGasGiantTexture,
  createLavaTexture,
  createMarsSurfaceTexture,
  createMyocardiumPBRSet,
  createPolishedWoodTexture,
  createVolcanoRockTexture,
} from './proceduralTextures';

export type LayerTag = 'outer' | 'internal' | 'field';

export type ParticleUpdater = (
  dt: number,
  elapsed: number,
  params: Record<string, number>
) => void;

export interface CreateMaterialOptions {
  color?: string | number;
  emissive?: string | number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  transmission?: number;
  thickness?: number;
  opacity?: number;
  texture?: ProceduralSurfaceTexture;
  doubleSided?: boolean;
  wireframe?: boolean;
}

export interface CreateParticleFlowOptions {
  origin?: [number, number, number];
  direction?: [number, number, number];
  spread?: number;
  speed?: number;
  gravity?: number;
  size?: number;
  colorStart?: string | number;
  colorEnd?: string | number;
  linkedParam?: string;
}

// Pre-allocated scratch objects for zero per-frame GC in particle flows
const _vA = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export function createSurfaceTexture(
  texType: ProceduralSurfaceTexture | undefined,
  maxAnisotropy: number
): THREE.Texture | null {
  switch (texType) {
    case 'mars_craters':
      return createMarsSurfaceTexture(maxAnisotropy);
    case 'earth_continents':
      return createEarthSurfaceTexture(maxAnisotropy);
    case 'volcano_rock':
      return createVolcanoRockTexture(maxAnisotropy);
    case 'lava_glow':
      return createLavaTexture(maxAnisotropy);
    case 'gas_bands':
      return createGasGiantTexture(maxAnisotropy);
    case 'brushed_metal':
      return createBrushedMetalTexture('#64748B', '#CBD5E1', maxAnisotropy);
    case 'solar_plasma':
      return createLavaTexture(maxAnisotropy);
    case 'myocardium':
      return createMyocardiumPBRSet(maxAnisotropy).map;
    case 'lung_tissue':
      return createMyocardiumPBRSet(maxAnisotropy).map;
    case 'wood_grain':
      return createPolishedWoodTexture(maxAnisotropy);
    case 'polished_chrome':
      return createBrushedMetalTexture('#F8F8FA', '#E2E8F0', maxAnisotropy);
    case 'copper_coil':
      return createBrushedMetalTexture('#D97742', '#EA580C', maxAnisotropy);
    default:
      return null;
  }
}

export function createSculptUtils(
  sceneRoot: THREE.Object3D,
  particleUpdaters: ParticleUpdater[] = [],
  maxAnisotropy = 4
) {
  return {
    sculptSphere(
      radius = 1,
      widthSegs = 56,
      heightSegs = 42,
      deformFn?: (
        x: number,
        y: number,
        z: number,
        nx: number,
        ny: number,
        nz: number
      ) => [number, number, number]
    ): THREE.BufferGeometry {
      const geo = new THREE.SphereGeometry(
        radius,
        Math.min(80, widthSegs),
        Math.min(64, heightSegs)
      );
      if (typeof deformFn === 'function') {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const len = Math.hypot(x, y, z) || 1;
          const out = deformFn(x, y, z, x / len, y / len, z / len);
          if (Array.isArray(out) && out.length >= 3) {
            pos.setXYZ(i, out[0], out[1], out[2]);
          }
        }
        geo.computeVertexNormals();
      }
      return geo;
    },

    sculptCylinder(
      rTop = 1,
      rBottom = 1,
      height = 2,
      radSegs = 40,
      heightSegs = 16,
      deformFn?: (
        x: number,
        y: number,
        z: number,
        angle: number,
        yn: number
      ) => [number, number, number]
    ): THREE.BufferGeometry {
      const geo = new THREE.CylinderGeometry(
        rTop,
        rBottom,
        height,
        Math.min(64, radSegs),
        Math.min(32, heightSegs)
      );
      if (typeof deformFn === 'function') {
        const pos = geo.attributes.position;
        const halfH = height * 0.5 || 1;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const out = deformFn(x, y, z, Math.atan2(z, x), y / halfH);
          if (Array.isArray(out) && out.length >= 3) {
            pos.setXYZ(i, out[0], out[1], out[2]);
          }
        }
        geo.computeVertexNormals();
      }
      return geo;
    },

    createTube(
      points: Array<[number, number, number]>,
      radius: number,
      material: THREE.Material,
      opts?: {
        tubularSegments?: number;
        radialSegments?: number;
        addRim?: boolean;
        closed?: boolean;
      }
    ): THREE.Group {
      const group = new THREE.Group();
      const vecs = (points || []).map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      if (vecs.length < 2) return group;
      const curve = new THREE.CatmullRomCurve3(vecs, Boolean(opts?.closed));
      const tubeGeo = new THREE.TubeGeometry(
        curve,
        opts?.tubularSegments ?? 48,
        Math.max(0.015, radius),
        opts?.radialSegments ?? 18,
        Boolean(opts?.closed)
      );
      const tube = new THREE.Mesh(tubeGeo, material);
      tube.castShadow = true;
      tube.receiveShadow = true;
      group.add(tube);
      if (opts?.addRim && !opts?.closed) {
        const endPt = curve.getPoint(1);
        const tan = curve.getTangent(1).normalize();
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.94, radius * 0.16, 12, 24),
          material
        );
        rim.position.copy(endPt);
        rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
        group.add(rim);
      }
      return group;
    },

    createLathe(
      profile2D: Array<[number, number]>,
      segments = 32,
      material?: THREE.Material
    ): THREE.Mesh {
      const pts = (profile2D || []).map(
        ([r, y]) => new THREE.Vector2(Math.max(0, r), y)
      );
      const geo = new THREE.LatheGeometry(
        pts.length >= 2
          ? pts
          : [new THREE.Vector2(0.5, 0), new THREE.Vector2(0.5, 1)],
        Math.min(64, segments)
      );
      const mat =
        material ||
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.35,
          metalness: 0.7,
        });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    },

    createHelix(
      radius = 1,
      height = 3,
      turns = 4,
      tubeRadius = 0.08,
      material?: THREE.Material
    ): THREE.Mesh {
      const pts: THREE.Vector3[] = [];
      const steps = Math.max(48, Math.round(turns * 24));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * turns * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            Math.cos(a) * radius,
            -height * 0.5 + t * height,
            Math.sin(a) * radius
          )
        );
      }
      const geo = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts),
        steps,
        Math.max(0.01, tubeRadius),
        12,
        false
      );
      const mat =
        material ||
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          roughness: 0.25,
          metalness: 0.9,
        });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      return mesh;
    },

    createMaterial(opts: CreateMaterialOptions): THREE.MeshPhysicalMaterial {
      const tex = opts.texture
        ? createSurfaceTexture(opts.texture, maxAnisotropy)
        : null;
      const opacity = opts.opacity ?? 1.0;
      const rawEmissive =
        opts.emissiveIntensity ?? (opts.emissive !== undefined ? 0.65 : 0);
      const safeEmissiveIntensity = Math.min(
        0.82,
        Math.max(0, Number(rawEmissive) || 0)
      );
      return new THREE.MeshPhysicalMaterial({
        color: tex ? 0xffffff : new THREE.Color(opts.color ?? '#CBD5E1'),
        map: tex,
        bumpMap: tex,
        bumpScale: tex ? 0.04 : 0,
        emissive:
          opts.emissive !== undefined
            ? new THREE.Color(opts.emissive)
            : new THREE.Color(0x000000),
        emissiveIntensity: safeEmissiveIntensity,
        roughness: opts.roughness ?? 0.38,
        metalness: opts.metalness ?? 0.15,
        clearcoat: opts.clearcoat ?? 0,
        clearcoatRoughness: 0.2,
        transmission: opts.transmission ?? 0,
        thickness: opts.thickness ?? 0,
        transparent: opacity < 0.99 || (opts.transmission ?? 0) > 0,
        opacity,
        wireframe: Boolean(opts.wireframe),
        side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        depthWrite: opacity >= 0.85,
      });
    },

    createParticleFlow(
      count = 90,
      opts?: CreateParticleFlowOptions
    ): THREE.InstancedMesh {
      const safeCount = Math.min(180, Math.max(16, Math.round(count)));
      const pGeo = new THREE.SphereGeometry(opts?.size ?? 0.08, 8, 6);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const instanced = new THREE.InstancedMesh(pGeo, pMat, safeCount);
      instanced.frustumCulled = false;
      sceneRoot.add(instanced);

      const px = new Float32Array(safeCount);
      const py = new Float32Array(safeCount);
      const pz = new Float32Array(safeCount);
      const vx = new Float32Array(safeCount);
      const vy = new Float32Array(safeCount);
      const vz = new Float32Array(safeCount);
      const life = new Float32Array(safeCount);
      const cStart = new THREE.Color(opts?.colorStart ?? '#FDE047');
      const cEnd = new THREE.Color(opts?.colorEnd ?? '#8B5CF6');
      const origin = opts?.origin ?? [0, 2.5, 0];
      const dir = opts?.direction ?? [0, 1, 0];
      const spread = opts?.spread ?? 0.7;
      const speed = opts?.speed ?? 3.0;
      const grav = opts?.gravity ?? 0;

      const spawn = (i: number) => {
        px[i] = origin[0] + (Math.random() - 0.5) * spread * 0.6;
        py[i] = origin[1] + (Math.random() - 0.5) * spread * 0.6;
        pz[i] = origin[2] + (Math.random() - 0.5) * spread * 0.6;
        vx[i] = (dir[0] + (Math.random() - 0.5) * spread) * speed;
        vy[i] = (dir[1] + (Math.random() - 0.5) * spread) * speed;
        vz[i] = (dir[2] + (Math.random() - 0.5) * spread) * speed;
        life[i] = 0.4 + Math.random() * 0.8;
      };
      for (let i = 0; i < safeCount; i++) {
        spawn(i);
        life[i] = Math.random();
      }

      const updater: ParticleUpdater = (
        dt: number,
        _elapsed: number,
        params: Record<string, number>
      ) => {
        const lp =
          opts?.linkedParam && typeof params[opts.linkedParam] === 'number'
            ? Math.max(0.2, Math.abs(params[opts.linkedParam]) * 0.5)
            : 1.0;
        for (let i = 0; i < safeCount; i++) {
          life[i] -= dt * 0.85 * lp;
          if (life[i] <= 0) spawn(i);
          vy[i] -= grav * dt;
          px[i] += vx[i] * dt * lp;
          py[i] += vy[i] * dt * lp;
          pz[i] += vz[i] * dt * lp;
          const age = 1 - THREE.MathUtils.clamp(life[i], 0, 1);
          _color.copy(cStart).lerp(cEnd, age);
          instanced.setColorAt(i, _color);
          _scale.setScalar(0.5 + age * 1.1);
          _mat4.compose(_vA.set(px[i], py[i], pz[i]), _quat.identity(), _scale);
          instanced.setMatrixAt(i, _mat4);
        }
        instanced.instanceMatrix.needsUpdate = true;
        if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
      };
      particleUpdaters.push(updater);
      return instanced;
    },

    tagLayer(obj: THREE.Object3D, tag: LayerTag): void {
      obj.traverse((child) => {
        child.userData.layerTag = tag;
      });
    },
  };
}

export type SculptUtils = ReturnType<typeof createSculptUtils>;
