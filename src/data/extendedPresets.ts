import type { PresetShowcaseItem } from '../types/simulation';
import thumbBlackHole from '../assets/images/preset_black_hole.jpg';
import thumbElectromagnet from '../assets/images/preset_electromagnet.jpg';
import thumbSolarSystem from '../assets/images/preset_solar_system.jpg';
import thumbTeslaCoil from '../assets/images/preset_tesla_coil.jpg';
import thumbVanDeGraaff from '../assets/images/preset_van_de_graaff.jpg';
import thumbSimplePendulum from '../assets/images/preset_simple_pendulum.jpg';
import thumbHydraulicPress from '../assets/images/preset_hydraulic_press.jpg';
import thumbDcMotor from '../assets/images/preset_dc_motor.jpg';
import thumbPeriscope from '../assets/images/preset_periscope.jpg';
import thumbLaserAlarm from '../assets/images/preset_laser_alarm.jpg';
import thumbMaglevTrain from '../assets/images/preset_maglev_train.jpg';
import thumbBohrAtom from '../assets/images/preset_bohr_atom.jpg';
import thumbHumanEye from '../assets/images/preset_human_eye.jpg';
import thumbWaterCycle from '../assets/images/preset_water_cycle.jpg';
import thumbTokamakFusion from '../assets/images/preset_tokamak_fusion.jpg';
import thumbQuantumComputer from '../assets/images/preset_quantum_computer.jpg';
import thumbJetEngine from '../assets/images/preset_jet_engine.jpg';
import thumbSteamEngine from '../assets/images/preset_steam_engine.jpg';

export const EXTENDED_PRESET_SHOWCASE: PresetShowcaseItem[] = [
  {
    thumbnail: thumbBlackHole,
    keyEquation: 'r_s = 2GM / c² · δ = 1/[γ(1 - β cos θ)]',
    domainNote: 'General Relativistic Lensing & Accretion',
    gradeLevel: 'Grades 9–12 & Astrophysics',
    spec: {
      id: 'preset-black-hole',
      title: 'Supermassive Black Hole',
      subtitle: 'Kerr singularity with gravitational lensing photon arcs, accretion disk, and relativistic jets',
      category: 'Space & Rockets',
      archetype: 'black_hole',
      explanation:
        'A spinning Kerr black hole drags spacetime around its event horizon. Light from the back of the superheated accretion disk bends over and under the shadow sphere, forming iconic gravitational lensing arcs alongside Doppler-beamed plasma jets.',
      funFact: 'At the photon sphere (1.5 × Schwarzschild radius), light orbits the black hole in closed circles!',
      equations: [
        { label: 'Schwarzschild Radius', formula: 'r_s = 2GM / c²', description: 'Critical radius beyond which escape velocity exceeds the speed of light.' },
        { label: 'Relativistic Doppler', formula: 'δ = 1 / [γ(1 - β cos θ)]', description: 'Approaching accretion plasma appears brighter and blue-shifted.' },
      ],
      controls: [
        { key: 'kerrSpin', label: 'Kerr Spin a*', unit: '', min: 0.1, max: 0.99, step: 0.02, defaultValue: 0.92 },
        { key: 'accretionRate', label: 'Accretion Speed', unit: '×', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.4 },
        { key: 'blackHoleMass', label: 'Solar Masses', unit: '×10⁹ M☉', min: 1.0, max: 12.0, step: 0.5, defaultValue: 6.5 },
      ],
      hotspots: [
        { id: 'bh-horizon', number: 1, label: 'Event Horizon Shadow', role: 'Point of No Return', description: 'Boundary where escape velocity equals c.', position: [0, 2.75, 1.5], cameraPos: [3.2, 3.6, 5.2], lookAt: [0, 2.75, 0] },
        { id: 'bh-disk', number: 2, label: 'Keplerian Accretion Disk', role: 'Superheated Plasma', description: 'Friction heats infalling gas to billions of Kelvin.', position: [3.1, 2.45, 0.5], cameraPos: [5.5, 4.8, 5.5], lookAt: [0, 2.75, 0] },
        { id: 'bh-photon', number: 3, label: 'Gravitational Lensing Halo', role: 'Photon Sphere Arc', description: 'Light from behind the disk bends above and below the shadow.', position: [0, 5.0, 0], cameraPos: [4.2, 4.2, 6.2], lookAt: [0, 2.75, 0] },
      ],
      cameraDistance: 11.5,
      cameraHeight: 4.5,
      theme: { accentHex: '#F59E0B', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: false, showStars: true },
      initialParams: { kerrSpin: 0.92, accretionRate: 1.4, blackHoleMass: 6.5 },
    },
  },
  {
    thumbnail: thumbElectromagnet,
    keyEquation: 'B = μ₀ · n · I',
    domainNote: 'Solenoid Magnetic Induction & Lifting Force',
    gradeLevel: 'Grades 6–12 & Physics',
    spec: {
      id: 'preset-electromagnet',
      title: 'Electromagnet',
      subtitle: 'Copper solenoid coil around laminated iron core lifting steel bolts and deflecting a compass',
      category: 'Optics & Energy',
      archetype: 'electromagnet',
      explanation:
        'Passing electric current through coiled copper wire creates a concentrated magnetic dipole inside the ferromagnetic iron core. Increasing current or turn count multiplies flux density, lifting ferrous bolts against gravity.',
      funFact: 'Industrial scrapyard electromagnets can lift over 15 tons of solid steel and drop it instantaneously by cutting power!',
      equations: [
        { label: 'Solenoid Field', formula: 'B = μ₀ · (N / L) · I', description: 'Magnetic flux density scales linearly with turn density N/L and current I.' },
      ],
      controls: [
        { key: 'current', label: 'Coil Current', unit: 'A', min: 0.0, max: 10.0, step: 0.2, defaultValue: 4.5 },
        { key: 'coilTurns', label: 'Wire Turns', unit: 'turns', min: 6, max: 24, step: 2, defaultValue: 14 },
      ],
      hotspots: [
        { id: 'em-core', number: 1, label: 'Laminated Iron Core', role: 'Flux Concentrator', description: 'Soft ferromagnetic iron amplifies the field thousands of times.', position: [0.3, 3.4, 0.4], cameraPos: [3.2, 3.8, 4.8], lookAt: [0.3, 2.7, 0] },
        { id: 'em-bolts', number: 2, label: 'Ferrous Test Bolts', role: 'Magnetic Attraction', description: 'Induced magnetic dipoles pull steel bolts upward when I rises.', position: [0.3, 0.85, 0.2], cameraPos: [2.8, 1.8, 4.2], lookAt: [0.3, 1.0, 0] },
      ],
      cameraDistance: 8.6,
      cameraHeight: 3.4,
      theme: { accentHex: '#F59E0B', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { current: 4.5, coilTurns: 14 },
    },
  },
  {
    thumbnail: thumbSolarSystem,
    keyEquation: 'T² = (4π² / GM) a³',
    domainNote: 'Keplerian Planetary Motion & Brass Orrery',
    gradeLevel: 'Grades 5–12',
    spec: {
      id: 'preset-solar-system',
      title: 'Solar System (Orrery)',
      subtitle: 'Heliocentric brass clockwork orrery with Sun, terrestrial worlds, and ringed gas giants',
      category: 'Space & Rockets',
      archetype: 'solar_system',
      explanation:
        'A mechanical orrery models Kepler’s Laws around our star. Inner rocky planets like Mercury and Earth orbit much faster than outer gas giants Jupiter and Saturn because gravitational pull weakens with distance squared.',
      funFact: 'One Saturn year lasts 29.4 Earth years, while Mercury completes an entire orbit every 88 Earth days!',
      equations: [
        { label: 'Kepler’s Third Law', formula: 'T² ∝ a³', description: 'Orbital period squared is proportional to semi-major axis cubed.' },
      ],
      controls: [
        { key: 'timeWarp', label: 'Orbital Time Warp', unit: '×', min: 0.1, max: 3.0, step: 0.1, defaultValue: 1.0 },
        { key: 'orbitalTilt', label: 'Ecliptic Inclination', unit: 'rad', min: 0.0, max: 0.3, step: 0.02, defaultValue: 0.08 },
      ],
      cameraDistance: 13.0,
      cameraHeight: 5.5,
      theme: { accentHex: '#FBBF24', secondaryHex: '#8B5CF6', backgroundHex: '#06060C', showGrid: false, showStars: true },
      initialParams: { timeWarp: 1.0, orbitalTilt: 0.08 },
    },
  },
  {
    thumbnail: thumbTeslaCoil,
    keyEquation: 'f₀ = 1 / (2π√LC) · V₂ = V₁√(L₂/L₁)',
    domainNote: 'Resonant Air-Core Plasma Discharge',
    gradeLevel: 'Grades 8–12 & EE',
    spec: {
      id: 'preset-tesla-coil',
      title: 'Tesla Coil',
      subtitle: 'High-voltage resonant transformer discharging crackling purple plasma arcs from its spun toroid',
      category: 'Optics & Energy',
      archetype: 'tesla_coil',
      explanation:
        'Invented by Nikola Tesla in 1891, dual LC tanks tuned to the exact same resonant frequency step up voltage to hundreds of thousands of volts, ionizing the air around the spun aluminum toroid into glowing plasma streamers.',
      funFact: 'Because Tesla coils operate at high frequencies, electrical lightning can play musical notes by modulating spark frequency!',
      equations: [
        { label: 'LC Resonance', formula: 'f = 1 / (2π√LC)', description: 'Primary and secondary coils match resonant frequencies for maximum energy transfer.' },
      ],
      controls: [
        { key: 'voltageKv', label: 'Secondary Voltage', unit: 'kV', min: 80, max: 450, step: 10, defaultValue: 250 },
        { key: 'sparkRate', label: 'Discharge Frequency', unit: '×', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.0 },
      ],
      cameraDistance: 9.2,
      cameraHeight: 4.0,
      theme: { accentHex: '#A855F7', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { voltageKv: 250, sparkRate: 1.0 },
    },
  },
  {
    thumbnail: thumbVanDeGraaff,
    keyEquation: 'V = Q / (4πε₀R) · E_break ≈ 3 MV/m',
    domainNote: 'Electrostatic Belt Charge Accumulation',
    gradeLevel: 'Grades 7–12',
    spec: {
      id: 'preset-van-de-graaff',
      title: 'Van de Graaff Generator',
      subtitle: 'Moving dielectric belt carrying electric charge up to a mirror-chrome sphere until air sparks',
      category: 'Optics & Energy',
      archetype: 'van_de_graaff',
      explanation:
        'A motorized rubber belt continuously ferries electric charge inside an acrylic tube into a hollow conductive dome. By Gauss’s Law, charge spreads solely onto the outer metal shell until voltage exceeds air’s dielectric breakdown (~30 kV/cm).',
      funFact: 'Large tandem Van de Graaff accelerators can reach 25 million volts—enough to accelerate atomic nuclei for nuclear research!',
      equations: [
        { label: 'Sphere Potential', formula: 'V = k · Q / R', description: 'Voltage grows directly with accumulated dome charge Q.' },
      ],
      controls: [
        { key: 'beltSpeed', label: 'Belt Motor Speed', unit: '×', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.2 },
      ],
      cameraDistance: 8.2,
      cameraHeight: 3.4,
      theme: { accentHex: '#38BDF8', secondaryHex: '#C084FC', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { beltSpeed: 1.2 },
    },
  },
  {
    thumbnail: thumbSimplePendulum,
    keyEquation: 'T = 2π √(L / g)',
    domainNote: 'Isochronism & Energy Conservation',
    gradeLevel: 'Grades 6–12',
    spec: {
      id: 'preset-simple-pendulum',
      title: 'Simple Pendulum',
      subtitle: 'Precision brass bob on an A-frame stand illustrating Galileo’s law of pendulum period',
      category: 'Mechanics',
      archetype: 'simple_pendulum',
      explanation:
        'A simple pendulum converts gravitational potential energy at peak height into kinetic energy at the bottom of its swing. Crucially, its oscillation period depends only on cord length L and gravity g—not on bob mass!',
      funFact: 'Galileo discovered pendulum isochronism in 1583 by timing a swinging chandelier in Pisa Cathedral using his own pulse!',
      equations: [
        { label: 'Pendulum Period', formula: 'T = 2π √(L / g)', description: 'Independent of mass m for small oscillation angles.' },
      ],
      controls: [
        { key: 'cordLength', label: 'Cord Length L', unit: 'm', min: 1.8, max: 4.5, step: 0.1, defaultValue: 3.4 },
        { key: 'gravity', label: 'Gravity g', unit: 'm/s²', min: 1.6, max: 20.0, step: 0.2, defaultValue: 9.81 },
        { key: 'bobMass', label: 'Bob Mass m', unit: 'kg', min: 0.5, max: 5.0, step: 0.5, defaultValue: 2.0 },
      ],
      cameraDistance: 8.8,
      cameraHeight: 3.6,
      theme: { accentHex: '#FBBF24', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { cordLength: 3.4, gravity: 9.81, bobMass: 2.0, startAngle: 32 },
    },
  },
  {
    thumbnail: thumbHydraulicPress,
    keyEquation: 'F₁ / A₁ = F₂ / A₂ · P = F / A',
    domainNote: 'Incompressible Fluid Force Multiplication',
    gradeLevel: 'Grades 7–12 & Engineering',
    spec: {
      id: 'preset-hydraulic-press',
      title: "Hydraulic Press (Pascal's Law)",
      subtitle: 'Communicating glass cylinders multiplying small input force into massive ram compression',
      category: 'Mechanics',
      archetype: 'hydraulic_press',
      explanation:
        'Pascal’s Law states that pressure applied to an enclosed incompressible fluid transmits undiminished everywhere. Pressing a small piston area A₁ generates identical fluid pressure across a much larger output ram A₂, multiplying force by A₂/A₁.',
      funFact: 'Giant aerospace hydraulic forging presses exert over 75,000 tons of force to shape titanium aircraft wing spars!',
      equations: [
        { label: "Pascal's Principle", formula: 'F₂ = F₁ × (A₂ / A₁)', description: 'Force multiplies in exact proportion to cylinder area ratio.' },
      ],
      controls: [
        { key: 'inputForce', label: 'Input Force F₁', unit: 'N', min: 40, max: 300, step: 10, defaultValue: 120 },
        { key: 'areaRatio', label: 'Area Ratio A₂/A₁', unit: '×', min: 2.0, max: 12.0, step: 0.25, defaultValue: 6.25 },
        { key: 'strokePos', label: 'Pump Stroke', unit: 'm', min: 0.1, max: 1.0, step: 0.05, defaultValue: 0.5 },
      ],
      cameraDistance: 9.2,
      cameraHeight: 3.8,
      theme: { accentHex: '#06B6D4', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { inputForce: 120, areaRatio: 6.25, strokePos: 0.5 },
    },
  },
  {
    thumbnail: thumbDcMotor,
    keyEquation: 'τ = N · I · A · B · sin θ',
    domainNote: 'Split-Ring Commutator & Armature Torque',
    gradeLevel: 'Grades 8–12 & Physics',
    spec: {
      id: 'preset-dc-motor',
      title: 'DC Electric Motor',
      subtitle: 'Stator pole magnets spinning a copper armature via split-ring commutator and carbon brushes',
      category: 'Engineering',
      archetype: 'dc_motor',
      explanation:
        'Current flowing through the copper armature inside a perpendicular magnetic field experiences opposing Lorentz forces on opposite sides, generating torque. Every half-rotation, the split-ring commutator reverses current direction to keep rotation continuous.',
      funFact: 'Modern electric vehicles use regenerative braking—running the electric motor backward as a generator to recharge the battery!',
      equations: [
        { label: 'Motor Torque', formula: 'τ = n · B · I · A', description: 'Rotational torque increases with current I and magnetic flux B.' },
      ],
      controls: [
        { key: 'voltage', label: 'DC Supply Voltage', unit: 'V', min: 2, max: 24, step: 1, defaultValue: 12 },
        { key: 'statorFlux', label: 'Magnetic Flux B', unit: 'T', min: 0.2, max: 1.5, step: 0.1, defaultValue: 0.8 },
      ],
      cameraDistance: 8.2,
      cameraHeight: 3.4,
      theme: { accentHex: '#EF4444', secondaryHex: '#3B82F6', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { voltage: 12, statorFlux: 0.8 },
    },
  },
  {
    thumbnail: thumbPeriscope,
    keyEquation: 'θ_incident = θ_reflected = 45°',
    domainNote: 'Dual-Mirror Optical Folding Path',
    gradeLevel: 'Grades 5–10',
    spec: {
      id: 'preset-periscope',
      title: 'Periscope (Reflection of Light)',
      subtitle: 'Cutaway optical tube showing collimated photons bouncing off two parallel 45° mirrors',
      category: 'Optics & Energy',
      archetype: 'periscope',
      explanation:
        'A periscope enables observation over obstacles using two plane mirrors angled at 45° to the vertical tube. Horizontal incoming light strikes the top mirror and reflects straight down 90°, then reflects horizontally again off the bottom mirror to the observer’s eye.',
      funFact: 'Submarine periscopes contain intricate internal prism stacks and anti-fog nitrogen purging so captains see clearly even in storms!',
      equations: [
        { label: 'Law of Reflection', formula: 'θ_i = θ_r', description: 'Angle of incidence equals angle of reflection relative to mirror normal.' },
      ],
      controls: [
        { key: 'photonSpeed', label: 'Photon Wave Speed', unit: '×', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.0 },
      ],
      cameraDistance: 8.2,
      cameraHeight: 3.2,
      theme: { accentHex: '#34D399', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { photonSpeed: 1.0 },
    },
  },
  {
    thumbnail: thumbLaserAlarm,
    keyEquation: 'I_photo = R · P_laser · θ_i = θ_r',
    domainNote: 'Laser Beam Path & Intruder Photodiode Trigger',
    gradeLevel: 'Grades 6–12',
    spec: {
      id: 'preset-laser-alarm',
      title: 'Laser Security Alarm System',
      subtitle: '650nm ruby laser bouncing across dual mirrors to a sensor with live intruder beam-break siren',
      category: 'Optics & Energy',
      archetype: 'laser_alarm',
      explanation:
        'A coherent laser beam bounces across angled front-surface mirrors into a photodiode sensor. Move the test block slider into the beam path to interrupt photon flux—immediately dropping photocurrent and triggering the red flashing alarm beacon!',
      funFact: 'Real museum vault security beams use invisible infrared lasers combined with ultrasonic vibration sensors!',
      equations: [
        { label: 'Photodiode Trigger', formula: 'Alarm = (P_rx < P_thresh)', description: 'Circuit triggers when received optical power falls below threshold.' },
      ],
      controls: [
        { key: 'intruderOffset', label: 'Move Test Block', unit: 'm', min: -1.6, max: 1.6, step: 0.05, defaultValue: 0.9 },
      ],
      cameraDistance: 8.6,
      cameraHeight: 3.8,
      theme: { accentHex: '#F43F5E', secondaryHex: '#F59E0B', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { intruderOffset: 0.9 },
    },
  },
  {
    thumbnail: thumbMaglevTrain,
    keyEquation: 'F_mag = (B² · A) / (2μ₀)',
    domainNote: 'Meissner Levitation & Linear Propulsion',
    gradeLevel: 'Grades 8–12 & Engineering',
    spec: {
      id: 'preset-maglev-train',
      title: 'Maglev Train (Magnetic Levitation)',
      subtitle: 'Frictionless aerodynamic train floating over superconducting Halbach guideway coils',
      category: 'Engineering',
      archetype: 'maglev_train',
      explanation:
        'Superconducting onboard magnets induce opposing eddy currents in track guideway coils, lifting the entire train smoothly off the rails with zero mechanical rolling friction and propelling it forward via a traveling magnetic wave.',
      funFact: 'The Japanese L0 Series SCMaglev holds the world rail speed record at 603 km/h (375 mph)!',
      equations: [
        { label: 'Magnetic Pressure', formula: 'P_mag = B² / (2μ₀)', description: 'Repulsive magnetic pressure sustains train weight across an air gap.' },
      ],
      controls: [
        { key: 'levitationGap', label: 'Air Gap Height', unit: 'mm', min: 5, max: 35, step: 1, defaultValue: 18 },
        { key: 'cruiseSpeed', label: 'Cruise Velocity', unit: 'km/h', min: 100, max: 600, step: 10, defaultValue: 430 },
      ],
      cameraDistance: 9.8,
      cameraHeight: 3.6,
      theme: { accentHex: '#6366F1', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { levitationGap: 18, cruiseSpeed: 430 },
    },
  },
  {
    thumbnail: thumbBohrAtom,
    keyEquation: 'E_n = -13.6 / n² eV · L = nℏ',
    domainNote: 'Quantized Electron Energy Levels K/L/M',
    gradeLevel: 'Grades 7–12 & Chemistry',
    spec: {
      id: 'preset-bohr-atom',
      title: 'Bohr Atomic Model',
      subtitle: 'Proton-neutron nucleus surrounded by quantized K, L, and M concentric electron orbital shells',
      category: 'Biology & Chemistry',
      archetype: 'bohr_atom',
      explanation:
        'Niels Bohr proposed that electrons occupy discrete, quantized circular energy shells rather than spiraling into the nucleus. Electrons absorb or emit exact photon packets when jumping between shell energy levels.',
      funFact: 'An atom is 99.9999999% empty space—if the nucleus were the size of a marble, the outer electron shells would span a football stadium!',
      equations: [
        { label: 'Quantized Energy', formula: 'E_n = -13.6 Z² / n² eV', description: 'Binding energy of shell n.' },
      ],
      controls: [
        { key: 'quantumSpeed', label: 'Excitation Rate', unit: '×', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.0 },
      ],
      cameraDistance: 8.5,
      cameraHeight: 3.4,
      theme: { accentHex: '#38BDF8', secondaryHex: '#F43F5E', backgroundHex: '#06060C', showGrid: false, showStars: true },
      initialParams: { quantumSpeed: 1.0 },
    },
  },
  {
    thumbnail: thumbHumanEye,
    keyEquation: '1/f = (n - 1)(1/R₁ - 1/R₂) · ~59 D',
    domainNote: 'Corneal Refraction, Iris Dilation & Retinal Focus',
    gradeLevel: 'Grades 7–12 & Pre-Med',
    spec: {
      id: 'preset-human-eye',
      title: 'Human Eye (Refraction and Vision)',
      subtitle: 'Cutaway anatomy showing cornea, dilating iris/pupil, crystalline lens, and focused light onto retina',
      category: 'Biology & Chemistry',
      archetype: 'human_eye',
      explanation:
        'Light enters through the curved cornea and adjustable pupil before the flexible crystalline lens fine-tunes refraction onto photoreceptor cones and rods along the posterior retina, transmitting signals down the optic nerve.',
      funFact: 'Your eye muscles are the fastest-reacting skeletal muscles in the body—the eye itself focuses in under 0.3 seconds!',
      equations: [
        { label: 'Thin Lens Equation', formula: '1/f = 1/d_o + 1/d_i', description: 'Focal power adjusts via ciliary muscles to focus near or far objects cleanly on the retina.' },
      ],
      controls: [
        { key: 'pupilDilation', label: 'Pupil Dilation', unit: '×', min: 0.5, max: 1.6, step: 0.05, defaultValue: 1.0 },
        { key: 'lensFocus', label: 'Myopia / Hyperopia Shift', unit: 'D', min: -1.5, max: 1.5, step: 0.1, defaultValue: 0.0 },
      ],
      hotspots: [
        { id: 'eye-cornea', number: 1, label: 'Cornea & Iris', role: 'Primary Aperture & Refraction', description: 'Provides ~2/3 of the eye’s total focusing power.', position: [1.45, 2.6, 0.2], cameraPos: [4.2, 3.2, 3.2], lookAt: [1.1, 2.6, 0] },
        { id: 'eye-lens', number: 2, label: 'Crystalline Lens', role: 'Dynamic Accommodation', description: 'Changes curvature to focus near and distant light.', position: [0.95, 2.6, 0], cameraPos: [2.4, 3.8, 3.6], lookAt: [0.9, 2.6, 0] },
        { id: 'eye-retina', number: 3, label: 'Retina & Optic Nerve', role: 'Photoreceptor Screen', description: '120 million rods and 6 million cones convert light into neural impulses.', position: [-1.8, 2.6, 0], cameraPos: [1.2, 3.4, 4.8], lookAt: [-1.2, 2.6, 0] },
      ],
      cameraDistance: 8.5,
      cameraHeight: 3.4,
      theme: { accentHex: '#0284C7', secondaryHex: '#F59E0B', backgroundHex: '#06060C', showGrid: false, showStars: false },
      initialParams: { pupilDilation: 1.0, lensFocus: 0.0 },
    },
  },
  {
    thumbnail: thumbWaterCycle,
    keyEquation: 'P = E + Q + ΔS · L_v = 2260 kJ/kg',
    domainNote: 'Evaporation, Condensation & Precipitation',
    gradeLevel: 'Grades 4–10',
    spec: {
      id: 'preset-water-cycle',
      title: 'Water Cycle Model',
      subtitle: 'Solar ocean evaporation, cumulus cloud condensation, mountain rainfall, and river runoff',
      category: 'Earth & Nature',
      archetype: 'water_cycle',
      explanation:
        'Solar radiation warms ocean water, driving phase change into rising water vapor. As warm humid air ascends over coastal mountains, it cools and condenses into cumulus clouds, releasing liquid precipitation back down into rivers and oceans.',
      funFact: 'The exact water molecules you drink today have been cycling continuously through Earth’s atmosphere and oceans for over 4 billion years!',
      equations: [
        { label: 'Water Balance', formula: 'P = E_evap + Q_runoff + ΔS', description: 'Conservation of mass across ocean, atmosphere, and terrestrial watersheds.' },
      ],
      controls: [
        { key: 'solarHeat', label: 'Solar Evaporation Rate', unit: '×', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.2 },
        { key: 'precipitation', label: 'Rainfall Intensity', unit: '×', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.0 },
      ],
      cameraDistance: 10.5,
      cameraHeight: 4.5,
      theme: { accentHex: '#38BDF8', secondaryHex: '#FBBF24', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { solarHeat: 1.2, precipitation: 1.0 },
    },
  },
  {
    thumbnail: thumbTokamakFusion,
    keyEquation: 'n · T · τ_E ≥ 3×10²¹ keV·s/m³',
    domainNote: 'Toroidal Confinement & D-T Fusion Plasma',
    gradeLevel: 'Grades 9–12 & Nuclear Physics',
    spec: {
      id: 'preset-tokamak-fusion',
      title: 'Tokamak Fusion Reactor (ITER)',
      subtitle: 'Cutaway toroidal vacuum vessel with 14 copper field coils confining glowing D-T fusion plasma',
      category: 'Optics & Energy',
      archetype: 'tokamak_fusion',
      explanation:
        'Inside a Tokamak, superconducting copper toroidal coils create a twisted magnetic cage that suspends 150-million-Kelvin deuterium-tritium plasma away from solid walls so nuclei overcome Coulomb repulsion and fuse, releasing clean energy.',
      funFact: 'The plasma inside ITER burns 10 times hotter than the core of the Sun, while magnets mere meters away stay cooled to -269 °C!',
      equations: [
        { label: 'Lawson Criterion', formula: 'n · T · τ_E ≥ 3×10²¹', description: 'Triple product required for self-sustaining fusion ignition.' },
      ],
      controls: [
        { key: 'magneticField', label: 'Toroidal B-Field', unit: 'T', min: 2.0, max: 12.0, step: 0.2, defaultValue: 5.3 },
        { key: 'plasmaTemp', label: 'Core Temp', unit: 'keV', min: 5.0, max: 25.0, step: 0.5, defaultValue: 15.0 },
      ],
      cameraDistance: 9.8,
      cameraHeight: 4.4,
      theme: { accentHex: '#A855F7', secondaryHex: '#D97706', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { magneticField: 5.3, plasmaTemp: 15.0 },
    },
  },
  {
    thumbnail: thumbQuantumComputer,
    keyEquation: '|ψ⟩ = α|0⟩ + β|1⟩ · H = 4E_C(n-n_g)² - E_J cos φ',
    domainNote: 'Gold Dilution Refrigerator & Transmon Qubits',
    gradeLevel: 'Grades 10–12 & CS',
    spec: {
      id: 'preset-quantum-computer',
      title: 'Superconducting Quantum Computer',
      subtitle: 'Multi-tier golden cryogenic chandelier cooling a transmon quantum processor down to 15 mK',
      category: 'Engineering',
      archetype: 'quantum_computer',
      explanation:
        'Superconducting transmon qubits rely on macroscopic quantum superposition inside aluminum Josephson junctions. Multi-stage gold radiation plates and helium dilution refrigerators cool the processor colder than outer space (15 mK) to eliminate thermal decoherence.',
      funFact: 'At 15 millikelvin, the bottom QPU stage is nearly 200 times colder than deep interstellar space (2.7 K)!',
      equations: [
        { label: 'Qubit State', formula: '|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩', description: 'Superposition amplitude on the Bloch sphere.' },
      ],
      controls: [
        { key: 'qubitCount', label: 'Active Qubits', unit: 'qubits', min: 16, max: 433, step: 8, defaultValue: 127 },
        { key: 'baseTempMk', label: 'Cryo Base Temp', unit: 'mK', min: 8, max: 60, step: 1, defaultValue: 15 },
      ],
      cameraDistance: 8.6,
      cameraHeight: 3.8,
      theme: { accentHex: '#FBBF24', secondaryHex: '#38BDF8', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { qubitCount: 127, baseTempMk: 15 },
    },
  },
  {
    thumbnail: thumbJetEngine,
    keyEquation: 'F_net = ṁ(v_exit - v₀) · η = 1 - r_p^(-(γ-1)/γ)',
    domainNote: 'Cutaway Fan, Compressor, Combustor & Exhaust',
    gradeLevel: 'Grades 9–12 & Aerospace',
    spec: {
      id: 'preset-jet-engine',
      title: 'Turbofan Jet Engine',
      subtitle: 'Cutaway aircraft engine showing spinning titanium fan blades, compressor stages, and combustor ring',
      category: 'Engineering',
      archetype: 'jet_engine',
      explanation:
        'A high-bypass turbofan draws massive volumes of air through a giant titanium fan. Roughly 85% bypasses the hot core for quiet, fuel-efficient thrust while core air is compressed, ignited in the annular combustor, and expanded through turbine stages.',
      funFact: 'Every single fan blade on a widebody turbofan generates tens of tons of centrifugal pull—equivalent to hanging a freight train from its titanium root!',
      equations: [
        { label: 'Jet Thrust', formula: 'F = ṁ_core·v_c + ṁ_bypass·v_b', description: 'Momentum flux imparted to bypass and core air streams.' },
      ],
      controls: [
        { key: 'throttle', label: 'Engine Throttle', unit: '%', min: 15, max: 100, step: 5, defaultValue: 75 },
      ],
      cameraDistance: 9.2,
      cameraHeight: 3.6,
      theme: { accentHex: '#38BDF8', secondaryHex: '#F97316', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { throttle: 75 },
    },
  },
  {
    thumbnail: thumbSteamEngine,
    keyEquation: 'W = ∮ P dV · η_Carnot = 1 - T_c / T_h',
    domainNote: 'Reciprocating Piston & Spoked Flywheel',
    gradeLevel: 'Grades 7–12',
    spec: {
      id: 'preset-steam-engine',
      title: 'Steam Engine (Piston & Flywheel)',
      subtitle: 'Riveted brass boiler driving a reciprocating piston cylinder and heavy spoked cast-iron flywheel',
      category: 'Mechanics',
      archetype: 'steam_engine',
      explanation:
        'High-pressure steam generated inside the heated brass boiler expands against a movable piston inside a sealed cylinder, converting thermal energy into reciprocating linear motion transformed by a crank into steady flywheel rotation.',
      funFact: 'James Watt coined the unit "Horsepower" by measuring how much coal-mine water a draft horse could pump per minute to market his steam engines!',
      equations: [
        { label: 'Thermodynamic Work', formula: 'W = P · A · Δx = P · ΔV', description: 'Mechanical work performed by expanding pressurized steam.' },
      ],
      controls: [
        { key: 'steamPressure', label: 'Boiler Pressure', unit: 'bar', min: 1.0, max: 10.0, step: 0.5, defaultValue: 4.5 },
      ],
      cameraDistance: 9.2,
      cameraHeight: 3.6,
      theme: { accentHex: '#D97706', secondaryHex: '#F97316', backgroundHex: '#06060C', showGrid: true, showStars: false },
      initialParams: { steamPressure: 4.5 },
    },
  },
];
