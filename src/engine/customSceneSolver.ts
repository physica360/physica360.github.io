import * as THREE from 'three';
import type {
  ParticleEmitterSpec,
  ProceduralGeometryType,
  ProceduralSceneBlueprint,
  ScenePartSpec,
  SimulationSpec,
  TelemetrySnapshot,
} from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import {
  createSculptUtils,
  createSurfaceTexture,
  type ParticleUpdater,
} from './sculptUtils';

const _vA = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface AnimatedPartRuntime {
  spec: ScenePartSpec;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  baseScale: THREE.Vector3;
  baseRot: THREE.Euler;
  orbitAngle: number;
  launchOffset: number;
}

interface EmitterRuntime {
  spec: ParticleEmitterSpec;
  instanced: THREE.InstancedMesh;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  life: Float32Array;
  cStart: THREE.Color;
  cEnd: THREE.Color;
}

function createGeometryByType(
  type: ProceduralGeometryType,
  part?: ScenePartSpec
): THREE.BufferGeometry {
  switch (type) {
    case 'sphere':
      return new THREE.SphereGeometry(1, 36, 28);
    case 'cylinder':
      return new THREE.CylinderGeometry(1, 1, 2, 28);
    case 'cone':
      return new THREE.ConeGeometry(1, 2, 28);
    case 'box':
      return new THREE.BoxGeometry(1, 1, 1);
    case 'torus':
      return new THREE.TorusGeometry(1, 0.28, 16, 48);
    case 'ring': {
      const geo = new THREE.RingGeometry(0.65, 1.35, 64);
      geo.rotateX(Math.PI / 2);
      return geo;
    }
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(1, 1);
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(1, 0);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.6, 1.2, 12, 20);
    case 'hemisphere':
      return new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    case 'terrain_cone': {
      const geo = new THREE.CylinderGeometry(0.32, 1.6, 1.5, 32, 8);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const a = Math.atan2(z, x);
        const r = Math.hypot(x, z);
        if (r > 0.15) {
          const wobble = 1 + 0.12 * Math.sin(a * 6 + y * 2) + 0.06 * Math.cos(a * 11);
          pos.setX(i, x * wobble);
          pos.setZ(i, z * wobble);
        }
      }
      geo.computeVertexNormals();
      return geo;
    }
    case 'lathe_nozzle': {
      const pts = [
        new THREE.Vector2(0.32, 1.0),
        new THREE.Vector2(0.42, 0.55),
        new THREE.Vector2(0.82, 0.15),
        new THREE.Vector2(1.0, 0.0),
      ];
      return new THREE.LatheGeometry(pts, 28);
    }
    case 'tube_helix': {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const angle = t * Math.PI * 8;
        pts.push(new THREE.Vector3(Math.cos(angle) * 0.7, -1.5 + t * 3.0, Math.sin(angle) * 0.7));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.12, 10, false);
    }
    case 'curve_tube': {
      const rawPts =
        part?.curvePoints && part.curvePoints.length >= 2
          ? part.curvePoints.map(([x, y, z]) => new THREE.Vector3(x, y, z))
          : [
              new THREE.Vector3(0, -1, 0),
              new THREE.Vector3(0.4, 0.2, 0.2),
              new THREE.Vector3(0, 1.2, 0),
            ];
      const radius = Math.max(0.04, Math.min(0.8, part?.tubeRadius ?? 0.18));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rawPts), 42, radius, 16, false);
    }
    case 'organic_blob': {
      const geo = new THREE.SphereGeometry(1, 44, 34);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const n =
          1 +
          0.11 * Math.sin(x * 3.1 + y * 2.4) +
          0.07 * Math.cos(z * 4.2 - y * 3.0) +
          0.04 * Math.sin(x * 6.5 + z * 5.2);
        pos.setXYZ(i, x * n, y * n, z * n);
      }
      geo.computeVertexNormals();
      return geo;
    }
    case 'lung_lobe': {
      const geo = new THREE.SphereGeometry(1.2, 54, 42);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const yn = y / 1.2;
        y *= 1.35;
        const taper = yn > 0 ? 1.0 - yn * 0.38 : 1.0 + yn * 0.12;
        x *= taper;
        z *= taper * 0.88;
        if (yn < -0.5) y += Math.max(0, 0.8 - Math.hypot(x, z)) * 0.28;
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    }
    case 'brain_cortex': {
      const geo = new THREE.SphereGeometry(1.1, 56, 44);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        // Longitudinal fissure between hemispheres
        if (Math.abs(x) < 0.16 && y > -0.2) {
          x *= 0.65;
        }
        // Gyri and sulci undulating surface folds
        const gyri = 1 + 0.06 * Math.sin(x * 12 + y * 8) * Math.cos(z * 10);
        pos.setXYZ(i, x * gyri, y * gyri, z * gyri);
      }
      geo.computeVertexNormals();
      return geo;
    }
    default:
      return new THREE.SphereGeometry(1, 32, 24);
  }
}

/**
 * Generates clean, student-readable Three.js code representing any SimulationSpec
 * so learners can inspect and copy the exact 3D scene structure in the Studio Sandbox.
 */
export function buildReadableThreeJsCode(spec: SimulationSpec): string {
  if (spec.generatedCode && spec.generatedCode.trim().length > 40) {
    return spec.generatedCode;
  }

  const bp = spec.proceduralBlueprint;
  if (bp && bp.parts.length > 0) {
    const partLines = bp.parts
      .map((p, idx) => {
        const varName =
          p.name.replace(/[^a-zA-Z0-9]/g, '_').replace(/^(\d)/, '_$1') || `part_${idx}`;
        const geoExpr =
          p.geometry === 'sphere'
            ? 'new THREE.SphereGeometry(1, 36, 28)'
            : p.geometry === 'cylinder'
              ? 'new THREE.CylinderGeometry(1, 1, 2, 28)'
              : p.geometry === 'cone' || p.geometry === 'terrain_cone'
                ? 'new THREE.ConeGeometry(1, 2, 28)'
                : p.geometry === 'torus'
                  ? 'new THREE.TorusGeometry(1, 0.28, 16, 48)'
                  : p.geometry === 'ring'
                    ? 'new THREE.RingGeometry(0.65, 1.35, 64)'
                    : 'new THREE.BoxGeometry(1, 1, 1)';
        return `// ${p.name}
const ${varName} = new THREE.Mesh(
  ${geoExpr},
  new THREE.MeshStandardMaterial({
    color: '${p.color}',
    roughness: ${(p.roughness ?? 0.45).toFixed(2)},
    metalness: ${(p.metalness ?? 0.25).toFixed(2)},${
      p.emissive ? `\n    emissive: '${p.emissive}',\n    emissiveIntensity: ${(p.emissiveIntensity ?? 0.6).toFixed(2)},` : ''
    }
  })
);
${varName}.position.set(${p.position.map((n) => Number(n).toFixed(2)).join(', ')});
${varName}.scale.set(${p.scale.map((n) => Number(n).toFixed(2)).join(', ')});
scene.add(${varName});`;
      })
      .join('\n\n');

    return `// KINETIX 3D — Synthesized Three.js Model: ${spec.title}
import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0B0A0E');

${partLines}

// Animation Loop
function animate(time) {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate(0);`;
  }

  return `// KINETIX 3D — Interactive Physics Simulation: ${spec.title}
// Solver Archetype: ${spec.archetype}
import * as THREE from 'three';

const params = ${JSON.stringify(spec.initialParams, null, 2)};

// Governing Equations:
${spec.equations.map((eq) => `// • ${eq.label}: ${eq.formula}`).join('\n')}

// Real-time Three.js WebGL2 PBR scene initialized with RoomEnvironment,
// 3-point studio lighting, OrbitControls, and sub-stepped numerical integration.`;
}

/**
 * Dynamic Custom Procedural 3D Solver:
 * Builds and animates ANY arbitrary Gemini-generated 3D model blueprint
 * (Planet Mars, Space Rocket, Volcano, Solar Eclipse, Black Hole, Atom, etc.)
 */
export class CustomProceduralSolver implements PhysicsSolver {
  private parts: AnimatedPartRuntime[] = [];
  private emitters: EmitterRuntime[] = [];
  private customUpdater: ((dt: number, elapsed: number, params: Record<string, number>) => void) | null = null;
  private utilParticleUpdaters: ParticleUpdater[] = [];
  private blueprint: ProceduralSceneBlueprint;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const bp: ProceduralSceneBlueprint = ctx.spec.proceduralBlueprint ?? {
      parts: [],
    };
    this.blueprint = bp;

    let codeExecuted = false;
    const rawCode = ctx.spec.generatedCode?.trim();
    if (rawCode && rawCode.length > 30) {
      try {
        const utils = createSculptUtils(ctx.root, this.utilParticleUpdaters, ctx.maxAnisotropy);
        const wrapped = `
          "use strict";
          ${rawCode}
          if (typeof update === 'function') return { update };
          return {};
        `;
        const fn = new Function('THREE', 'root', 'params', 'utils', wrapped);
        const result = fn(THREE, ctx.root, { ...ctx.spec.initialParams }, utils);
        if (result && typeof result.update === 'function') {
          this.customUpdater = result.update;
        } else if (typeof result === 'function') {
          this.customUpdater = result;
        }
        if (ctx.root.children.length > 0) {
          codeExecuted = true;
        }
      } catch (err) {
        console.warn('[CustomProceduralSolver] Builder code execution fallback to blueprint parts:', err);
        while (ctx.root.children.length > 0) {
          ctx.root.remove(ctx.root.children[0]);
        }
        this.utilParticleUpdaters = [];
        this.customUpdater = null;
      }
    }

    if (!codeExecuted) {
      const fallbackParts =
        bp.parts && bp.parts.length > 0
          ? bp.parts
          : [
              {
                name: 'Core Body',
                geometry: 'sphere' as ProceduralGeometryType,
                position: [0, 2.5, 0] as [number, number, number],
                scale: [1.6, 1.6, 1.6] as [number, number, number],
                color: ctx.spec.theme.accentHex || '#8B5CF6',
                roughness: 0.45,
                metalness: 0.25,
                animation: { type: 'spin' as const, axis: 'y' as const, speed: 0.6 },
              },
            ];

      // Build all composite 3D parts specified by blueprint
      for (const partSpec of fallbackParts) {
        const geo = createGeometryByType(partSpec.geometry, partSpec);
        const tex = createSurfaceTexture(partSpec.surfaceTexture, ctx.maxAnisotropy);
        const opacity = partSpec.opacity ?? 1.0;

        const mat =
          partSpec.clearcoat || partSpec.surfaceTexture === 'myocardium' || partSpec.surfaceTexture === 'lung_tissue'
            ? new THREE.MeshPhysicalMaterial({
                color: tex ? 0xffffff : new THREE.Color(partSpec.color || '#F5F5F7'),
                map: tex,
                bumpMap: tex,
                bumpScale: tex ? 0.035 : 0,
                emissive: partSpec.emissive
                  ? new THREE.Color(partSpec.emissive)
                  : new THREE.Color(0x000000),
                emissiveIntensity:
                  partSpec.emissiveIntensity ?? (partSpec.emissive ? 0.85 : 0),
                roughness: partSpec.roughness ?? 0.36,
                metalness: partSpec.metalness ?? 0.08,
                clearcoat: partSpec.clearcoat ?? 0.72,
                clearcoatRoughness: 0.2,
                transparent: opacity < 0.99,
                opacity,
                wireframe: Boolean(partSpec.wireframe),
                side: THREE.DoubleSide,
                depthWrite: opacity >= 0.85,
              })
            : new THREE.MeshStandardMaterial({
                color: tex ? 0xffffff : new THREE.Color(partSpec.color || '#F5F5F7'),
                map: tex,
                bumpMap: tex,
                bumpScale: tex ? 0.03 : 0,
                emissive: partSpec.emissive
                  ? new THREE.Color(partSpec.emissive)
                  : new THREE.Color(0x000000),
                emissiveIntensity:
                  partSpec.emissiveIntensity ?? (partSpec.emissive ? 0.85 : 0),
                roughness: partSpec.roughness ?? 0.48,
                metalness: partSpec.metalness ?? 0.22,
                transparent: opacity < 0.99,
                opacity,
                wireframe: Boolean(partSpec.wireframe),
                side: THREE.DoubleSide,
                depthWrite: opacity >= 0.85,
              });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = partSpec.name;
        mesh.userData.layerTag = partSpec.layerTag || 'outer';
        const [px, py, pz] = partSpec.position ?? [0, 2, 0];
        const [rx, ry, rz] = partSpec.rotation ?? [0, 0, 0];
        const [sx, sy, sz] = partSpec.scale ?? [1, 1, 1];

        mesh.position.set(px, py, pz);
        mesh.rotation.set(rx, ry, rz);
        mesh.scale.set(
          Math.max(0.03, sx),
          Math.max(0.03, sy),
          Math.max(0.03, sz)
        );
        mesh.castShadow = opacity >= 0.85;
        mesh.receiveShadow = true;
        ctx.root.add(mesh);

        // Add subtle local light for brightly emissive stellar/lava/flame parts
        if ((partSpec.emissiveIntensity ?? 0) > 1.1) {
          const ptLight = new THREE.PointLight(
            new THREE.Color(partSpec.emissive || partSpec.color || '#F59E0B'),
            14,
            28,
            1.5
          );
          mesh.add(ptLight);
        }

        this.parts.push({
          spec: partSpec,
          mesh,
          basePos: new THREE.Vector3(px, py, pz),
          baseScale: new THREE.Vector3(
            Math.max(0.03, sx),
            Math.max(0.03, sy),
            Math.max(0.03, sz)
          ),
          baseRot: new THREE.Euler(rx, ry, rz),
          orbitAngle: Math.atan2(pz, px) || Math.random() * Math.PI * 2,
          launchOffset: 0,
        });
      }

      // Build real-time particle emitters specified by blueprint
      if (Array.isArray(bp.emitters)) {
        for (const emSpec of bp.emitters.slice(0, 3)) {
          const count = Math.min(140, Math.max(20, Math.round(emSpec.count || 70)));
          const pGeo = new THREE.DodecahedronGeometry(Math.max(0.04, emSpec.size || 0.14), 0);
          const pMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(emSpec.colorStart || '#F97316'),
            emissiveIntensity: emSpec.style === 'smoke_plume' ? 0.1 : 0.9,
            roughness: 0.65,
          });
          const instanced = new THREE.InstancedMesh(pGeo, pMat, count);
          instanced.frustumCulled = false;
          ctx.root.add(instanced);

          const rt: EmitterRuntime = {
            spec: emSpec,
            instanced,
            px: new Float32Array(count),
            py: new Float32Array(count),
            pz: new Float32Array(count),
            vx: new Float32Array(count),
            vy: new Float32Array(count),
            vz: new Float32Array(count),
            life: new Float32Array(count),
            cStart: new THREE.Color(emSpec.colorStart || '#FDE047'),
            cEnd: new THREE.Color(emSpec.colorEnd || '#EA580C'),
          };
          this.emitters.push(rt);
        }
      }
    }

    this.reset(ctx.spec.initialParams);
  }

  private getParamFactor(
    linkedParam: string | undefined,
    params: Record<string, number>,
    fallback = 1.0
  ): number {
    if (!linkedParam || typeof params[linkedParam] !== 'number') {
      return fallback;
    }
    return params[linkedParam];
  }

  private spawnEmitterParticle(rt: EmitterRuntime, i: number, boost = 1.0): void {
    const [ox, oy, oz] = rt.spec.origin ?? [0, 2, 0];
    const [dx, dy, dz] = rt.spec.direction ?? [0, 1, 0];
    const spread = rt.spec.spread ?? 0.6;
    const speed = (rt.spec.speed ?? 3.5) * Math.max(0.25, boost);

    rt.px[i] = ox + (Math.random() - 0.5) * spread * 0.5;
    rt.py[i] = oy + (Math.random() - 0.5) * spread * 0.25;
    rt.pz[i] = oz + (Math.random() - 0.5) * spread * 0.5;

    rt.vx[i] = (dx + (Math.random() - 0.5) * spread) * speed;
    rt.vy[i] = (dy + (Math.random() - 0.5) * spread * 0.6) * speed;
    rt.vz[i] = (dz + (Math.random() - 0.5) * spread) * speed;
    rt.life[i] = 0.4 + Math.random() * 0.85;
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (const p of this.parts) {
      p.mesh.position.copy(p.basePos);
      p.mesh.rotation.copy(p.baseRot);
      p.mesh.scale.copy(p.baseScale);
      p.launchOffset = 0;
    }
    for (const rt of this.emitters) {
      const count = rt.px.length;
      for (let i = 0; i < count; i++) {
        this.spawnEmitterParticle(rt, i, 1.0);
        rt.life[i] = Math.random();
      }
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;
    const paramValues = Object.values(params);
    const primaryParam = paramValues[0] ?? 1.0;
    const secondaryParam = paramValues[1] ?? 1.0;

    let maxSpeed = 0;

    if (this.customUpdater) {
      try {
        this.customUpdater(dt, this.elapsed, params);
      } catch (err) {
        console.warn('[CustomProceduralSolver] Runtime update error:', err);
        this.customUpdater = null;
      }
    }
    for (const u of this.utilParticleUpdaters) {
      try {
        u(dt, this.elapsed, params);
      } catch {}
    }

    // Animate every custom part according to Gemini's animation bindings
    for (const part of this.parts) {
      const anim = part.spec.animation;
      if (!anim || anim.type === 'none') continue;

      const factor = this.getParamFactor(anim.linkedParam, params, 1.0);
      const speed = (anim.speed ?? 1.0) * (anim.linkedParam ? factor / Math.max(0.5, Math.abs(factor) > 8 ? 10 : 1) : 1.0);
      const axis = anim.axis ?? 'y';
      const amp = anim.amplitude ?? 0.45;

      if (anim.type === 'spin') {
        part.mesh.rotation[axis] += dt * speed;
        maxSpeed = Math.max(maxSpeed, Math.abs(speed));
      } else if (anim.type === 'orbit') {
        const radius = anim.orbitRadius ?? Math.max(2.2, Math.hypot(part.basePos.x, part.basePos.z));
        const tilt = anim.orbitTilt ?? 0;
        part.orbitAngle += dt * speed;
        part.mesh.position.set(
          Math.cos(part.orbitAngle) * radius,
          part.basePos.y + Math.sin(part.orbitAngle) * Math.sin(tilt) * radius * 0.4,
          Math.sin(part.orbitAngle) * radius
        );
        maxSpeed = Math.max(maxSpeed, Math.abs(speed * radius));
      } else if (anim.type === 'bob') {
        const offset = Math.sin(this.elapsed * (anim.speed ?? 1.8)) * amp * Math.max(0.2, factor * 0.5);
        part.mesh.position.set(
          part.basePos.x + (axis === 'x' ? offset : 0),
          part.basePos.y + (axis === 'y' ? offset : 0),
          part.basePos.z + (axis === 'z' ? offset : 0)
        );
        maxSpeed = Math.max(maxSpeed, Math.abs(amp * (anim.speed ?? 1.8)));
      } else if (anim.type === 'pulse') {
        const s = 1 + Math.sin(this.elapsed * (anim.speed ?? 3.0)) * Math.min(0.35, amp) * Math.max(0.3, Math.min(2, factor));
        part.mesh.scale.copy(part.baseScale).multiplyScalar(s);
      } else if (anim.type === 'launch') {
        const climbSpeed = Math.max(0.4, speed * 1.4);
        part.launchOffset = (part.launchOffset + dt * climbSpeed) % 9.5;
        part.mesh.position.y = part.basePos.y + part.launchOffset;
        maxSpeed = Math.max(maxSpeed, climbSpeed * 12);
      } else if (anim.type === 'pendulum') {
        part.mesh.rotation[axis] = part.baseRot[axis] + Math.sin(this.elapsed * (anim.speed ?? 2.2)) * amp;
      }
    }

    // Update particle emitters
    for (const rt of this.emitters) {
      const count = rt.px.length;
      const boost = rt.spec.linkedParam
        ? Math.max(0.25, this.getParamFactor(rt.spec.linkedParam, params, 1.0) * 0.35)
        : 1.0;
      const grav = rt.spec.gravity ?? 0;

      for (let i = 0; i < count; i++) {
        rt.life[i] -= dt * 0.9;
        if (rt.life[i] <= 0) {
          this.spawnEmitterParticle(rt, i, boost);
        }
        rt.vy[i] -= grav * dt;
        rt.px[i] += rt.vx[i] * dt;
        rt.py[i] += rt.vy[i] * dt;
        rt.pz[i] += rt.vz[i] * dt;

        const age = 1 - THREE.MathUtils.clamp(rt.life[i], 0, 1);
        _color.copy(rt.cStart).lerp(rt.cEnd, age);
        rt.instanced.setColorAt(i, _color);
        _scale.setScalar(0.55 + age * 1.35);
        _mat4.compose(_vA.set(rt.px[i], rt.py[i], rt.pz[i]), _quat.identity(), _scale);
        rt.instanced.setMatrixAt(i, _mat4);
      }
      rt.instanced.instanceMatrix.needsUpdate = true;
      if (rt.instanced.instanceColor) rt.instanced.instanceColor.needsUpdate = true;
    }

    const labels = this.blueprint.telemetryLabels;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Math.abs(primaryParam) * (4.2 + maxSpeed * 1.4),
      kineticUnit: labels?.energyUnit || 'J',
      velocity: maxSpeed > 0 ? maxSpeed * 4.5 : Math.abs(primaryParam) * 2.4,
      velocityUnit: labels?.velocityUnit || 'm/s',
      forceMagnitude: Math.abs(secondaryParam) * 9.8,
      forceUnit: labels?.forceUnit || 'N',
      customMetricLabel: labels?.customLabel || '3D Parts',
      customMetricValue: this.parts.length,
      customMetricUnit: labels?.customUnit || 'meshes',
    };
  }
}
