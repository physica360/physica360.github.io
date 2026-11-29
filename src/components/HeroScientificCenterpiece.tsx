import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type InstrumentMode = 'newton' | 'lenz' | 'cyclotron';

interface HeroScientificCenterpieceProps {
  className?: string;
  theme?: 'dark' | 'light';
  onLaunchModel?: (modelId: string) => void;
}

export const HeroScientificCenterpiece: React.FC<HeroScientificCenterpieceProps> = ({
  className = '',
  theme = 'dark',
  onLaunchModel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<InstrumentMode>('newton');
  const [telemetry, setTelemetry] = useState({
    momentum: '2.45 kg·m/s',
    frequency: '1.24 Hz',
    energy: '0.18 J',
    status: 'Conserved',
  });

  const stateRef = useRef<{
    setInstrument: (m: InstrumentMode) => void;
  } | null>(null);

  useEffect(() => {
    stateRef.current?.setInstrument(mode);
  }, [mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animId: number;
    let isDisposed = false;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 600;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const isDark = theme === 'dark';
    const bgColor = isDark ? 0x0a0a0b : 0xf4f4f5;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, 0.024);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(6.5, 4.2, 8.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 4;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.48; // don't go below floor
    controls.target.set(0, 1.4, 0);

    // 2. HDRI Environment for realistic chrome and metallic reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    // 3. Studio 3-Point Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, isDark ? 0x111116 : 0xd1d5db, 1.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(8, 12, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(isDark ? 0x38bdf8 : 0x93c5fd, 2.0);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    // 4. Matrix Infinite Void Grid Plane
    const matrixGridGroup = new THREE.Group();
    scene.add(matrixGridGroup);

    // Infinite-style high density grid with fading horizon
    const gridHelper = new THREE.GridHelper(120, 120, isDark ? 0x00ff88 : 0x10b981, isDark ? 0x1e293b : 0xe2e8f0);
    gridHelper.position.y = -0.01;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = isDark ? 0.42 : 0.65;
    matrixGridGroup.add(gridHelper);

    // Radial dark contact ground
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 256;
    contactCanvas.height = 256;
    const cctx = contactCanvas.getContext('2d')!;
    const grad = cctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.25)');
    grad.addColorStop(0.6, isDark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.08)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(contactCanvas);

    const contactMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.005;
    scene.add(contactMesh);

    // 5. Materials Repository
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xf5f7fb,
      metalness: 0.98,
      roughness: 0.08,
      envMapIntensity: 1.8,
    });

    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 512;
    woodCanvas.height = 512;
    const wctx = woodCanvas.getContext('2d')!;
    wctx.fillStyle = '#6b3319';
    wctx.fillRect(0, 0, 512, 512);
    // wood grains
    for (let i = 0; i < 60; i++) {
      wctx.fillStyle = i % 2 === 0 ? '#542611' : '#7d3e20';
      wctx.fillRect(0, i * 8.5 + (Math.sin(i * 0.4) * 4), 512, 4);
    }
    const woodTex = new THREE.CanvasTexture(woodCanvas);
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.35,
      metalness: 0.1,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0xcccccc,
      transparent: true,
      opacity: 0.85,
    });

    // 6. Instrument Groups
    const newtonGroup = new THREE.Group();
    const lenzGroup = new THREE.Group();
    const cyclotronGroup = new THREE.Group();
    scene.add(newtonGroup);
    scene.add(lenzGroup);
    scene.add(cyclotronGroup);

    // ==========================================
    // INSTRUMENT 1: NEWTON'S CRADLE (Image 1)
    // ==========================================
    // 1.1 Wooden Base
    const baseGeo = new THREE.BoxGeometry(5.2, 0.45, 3.8);
    const baseMesh = new THREE.Mesh(baseGeo, woodMat);
    baseMesh.position.y = 0.225;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    newtonGroup.add(baseMesh);

    // Beveled brass feet
    for (const x of [-2.4, 2.4]) {
      for (const z of [-1.7, 1.7]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 16), chromeMat);
        foot.position.set(x, 0.05, z);
        newtonGroup.add(foot);
      }
    }

    // 1.2 Chrome Suspension Arch Rails
    for (const z of [-1.45, 1.45]) {
      // Left vertical post
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.2, 24), chromeMat);
      postL.position.set(-2.0, 1.85, z);
      postL.castShadow = true;
      newtonGroup.add(postL);

      // Right vertical post
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.2, 24), chromeMat);
      postR.position.set(2.0, 1.85, z);
      postR.castShadow = true;
      newtonGroup.add(postR);

      // Horizontal cross bar
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.12, 24), chromeMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 3.45, z);
      bar.castShadow = true;
      newtonGroup.add(bar);
    }

    // 1.3 Five Chrome Bobs with suspension wire pairs
    const ballRadius = 0.36;
    const cradleBalls: Array<{
      group: THREE.Group;
      bob: THREE.Mesh;
      wireL: THREE.Line;
      wireR: THREE.Line;
      pivotX: number;
      angle: number;
      velocity: number;
    }> = [];

    const stringLength = 2.0;

    for (let i = 0; i < 5; i++) {
      const pivotX = (i - 2) * (ballRadius * 2.02);
      const bGroup = new THREE.Group();
      bGroup.position.set(pivotX, 3.45, 0);
      newtonGroup.add(bGroup);

      // Sphere
      const bob = new THREE.Mesh(new THREE.SphereGeometry(ballRadius, 36, 36), chromeMat);
      bob.position.set(0, -stringLength, 0);
      bob.castShadow = true;
      bGroup.add(bob);

      // Left wire (to front rail)
      const wireGeoL = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, -1.45),
        new THREE.Vector3(0, -stringLength, 0),
      ]);
      const wireL = new THREE.Line(wireGeoL, wireMat);
      bGroup.add(wireL);

      // Right wire (to back rail)
      const wireGeoR = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 1.45),
        new THREE.Vector3(0, -stringLength, 0),
      ]);
      const wireR = new THREE.Line(wireGeoR, wireMat);
      bGroup.add(wireR);

      cradleBalls.push({
        group: bGroup,
        bob,
        wireL,
        wireR,
        pivotX,
        angle: 0,
        velocity: 0,
      });
    }

    // Pull first ball initially
    cradleBalls[0].angle = -0.75;

    // ==========================================
    // INSTRUMENT 2: LENZ'S LAW MAGNET & INDUCTION (Image 3)
    // ==========================================
    // Conducting plate
    const plateGeo = new THREE.BoxGeometry(0.12, 4.5, 4.5);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x3d271d,
      roughness: 0.45,
      metalness: 0.8,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(-2.5, 2.3, 0);
    lenzGroup.add(plate);

    // Electron charges lattice on plate
    const electronCount = 64;
    const electronMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.8,
    });
    const electronGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const electronGroup = new THREE.Group();
    plate.add(electronGroup);

    for (let i = 0; i < electronCount; i++) {
      const radius = 0.35 + Math.sqrt(i / electronCount) * 1.6;
      const angle = (i * 2.3999);
      const eMesh = new THREE.Mesh(electronGeo, electronMat);
      eMesh.position.set(0.1, Math.cos(angle) * radius, Math.sin(angle) * radius);
      electronGroup.add(eMesh);
    }

    // Bar Magnet (Red North, Black South)
    const barMagnet = new THREE.Group();
    lenzGroup.add(barMagnet);
    barMagnet.position.set(0.6, 2.3, 0);

    const northMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.2 });
    const southMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3, metalness: 0.2 });

    const nPart = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.75), northMat);
    nPart.position.set(-0.8, 0, 0);
    barMagnet.add(nPart);

    const sPart = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.75), southMat);
    sPart.position.set(0.8, 0, 0);
    barMagnet.add(sPart);

    // 3D Opposition Force Vectors (Red Arrows)
    const redArrowMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.7 });
    for (const [yOff, zOff] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) {
      const arrowCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 12), redArrowMat);
      arrowCyl.rotation.z = Math.PI / 2;
      arrowCyl.position.set(-1.8, yOff, zOff);
      const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 16), redArrowMat);
      arrowCone.rotation.z = -Math.PI / 2;
      arrowCone.position.set(-2.2, yOff, zOff);
      barMagnet.add(arrowCyl);
      barMagnet.add(arrowCone);
    }

    // Magnetic Flux Lines Curve Loops
    const fluxLinesGroup = new THREE.Group();
    lenzGroup.add(fluxLinesGroup);
    const fluxMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });

    for (let f = 0; f < 12; f++) {
      const fTheta = (f / 12) * Math.PI * 2;
      const fRad = 1.2;
      const pts = [];
      for (let step = 0; step <= 32; step++) {
        const u = (step / 32) * Math.PI;
        const x = Math.cos(u) * 2.8;
        const y = Math.sin(u) * fRad * Math.sin(fTheta);
        const z = Math.sin(u) * fRad * Math.cos(fTheta);
        pts.push(new THREE.Vector3(x + 0.6, y + 2.3, z));
      }
      const fGeo = new THREE.BufferGeometry().setFromPoints(pts);
      fluxLinesGroup.add(new THREE.Line(fGeo, fluxMat));
    }

    // ==========================================
    // INSTRUMENT 3: PARTICLE CYCLOTRON (Image 2)
    // ==========================================
    // Lower and upper electromagnetic copper coils
    const coilMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, metalness: 0.85, roughness: 0.28 });
    const deeMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

    for (const y of [0.6, 3.8]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.42, 16, 48), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = y;
      cyclotronGroup.add(coil);
    }

    // Accelerating Dees
    const deeL = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.35, 32, 1, false, 0.08, Math.PI - 0.16), deeMat);
    deeL.position.set(0, 2.2, 0);
    cyclotronGroup.add(deeL);

    const deeR = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.35, 32, 1, false, Math.PI + 0.08, Math.PI - 0.16), deeMat);
    deeR.position.set(0, 2.2, 0);
    cyclotronGroup.add(deeR);

    // Vertical Yellow Magnetic Field Lines
    const fieldLinesGroup = new THREE.Group();
    cyclotronGroup.add(fieldLinesGroup);
    const fieldLineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 });
    for (let r = 0.5; r <= 1.8; r += 0.45) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const fPts = [new THREE.Vector3(x, 0.8, z), new THREE.Vector3(x, 3.6, z)];
        const fl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(fPts), fieldLineMat);
        fieldLinesGroup.add(fl);
      }
    }

    // Spiraling Particle Ion
    const ionMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
    );
    cyclotronGroup.add(ionMesh);

    // Dynamic visibility updater
    function updateActiveInstrument(active: InstrumentMode) {
      newtonGroup.visible = active === 'newton';
      lenzGroup.visible = active === 'lenz';
      cyclotronGroup.visible = active === 'cyclotron';

      if (active === 'newton') {
        controls.target.set(0, 1.6, 0);
        camera.position.set(5.5, 3.8, 6.8);
      } else if (active === 'lenz') {
        controls.target.set(0, 2.3, 0);
        camera.position.set(5.8, 4.4, 7.5);
      } else {
        controls.target.set(0, 2.2, 0);
        camera.position.set(4.8, 5.2, 5.8);
      }
      controls.update();
    }

    updateActiveInstrument(mode);

    stateRef.current = {
      setInstrument: (m) => updateActiveInstrument(m),
    };

    // 7. Interactive Physics Simulation Loop
    let clock = new THREE.Clock();
    let cradleState: 'left_swing' | 'collision' | 'right_swing' = 'left_swing';
    let cradlePhase = 0;

    const animate = () => {
      if (isDisposed) return;
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // Matrix Infinite grid subtle drift
      matrixGridGroup.position.z = (t * 0.4) % 2;

      // --- NEWTON'S CRADLE COLLISION DYNAMICS ---
      if (newtonGroup.visible) {
        cradlePhase += dt * 3.6;
        const swingMax = 0.72;

        if (cradleState === 'left_swing') {
          // Ball 0 swinging down
          const ang = -swingMax * Math.cos(cradlePhase);
          cradleBalls[0].group.rotation.z = Math.min(0, ang);
          cradleBalls[4].group.rotation.z = 0;

          if (ang >= 0) {
            // Impact! Instant momentum transfer
            cradleState = 'right_swing';
            cradlePhase = 0;
            cradleBalls[0].group.rotation.z = 0;
          }
        } else if (cradleState === 'right_swing') {
          // Ball 4 swinging up and back
          const ang = swingMax * Math.sin(cradlePhase);
          cradleBalls[4].group.rotation.z = Math.max(0, ang);
          cradleBalls[0].group.rotation.z = 0;

          if (ang <= 0 && cradlePhase > 1.2) {
            cradleState = 'left_swing';
            cradlePhase = 0;
            cradleBalls[4].group.rotation.z = 0;
          }
        }
      }

      // --- LENZ'S LAW BAR MAGNET DYNAMICS ---
      if (lenzGroup.visible) {
        // Oscillate bar magnet in and out of the conducting plate
        const magX = -0.5 + Math.sin(t * 1.8) * 1.8;
        barMagnet.position.x = magX;

        // Eddy current swirl on the plate
        electronGroup.rotation.x = t * (Math.cos(t * 1.8) > 0 ? 2.5 : -2.5);
      }

      // --- CYCLOTRON LORENTZ ACCELERATION ---
      if (cyclotronGroup.visible) {
        const spiralT = (t * 2.5) % 8;
        const spiralR = 0.2 + (spiralT / 8) * 1.55;
        const spiralAngle = t * 14;
        ionMesh.position.set(
          Math.cos(spiralAngle) * spiralR,
          2.2,
          Math.sin(spiralAngle) * spiralR
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Mode Selector Tabs */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 p-1 rounded-xl border border-white/10 bg-[#111113]/90 backdrop-blur-md">
        <button
          onClick={() => setMode('newton')}
          className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
            mode === 'newton'
              ? 'bg-white text-black font-semibold shadow-sm'
              : 'text-[#8A8A93] hover:text-white'
          }`}
        >
          Newton's Cradle
        </button>
        <button
          onClick={() => setMode('lenz')}
          className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
            mode === 'lenz'
              ? 'bg-white text-black font-semibold shadow-sm'
              : 'text-[#8A8A93] hover:text-white'
          }`}
        >
          Faraday &amp; Lenz
        </button>
        <button
          onClick={() => setMode('cyclotron')}
          className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
            mode === 'cyclotron'
              ? 'bg-white text-black font-semibold shadow-sm'
              : 'text-[#8A8A93] hover:text-white'
          }`}
        >
          Cyclotron
        </button>
      </div>

      {/* Top Right: Matrix Void Telemetry Badge */}
      <div className="absolute top-4 right-4 z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-[#111113]/90 font-mono text-[11px] text-[#8A8A93] backdrop-blur-md">
        <span className="size-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span className="text-white">MATRIX VOID GRID</span>
        <span>·</span>
        <span>PBR 60 FPS</span>
      </div>

      {/* Bottom Telemetry HUD Bar */}
      <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-white/10 bg-[#111113]/90 font-mono text-xs text-[#8A8A93] backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-[10px] block opacity-60">MODEL</span>
            <span className="text-white font-semibold uppercase">
              {mode === 'newton' ? 'Momentum Cradle' : mode === 'lenz' ? 'Lenz Induction' : 'Lorentz Dees'}
            </span>
          </div>
          <span className="h-4 w-px bg-white/10" />
          <div>
            <span className="text-[10px] block opacity-60">MOMENTUM</span>
            <span className="text-emerald-400 font-semibold">{telemetry.momentum}</span>
          </div>
          <span className="h-4 w-px bg-white/10 hidden sm:inline" />
          <div className="hidden sm:block">
            <span className="text-[10px] block opacity-60">CONSERVATION</span>
            <span className="text-white">{telemetry.status}</span>
          </div>
        </div>

        <button
          onClick={() => onLaunchModel?.(mode === 'newton' ? 'preset-double-pendulum' : mode === 'lenz' ? 'preset-lorentz-cyclotron' : 'preset-lorentz-cyclotron')}
          className="px-3.5 py-1.5 rounded-lg bg-white text-black font-semibold text-xs hover:bg-neutral-200 transition-all flex items-center gap-1.5"
        >
          <span>Dissect in Studio</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
