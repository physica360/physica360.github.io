export type SimulationCategory =
  | 'Biology & Chemistry'
  | 'Space & Rockets'
  | 'Earth & Nature'
  | 'Mechanics'
  | 'Optics & Energy'
  | 'Engineering';

export type SolverArchetype =
  | 'human_heart'
  | 'human_lungs'
  | 'human_brain'
  | 'human_eye'
  | 'newtons_cradle'
  | 'simple_pendulum'
  | 'double_pendulum'
  | 'earth_magnetosphere'
  | 'rocket_launch'
  | 'volcanic_eruption'
  | 'water_cycle'
  | 'planet_mars'
  | 'solar_system'
  | 'black_hole'
  | 'dna_helix'
  | 'bohr_atom'
  | 'wind_turbine'
  | 'jet_engine'
  | 'steam_engine'
  | 'orbital_nbody'
  | 'conveyor_sorting'
  | 'optical_refraction'
  | 'periscope'
  | 'laser_alarm'
  | 'thermodynamics_gas'
  | 'lorentz_cyclotron'
  | 'electromagnet'
  | 'tesla_coil'
  | 'van_de_graaff'
  | 'dc_motor'
  | 'maglev_train'
  | 'hydraulic_press'
  | 'tokamak_fusion'
  | 'quantum_computer'
  | 'coupled_oscillators'
  | 'ballistic_field'
  | 'custom_procedural'
  | 'wm_footstep_piezo'
  | 'wm_co2_hydrogen'
  | 'wm_acid_base_ph'
  | 'wm_motion_robot'
  | 'wm_obstacle_car'
  | 'wm_line_follower'
  | 'wm_hydraulic_arm'
  | 'wm_solar_tracker'
  | 'wm_water_purifier'
  | 'wm_maglev_track'
  | 'wm_smart_irrigation'
  | 'wm_wind_hydro'
  | 'wm_seismograph'
  | 'wm_coil_train'
  | 'wm_electroplating';

export type CameraPresetId = 'perspective' | 'top' | 'side' | 'closeup' | 'micro';

export interface ControlParam {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface GoverningEquation {
  label: string;
  formula: string;
  description: string;
}

export interface SceneVisualTheme {
  accentHex: string;
  secondaryHex: string;
  backgroundHex: string;
  showGrid: boolean;
  showStars: boolean;
}

export interface HotspotSpec {
  id: string;
  number: number;
  label: string;
  role: string;
  description: string;
  position: [number, number, number];
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  layerTag?: 'outer' | 'internal' | 'vessels' | 'field';
}

export interface ProjectedHotspot {
  id: string;
  number: number;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface LayerVisibilityState {
  outer: boolean;
  internal: boolean;
  field: boolean;
  labels: boolean;
}

export interface ClippingPlaneState {
  enabled: boolean;
  axis: 'x' | 'y' | 'z';
  position: number; // -1 to 1 normalized
}

export type ProceduralGeometryType =
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'box'
  | 'torus'
  | 'ring'
  | 'icosahedron'
  | 'dodecahedron'
  | 'capsule'
  | 'hemisphere'
  | 'terrain_cone'
  | 'lathe_nozzle'
  | 'tube_helix'
  | 'curve_tube'
  | 'organic_blob'
  | 'lung_lobe'
  | 'bronchial_tree'
  | 'brain_cortex'
  | 'newtons_cradle'
  | 'cyclotron_dees'
  | 'bar_magnet';

export type ProceduralSurfaceTexture =
  | 'none'
  | 'mars_craters'
  | 'earth_continents'
  | 'volcano_rock'
  | 'lava_glow'
  | 'gas_bands'
  | 'brushed_metal'
  | 'solar_plasma'
  | 'ice'
  | 'myocardium'
  | 'lung_tissue'
  | 'wood_grain'
  | 'polished_chrome'
  | 'copper_coil';

export type PartAnimationType =
  | 'none'
  | 'spin'
  | 'orbit'
  | 'launch'
  | 'bob'
  | 'pulse'
  | 'pendulum';

export interface ScenePartSpec {
  name: string;
  geometry: ProceduralGeometryType;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  opacity?: number;
  wireframe?: boolean;
  surfaceTexture?: ProceduralSurfaceTexture;
  layerTag?: 'outer' | 'internal' | 'vessels' | 'field';
  curvePoints?: [number, number, number][];
  tubeRadius?: number;
  animation?: {
    type: PartAnimationType;
    axis?: 'x' | 'y' | 'z';
    speed?: number;
    amplitude?: number;
    orbitRadius?: number;
    orbitTilt?: number;
    linkedParam?: string;
  };
}

export interface ParticleEmitterSpec {
  name: string;
  style:
    | 'rocket_exhaust'
    | 'lava_fountain'
    | 'solar_wind'
    | 'orbital_dust'
    | 'sparks'
    | 'smoke_plume';
  origin: [number, number, number];
  direction: [number, number, number];
  spread: number;
  speed: number;
  gravity: number;
  colorStart: string;
  colorEnd: string;
  count: number;
  size: number;
  linkedParam?: string;
}

export interface ProceduralSceneBlueprint {
  parts: ScenePartSpec[];
  emitters?: ParticleEmitterSpec[];
  telemetryLabels?: {
    energyLabel: string;
    energyUnit: string;
    velocityLabel: string;
    velocityUnit: string;
    forceLabel: string;
    forceUnit: string;
    customLabel: string;
    customUnit: string;
  };
}

export interface SimulationSpec {
  id: string;
  title: string;
  subtitle: string;
  category: SimulationCategory;
  archetype: SolverArchetype;
  explanation: string;
  funFact?: string;
  equations: GoverningEquation[];
  controls: ControlParam[];
  hotspots?: HotspotSpec[];
  cameraDistance: number;
  cameraHeight: number;
  theme: SceneVisualTheme;
  initialParams: Record<string, number>;
  proceduralBlueprint?: ProceduralSceneBlueprint;
  generatedCode?: string;
  thumbnail?: string;
  isAiGenerated?: boolean;
  sourcePrompt?: string;
}

export interface PresetShowcaseItem {
  spec: SimulationSpec;
  thumbnail: string;
  keyEquation: string;
  domainNote: string;
  gradeLevel: string;
}

export interface TelemetrySnapshot {
  elapsedTime?: number;
  kineticEnergy?: number;
  kineticUnit?: string;
  velocity?: number;
  velocityUnit?: string;
  forceMagnitude?: number;
  forceUnit?: string;
  customMetricLabel?: string;
  customMetricValue?: number;
  customMetricUnit?: string;
  [key: string]: any;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  plan: 'free' | 'pro' | 'team' | 'owner';
  buildsUsed: number;
  maxFreeBuilds: number;
}

export interface SavedModelRecord {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  category: string;
  archetype: string;
  prompt: string;
  specData: SimulationSpec;
  spec?: SimulationSpec;
  createdAt?: string;
}
