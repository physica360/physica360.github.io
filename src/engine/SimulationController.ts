import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import gsap from 'gsap';
import type {
  CameraPresetId,
  ClippingPlaneState,
  HotspotSpec,
  LayerVisibilityState,
  ProjectedHotspot,
  SimulationSpec,
  TelemetrySnapshot,
} from '../types/simulation';
import { createSolverForSpec, type PhysicsSolver } from './physicsSolvers';
import { CustomProceduralSolver } from './customSceneSolver';
import {
  createContactShadowTexture,
  createStudioGridTexture,
} from './proceduralTextures';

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

function disposeObjectTree(object: THREE.Object3D): void {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.bumpMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
}

interface ExplodeNodeMeta {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  radialDir: THREE.Vector3;
}

const _projVec = new THREE.Vector3();
const _box = new THREE.Box3();
const _center = new THREE.Vector3();
const _childCenter = new THREE.Vector3();

export interface ControllerCallbacks {
  onTelemetry?: (snapshot: TelemetrySnapshot) => void;
  onHotspotsProjected?: (hotspots: ProjectedHotspot[]) => void;
  onContextLost?: () => void;
}

export class SimulationController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cameraFlightTween: gsap.core.Tween | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private performanceMode = false;
  private keyLight: THREE.DirectionalLight;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private simRoot: THREE.Group;
  private gridPlane: THREE.Mesh;
  private contactShadow: THREE.Mesh;
  private starField: THREE.Points | null = null;

  private solver: PhysicsSolver | null = null;
  private currentSpec: SimulationSpec;
  private params: Record<string, number> = {};
  private isPlaying = true;
  private timeScale = 1.0;
  private showVectors = true;
  private showTrails = true;
  private showGrid = true;
  private autoRotate = false;

  // Educational dissection state
  private targetExplode = 0;
  private currentExplode = 0;
  private explodeNodes: ExplodeNodeMeta[] = [];
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
  private clipState: ClippingPlaneState = { enabled: false, axis: 'x', position: 0 };
  private clipHelper: THREE.Mesh;
  private layerVisibility: LayerVisibilityState = {
    outer: true,
    internal: true,
    field: true,
    labels: true,
  };

  // Smooth damped camera transitions
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;

  private frameId = 0;
  private resizeRafId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private lastTelemetryTime = 0;
  private lastHotspotTime = 0;
  private callbacks: ControllerCallbacks;

  private resizeObserver: ResizeObserver;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    initialSpec: SimulationSpec,
    callbacks: ControllerCallbacks = {}
  ) {
    this.container = container;
    this.currentSpec = initialSpec;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.localClippingEnabled = true;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06060b);
    this.scene.fog = new THREE.FogExp2(0x06060b, 0.011);

    // Mandatory Studio PBR Environment Map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 240);
    this.camera.position.set(
      initialSpec.cameraDistance * 0.72,
      initialSpec.cameraHeight,
      initialSpec.cameraDistance * 0.82
    );

    if (!this.isSoftwareGl) {
      try {
        const msaaTarget = new THREE.WebGLRenderTarget(width, height, {
          type: THREE.HalfFloatType,
          samples: 4,
        });
        this.composer = new EffectComposer(this.renderer, msaaTarget);
        this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.composer.setSize(width, height);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(width, height),
          0.3,
          0.32,
          0.92
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
      } catch (compErr) {
        console.warn('[SimulationController] Composer fallback to direct renderer:', compErr);
        this.composer = null;
      }
    }

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 54;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 2.5, 0);
    this.controls.addEventListener('start', () => {
      this.cameraFlightTween?.kill();
      this.cameraFlightTween = null;
      this.targetCamPos = null;
      this.targetLookAt = null;
    });

    // Balanced 3-Point Studio Lighting Rig (warm key + cool hemisphere + crisp silhouette rim)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x111113, 0.78);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff5e8, 2.15);
    this.keyLight.position.set(10, 15, 11);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 42;
    this.keyLight.shadow.camera.left = -12;
    this.keyLight.shadow.camera.right = 12;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -12;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 1.15);
    rimLight.position.set(-12, 9, -11);
    this.scene.add(rimLight);

    // Subtle visual cutting plane reticle when cross-section slicing is enabled
    const clipHelperGeo = new THREE.PlaneGeometry(7.2, 7.2);
    const clipHelperMat = new THREE.MeshBasicMaterial({
      color: 0xf5f5f7,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.clipHelper = new THREE.Mesh(clipHelperGeo, clipHelperMat);
    const clipBorder = new THREE.LineSegments(
      new THREE.EdgesGeometry(clipHelperGeo),
      new THREE.LineBasicMaterial({
        color: 0xf5f5f7,
        transparent: true,
        opacity: 0.32,
      })
    );
    this.clipHelper.add(clipBorder);
    this.clipHelper.visible = false;
    this.scene.add(this.clipHelper);

    // Calibrated matte architectural studio reference floor grid
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const gridTex = createStudioGridTexture(maxAniso);
    const gridMat = new THREE.MeshBasicMaterial({
      map: gridTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.gridPlane = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), gridMat);
    this.gridPlane.rotation.x = -Math.PI / 2;
    this.gridPlane.position.y = 0.0;
    this.scene.add(this.gridPlane);

    // Contact shadow grounding plane
    const shadowTex = createContactShadowTexture();
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = -0.02;
    this.scene.add(this.contactShadow);

    this.simRoot = new THREE.Group();
    this.scene.add(this.simRoot);

    this.loadSimulation(initialSpec, initialSpec.initialParams);

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (compileErr) {
        console.warn('[SimulationController] Precompile non-critical warning:', compileErr);
      }
    }

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.onContextRestoredBound = () => {
      this.loadSimulation(this.currentSpec, this.params);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.disposed || this.resizeRafId) return;
      this.resizeRafId = requestAnimationFrame(() => {
        this.resizeRafId = 0;
        this.handleResize();
      });
    });
    this.resizeObserver.observe(this.container);

    this.lastTime = performance.now();
    this.tick();
  }

  private buildStarField(): THREE.Points {
    const count = this.performanceMode ? 140 : 380;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd4d4d8,
      size: 0.2,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    return new THREE.Points(geo, mat);
  }

  private captureExplodeNodes(): void {
    this.explodeNodes = [];
    this.simRoot.updateMatrixWorld(true);
    _box.setFromObject(this.simRoot);
    if (_box.isEmpty()) return;
    _box.getCenter(_center);

    // Choose direct sub-groups if root wraps a single hero assembly (like HumanHeart), otherwise direct children
    const targetParent =
      this.simRoot.children.length === 1 && this.simRoot.children[0].children.length >= 2
        ? this.simRoot.children[0]
        : this.simRoot;

    targetParent.children.forEach((child, idx) => {
      if (child instanceof THREE.Light || child instanceof THREE.ArrowHelper) return;
      const childBox = new THREE.Box3().setFromObject(child);
      if (childBox.isEmpty()) return;
      childBox.getCenter(_childCenter);

      const dir = _childCenter.clone().sub(_center);
      if (dir.lengthSq() < 0.04) {
        const angle = (idx / Math.max(1, targetParent.children.length)) * Math.PI * 2;
        dir.set(Math.cos(angle) * 0.85, (idx % 3 - 1) * 0.45, Math.sin(angle) * 0.85);
      }
      dir.normalize();
      this.explodeNodes.push({
        object: child,
        basePos: child.position.clone(),
        radialDir: dir,
      });
    });
  }

  private applyClippingToTree(): void {
    const activePlanes = this.clipState.enabled ? [this.clipPlane] : [];
    this.simRoot.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.clippingPlanes = activePlanes;
        m.clipShadows = this.clipState.enabled;
        m.needsUpdate = true;
      }
    });
  }

  private applyLayerVisibilityToTree(): void {
    this.simRoot.traverse((node) => {
      const tag = node.userData?.layerTag as string | undefined;
      if (!tag) return;
      if (tag === 'outer') {
        node.visible = this.layerVisibility.outer;
      } else if (tag === 'internal') {
        node.visible = this.layerVisibility.internal;
      } else if (tag === 'field') {
        node.visible = this.layerVisibility.field;
      }
    });
  }

  public loadSimulation(spec: SimulationSpec, params: Record<string, number>): void {
    while (this.simRoot.children.length > 0) {
      const child = this.simRoot.children[0];
      this.simRoot.remove(child);
      disposeObjectTree(child);
    }
    this.simRoot.position.set(0, 0, 0);
    this.simRoot.rotation.set(0, 0, 0);

    if (this.starField) {
      this.scene.remove(this.starField);
      disposeObjectTree(this.starField);
      this.starField = null;
    }

    this.currentSpec = spec;
    this.params = { ...spec.initialParams, ...params };
    this.showGrid = Boolean(spec?.theme?.showGrid);
    this.gridPlane.visible = this.showGrid;
    this.contactShadow.visible = !Boolean(spec?.theme?.showStars);
    this.targetExplode = 0;
    this.currentExplode = 0;

    if (this.bloomPass) {
      const isWorkingModel = spec.archetype.startsWith('wm_');
      this.bloomPass.strength = isWorkingModel ? 0.08 : 0.28;
      this.bloomPass.radius = isWorkingModel ? 0.18 : 0.32;
      this.bloomPass.threshold = isWorkingModel ? 1.18 : 0.94;
    }

    if (spec?.theme?.showStars) {
      this.starField = this.buildStarField();
      this.scene.add(this.starField);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    try {
      this.solver = createSolverForSpec({
        scene: this.scene,
        root: this.simRoot,
        spec,
        maxAnisotropy: maxAniso,
        isSoftwareGl: this.isSoftwareGl || this.performanceMode,
      });
    } catch (solverErr) {
      console.error('[SimulationController] Failed to initialize solver for', spec.id, solverErr);
      while (this.simRoot.children.length > 0) {
        this.simRoot.remove(this.simRoot.children[0]);
      }
      this.solver = new CustomProceduralSolver({
        scene: this.scene,
        root: this.simRoot,
        spec,
        maxAnisotropy: maxAniso,
        isSoftwareGl: this.isSoftwareGl || this.performanceMode,
      });
    }

    this.captureExplodeNodes();
    this.applyClippingToTree();
    this.applyLayerVisibilityToTree();
    this.setCameraPreset('perspective', true);
  }

  public updateParams(nextParams: Record<string, number>): void {
    this.params = { ...nextParams };
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale;
  }

  public setExplodeAmount(amount: number): void {
    this.targetExplode = Math.max(0, Math.min(1, amount));
  }

  public setClippingPlane(state: ClippingPlaneState): void {
    this.clipState = { ...state };
    const worldRange = 3.6;
    const offset = state.position * worldRange;

    if (state.axis === 'x') {
      this.clipPlane.normal.set(-1, 0, 0);
      this.clipPlane.constant = offset;
      this.clipHelper.position.set(offset, 2.8, 0);
      this.clipHelper.rotation.set(0, Math.PI / 2, 0);
    } else if (state.axis === 'y') {
      this.clipPlane.normal.set(0, -1, 0);
      this.clipPlane.constant = 2.8 + offset;
      this.clipHelper.position.set(0, 2.8 + offset, 0);
      this.clipHelper.rotation.set(Math.PI / 2, 0, 0);
    } else {
      this.clipPlane.normal.set(0, 0, -1);
      this.clipPlane.constant = offset;
      this.clipHelper.position.set(0, 2.8, offset);
      this.clipHelper.rotation.set(0, 0, 0);
    }

    this.clipHelper.visible = state.enabled;
    this.applyClippingToTree();
  }

  public setLayerVisibility(layers: LayerVisibilityState): void {
    this.layerVisibility = { ...layers };
    this.applyLayerVisibilityToTree();
  }

  public setPerformanceMode(lite: boolean): void {
    this.performanceMode = lite;
    const lowCost = lite || this.isSoftwareGl;
    this.renderer.setPixelRatio(lowCost ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !lowCost;
    this.keyLight.castShadow = !lowCost;
    this.controls.enableDamping = !lowCost;
    if (this.starField) {
      this.starField.visible = !lite;
    }
    this.handleResize();
  }

  private flyCameraTo(nextPos: THREE.Vector3, nextTarget: THREE.Vector3): void {
    this.cameraFlightTween?.kill();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || this.isSoftwareGl) {
      this.camera.position.copy(nextPos);
      this.controls.target.copy(nextTarget);
      this.controls.update();
      return;
    }

    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const arcLift = Math.min(2.4, startPos.distanceTo(nextPos) * 0.14);
    const flight = { t: 0 };

    this.cameraFlightTween = gsap.to(flight, {
      t: 1,
      duration: 0.9,
      ease: 'power3.out',
      onUpdate: () => {
        const u = flight.t;
        this.camera.position.lerpVectors(startPos, nextPos, u);
        this.camera.position.y += Math.sin(u * Math.PI) * arcLift;
        this.controls.target.lerpVectors(startTarget, nextTarget, u);
      },
      onComplete: () => {
        this.cameraFlightTween = null;
      },
    });
  }

  public focusHotspot(hotspot: HotspotSpec | null): void {
    if (!hotspot) {
      this.setCameraPreset('perspective', false);
      return;
    }
    this.flyCameraTo(
      new THREE.Vector3(...hotspot.cameraPos),
      new THREE.Vector3(...hotspot.lookAt)
    );
  }

  public setVisualFlags(opts: {
    showVectors?: boolean;
    showTrails?: boolean;
    showGrid?: boolean;
    autoRotate?: boolean;
  }): void {
    if (typeof opts.showVectors === 'boolean') this.showVectors = opts.showVectors;
    if (typeof opts.showTrails === 'boolean') this.showTrails = opts.showTrails;
    if (typeof opts.showGrid === 'boolean') {
      this.showGrid = opts.showGrid;
      this.gridPlane.visible = opts.showGrid;
    }
    if (typeof opts.autoRotate === 'boolean') {
      this.autoRotate = opts.autoRotate;
      this.controls.autoRotate = !this.isSoftwareGl && !this.performanceMode && opts.autoRotate;
      this.controls.autoRotateSpeed = 1.0;
    }
  }

  public captureSnapshot(): string {
    if (this.composer && !this.performanceMode && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    return this.renderer.domElement.toDataURL('image/png');
  }

  public async exportGLB(): Promise<Blob> {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const exporter = new GLTFExporter();
    return new Promise((resolve, reject) => {
      exporter.parse(
        this.simRoot,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Blob([result], { type: 'model/gltf-binary' }));
          } else {
            const output = JSON.stringify(result, null, 2);
            resolve(new Blob([output], { type: 'application/json' }));
          }
        },
        (error) => reject(error),
        { binary: true }
      );
    });
  }

  public resetSimulation(): void {
    this.targetExplode = 0;
    this.solver?.reset(this.params);
  }

  public setCameraPreset(preset: CameraPresetId, immediate = false): void {
    const rawD = this.currentSpec?.cameraDistance;
    const rawH = this.currentSpec?.cameraHeight;
    const d = typeof rawD === 'number' && !isNaN(rawD) && rawD > 0 ? rawD : 12.0;
    const h = typeof rawH === 'number' && !isNaN(rawH) ? rawH : 4.5;
    const centerY =
      this.currentSpec?.archetype === 'rocket_launch'
        ? 4.0
        : this.currentSpec.archetype === 'dna_helix' ||
            this.currentSpec.archetype === 'wind_turbine'
          ? 3.8
          : this.currentSpec.archetype === 'human_heart'
            ? 3.1
            : this.currentSpec.archetype === 'double_pendulum' ||
                this.currentSpec.archetype === 'volcanic_eruption'
              ? 3.2
              : 2.4;

    const nextPos = new THREE.Vector3();
    const nextTarget = new THREE.Vector3(0, centerY, 0);

    switch (preset) {
      case 'perspective':
        nextPos.set(d * 0.56, h, d * 0.84);
        break;
      case 'top':
        nextPos.set(0.01, d * 1.22, 0.01);
        break;
      case 'side':
        nextPos.set(0.01, centerY + 0.6, d * 0.98);
        break;
      case 'closeup':
        nextPos.set(d * 0.36, centerY + 1.2, d * 0.48);
        break;
      case 'micro':
        nextPos.set(d * 0.22, centerY + 0.45, d * 0.36);
        break;
    }

    if (immediate) {
      this.cameraFlightTween?.kill();
      this.camera.position.copy(nextPos);
      this.controls.target.copy(nextTarget);
      this.controls.update();
      this.targetCamPos = null;
      this.targetLookAt = null;
    } else {
      this.flyCameraTo(nextPos, nextTarget);
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      const lowCost = this.performanceMode || this.isSoftwareGl;
      this.composer.setPixelRatio(lowCost ? 1 : Math.min(window.devicePixelRatio, 2));
      this.composer.setSize(w, h);
    }
  }

  private projectHotspots(): void {
    if (!this.callbacks.onHotspotsProjected) return;
    const hotspots = this.currentSpec.hotspots;
    if (!hotspots || hotspots.length === 0 || !this.layerVisibility.labels) {
      this.callbacks.onHotspotsProjected([]);
      return;
    }
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const projected: ProjectedHotspot[] = hotspots.map((hs) => {
      _projVec.set(hs.position[0], hs.position[1], hs.position[2]);
      _projVec.project(this.camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;
      const inBounds = sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16;
      return {
        id: hs.id,
        number: hs.number,
        label: hs.label,
        x: sx,
        y: sy,
        visible: inFront && inBounds,
      };
    });
    this.callbacks.onHotspotsProjected(projected);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min(0.06, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Smooth exponential camera preset / hotspot interpolation
    if (this.targetCamPos && this.targetLookAt) {
      const alpha = 1 - Math.exp(-7.5 * rawDt);
      this.camera.position.lerp(this.targetCamPos, alpha);
      this.controls.target.lerp(this.targetLookAt, alpha);
      if (this.camera.position.distanceToSquared(this.targetCamPos) < 0.004) {
        this.camera.position.copy(this.targetCamPos);
        this.controls.target.copy(this.targetLookAt);
        this.targetCamPos = null;
        this.targetLookAt = null;
      }
    }

    // Smooth damped exploded-view separation
    if (Math.abs(this.currentExplode - this.targetExplode) > 0.0005) {
      this.currentExplode = THREE.MathUtils.damp(
        this.currentExplode,
        this.targetExplode,
        7.5,
        rawDt
      );
      const spread = this.currentExplode * 2.15;
      for (const node of this.explodeNodes) {
        node.object.position
          .copy(node.basePos)
          .addScaledVector(node.radialDir, spread);
      }
    }

    if (this.solver) {
      try {
        const simDt = this.isPlaying ? rawDt * this.timeScale : 0;
        const snapshot = this.solver.update(
          simDt,
          this.params,
          this.showVectors,
          this.showTrails
        );
        if (this.callbacks.onTelemetry && now - this.lastTelemetryTime > 90) {
          this.lastTelemetryTime = now;
          this.callbacks.onTelemetry(snapshot);
        }
      } catch (tickErr) {
        // Prevent render loop from dying on frame error
      }
    }

    if (this.starField && !this.performanceMode) {
      this.starField.rotation.y += rawDt * 0.01;
    }

    this.controls.update();
    if (this.composer && !this.performanceMode && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.callbacks.onHotspotsProjected && now - this.lastHotspotTime > 32) {
      this.lastHotspotTime = now;
      this.projectHotspots();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.cameraFlightTween?.kill();
    cancelAnimationFrame(this.frameId);
    cancelAnimationFrame(this.resizeRafId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.onContextRestoredBound
    );
    this.controls.dispose();
    disposeObjectTree(this.scene);
    this.composer?.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
