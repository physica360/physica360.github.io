import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createInkChalkTexture } from '../engine/proceduralTextures';

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function formatAzimuth(rad: number): string {
  const deg = ((((rad * 180) / Math.PI) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const compass = dirs[Math.round(deg / 45) % 8];
  const rounded = Math.round(deg);
  return `${compass} ${String(rounded).padStart(3, '0')}°`;
}

interface InkOrbitCanvasProps {
  className?: string;
  theme?: 'dark' | 'light';
  onReforge?: (seed: number) => void;
}

export function InkOrbitCanvas({ className = '', theme = 'dark', onReforge }: InkOrbitCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [seed, setSeed] = useState(7);
  const [azimuthLabel, setAzimuthLabel] = useState('N 104°');
  const seedRef = useRef(7);
  const reforgeFnRef = useRef<((nextSeed: number) => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || 700);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 0.2, 8.8);

    // Gallery Lighting
    const hemi = new THREE.HemisphereLight(0xf5f5f7, 0x0a0a0b, 0.65);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(5, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xd4d4d8, 1.8);
    rim.position.set(-6, -3, -5);
    scene.add(rim);

    // Central Sculpture Group
    const sculpture = new THREE.Group();
    sculpture.rotation.y = (104 * Math.PI) / 180;
    sculpture.rotation.x = 0.22;
    scene.add(sculpture);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const chalkTex = createInkChalkTexture(maxAniso);

    // 1. Central Core Sphere: Playful textured graphite/chalk sphere
    const coreGeo = new THREE.SphereGeometry(1.58, 64, 48);
    const isDark = theme === 'dark';
    const coreMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x141417 : 0xe4e4e7,
      map: chalkTex,
      bumpMap: chalkTex,
      bumpScale: 0.05,
      roughness: 0.65,
      metalness: 0.35,
    });
    const coreSphere = new THREE.Mesh(coreGeo, coreMat);
    sculpture.add(coreSphere);

    // Hairline equatorial measurement ring
    const equatorGeo = new THREE.TorusGeometry(1.72, 0.007, 8, 120);
    const equatorMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xf5f5f7 : 0x18181b,
      transparent: true,
      opacity: 0.25,
    });
    const equatorRing = new THREE.Mesh(equatorGeo, equatorMat);
    equatorRing.rotation.x = Math.PI / 2;
    sculpture.add(equatorRing);

    // 2. Ribbons Group (Irregular 3D Orbits)
    const ribbonsGroup = new THREE.Group();
    sculpture.add(ribbonsGroup);

    // 3. Shining Particles Dust Group (Attracted to Cursor)
    const dustGroup = new THREE.Group();
    sculpture.add(dustGroup);

    let morphScale = 1.0;

    // Particle attraction state arrays
    const dustCount = isSoftwareGl ? 500 : 1350;
    const homePositions = new Float32Array(dustCount * 3);
    const currentPositions = new Float32Array(dustCount * 3);
    const velocities = new Float32Array(dustCount * 3);
    const particleColors = new Float32Array(dustCount * 3);

    let dustPointsMesh: THREE.Points | null = null;
    let dustGeometry: THREE.BufferGeometry | null = null;

    function buildSeededOrbits(currentSeed: number) {
      while (ribbonsGroup.children.length > 0) {
        const c = ribbonsGroup.children[0] as THREE.Mesh;
        ribbonsGroup.remove(c);
        c.geometry?.dispose();
        (c.material as THREE.Material)?.dispose();
      }
      while (dustGroup.children.length > 0) {
        const c = dustGroup.children[0] as THREE.Points;
        dustGroup.remove(c);
        c.geometry?.dispose();
        (c.material as THREE.Material)?.dispose();
      }

      const rng = mulberry32(currentSeed * 9973 + 17);
      const ribbonCount = 8;

      for (let r = 0; r < ribbonCount; r++) {
        const pts: THREE.Vector3[] = [];
        const baseRadius = 2.15 + r * 0.26 + rng() * 0.22;
        const tiltX = (rng() - 0.5) * 1.6;
        const tiltZ = (rng() - 0.5) * 1.6;
        const waveFreq = 2 + Math.floor(rng() * 4);
        const waveAmp = 0.15 + rng() * 0.32;
        const eccentricity = 0.82 + rng() * 0.36;
        const segs = 140;

        for (let i = 0; i <= segs; i++) {
          const t = (i / segs) * Math.PI * 2;
          const rad = baseRadius * (1 + 0.1 * Math.sin(t * waveFreq + r * 0.8));
          const x0 = Math.cos(t) * rad * eccentricity;
          const y0 = Math.sin(t * waveFreq + currentSeed) * waveAmp;
          const z0 = Math.sin(t) * rad;
          const v = new THREE.Vector3(x0, y0, z0);
          v.applyEuler(new THREE.Euler(tiltX, r * 0.42, tiltZ));
          pts.push(v);
        }

        const curve = new THREE.CatmullRomCurve3(pts, true);
        const thickness = r % 3 === 0 ? 0.024 : 0.012 + rng() * 0.012;
        const tubeGeo = new THREE.TubeGeometry(curve, 150, thickness, 8, true);

        const shade = r % 2 === 0 ? (isDark ? 0xf5f5f7 : 0x27272a) : (isDark ? 0xa1a1aa : 0x71717a);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: shade,
          roughness: 0.68,
          metalness: 0.22,
          transparent: true,
          opacity: r % 3 === 0 ? 0.92 : 0.48 + rng() * 0.3,
        });
        const mesh = new THREE.Mesh(tubeGeo, tubeMat);
        ribbonsGroup.add(mesh);
      }

      // Initialize Shining Particle Dust with orbital home coordinates
      for (let i = 0; i < dustCount; i++) {
        const radius = 1.95 + rng() * 2.5;
        const theta = rng() * Math.PI * 2;
        const spreadY = (rng() - 0.5) * 1.8;
        const tilt = (rng() - 0.5) * 1.1;
        const v = new THREE.Vector3(
          Math.cos(theta) * radius,
          spreadY,
          Math.sin(theta) * radius
        );
        v.applyEuler(new THREE.Euler(tilt, 0, tilt * 0.6));

        homePositions[i * 3] = v.x;
        homePositions[i * 3 + 1] = v.y;
        homePositions[i * 3 + 2] = v.z;

        currentPositions[i * 3] = v.x;
        currentPositions[i * 3 + 1] = v.y;
        currentPositions[i * 3 + 2] = v.z;

        velocities[i * 3] = 0;
        velocities[i * 3 + 1] = 0;
        velocities[i * 3 + 2] = 0;

        // Sparkling bright colors (white, cyan, icy silver)
        const isHighlight = rng() > 0.7;
        particleColors[i * 3] = isHighlight ? 1.0 : 0.88;
        particleColors[i * 3 + 1] = isHighlight ? 0.98 : 0.92;
        particleColors[i * 3 + 2] = 1.0;
      }

      dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
      dustGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

      const dustMat = new THREE.PointsMaterial({
        size: 0.05,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });

      dustPointsMesh = new THREE.Points(dustGeometry, dustMat);
      dustGroup.add(dustPointsMesh);
    }

    buildSeededOrbits(seedRef.current);

    reforgeFnRef.current = (nextSeed: number) => {
      seedRef.current = nextSeed;
      morphScale = 0.76;
      buildSeededOrbits(nextSeed);
      onReforge?.(nextSeed);
    };

    // Cursor tracking in 3D world space for Particle Attraction
    const cursor3D = new THREE.Vector3(9999, 9999, 9999);
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2(-999, -999);
    let isCursorActive = false;

    // Pointer events on window / container
    const onGlobalPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseNdc.set(x, y);

      raycaster.setFromCamera(mouseNdc, camera);
      const intersection = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(planeZ, intersection)) {
        // Transform world coordinate into sculpture group local space
        sculpture.worldToLocal(intersection);
        cursor3D.copy(intersection);
        isCursorActive = true;
      }
    };

    const onPointerLeaveWindow = () => {
      isCursorActive = false;
      cursor3D.set(9999, 9999, 9999);
    };

    window.addEventListener('mousemove', onGlobalPointerMove, { passive: true });
    window.addEventListener('mouseleave', onPointerLeaveWindow);

    // Interactive Drag to Rotate + Click to Reforge
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastX = 0;
    let lastY = 0;
    let dragDistance = 0;
    let velY = 0.003;
    let velX = 0.0;

    const dom = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragDistance = 0;
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {}
    };

    const onPointerMoveDrag = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDistance += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      velY = dx * 0.0065;
      velX = dy * 0.0055;
      sculpture.rotation.y += velY;
      sculpture.rotation.x = Math.max(-1.1, Math.min(1.1, sculpture.rotation.x + velX));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {}
      const totalMoved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (totalMoved < 6 && dragDistance < 8) {
        const next = ((seedRef.current + 1 + Math.floor(Math.random() * 13)) % 99999) + 1;
        setSeed(next);
        reforgeFnRef.current?.(next);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMoveDrag);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastHudUpdate = 0;

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || 700);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isDragging) {
        velY = THREE.MathUtils.damp(velY, 0.0022, 3.2, dt);
        velX = THREE.MathUtils.damp(velX, 0.0, 4.0, dt);
        sculpture.rotation.y += velY;
        sculpture.rotation.x = Math.max(-1.1, Math.min(1.1, sculpture.rotation.x + velX));
      }

      morphScale = THREE.MathUtils.damp(morphScale, 1.0, 6.5, dt);
      ribbonsGroup.scale.setScalar(morphScale);
      ribbonsGroup.rotation.z += dt * 0.05;
      dustGroup.rotation.y -= dt * 0.04;

      // PHYSICS: Minimalist & Sober Cursor Interaction
      // Only ~18% of particles gently drift toward the cursor with a subtle organic pull
      if (dustGeometry) {
        const posAttr = dustGeometry.getAttribute('position') as THREE.BufferAttribute;
        const posArr = posAttr.array as Float32Array;
        const attractionRadius = 1.7;
        const attractionStrength = 0.8;
        const returnStrength = 4.2;

        for (let i = 0; i < dustCount; i++) {
          const idx = i * 3;
          const x0 = homePositions[idx];
          const y0 = homePositions[idx + 1];
          const z0 = homePositions[idx + 2];

          let x = posArr[idx];
          let y = posArr[idx + 1];
          let z = posArr[idx + 2];

          let vx = velocities[idx];
          let vy = velocities[idx + 1];
          let vz = velocities[idx + 2];

          // 1. Subtle, Minimalist Cursor Drift (Applied only to every 7th particle)
          if (isCursorActive && i % 7 === 0) {
            const dx = cursor3D.x - x;
            const dy = cursor3D.y - y;
            const dz = cursor3D.z - z;
            const dist = Math.hypot(dx, dy, dz);

            if (dist < attractionRadius && dist > 0.05) {
              const pullFactor = Math.pow(1.0 - dist / attractionRadius, 2.2) * attractionStrength;
              vx += (dx / dist) * pullFactor * dt;
              vy += (dy / dist) * pullFactor * dt;
              vz += (dz / dist) * pullFactor * dt;
            }
          }

          // 2. Gentle Restoring Spring to Orbital Path
          vx += (x0 - x) * returnStrength * dt;
          vy += (y0 - y) * returnStrength * dt;
          vz += (z0 - z) * returnStrength * dt;

          // 3. Smooth Damping for Graceful Motion
          vx *= 0.93;
          vy *= 0.93;
          vz *= 0.93;

          // 4. Update Coordinates
          x += vx * dt * 35;
          y += vy * dt * 35;
          z += vz * dt * 35;

          posArr[idx] = x;
          posArr[idx + 1] = y;
          posArr[idx + 2] = z;

          velocities[idx] = vx;
          velocities[idx + 1] = vy;
          velocities[idx + 2] = vz;
        }

        posAttr.needsUpdate = true;
      }

      if (now - lastHudUpdate > 90) {
        lastHudUpdate = now;
        setAzimuthLabel(formatAzimuth(sculpture.rotation.y));
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('mousemove', onGlobalPointerMove);
      window.removeEventListener('mouseleave', onPointerLeaveWindow);

      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMoveDrag);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);

      if (dom.parentNode) {
        dom.parentNode.removeChild(dom);
      }
      renderer.dispose();
    };
  }, [theme]);

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Subtle Corner HUD Telemetry */}
      <div className="pointer-events-none absolute inset-0 p-5 flex flex-col justify-between font-mono text-[11px] text-[#8A8A93] tracking-widest uppercase">
        <div className="flex items-center justify-between">
          <span className="backdrop-blur-sm px-2 py-0.5 rounded border border-white/[0.06] bg-black/30">
            {azimuthLabel}
          </span>
          <span className="backdrop-blur-sm px-2 py-0.5 rounded border border-white/[0.06] bg-black/30">
            FORGE · 3D
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="backdrop-blur-sm px-2 py-0.5 rounded border border-white/[0.06] bg-black/30">
            Drag to Orbit · Click to Reforge
          </span>
          <span className="backdrop-blur-sm px-2 py-0.5 rounded border border-white/[0.06] bg-black/30">
            seed {String(seed).padStart(5, '0')}
          </span>
        </div>
      </div>
    </div>
  );
}
export default InkOrbitCanvas;
