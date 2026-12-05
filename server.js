// server.ts
import "dotenv/config";
import express from "express";
import fs2 from "fs";
import path2 from "path";
import { fileURLToPath as fileURLToPath2 } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

// src/server/firebaseAdmin.ts
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
function loadAppletConfig() {
  try {
    const cfgPath = path.resolve(__dirname, "../../firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
    }
  } catch {
  }
  return {};
}
var cachedApp = null;
var cachedAuth = null;
var cachedDb = null;
var initAttempted = false;
function initFirebaseAdmin() {
  if (initAttempted) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }
  initAttempted = true;
  const isProd = process.env.NODE_ENV === "production";
  const rawEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() || "";
  if (!rawEnv) {
    const msg = "[KINETIX 3D Security] FIREBASE_SERVICE_ACCOUNT_JSON is missing. Firebase Admin Auth & Firestore cannot initialize.";
    if (isProd) {
      throw new Error(msg);
    }
    console.warn(`${msg} (Running in unconfigured dev mode; protected /api routes will reject requests.)`);
    return { app: null, auth: null, db: null };
  }
  try {
    const decodedJson = rawEnv.startsWith("{") ? rawEnv : Buffer.from(rawEnv, "base64").toString("utf-8");
    const serviceAccount = JSON.parse(decodedJson);
    const appletCfg = loadAppletConfig();
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || appletCfg.projectId || "physica360"
    });
    cachedAuth = getAuth(cachedApp);
    cachedDb = getFirestore(cachedApp);
    try {
      cachedDb.settings({ ignoreUndefinedProperties: true });
    } catch {
    }
    console.log("[KINETIX 3D] Firebase Admin SDK & Firestore initialized.");
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  } catch (err) {
    const msg = `[KINETIX 3D Security] Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err instanceof Error ? err.message : "parse error"}`;
    if (isProd) {
      throw new Error(msg);
    }
    console.error(msg);
    return { app: null, auth: null, db: null };
  }
}

// src/data/seoCatalog.json
var seoCatalog_default = [
  {
    id: "preset-human-heart",
    slug: "human-heart-anatomy",
    title: "Human Heart Anatomy",
    subtitle: "Beating 4-chamber myocardium with aortic arch, coronary tree, and dual blood circuits",
    category: "Biology & Chemistry",
    explanation: "The human heart is a twin-circuit muscular pump. Deoxygenated blood enters the right atrium via the venae cavae and is driven through the pulmonary artery to the lungs; oxygenated blood returns to the left atrium and is forcefully ejected by the thick-walled left ventricle through the aortic arch to the entire body.",
    funFact: "Your heart beats roughly 100,000 times every single day\u2014pumping over 7,200 liters of blood through nearly 96,000 km of vessels.",
    keyEquation: "CO = HR \xD7 SV \xB7 \u0394P = Q \xD7 R",
    domainNote: "4-Chamber Hemodynamics & Cardiac Cycle",
    gradeLevel: "Grades 8\u201312 & Pre-Med",
    ogImagePath: "/og/human-heart-anatomy.jpg"
  },
  {
    id: "preset-human-lungs",
    slug: "human-lungs-respiratory-system",
    title: "Human Lungs & Respiratory System",
    subtitle: "3D pulmonary anatomy with 3 right lobes, left cardiac notch, C-ring trachea, and alveolar gas exchange",
    category: "Biology & Chemistry",
    explanation: "The human respiratory system powers gas exchange across 300 million microscopic alveoli. Deoxygenated blood from the right ventricle reaches pulmonary capillaries via the pulmonary artery, where CO2 diffuses out and O2 binds to hemoglobin, returning oxygenated blood to the left atrium.",
    funFact: "If unfolded flat, the internal alveolar surface area of human lungs would span approximately 75 square meters\u2014about the size of half a tennis court!",
    keyEquation: "V_E = RR \xD7 V_T \xB7 pO2 = 104 mmHg",
    domainNote: "3-Lobe Pulmonary System & Bronchial Tree",
    gradeLevel: "Grades 8\u201312 & Pre-Med",
    ogImagePath: "/og/human-lungs-respiratory-system.jpg"
  },
  {
    id: "preset-human-brain",
    slug: "human-brain-synaptic-cortex",
    title: "Human Brain & Synaptic Cortex",
    subtitle: "3D cerebral hemispheres with gyri, sulci, cerebellum, brainstem, and pulsing action potentials",
    category: "Biology & Chemistry",
    explanation: "The human brain contains approximately 86 billion neurons communicating across 100 trillion synaptic junctions. The convoluted cerebral cortex maximizes surface area for cognition, motor planning, and sensory integration, while the cerebellum coordinates fine motor dexterity.",
    funFact: "Despite accounting for only about 2% of total human body mass, the brain consumes more than 20% of the body\u2019s total glucose and oxygen reserves at all times!",
    keyEquation: "f_EEG = 40 Hz (\u03B3) \xB7 I_synapse = g(V - E_rev)",
    domainNote: "Neuroanatomy & Synaptic Electrophysiology",
    gradeLevel: "Medical & Neuroscience",
    ogImagePath: "/og/human-brain-synaptic-cortex.jpg"
  },
  {
    id: "preset-newtons-cradle",
    slug: "newton-s-collision-cradle",
    title: "Newton's Collision Cradle",
    subtitle: "5 mirror-polished chrome steel spheres demonstrating conservation of momentum and energy",
    category: "Mechanics",
    explanation: "When an end ball is lifted and released, its kinetic energy and linear momentum transfer almost instantaneously through the stationary middle spheres, kicking the opposite sphere out to an equal arc angle while the middle balls remain visually motionless.",
    funFact: "Even though named after Sir Isaac Newton, this iconic demonstration apparatus was invented by French physicist Edme Mariotte in 1676!",
    keyEquation: "p = m1\xB7v1 + m2\xB7v2 \xB7 E_k = \xBDmv\xB2",
    domainNote: "Newtonian Momentum Transfer & Collision Mechanics",
    gradeLevel: "Grades 6\u201312 & AP Physics",
    ogImagePath: "/og/newton-s-collision-cradle.jpg"
  },
  {
    id: "preset-earth-magnetosphere",
    slug: "earth-s-magnetic-shield",
    title: "Earth's Magnetic Shield",
    subtitle: "Watch invisible magnetic loops deflect high-speed solar wind away from Earth",
    category: "Earth & Nature",
    explanation: "Deep inside Earth, swirling liquid iron generates a giant dipole magnetic field extending thousands of kilometers into space. When charged solar wind particles rush from the Sun, this invisible shield deflects them around our atmosphere\u2014funneling a few into the poles to paint glowing auroras.",
    funFact: "Without our magnetosphere, the solar wind would slowly strip away Earth\u2019s atmosphere\u2014just like what happened to ancient Mars billions of years ago.",
    keyEquation: "F = q(v \xD7 B) \xB7 r_mp \u221D (B\u2080\xB2 / \u03C1v\xB2)^(1/6)",
    domainNote: "Dipole Field & Solar Wind Bow Shock",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/earth-s-magnetic-shield.jpg"
  },
  {
    id: "preset-rocket-launch",
    slug: "space-rocket-launch",
    title: "Space Rocket Launch",
    subtitle: "Multi-stage aerospace vehicle overcoming gravity with roaring engine thrust",
    category: "Space & Rockets",
    explanation: "A rocket lifts off by shooting superheated exhaust gas downward at huge speed, creating an equal and opposite upward thrust (Newton\u2019s Third Law). As fuel burns away, the rocket gets lighter every second\u2014causing its upward acceleration to climb rapidly.",
    funFact: "Over 85% of an orbital rocket\u2019s starting weight on the launchpad is pure propellant!",
    keyEquation: "F_net = F_thrust \u2212 m(t)g \u2212 \xBD\u03C1C_dAv\xB2",
    domainNote: "Tsiolkovsky Variable-Mass Liftoff",
    gradeLevel: "Grades 6\u201312",
    ogImagePath: "/og/space-rocket-launch.jpg"
  },
  {
    id: "preset-volcanic-eruption",
    slug: "volcanic-eruption",
    title: "Volcanic Eruption",
    subtitle: "Pressurized magma vent ejecting ballistic lava bombs and rising volcanic ash",
    category: "Earth & Nature",
    explanation: "When dissolved gases expand rapidly inside an underground magma chamber, immense pressure blasts molten rock out of the caldera vent. Heavy lava bombs follow parabolic gravity arcs down the slopes while buoyant ash clouds drift downwind.",
    funFact: "Volcanic lightning often strikes inside real ash plumes because colliding rock particles build up giant static electric charges!",
    keyEquation: "v_vent = \u221A(2 \u0394P / \u03C1_magma)",
    domainNote: "Pyroclastic Ballistics & Ash Plume",
    gradeLevel: "Grades 5\u201311",
    ogImagePath: "/og/volcanic-eruption.jpg"
  },
  {
    id: "preset-planet-mars",
    slug: "planet-mars-explorer",
    title: "Planet Mars Explorer",
    subtitle: "Inspect the Red Planet\u2019s iron-oxide canyons, polar ice caps, Phobos, and Deimos",
    category: "Space & Rockets",
    explanation: "Mars gets its rusty crimson color from iron-oxide dust blanketing ancient volcanic plains and Valles Marineris\u2014a canyon system five times deeper than the Grand Canyon. Two captured asteroid moons, Phobos and Deimos, race around its equator.",
    funFact: "Phobos orbits Mars so fast that it rises in the west and sets in the east twice every Martian day!",
    keyEquation: "g_Mars = GM / R\xB2 \u2248 3.72 m/s\xB2",
    domainNote: "Martian Rotation, Moons & Polar Caps",
    gradeLevel: "Grades 5\u201312",
    ogImagePath: "/og/planet-mars-explorer.jpg"
  },
  {
    id: "preset-dna-helix",
    slug: "dna-double-helix",
    title: "DNA Double Helix",
    subtitle: "Interactive molecular strands showing base-pair bonding and helicase unwinding",
    category: "Biology & Chemistry",
    explanation: "DNA stores genetic blueprints inside two twisted sugar-phosphate backbones linked by complementary base-pair rungs (Adenine\u2013Thymine and Guanine\u2013Cytosine). Adjust the unwind tension slider to see how helicase enzymes flatten and unzip the spiral during cell replication.",
    funFact: "If you uncoiled all the DNA inside a single human body and laid it end to end, it would stretch to Pluto and back!",
    keyEquation: "A=T (2 H-bonds) \xB7 G\u2261C (3 H-bonds)",
    domainNote: "Molecular Double-Helix Biophysics",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/dna-double-helix.jpg"
  },
  {
    id: "preset-wind-turbine",
    slug: "wind-turbine-aerodynamics",
    title: "Wind Turbine Aerodynamics",
    subtitle: "Clean-energy rotor harvesting kinetic energy from flowing wind streamlines",
    category: "Optics & Energy",
    explanation: "Curved airfoil blades create pressure differences just like airplane wings, turning horizontal wind into rotational torque. Because power scales with the CUBE of wind speed (v\xB3), doubling the wind produces eight times more electrical power!",
    funFact: "Betz\u2019s Law proves no wind turbine can ever capture more than 59.3% of the wind\u2019s kinetic energy\u2014otherwise the air would stop dead behind the blades!",
    keyEquation: "P = \xBD \u03C1 A v\xB3 C_p  (C_p \u2264 59.3%)",
    domainNote: "Aerodynamic Lift & Betz Power Limit",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/wind-turbine-aerodynamics.jpg"
  },
  {
    id: "preset-orbital-slingshot",
    slug: "gravitational-slingshot",
    title: "Gravitational Slingshot",
    subtitle: "How Voyager probes steal orbital speed from giant planets without burning fuel",
    category: "Space & Rockets",
    explanation: "A spacecraft swings close behind an orbiting ringed planet and gets pulled forward by the planet\u2019s moving gravity well. This maneuver boosts the probe\u2019s speed through the Solar System for free\u2014used by NASA on Voyager, Cassini, and Juno.",
    funFact: "Voyager 2 used four gravitational slingshots in a row to visit Jupiter, Saturn, Uranus, and Neptune in a single mission!",
    keyEquation: "F = \u2212G(m\u2081m\u2082 / r\xB2) r\u0302",
    domainNote: "Velocity Verlet N-Body Gravity Assist",
    gradeLevel: "Grades 8\u201312",
    ogImagePath: "/og/gravitational-slingshot.jpg"
  },
  {
    id: "preset-double-pendulum",
    slug: "chaotic-double-pendulum",
    title: "Chaotic Double Pendulum",
    subtitle: "Discover the Butterfly Effect with two hinged brass arms tracing wild patterns",
    category: "Mechanics",
    explanation: "Attach one pendulum to the bottom of another and simple predictable swinging explodes into mathematical chaos. Even a tiny change in starting angle or gravity sends the glowing trail along a completely different path.",
    funFact: "Weather forecasting faces the same chaos math\u2014that is why predicting exact rain clouds more than 10 days out is so hard!",
    keyEquation: "d/dt(\u2202L/\u2202\u03B8\u0307\u1D62) \u2212 \u2202L/\u2202\u03B8\u1D62 = 0",
    domainNote: "Lagrangian RK4 Chaos Theory",
    gradeLevel: "Grades 8\u201312",
    ogImagePath: "/og/chaotic-double-pendulum.jpg"
  },
  {
    id: "preset-prism-dispersion",
    slug: "optical-prism-rainbow",
    title: "Optical Prism Rainbow",
    subtitle: "Split white laser light into a full spectrum using real glass refraction math",
    category: "Optics & Energy",
    explanation: "White light is actually a mix of every rainbow color traveling together. Inside dense glass, violet waves slow down slightly more than red waves\u2014bending at sharper angles and fanning out into a crisp rainbow on the detector screen.",
    funFact: "Try sliding Refractive Index up to 2.42\u2014that is the exact optical index of a real diamond, which is why diamonds sparkle so vividly!",
    keyEquation: "n\u2081 sin(\u03B8\u2081) = n\u2082(\u03BB) sin(\u03B8\u2082)",
    domainNote: "Snell Law & Rainbow Spectral Dispersion",
    gradeLevel: "Grades 6\u201312",
    ogImagePath: "/og/optical-prism-rainbow.jpg"
  },
  {
    id: "preset-ideal-gas",
    slug: "ideal-gas-pressure-lab",
    title: "Ideal Gas Pressure Lab",
    subtitle: "Compress a piston or heat up 90 bouncing molecules to feel gas pressure rise",
    category: "Biology & Chemistry",
    explanation: "Gas pressure is really billions of tiny collisions per second against container walls. Heating the chamber makes molecules zip faster (turning cyan to glowing amber), while lowering the piston squeezes them into less space\u2014spiking pressure.",
    funFact: "At room temperature, nitrogen molecules in the air around your face are bouncing at roughly 500 meters per second\u2014faster than a jet airliner!",
    keyEquation: "P V = n R T",
    domainNote: "Kinetic Gas Theory & Piston Pressure",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/ideal-gas-pressure-lab.jpg"
  },
  {
    id: "preset-conveyor-optics",
    slug: "optical-conveyor-sorter",
    title: "Optical Conveyor Sorter",
    subtitle: "Smart factory laser gate identifying and diverting crates with pneumatic impulse",
    category: "Engineering",
    explanation: "Modern robotics warehouses combine optical reflectance beams with fast pneumatic pushers. When a tagged parcel crosses the laser arch, the controller times a sharp impulse push to steer it cleanly onto the side chute.",
    funFact: "High-speed optical sorters in recycling plants can inspect and air-blast over 100 individual plastic bottles every second!",
    keyEquation: "J = F_p \u0394t = m \u0394v",
    domainNote: "Optical Sensor Automation & Impulse",
    gradeLevel: "Grades 6\u201312",
    ogImagePath: "/og/optical-conveyor-sorter.jpg"
  },
  {
    id: "preset-lorentz-cyclotron",
    slug: "lorentz-magnetic-trap",
    title: "Lorentz Magnetic Trap",
    subtitle: "Charged ion beam corkscrewing through a copper electromagnetic solenoid coil",
    category: "Engineering",
    explanation: "A magnetic field pushes moving electric charges sideways\u2014never speeding them up, only curving them into tight glowing helices. Scientists use this exact Lorentz principle to trap super-hot plasma inside fusion tokamaks and particle accelerators.",
    funFact: "At CERN\u2019s Large Hadron Collider, superconducting magnets create an 8.3-Tesla field to steer protons racing at 99.999999% the speed of light!",
    keyEquation: "F = q(E + v \xD7 B)",
    domainNote: "Magnetic Confinement & Larmor Spirals",
    gradeLevel: "Grades 9\u201312",
    ogImagePath: "/og/lorentz-magnetic-trap.jpg"
  },
  {
    id: "preset-black-hole",
    slug: "supermassive-black-hole",
    title: "Supermassive Black Hole",
    subtitle: "Kerr singularity with gravitational lensing photon arcs, accretion disk, and relativistic jets",
    category: "Space & Rockets",
    explanation: "A spinning Kerr black hole drags spacetime around its event horizon. Light from the back of the superheated accretion disk bends over and under the shadow sphere, forming iconic gravitational lensing arcs alongside Doppler-beamed plasma jets.",
    funFact: "At the photon sphere (1.5 \xD7 Schwarzschild radius), light orbits the black hole in closed circles!",
    keyEquation: "r_s = 2GM / c\xB2 \xB7 \u03B4 = 1/[\u03B3(1 - \u03B2 cos \u03B8)]",
    domainNote: "General Relativistic Lensing & Accretion",
    gradeLevel: "Grades 9\u201312 & Astrophysics",
    ogImagePath: "/og/supermassive-black-hole.jpg"
  },
  {
    id: "preset-electromagnet",
    slug: "electromagnet",
    title: "Electromagnet",
    subtitle: "Copper solenoid coil around laminated iron core lifting steel bolts and deflecting a compass",
    category: "Optics & Energy",
    explanation: "Passing electric current through coiled copper wire creates a concentrated magnetic dipole inside the ferromagnetic iron core. Increasing current or turn count multiplies flux density, lifting ferrous bolts against gravity.",
    funFact: "Industrial scrapyard electromagnets can lift over 15 tons of solid steel and drop it instantaneously by cutting power!",
    keyEquation: "B = \u03BC\u2080 \xB7 n \xB7 I",
    domainNote: "Solenoid Magnetic Induction & Lifting Force",
    gradeLevel: "Grades 6\u201312 & Physics",
    ogImagePath: "/og/electromagnet.jpg"
  },
  {
    id: "preset-solar-system",
    slug: "solar-system-orrery",
    title: "Solar System (Orrery)",
    subtitle: "Heliocentric brass clockwork orrery with Sun, terrestrial worlds, and ringed gas giants",
    category: "Space & Rockets",
    explanation: "A mechanical orrery models Kepler\u2019s Laws around our star. Inner rocky planets like Mercury and Earth orbit much faster than outer gas giants Jupiter and Saturn because gravitational pull weakens with distance squared.",
    funFact: "One Saturn year lasts 29.4 Earth years, while Mercury completes an entire orbit every 88 Earth days!",
    keyEquation: "T\xB2 = (4\u03C0\xB2 / GM) a\xB3",
    domainNote: "Keplerian Planetary Motion & Brass Orrery",
    gradeLevel: "Grades 5\u201312",
    ogImagePath: "/og/solar-system-orrery.jpg"
  },
  {
    id: "preset-tesla-coil",
    slug: "tesla-coil",
    title: "Tesla Coil",
    subtitle: "High-voltage resonant transformer discharging crackling purple plasma arcs from its spun toroid",
    category: "Optics & Energy",
    explanation: "Invented by Nikola Tesla in 1891, dual LC tanks tuned to the exact same resonant frequency step up voltage to hundreds of thousands of volts, ionizing the air around the spun aluminum toroid into glowing plasma streamers.",
    funFact: "Because Tesla coils operate at high frequencies, electrical lightning can play musical notes by modulating spark frequency!",
    keyEquation: "f\u2080 = 1 / (2\u03C0\u221ALC) \xB7 V\u2082 = V\u2081\u221A(L\u2082/L\u2081)",
    domainNote: "Resonant Air-Core Plasma Discharge",
    gradeLevel: "Grades 8\u201312 & EE",
    ogImagePath: "/og/tesla-coil.jpg"
  },
  {
    id: "preset-van-de-graaff",
    slug: "van-de-graaff-generator",
    title: "Van de Graaff Generator",
    subtitle: "Moving dielectric belt carrying electric charge up to a mirror-chrome sphere until air sparks",
    category: "Optics & Energy",
    explanation: "A motorized rubber belt continuously ferries electric charge inside an acrylic tube into a hollow conductive dome. By Gauss\u2019s Law, charge spreads solely onto the outer metal shell until voltage exceeds air\u2019s dielectric breakdown (~30 kV/cm).",
    funFact: "Large tandem Van de Graaff accelerators can reach 25 million volts\u2014enough to accelerate atomic nuclei for nuclear research!",
    keyEquation: "V = Q / (4\u03C0\u03B5\u2080R) \xB7 E_break \u2248 3 MV/m",
    domainNote: "Electrostatic Belt Charge Accumulation",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/van-de-graaff-generator.jpg"
  },
  {
    id: "preset-simple-pendulum",
    slug: "simple-pendulum",
    title: "Simple Pendulum",
    subtitle: "Precision brass bob on an A-frame stand illustrating Galileo\u2019s law of pendulum period",
    category: "Mechanics",
    explanation: "A simple pendulum converts gravitational potential energy at peak height into kinetic energy at the bottom of its swing. Crucially, its oscillation period depends only on cord length L and gravity g\u2014not on bob mass!",
    funFact: "Galileo discovered pendulum isochronism in 1583 by timing a swinging chandelier in Pisa Cathedral using his own pulse!",
    keyEquation: "T = 2\u03C0 \u221A(L / g)",
    domainNote: "Isochronism & Energy Conservation",
    gradeLevel: "Grades 6\u201312",
    ogImagePath: "/og/simple-pendulum.jpg"
  },
  {
    id: "preset-hydraulic-press",
    slug: "hydraulic-press-pascal-s-law",
    title: "Hydraulic Press (Pascal's Law)",
    subtitle: "Communicating glass cylinders multiplying small input force into massive ram compression",
    category: "Mechanics",
    explanation: "Pascal\u2019s Law states that pressure applied to an enclosed incompressible fluid transmits undiminished everywhere. Pressing a small piston area A\u2081 generates identical fluid pressure across a much larger output ram A\u2082, multiplying force by A\u2082/A\u2081.",
    funFact: "Giant aerospace hydraulic forging presses exert over 75,000 tons of force to shape titanium aircraft wing spars!",
    keyEquation: "F\u2081 / A\u2081 = F\u2082 / A\u2082 \xB7 P = F / A",
    domainNote: "Incompressible Fluid Force Multiplication",
    gradeLevel: "Grades 7\u201312 & Engineering",
    ogImagePath: "/og/hydraulic-press-pascal-s-law.jpg"
  },
  {
    id: "preset-dc-motor",
    slug: "dc-electric-motor",
    title: "DC Electric Motor",
    subtitle: "Stator pole magnets spinning a copper armature via split-ring commutator and carbon brushes",
    category: "Engineering",
    explanation: "Current flowing through the copper armature inside a perpendicular magnetic field experiences opposing Lorentz forces on opposite sides, generating torque. Every half-rotation, the split-ring commutator reverses current direction to keep rotation continuous.",
    funFact: "Modern electric vehicles use regenerative braking\u2014running the electric motor backward as a generator to recharge the battery!",
    keyEquation: "\u03C4 = N \xB7 I \xB7 A \xB7 B \xB7 sin \u03B8",
    domainNote: "Split-Ring Commutator & Armature Torque",
    gradeLevel: "Grades 8\u201312 & Physics",
    ogImagePath: "/og/dc-electric-motor.jpg"
  },
  {
    id: "preset-periscope",
    slug: "periscope-reflection-of-light",
    title: "Periscope (Reflection of Light)",
    subtitle: "Cutaway optical tube showing collimated photons bouncing off two parallel 45\xB0 mirrors",
    category: "Optics & Energy",
    explanation: "A periscope enables observation over obstacles using two plane mirrors angled at 45\xB0 to the vertical tube. Horizontal incoming light strikes the top mirror and reflects straight down 90\xB0, then reflects horizontally again off the bottom mirror to the observer\u2019s eye.",
    funFact: "Submarine periscopes contain intricate internal prism stacks and anti-fog nitrogen purging so captains see clearly even in storms!",
    keyEquation: "\u03B8_incident = \u03B8_reflected = 45\xB0",
    domainNote: "Dual-Mirror Optical Folding Path",
    gradeLevel: "Grades 5\u201310",
    ogImagePath: "/og/periscope-reflection-of-light.jpg"
  },
  {
    id: "preset-laser-alarm",
    slug: "laser-security-alarm-system",
    title: "Laser Security Alarm System",
    subtitle: "650nm ruby laser bouncing across dual mirrors to a sensor with live intruder beam-break siren",
    category: "Optics & Energy",
    explanation: "A coherent laser beam bounces across angled front-surface mirrors into a photodiode sensor. Move the test block slider into the beam path to interrupt photon flux\u2014immediately dropping photocurrent and triggering the red flashing alarm beacon!",
    funFact: "Real museum vault security beams use invisible infrared lasers combined with ultrasonic vibration sensors!",
    keyEquation: "I_photo = R \xB7 P_laser \xB7 \u03B8_i = \u03B8_r",
    domainNote: "Laser Beam Path & Intruder Photodiode Trigger",
    gradeLevel: "Grades 6\u201312",
    ogImagePath: "/og/laser-security-alarm-system.jpg"
  },
  {
    id: "preset-maglev-train",
    slug: "maglev-train-magnetic-levitation",
    title: "Maglev Train (Magnetic Levitation)",
    subtitle: "Frictionless aerodynamic train floating over superconducting Halbach guideway coils",
    category: "Engineering",
    explanation: "Superconducting onboard magnets induce opposing eddy currents in track guideway coils, lifting the entire train smoothly off the rails with zero mechanical rolling friction and propelling it forward via a traveling magnetic wave.",
    funFact: "The Japanese L0 Series SCMaglev holds the world rail speed record at 603 km/h (375 mph)!",
    keyEquation: "F_mag = (B\xB2 \xB7 A) / (2\u03BC\u2080)",
    domainNote: "Meissner Levitation & Linear Propulsion",
    gradeLevel: "Grades 8\u201312 & Engineering",
    ogImagePath: "/og/maglev-train-magnetic-levitation.jpg"
  },
  {
    id: "preset-bohr-atom",
    slug: "bohr-atomic-model",
    title: "Bohr Atomic Model",
    subtitle: "Proton-neutron nucleus surrounded by quantized K, L, and M concentric electron orbital shells",
    category: "Biology & Chemistry",
    explanation: "Niels Bohr proposed that electrons occupy discrete, quantized circular energy shells rather than spiraling into the nucleus. Electrons absorb or emit exact photon packets when jumping between shell energy levels.",
    funFact: "An atom is 99.9999999% empty space\u2014if the nucleus were the size of a marble, the outer electron shells would span a football stadium!",
    keyEquation: "E_n = -13.6 / n\xB2 eV \xB7 L = n\u210F",
    domainNote: "Quantized Electron Energy Levels K/L/M",
    gradeLevel: "Grades 7\u201312 & Chemistry",
    ogImagePath: "/og/bohr-atomic-model.jpg"
  },
  {
    id: "preset-human-eye",
    slug: "human-eye-refraction-and-vision",
    title: "Human Eye (Refraction and Vision)",
    subtitle: "Cutaway anatomy showing cornea, dilating iris/pupil, crystalline lens, and focused light onto retina",
    category: "Biology & Chemistry",
    explanation: "Light enters through the curved cornea and adjustable pupil before the flexible crystalline lens fine-tunes refraction onto photoreceptor cones and rods along the posterior retina, transmitting signals down the optic nerve.",
    funFact: "Your eye muscles are the fastest-reacting skeletal muscles in the body\u2014the eye itself focuses in under 0.3 seconds!",
    keyEquation: "1/f = (n - 1)(1/R\u2081 - 1/R\u2082) \xB7 ~59 D",
    domainNote: "Corneal Refraction, Iris Dilation & Retinal Focus",
    gradeLevel: "Grades 7\u201312 & Pre-Med",
    ogImagePath: "/og/human-eye-refraction-and-vision.jpg"
  },
  {
    id: "preset-water-cycle",
    slug: "water-cycle-model",
    title: "Water Cycle Model",
    subtitle: "Solar ocean evaporation, cumulus cloud condensation, mountain rainfall, and river runoff",
    category: "Earth & Nature",
    explanation: "Solar radiation warms ocean water, driving phase change into rising water vapor. As warm humid air ascends over coastal mountains, it cools and condenses into cumulus clouds, releasing liquid precipitation back down into rivers and oceans.",
    funFact: "The exact water molecules you drink today have been cycling continuously through Earth\u2019s atmosphere and oceans for over 4 billion years!",
    keyEquation: "P = E + Q + \u0394S \xB7 L_v = 2260 kJ/kg",
    domainNote: "Evaporation, Condensation & Precipitation",
    gradeLevel: "Grades 4\u201310",
    ogImagePath: "/og/water-cycle-model.jpg"
  },
  {
    id: "preset-tokamak-fusion",
    slug: "tokamak-fusion-reactor-iter",
    title: "Tokamak Fusion Reactor (ITER)",
    subtitle: "Cutaway toroidal vacuum vessel with 14 copper field coils confining glowing D-T fusion plasma",
    category: "Optics & Energy",
    explanation: "Inside a Tokamak, superconducting copper toroidal coils create a twisted magnetic cage that suspends 150-million-Kelvin deuterium-tritium plasma away from solid walls so nuclei overcome Coulomb repulsion and fuse, releasing clean energy.",
    funFact: "The plasma inside ITER burns 10 times hotter than the core of the Sun, while magnets mere meters away stay cooled to -269 \xB0C!",
    keyEquation: "n \xB7 T \xB7 \u03C4_E \u2265 3\xD710\xB2\xB9 keV\xB7s/m\xB3",
    domainNote: "Toroidal Confinement & D-T Fusion Plasma",
    gradeLevel: "Grades 9\u201312 & Nuclear Physics",
    ogImagePath: "/og/tokamak-fusion-reactor-iter.jpg"
  },
  {
    id: "preset-quantum-computer",
    slug: "superconducting-quantum-computer",
    title: "Superconducting Quantum Computer",
    subtitle: "Multi-tier golden cryogenic chandelier cooling a transmon quantum processor down to 15 mK",
    category: "Engineering",
    explanation: "Superconducting transmon qubits rely on macroscopic quantum superposition inside aluminum Josephson junctions. Multi-stage gold radiation plates and helium dilution refrigerators cool the processor colder than outer space (15 mK) to eliminate thermal decoherence.",
    funFact: "At 15 millikelvin, the bottom QPU stage is nearly 200 times colder than deep interstellar space (2.7 K)!",
    keyEquation: "|\u03C8\u27E9 = \u03B1|0\u27E9 + \u03B2|1\u27E9 \xB7 H = 4E_C(n-n_g)\xB2 - E_J cos \u03C6",
    domainNote: "Gold Dilution Refrigerator & Transmon Qubits",
    gradeLevel: "Grades 10\u201312 & CS",
    ogImagePath: "/og/superconducting-quantum-computer.jpg"
  },
  {
    id: "preset-jet-engine",
    slug: "turbofan-jet-engine",
    title: "Turbofan Jet Engine",
    subtitle: "Cutaway aircraft engine showing spinning titanium fan blades, compressor stages, and combustor ring",
    category: "Engineering",
    explanation: "A high-bypass turbofan draws massive volumes of air through a giant titanium fan. Roughly 85% bypasses the hot core for quiet, fuel-efficient thrust while core air is compressed, ignited in the annular combustor, and expanded through turbine stages.",
    funFact: "Every single fan blade on a widebody turbofan generates tens of tons of centrifugal pull\u2014equivalent to hanging a freight train from its titanium root!",
    keyEquation: "F_net = \u1E41(v_exit - v\u2080) \xB7 \u03B7 = 1 - r_p^(-(\u03B3-1)/\u03B3)",
    domainNote: "Cutaway Fan, Compressor, Combustor & Exhaust",
    gradeLevel: "Grades 9\u201312 & Aerospace",
    ogImagePath: "/og/turbofan-jet-engine.jpg"
  },
  {
    id: "preset-steam-engine",
    slug: "steam-engine-piston-flywheel",
    title: "Steam Engine (Piston & Flywheel)",
    subtitle: "Riveted brass boiler driving a reciprocating piston cylinder and heavy spoked cast-iron flywheel",
    category: "Mechanics",
    explanation: "High-pressure steam generated inside the heated brass boiler expands against a movable piston inside a sealed cylinder, converting thermal energy into reciprocating linear motion transformed by a crank into steady flywheel rotation.",
    funFact: 'James Watt coined the unit "Horsepower" by measuring how much coal-mine water a draft horse could pump per minute to market his steam engines!',
    keyEquation: "W = \u222E P dV \xB7 \u03B7_Carnot = 1 - T_c / T_h",
    domainNote: "Reciprocating Piston & Spoked Flywheel",
    gradeLevel: "Grades 7\u201312",
    ogImagePath: "/og/steam-engine-piston-flywheel.jpg"
  }
];

// src/config/site.ts
var SITE_URL = (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL || "https://physica360.github.io").replace(/\/+$/, "");
var CONTACT_EMAIL = (typeof import.meta !== "undefined" && import.meta.env?.VITE_CONTACT_EMAIL || "jayshripatil5815@gmail.com").trim();
function toSlug(input) {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// src/data/workingModels2.ts
var DARK_THEME = (accentHex, secondaryHex = "#22D3EE") => ({
  accentHex,
  secondaryHex,
  backgroundHex: "#06060C",
  showGrid: true,
  showStars: false
});
var WORKING_MODELS_BATCH_2 = [
  // 6. IR Line-Follower Robot
  {
    slug: "line-follower-robot",
    id: "wm-line-follower",
    title: "IR Line-Follower Robot",
    subtitle: "Closed-Loop PID Optical Tracking Car",
    thumbnail: "/thumbs/working/line-follower-robot.jpg",
    topic: "Robotics",
    classLevel: "Class 9",
    classBand: "Class 8\u201310",
    estimatedCostInr: 1150,
    costRangeLabel: "\u20B91,150",
    costTier: "1000-2000",
    buildTimeMinutes: 180,
    buildTimeLabel: "3 hrs",
    buildTimeTier: "half-day",
    difficulty: "Beginner",
    summary: "Dual-wheel autonomous robot car that uses infrared emitter-photodiode pairs and proportional steering to lock onto a high-contrast black track.",
    spec: {
      id: "wm-line-follower",
      title: "IR Line-Follower Robot",
      subtitle: "Closed-Loop PID Optical Tracking Car",
      category: "Engineering",
      archetype: "wm_line_follower",
      explanation: "Three bottom-mounted IR sensors project 940 nm infrared light onto the floor mat. White surfaces reflect IR into the phototransistors while matte black tape absorbs it, letting the Arduino steer left and right DC motors differentially.",
      funFact: "Industrial warehouse AGVs (Automated Guided Vehicles) use the exact same optical/magnetic line-following principle scaled up with PID control loops.",
      equations: [
        { label: "Error Signal", formula: "e(t) = S_right \u2212 S_left", description: "Differential IR sensor offset from the black track centerline." },
        { label: "PID Steering", formula: "u(t) = Kp\xB7e(t) + Kd\xB7(de/dt)", description: "Proportional-derivative steering correction sent to L298N PWM pins." }
      ],
      controls: [
        { key: "motorSpeed", label: "Base Motor PWM", unit: "", min: 60, max: 255, step: 5, defaultValue: 160 },
        { key: "pidGain", label: "PID Steering Gain (Kp)", unit: "", min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.2 }
      ],
      hotspots: [
        {
          id: "ir-array",
          number: 1,
          label: "3-Channel IR Array",
          role: "Optical Line Detector",
          description: "940 nm IR emitters and photodiodes distinguish matte black tape from reflective white mat.",
          position: [2.3, 0.25, 0],
          cameraPos: [3.6, 2.2, 2.8],
          lookAt: [1.95, 0.28, 0],
          layerTag: "field"
        },
        {
          id: "l298n",
          number: 2,
          label: "L298N Dual H-Bridge",
          role: "Motor Power Driver",
          description: "Drives left and right DC BO motors independently with PWM speed control for tight differential turns.",
          position: [2.1, 0.45, 0],
          cameraPos: [3.2, 2.4, 2.6],
          lookAt: [1.95, 0.31, 0],
          layerTag: "internal"
        },
        {
          id: "track",
          number: 3,
          label: "High-Contrast Track",
          role: "Optical Reference Path",
          description: "Matte black 2 cm electrical tape on white foam board maximizes reflectance contrast.",
          position: [0, 0.2, 1.3],
          cameraPos: [3.4, 3.2, 4.2],
          lookAt: [0, 0.15, 0.9],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7.4,
      cameraHeight: 3.6,
      theme: DARK_THEME("#22C55E", "#38BDF8"),
      initialParams: { motorSpeed: 160, pidGain: 1.2 }
    },
    howItWorks: {
      overview: "Closed-loop optical feedback compares left, center, and right IR reflectance to keep the chassis centered over the black line.",
      physicsSteps: [
        { title: "IR Emission & Reflection", detail: "White surface reflects 940 nm IR photons; carbon-black tape absorbs them.", linkedLayer: "field" },
        { title: "PID Error Calculation", detail: "Arduino computes lateral offset error and scales motor PWM duty cycles.", linkedControlKey: "pidGain", linkedLayer: "internal" },
        { title: "Differential Steering", detail: "Slowing the inner wheel pivots the 2WD chassis smoothly around sharp bends.", linkedControlKey: "motorSpeed", linkedLayer: "outer" }
      ],
      safetyNote: "Use a separate 7.4V Li-ion pack for the L298N Vcc pin so motor current spikes do not brown out the Arduino."
    },
    partsList: [
      { name: "2WD Acrylic Chassis + 2 BO Motors", spec: "150 RPM geared", quantity: "1 kit", estimatedInr: 320 },
      { name: "Arduino Uno R3 + Jumpers", spec: "ATmega328P", quantity: "1 set", estimatedInr: 420 },
      { name: "L298N Motor Driver", spec: "Dual H-Bridge 2A", quantity: "1 pc", estimatedInr: 160 },
      { name: "3-Channel IR Line Sensor", spec: "TCRT5000 array", quantity: "1 pc", estimatedInr: 130 },
      { name: "2x 18650 Cells + Holder + Tape", spec: "7.4V pack", quantity: "1 set", estimatedInr: 120 }
    ],
    troubleshooting: [
      { symptom: "Car spins in circles on white floor", cause: "IR threshold pot misaligned", fix: "Tune the blue trimpots until LEDs turn OFF on black tape and ON on white." },
      { symptom: "Overshoots 90\xB0 corners", cause: "Base PWM too high for Kp", fix: "Lower base PWM from 220 to 150 and raise Kp gain." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Assemble 2WD Chassis", instruction: "Mount both BO gear motors, wheels, and the front caster ball on the acrylic deck." },
      { stepNumber: 2, title: "Mount IR Array & Drivers", instruction: "Fix the 3-channel IR array 8 mm above the floor and wire OUT1\u2013OUT4 to L298N." },
      { stepNumber: 3, title: "Calibrate & Upload Sketch", instruction: "Adjust sensor pots on black tape and upload the differential PID loop." }
    ],
    vivaQuestions: [
      { question: "Why does black tape absorb IR light while white paper reflects it?", answer: "Carbon pigment absorbs 940 nm infrared photons, reducing photodiode current compared to white cellulose.", conceptTag: "Optics" },
      { question: "What is differential steering?", answer: "Turning a 2-wheel robot by running the left and right wheels at different speeds or opposite directions.", conceptTag: "Robotics" }
    ]
  },
  // 7. Syringe Hydraulic Robotic Arm
  {
    slug: "hydraulic-robotic-arm",
    id: "wm-hydraulic-arm",
    title: "Syringe Hydraulic Robotic Arm",
    subtitle: "Pascal\u2019s Law 4-DOF Fluid Actuator Rig",
    thumbnail: "/thumbs/working/hydraulic-robotic-arm.jpg",
    topic: "Mechanics",
    classLevel: "Class 8",
    classBand: "Class 8\u201310",
    estimatedCostInr: 480,
    costRangeLabel: "\u20B9480",
    costTier: "under-500",
    buildTimeMinutes: 120,
    buildTimeLabel: "2 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Zero-electricity robotic crane powered entirely by incompressible colored water columns inside paired medical syringes.",
    spec: {
      id: "wm-hydraulic-arm",
      title: "Syringe Hydraulic Robotic Arm",
      subtitle: "Pascal\u2019s Law 4-DOF Fluid Actuator Rig",
      category: "Mechanics",
      archetype: "wm_hydraulic_arm",
      explanation: "Master-slave syringes linked by flexible silicone tubing transmit hydraulic pressure without air compression to rotate, lift, and grip payloads using Pascal\u2019s Law.",
      funFact: "Real 40-ton excavators on construction sites use the exact same hydraulic cylinder geometry, just with mineral oil at 250 bar instead of water.",
      equations: [
        { label: "Pascal\u2019s Law", formula: "P = F\u2081 / A\u2081 = F\u2082 / A\u2082", description: "Pressure applied to an enclosed incompressible fluid transmits undiminished." },
        { label: "Force Multiplication", formula: "F\u2082 = F\u2081 \xB7 (D\u2082 / D\u2081)\xB2", description: "Driving a larger slave syringe multiplies output lifting force." }
      ],
      controls: [
        { key: "baseRotation", label: "Base Turret Sweep", unit: "\xB0", min: -80, max: 80, step: 2, defaultValue: 35 },
        { key: "boomAngle", label: "Boom Lift Angle", unit: "\xB0", min: 5, max: 65, step: 1, defaultValue: 28 },
        { key: "clawGrip", label: "Gripper Closure", unit: "%", min: 10, max: 100, step: 5, defaultValue: 55 },
        { key: "hydraulicPressure", label: "Fluid Pressure", unit: "kPa", min: 60, max: 260, step: 10, defaultValue: 140 }
      ],
      hotspots: [
        {
          id: "master-console",
          number: 1,
          label: "Master Syringe Bank",
          role: "Pressure Input Console",
          description: "Pushing a 10 mL master plunger displaces incompressible colored water into the slave cylinders.",
          position: [-1.65, 1.45, 0],
          cameraPos: [-3.2, 2.4, 3],
          lookAt: [-1.4, 1, 0],
          layerTag: "internal"
        },
        {
          id: "boom-actuator",
          number: 2,
          label: "Slave Boom Cylinder",
          role: "Linear-to-Rotary Actuator",
          description: "Converts linear fluid displacement into rotational torque around the wooden pivot pin.",
          position: [0.55, 0.9, 0],
          cameraPos: [2.6, 2.3, 3.2],
          lookAt: [0.75, 0.85, 0],
          layerTag: "internal"
        },
        {
          id: "gripper",
          number: 3,
          label: "Hydraulic Claw Jaws",
          role: "End-Effector Gripper",
          description: "Paired jaw linkages pinch lightweight foam or wooden blocks cleanly without motors.",
          position: [1.9, 1.1, 0],
          cameraPos: [3.6, 2.2, 2.8],
          lookAt: [1.4, 1, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7.4,
      cameraHeight: 3.1,
      theme: DARK_THEME("#06B6D4", "#F59E0B"),
      initialParams: { baseRotation: 35, boomAngle: 28, clawGrip: 55, hydraulicPressure: 140 }
    },
    howItWorks: {
      overview: "Three sealed water-filled syringe pairs transmit force across flexible tubes to articulate turntable, boom, and claw joints.",
      physicsSteps: [
        { title: "Incompressible Fluid Column", detail: "Purged water cannot compress, so master plunger motion immediately moves the slave piston.", linkedControlKey: "hydraulicPressure", linkedLayer: "internal" },
        { title: "Area Ratio Advantage", detail: "Pairing a 10 mL master with a 20 mL slave doubles output force at half the stroke.", linkedControlKey: "boomAngle", linkedLayer: "internal" },
        { title: "Articulated Lever Arms", detail: "Offset pivot pins convert short syringe strokes into wide boom and gripper sweeps.", linkedControlKey: "clawGrip", linkedLayer: "outer" }
      ],
      safetyNote: "Use blunt needle-free medical syringes and wipe any spilled water away from wooden joints."
    },
    partsList: [
      { name: "10 mL & 20 mL Syringes", spec: "Needle-free luer-slip", quantity: "8 pcs", estimatedInr: 120 },
      { name: "Clear Silicone Tubing", spec: "4 mm ID aquarium tube", quantity: "3 m", estimatedInr: 110 },
      { name: "MDF / Popsicle Arm Kit", spec: "Laser-cut or craft sticks", quantity: "1 set", estimatedInr: 180 },
      { name: "Food Coloring + Dowels + Ties", spec: "Cyan/Amber/Green", quantity: "1 set", estimatedInr: 70 }
    ],
    troubleshooting: [
      { symptom: "Arm feels spongy or bouncy", cause: "Trapped air bubbles in tubing", fix: "Hold syringe vertical underwater and tap bubbles out before sealing tubes." },
      { symptom: "Tube pops off under load", cause: "Loose nozzle fit", fix: "Lock tube ends onto syringe tips with tight zip ties." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Assemble Wooden Arm", instruction: "Build the rotating base, twin boom struts, forearm, and pincer claw using smooth dowel pins." },
      { stepNumber: 2, title: "Fill & Purge Hydraulic Lines", instruction: "Submerge syringes in colored water to fill completely without air pockets, then connect tubing." },
      { stepNumber: 3, title: "Mount Master & Slave Cylinders", instruction: "Zip-tie master syringes onto the console and couple slave plungers to arm joints." }
    ],
    vivaQuestions: [
      { question: "Why do we use water instead of air in hydraulics?", answer: "Liquids are incompressible so force transmits instantaneously, whereas air compresses and makes the arm bouncy.", conceptTag: "Fluid Mechanics" },
      { question: "How can you double the lifting force of the boom?", answer: "Use a master syringe with half the cross-sectional area of the slave syringe.", conceptTag: "Pascal\u2019s Law" }
    ]
  },
  // 8. LDR Dual-Axis Solar Tracker
  {
    slug: "dual-axis-solar-tracker",
    id: "wm-solar-tracker",
    title: "LDR Dual-Axis Solar Tracker",
    subtitle: "Sun-Following Photovoltaic Gimbal",
    thumbnail: "/thumbs/working/dual-axis-solar-tracker.jpg",
    topic: "Energy",
    classLevel: "Class 11",
    classBand: "Class 10\u201312",
    estimatedCostInr: 1450,
    costRangeLabel: "\u20B91,450",
    costTier: "1000-2000",
    buildTimeMinutes: 240,
    buildTimeLabel: "4 hrs",
    buildTimeTier: "half-day",
    difficulty: "Intermediate",
    summary: "Two-servo pan-tilt solar panel guided by four quadrant LDR sensors to stay perpendicular to sunlight all day, boosting yield up to 35%.",
    spec: {
      id: "wm-solar-tracker",
      title: "LDR Dual-Axis Solar Tracker",
      subtitle: "Sun-Following Photovoltaic Gimbal",
      category: "Optics & Energy",
      archetype: "wm_solar_tracker",
      explanation: "A 4-quadrant Light Dependent Resistor (LDR) bridge compares illumination across top/bottom and left/right edges to drive azimuth and elevation servos.",
      funFact: "Utility-scale solar farms with dual-axis trackers harvest 30\u201340% more kilowatt-hours per day than fixed roof panels.",
      equations: [
        { label: "Lambert Cosine Yield", formula: "P = \u03B7 \xB7 A \xB7 I \xB7 cos(\u03B8)", description: "Solar flux captured peaks when incidence angle \u03B8 = 0\xB0 (perpendicular)." },
        { label: "LDR Error Bridge", formula: "\u0394V = V_top \u2212 V_bottom", description: "Analog voltage difference drives elevation servo toward zero error." }
      ],
      controls: [
        { key: "sunSpeed", label: "Sun Orbit Speed", unit: "\xD7", min: 0.2, max: 2.5, step: 0.1, defaultValue: 1 },
        { key: "sunElevation", label: "Solar Elevation", unit: "\xB0", min: 20, max: 82, step: 1, defaultValue: 55 },
        { key: "irradiance", label: "Irradiance", unit: "W/m\xB2", min: 200, max: 1200, step: 25, defaultValue: 850 },
        { key: "trackingGain", label: "Servo Tracking Gain", unit: "", min: 0.2, max: 1.5, step: 0.1, defaultValue: 1 }
      ],
      hotspots: [
        {
          id: "ldr-quad",
          number: 1,
          label: "4-Quadrant LDR Hoods",
          role: "Optical Error Sensors",
          description: "Shading baffles cast shadows onto trailing LDRs whenever the sun drifts off-axis.",
          position: [0.85, 1.5, 0.55],
          cameraPos: [3.2, 2.8, 3.2],
          lookAt: [0, 1.3, 0],
          layerTag: "internal"
        },
        {
          id: "pv-panel",
          number: 2,
          label: "Monocrystalline PV Panel",
          role: "Photovoltaic Collector",
          description: "Maintains \u03B8 \u2248 0\xB0 incidence angle so cos(\u03B8) stays near 1.0 throughout the solar arc.",
          position: [0, 1.55, 0],
          cameraPos: [3, 3.2, 3],
          lookAt: [0, 1.25, 0],
          layerTag: "outer"
        },
        {
          id: "yaw-tower",
          number: 3,
          label: "Pan-Tilt Servo Gimbal",
          role: "2-DOF Actuation Mast",
          description: "MG90S metal-gear servos rotate the mast in azimuth and pitch smoothly.",
          position: [0, 0.72, 0],
          cameraPos: [2.8, 1.8, 3.2],
          lookAt: [0, 0.72, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7.4,
      cameraHeight: 3.3,
      theme: DARK_THEME("#F59E0B", "#38BDF8"),
      initialParams: { sunSpeed: 1, sunElevation: 55, irradiance: 850, trackingGain: 1 }
    },
    howItWorks: {
      overview: "Four corner LDRs inside shading tubes detect directional light imbalances and command two servos to null the shadow.",
      physicsSteps: [
        { title: "Shadow Differential", detail: "Off-axis sunlight shades one pair of LDRs, raising their resistance.", linkedLayer: "internal" },
        { title: "Voltage Divider Readout", detail: "Arduino ADC pins A0\u2013A3 read the 4 voltage dividers continuously.", linkedControlKey: "trackingGain", linkedLayer: "internal" },
        { title: "Cosine Loss Elimination", detail: "Pan and tilt servos align the PV face normal to incoming rays.", linkedControlKey: "sunElevation", linkedLayer: "outer" }
      ],
      safetyNote: "Power both servos from an external 5V battery pack (sharing GND with Arduino) to avoid USB port overcurrent."
    },
    partsList: [
      { name: "6V / 3W Mini Solar Panel", spec: "Monocrystalline", quantity: "1 pc", estimatedInr: 280 },
      { name: "Arduino Uno R3 + Breadboard", spec: "ATmega328P", quantity: "1 set", estimatedInr: 450 },
      { name: "MG90S Metal-Gear Servos", qty_unused: void 0, spec: "180\xB0 micro servo", quantity: "2 pcs", estimatedInr: 420 },
      { name: "LDRs + 10k\u03A9 Resistors", spec: "5 mm photoresistor", quantity: "4 sets", estimatedInr: 120 },
      { name: "Pan-Tilt Bracket + MDF Base", spec: "Acrylic/aluminum", quantity: "1 set", estimatedInr: 180 }
    ].map(({ name, spec, quantity, estimatedInr }) => ({ name, spec, quantity, estimatedInr })),
    troubleshooting: [
      { symptom: "Panel jitters at equilibrium", cause: "Sensor noise without deadband", fix: "Add a \xB115 ADC count deadband in code before stepping servos." },
      { symptom: "Arduino resets when servos move", cause: "Servo stall current draw", fix: "Use a dedicated 5V supply for servos with common GND." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Build Pan-Tilt Servo Mast", instruction: "Mount the azimuth servo upright in the base and attach the elevation bracket on top." },
      { stepNumber: 2, title: "Wire 4-LDR Voltage Dividers", instruction: "Solder 4 LDRs with 10 k\u03A9 pull-down resistors to A0\u2013A3 and fit shading hoods." },
      { stepNumber: 3, title: "Upload Tracker Sketch", instruction: "Flash the deadband-filtered servo loop and test with a flashlight." }
    ],
    vivaQuestions: [
      { question: "Why is a dual-axis tracker better than a fixed tilted panel?", answer: "It eliminates cosine losses across both daily east-west motion and seasonal altitude changes.", conceptTag: "Optics" },
      { question: "Why place a 10 k\u03A9 resistor in series with each LDR?", answer: "It forms a voltage divider so light-induced resistance changes convert into 0\u20135 V analog signals.", conceptTag: "Electronics" }
    ]
  },
  // 9. 4-Stage Activated Carbon & UV Water Purifier
  {
    slug: "multi-stage-water-purifier",
    id: "wm-water-purifier",
    title: "4-Stage Carbon & UV Water Purifier",
    subtitle: "Mechanical Adsorption & UV-C Sterilization",
    thumbnail: "/thumbs/working/multi-stage-water-purifier.jpg",
    topic: "Chemistry",
    classLevel: "Class 8",
    classBand: "Class 8\u201310",
    estimatedCostInr: 420,
    costRangeLabel: "\u20B9420",
    costTier: "under-500",
    buildTimeMinutes: 90,
    buildTimeLabel: "1.5 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Transparent multi-media filtration column combining gravel, silica sand, activated charcoal, and a UV-C quartz chamber to turn muddy water crystal clear.",
    spec: {
      id: "wm-water-purifier",
      title: "4-Stage Carbon & UV Water Purifier",
      subtitle: "Mechanical Adsorption & UV-C Sterilization",
      category: "Biology & Chemistry",
      archetype: "wm_water_purifier",
      explanation: "Layered porous media physically strain suspended solids while activated carbon adsorbs dissolved organic dyes and odors before UV-C light neutralizes microbes.",
      funFact: "Just 1 gram of activated charcoal has an internal microscopic pore surface area exceeding 1,000 square meters\u2014larger than two basketball courts!",
      equations: [
        { label: "Darcy\u2019s Filtration Law", formula: "Q = \u2212k \xB7 A \xB7 (\u0394P / \u03BCL)", description: "Volumetric flow rate depends on media permeability k and bed depth L." },
        { label: "UV-C Sterilization Dose", formula: "D = I \xB7 t_res", description: "Microbial inactivation scales with UV irradiance I and residence time." }
      ],
      controls: [
        { key: "flowRate", label: "Flow Rate", unit: "mL/min", min: 10, max: 100, step: 5, defaultValue: 45 },
        { key: "uvIntensity", label: "UV-C Lamp Power", unit: "%", min: 0, max: 100, step: 5, defaultValue: 85 },
        { key: "inputTurbidity", label: "Input Turbidity", unit: "NTU", min: 15, max: 120, step: 5, defaultValue: 65 }
      ],
      hotspots: [
        {
          id: "media-column",
          number: 1,
          label: "4-Layer Filtration Tower",
          role: "Mechanical & Carbon Bed",
          description: "Gravel traps debris, sand catches silt, activated carbon adsorbs odor/color, and cotton polishes haze.",
          position: [-0.95, 1.55, 0],
          cameraPos: [-3, 2.3, 3.2],
          lookAt: [-0.95, 1.4, 0],
          layerTag: "internal"
        },
        {
          id: "uv-chamber",
          number: 2,
          label: "UV-C Quartz Chamber",
          role: "Optical Sterilizer",
          description: "254 nm ultraviolet light disrupts microbial DNA/RNA without adding chemical taste.",
          position: [0.55, 1.35, 0],
          cameraPos: [2.2, 2.1, 3.4],
          lookAt: [0.55, 1.15, 0],
          layerTag: "field"
        },
        {
          id: "output-beaker",
          number: 3,
          label: "Purified Effluent Beaker",
          role: "Clean Collection",
          description: "Collects clarified, low-turbidity water ready for TDS and pH verification.",
          position: [1.65, 0.85, 0],
          cameraPos: [3.4, 1.8, 3],
          lookAt: [1.65, 0.65, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7.2,
      cameraHeight: 2.9,
      theme: DARK_THEME("#8B5CF6", "#38BDF8"),
      initialParams: { flowRate: 45, uvIntensity: 85, inputTurbidity: 65 }
    },
    howItWorks: {
      overview: "Graded filtration media remove progressively finer particles before UV-C exposure.",
      physicsSteps: [
        { title: "Graded Straining", detail: "Gravel and silica sand trap coarse debris and suspended clay.", linkedControlKey: "inputTurbidity", linkedLayer: "internal" },
        { title: "Carbon Adsorption", detail: "Porous activated carbon binds dissolved organic pigments and odors.", linkedLayer: "internal" },
        { title: "UV-C Photolysis", detail: "Short-wave UV photons inactivate pathogens inside the quartz sleeve.", linkedControlKey: "uvIntensity", linkedLayer: "field" }
      ],
      safetyNote: "For school exhibitions, use a safe violet/UV-A demo LED instead of an exposed bare UV-C germicidal tube."
    },
    partsList: [
      { name: "Clear Acrylic Cylinder", spec: "75 mm \xD7 250 mm", quantity: "1 pc", estimatedInr: 90 },
      { name: "Activated Charcoal Granules", spec: "200 g pack", quantity: "1 pack", estimatedInr: 110 },
      { name: "Silica Sand + Gravel + Cotton", spec: "Washed media", quantity: "1 set", estimatedInr: 80 },
      { name: "UV Demo LED + Tubing + Beaker", spec: "5V LED + 250 mL", quantity: "1 set", estimatedInr: 140 }
    ],
    troubleshooting: [
      { symptom: "Effluent looks gray initially", cause: "Unwashed carbon dust", fix: "Rinse sand and activated charcoal in clean water before packing." },
      { symptom: "Flow stalls completely", cause: "Cotton packed too tightly", fix: "Loosen the bottom cotton plug so air can escape." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Wash All Filter Media", instruction: "Rinse gravel, sand, and activated charcoal separately until runoff runs clear." },
      { stepNumber: 2, title: "Pack the 4 Layers", instruction: "Layer cotton at the bottom, then carbon, fine sand, and coarse gravel on top." },
      { stepNumber: 3, title: "Plumb UV Chamber & Beaker", instruction: "Connect the column outlet through the UV demo sleeve into the clean beaker." }
    ],
    vivaQuestions: [
      { question: "What is the difference between absorption and adsorption?", answer: "Adsorption is a surface phenomenon where molecules adhere to porous carbon, whereas absorption penetrates bulk volume.", conceptTag: "Surface Chemistry" },
      { question: "Does a carbon-sand filter remove dissolved salts (TDS)?", answer: "No; dissolved ions require RO or distillation, though carbon removes odor, chlorine, and organics.", conceptTag: "Water Treatment" }
    ]
  },
  // 10. Maglev Electromagnetic Levitation Track
  {
    slug: "maglev-electromagnetic-track",
    id: "wm-maglev-track",
    title: "Maglev Electromagnetic Track",
    subtitle: "Halbach Repulsion & Linear Coil Propulsion",
    thumbnail: "/thumbs/working/maglev-electromagnetic-track.jpg",
    topic: "Mechanics",
    classLevel: "Class 12",
    classBand: "Class 11\u201312",
    estimatedCostInr: 1850,
    costRangeLabel: "\u20B91,850",
    costTier: "1000-2000",
    buildTimeMinutes: 300,
    buildTimeLabel: "5 hrs",
    buildTimeTier: "weekend",
    difficulty: "Advanced",
    summary: "Frictionless miniature maglev train hovering above twin permanent-magnet guideways and propelled by pulsed copper stator coils.",
    spec: {
      id: "wm-maglev-track",
      title: "Maglev Electromagnetic Track",
      subtitle: "Halbach Repulsion & Linear Coil Propulsion",
      category: "Mechanics",
      archetype: "wm_maglev_track",
      explanation: "Opposing neodymium rails suspend a lightweight pod in mid-air while sequential copper coils accelerate it smoothly along the guideway.",
      funFact: "Japan\u2019s L0 Series superconducting maglev train reached 603 km/h in 2015 by eliminating wheel-rail rolling resistance.",
      equations: [
        { label: "Magnetic Pressure", formula: "P_B = B\xB2 / (2\u03BC\u2080)", description: "Upward repulsive pressure supporting the pod mass." },
        { label: "Lorentz Thrust", formula: "F = n \xB7 I \xB7 L \xB7 B", description: "Axial propulsion force generated by pulsed copper stator coils." }
      ],
      controls: [
        { key: "coilCurrent", label: "Coil Current", unit: "A", min: 1, max: 9, step: 0.5, defaultValue: 4.5 },
        { key: "podMass", label: "Pod Mass", unit: "g", min: 80, max: 350, step: 10, defaultValue: 180 },
        { key: "propulsionFreq", label: "Drive Frequency", unit: "Hz", min: 0.4, max: 2.5, step: 0.1, defaultValue: 1.2 }
      ],
      hotspots: [
        {
          id: "maglev-pod",
          number: 1,
          label: "Levitating Train Pod",
          role: "Repulsion Carriage",
          description: "Bottom N52 neodymium magnets repel the guideway rails, eliminating rolling friction.",
          position: [0, 0.95, 0],
          cameraPos: [2.8, 2.1, 3],
          lookAt: [0, 0.72, 0],
          layerTag: "outer"
        },
        {
          id: "stator-coils",
          number: 2,
          label: "Copper Stator Coils",
          role: "Linear Synchronous Drive",
          description: "Energized sequentially to pull and push the pod forward along the track.",
          position: [-1.1, 0.45, 0],
          cameraPos: [-2.6, 1.8, 2.8],
          lookAt: [-0.8, 0.35, 0],
          layerTag: "internal"
        },
        {
          id: "guide-rails",
          number: 3,
          label: "Halbach Guideway Rails",
          role: "Levitation & Lateral Guide",
          description: "Dual magnetic strips plus clear acrylic side walls satisfy Earnshaw\u2019s stability constraints.",
          position: [1.5, 0.45, 0.56],
          cameraPos: [3.2, 1.9, 2.8],
          lookAt: [1.2, 0.35, 0.5],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7.4,
      cameraHeight: 2.9,
      theme: DARK_THEME("#22D3EE", "#A855F7"),
      initialParams: { coilCurrent: 4.5, podMass: 180, propulsionFreq: 1.2 }
    },
    howItWorks: {
      overview: "Permanent magnet repulsion provides frictionless levitation while pulsed copper coils deliver linear thrust.",
      physicsSteps: [
        { title: "Like-Pole Levitation", detail: "Opposing N52 rails suspend the pod at an equilibrium air gap.", linkedControlKey: "podMass", linkedLayer: "outer" },
        { title: "Lateral Constraint", detail: "Acrylic guide walls prevent sideways roll per Earnshaw\u2019s Theorem.", linkedLayer: "outer" },
        { title: "Linear Coil Pulse", detail: "Sequential stator coils pull the pod smoothly along the guideway.", linkedControlKey: "coilCurrent", linkedLayer: "internal" }
      ],
      safetyNote: "Handle N52 neodymium magnets carefully\u2014keep away from phones and avoid finger pinches."
    },
    partsList: [
      { name: "Neodymium Strip / N52 Discs", spec: "12 mm \xD7 3 mm N52", quantity: "1 set", estimatedInr: 780 },
      { name: "22 AWG Enamelled Copper Wire", spec: "200 g spool", quantity: "1 spool", estimatedInr: 360 },
      { name: "Acrylic Guideway + MDF Base", spec: "500 mm track", quantity: "1 set", estimatedInr: 340 },
      { name: "MOSFET + Hall Sensors + 12V PSU", spec: "IRLZ44N driver", quantity: "1 set", estimatedInr: 370 }
    ],
    troubleshooting: [
      { symptom: "Pod flips upside down onto track", cause: "Excess lateral clearance", fix: "Narrow acrylic side-rail gap to ~1.5 mm clearance." },
      { symptom: "Pod stalls between coils", cause: "Hall sensor trigger timing off", fix: "Flip Hall sensor orientation so coil fires just ahead of pod." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Lay Twin Magnetic Rails", instruction: "Glue both magnetic strips with identical North-up polarity inside the acrylic channel." },
      { stepNumber: 2, title: "Wind & Mount Copper Coils", instruction: "Wind 9 flat copper coils (80 turns each) evenly down the center." },
      { stepNumber: 3, title: "Balance & Launch Pod", instruction: "Attach matching repulsion magnets under the pod and test levitation height." }
    ],
    vivaQuestions: [
      { question: "What does Earnshaw\u2019s Theorem state?", answer: "Static permanent magnets alone cannot achieve stable 3D levitation without diamagnetism, superconductors, or lateral/active constraints.", conceptTag: "Electromagnetism" },
      { question: "Why are maglev trains quieter than wheel trains?", answer: "Zero wheel-rail rolling friction eliminates mechanical vibration and wear.", conceptTag: "Mechanics" }
    ]
  },
  // 11. Automated Soil Moisture Smart Irrigation
  {
    slug: "smart-irrigation-moisture-system",
    id: "wm-smart-irrigation",
    title: "Smart Soil Moisture Irrigation",
    subtitle: "Automated Closed-Loop Drip Watering",
    thumbnail: "/thumbs/working/smart-irrigation-moisture-system.jpg",
    topic: "Robotics",
    classLevel: "Class 8",
    classBand: "Class 8\u201310",
    estimatedCostInr: 780,
    costRangeLabel: "\u20B9780",
    costTier: "500-1000",
    buildTimeMinutes: 120,
    buildTimeLabel: "2 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Capacitive soil sensor monitors root-zone moisture in real time and automatically triggers a 5V submersible drip pump only when soil drops below threshold.",
    spec: {
      id: "wm-smart-irrigation",
      title: "Smart Soil Moisture Irrigation",
      subtitle: "Automated Closed-Loop Drip Watering",
      category: "Engineering",
      archetype: "wm_smart_irrigation",
      explanation: "A capacitive probe measures soil dielectric permittivity and compares it against a dry threshold; when dry, a 5V relay energizes the submersible pump.",
      funFact: "Precision drip irrigation guided by soil sensors saves up to 60% of agricultural freshwater compared to open-channel flooding.",
      equations: [
        { label: "Dielectric Capacitance", formula: "C = \u03B5\u1D63 \xB7 \u03B5\u2080 \xB7 (A / d)", description: "Water (\u03B5\u1D63 \u2248 80) dramatically raises probe capacitance vs dry soil (\u03B5\u1D63 \u2248 3)." },
        { label: "Relay Trigger", formula: "Pump = 1  iff  M < M_th", description: "Closed-loop comparator switches pump ON below moisture threshold." }
      ],
      controls: [
        { key: "soilMoisture", label: "Soil Moisture", unit: "%", min: 5, max: 95, step: 1, defaultValue: 28 },
        { key: "dryThreshold", label: "Dry Trigger Threshold", unit: "%", min: 15, max: 75, step: 1, defaultValue: 40 }
      ],
      hotspots: [
        {
          id: "soil-probe",
          number: 1,
          label: "Capacitive Moisture Probe",
          role: "Dielectric Sensor",
          description: "Measures soil permittivity without corroding like bare resistive forks.",
          position: [-0.4, 1.35, 0.25],
          cameraPos: [-2.2, 2.2, 2.8],
          lookAt: [-0.6, 1, 0],
          layerTag: "internal"
        },
        {
          id: "drip-nozzle",
          number: 2,
          label: "Precision Drip Tube",
          role: "Root-Zone Delivery",
          description: "Delivers water directly to the plant root zone, minimizing evaporation loss.",
          position: [-0.75, 1.3, 0],
          cameraPos: [-2.4, 2.3, 2.6],
          lookAt: [-0.85, 1.1, 0],
          layerTag: "field"
        },
        {
          id: "tank-pump",
          number: 3,
          label: "5V Submersible Pump",
          role: "Relay-Driven Actuator",
          description: "Switches ON whenever status LED turns red (soil below threshold).",
          position: [1.35, 0.9, 0],
          cameraPos: [3.2, 2, 2.8],
          lookAt: [1.35, 0.65, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 7,
      cameraHeight: 2.9,
      theme: DARK_THEME("#10B981", "#38BDF8"),
      initialParams: { soilMoisture: 28, dryThreshold: 40 }
    },
    howItWorks: {
      overview: "Capacitive sensing detects root-zone dryness and triggers a relay-controlled drip pump automatically.",
      physicsSteps: [
        { title: "Permittivity Shift", detail: "Moisture alters soil dielectric constant, shifting probe output voltage.", linkedControlKey: "soilMoisture", linkedLayer: "internal" },
        { title: "Threshold Comparison", detail: "Microcontroller compares live moisture % against dry trigger.", linkedControlKey: "dryThreshold", linkedLayer: "internal" },
        { title: "Drip Actuation", detail: "Relay energizes 5V submersible pump until soil re-hydrates.", linkedLayer: "field" }
      ],
      safetyNote: "Keep the Arduino and relay module dry and elevated above the water reservoir."
    },
    partsList: [
      { name: "Capacitive Soil Sensor v1.2", spec: "Corrosion-resistant", quantity: "1 pc", estimatedInr: 120 },
      { name: "5V Mini Pump + Silicone Tube", spec: "Submersible 120 L/h", quantity: "1 set", estimatedInr: 160 },
      { name: "Arduino Nano + 5V Relay", spec: "Opto-isolated", quantity: "1 set", estimatedInr: 340 },
      { name: "Planter + Clear Tank + Plant", spec: "Exhibition tray", quantity: "1 set", estimatedInr: 160 }
    ],
    troubleshooting: [
      { symptom: "Pump chatters rapidly on/off", cause: "No hysteresis band", fix: "Add a 5% deadband (turn ON at 35%, OFF at 40%)." },
      { symptom: "Readings drift over weeks", cause: "Resistive probe electrolysis", fix: "Use a capacitive sensor instead of bare copper forks." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Insert Probe & Route Dripper", instruction: "Push the capacitive probe halfway into the soil and clip the drip tube near the stem." },
      { stepNumber: 2, title: "Wire Relay & Pump", instruction: "Connect the 5V pump through the relay NO/COM terminals." },
      { stepNumber: 3, title: "Calibrate Dry/Wet Limits", instruction: "Record ADC readings in dry air and water, then map to 0\u2013100%." }
    ],
    vivaQuestions: [
      { question: "Why is a capacitive moisture sensor better than a resistive one?", answer: "Resistive forks corrode rapidly via DC electrolysis in wet soil, whereas capacitive probes are sealed.", conceptTag: "Sensors" },
      { question: "Why use a relay to drive the pump?", answer: "GPIO pins supply only ~20\u201340 mA, far less than the 250 mA pump current.", conceptTag: "Electronics" }
    ]
  },
  // 12. Vertical-Axis Wind & Micro-Hydro Hybrid
  {
    slug: "wind-micro-hydro-hybrid",
    id: "wm-wind-hydro",
    title: "Wind & Micro-Hydro Hybrid",
    subtitle: "Dual-Source Renewable Dynamo Station",
    thumbnail: "/thumbs/working/wind-micro-hydro-hybrid.jpg",
    topic: "Energy",
    classLevel: "Class 10",
    classBand: "Class 9\u201312",
    estimatedCostInr: 950,
    costRangeLabel: "\u20B9950",
    costTier: "500-1000",
    buildTimeMinutes: 210,
    buildTimeLabel: "3.5 hrs",
    buildTimeTier: "half-day",
    difficulty: "Intermediate",
    summary: "Combines an omnidirectional Savonius vertical-axis wind turbine with a micro-hydro Pelton water wheel to keep village streetlamps lit day and night.",
    spec: {
      id: "wm-wind-hydro",
      title: "Wind & Micro-Hydro Hybrid",
      subtitle: "Dual-Source Renewable Dynamo Station",
      category: "Optics & Energy",
      archetype: "wm_wind_hydro",
      explanation: "A vertical-axis wind rotor captures gusts from any direction while falling water spins a Pelton paddle wheel, summing electrical power via Schottky diodes.",
      funFact: "Hybrid wind-hydro microgrids reduce battery storage requirements by up to 50% in Himalayan hill villages.",
      equations: [
        { label: "Wind Power", formula: "P_w = \xBD \xB7 \u03C1 \xB7 A \xB7 v\xB3 \xB7 C_p", description: "Aerodynamic power scales with the cube of wind velocity." },
        { label: "Hydro Power", formula: "P_h = \u03B7 \xB7 \u03C1 \xB7 g \xB7 Q \xB7 H", description: "Gravitational potential energy converted by the Pelton wheel." }
      ],
      controls: [
        { key: "windSpeed", label: "Wind Speed", unit: "m/s", min: 0, max: 15, step: 0.5, defaultValue: 6.5 },
        { key: "waterFlowRate", label: "Water Flow Rate", unit: "L/s", min: 0, max: 10, step: 0.5, defaultValue: 4 },
        { key: "generatorEff", label: "Dynamo Efficiency", unit: "", min: 0.4, max: 0.95, step: 0.05, defaultValue: 0.78 }
      ],
      hotspots: [
        {
          id: "wind-rotor",
          number: 1,
          label: "Savonius Wind Rotor",
          role: "Omnidirectional Turbine",
          description: "Half-cylinder scoops catch wind from any 360\xB0 direction without a yaw vane.",
          position: [0.35, 2.35, 0],
          cameraPos: [2.8, 3.2, 3.2],
          lookAt: [0.35, 2.25, 0],
          layerTag: "outer"
        },
        {
          id: "hydro-wheel",
          number: 2,
          label: "Micro-Hydro Pelton Wheel",
          role: "Impulse Water Turbine",
          description: "Converts falling water momentum into steady shaft torque.",
          position: [-0.95, 1.05, 0],
          cameraPos: [-2.8, 2, 3],
          lookAt: [-0.95, 0.95, 0],
          layerTag: "outer"
        },
        {
          id: "dynamo",
          number: 3,
          label: "Copper-Wound Dynamo",
          role: "Electromagnetic Generator",
          description: "Faraday\u2019s law induces EMF proportional to shaft speed, lighting the streetlamp.",
          position: [0.35, 0.65, 0.45],
          cameraPos: [2.4, 1.6, 2.8],
          lookAt: [0.35, 0.55, 0.2],
          layerTag: "internal"
        }
      ],
      cameraDistance: 7.5,
      cameraHeight: 3.1,
      theme: DARK_THEME("#38BDF8", "#FBBF24"),
      initialParams: { windSpeed: 6.5, waterFlowRate: 4, generatorEff: 0.78 }
    },
    howItWorks: {
      overview: "Dual mechanical turbines feed Schottky blocking diodes in parallel to power a steady DC streetlamp bus.",
      physicsSteps: [
        { title: "Savonius Drag Torque", detail: "Concave scoops catch higher wind pressure than convex backsides.", linkedControlKey: "windSpeed", linkedLayer: "outer" },
        { title: "Pelton Impulse", detail: "Water stream transfers momentum to curved spoon paddles.", linkedControlKey: "waterFlowRate", linkedLayer: "field" },
        { title: "Diode Power Summing", detail: "Schottky diodes combine both DC dynamos without back-driving.", linkedControlKey: "generatorEff", linkedLayer: "internal" }
      ],
      safetyNote: "Seal dynamo motor housings with hot glue or silicone near the splash trough."
    },
    partsList: [
      { name: "12V DC Dynamo Motors", spec: "High-torque brushed", quantity: "2 pcs", estimatedInr: 360 },
      { name: "PVC Scoops + Spoon Paddles", spec: "Savonius & Pelton", quantity: "1 set", estimatedInr: 180 },
      { name: "Acrylic Trough + 1N5819 + Cap", spec: "Diode combiner", quantity: "1 set", estimatedInr: 230 },
      { name: "LED Streetlamp + MDF Base", spec: "Warm-white LEDs", quantity: "1 set", estimatedInr: 180 }
    ],
    troubleshooting: [
      { symptom: "One motor spins the other", cause: "Missing blocking diode", fix: "Add 1N5819 Schottky diodes on each positive lead." },
      { symptom: "LED flickers at low speed", cause: "Unfiltered ripple", fix: "Place a 1000 \xB5F capacitor across the DC output." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Build Savonius Wind Mast", instruction: "Mount 3 offset PVC half-cylinders onto a central rod coupled to the top motor." },
      { stepNumber: 2, title: "Assemble Micro-Hydro Trough", instruction: "Fix 8 curved spoon paddles to the lower wheel inside a splash-guarded trough." },
      { stepNumber: 3, title: "Wire Diode Combiner & Lamp", instruction: "Combine both rectified outputs through a capacitor to drive the streetlamp LED." }
    ],
    vivaQuestions: [
      { question: "Why does wind power scale with v\xB3?", answer: "Kinetic energy scales as v\xB2 and air mass flow rate scales as v, giving v\xB3.", conceptTag: "Aerodynamics" },
      { question: "Why combine wind and hydro?", answer: "Complementary availability reduces battery size and stabilizes output.", conceptTag: "Renewable Energy" }
    ]
  },
  // 13. Pendulum Earthquake Seismograph & Alarm
  {
    slug: "smart-earthquake-seismograph",
    id: "wm-seismograph",
    title: "Earthquake Seismograph & Alarm",
    subtitle: "Inertial Pendulum & Piezo Tremor Detector",
    thumbnail: "/thumbs/working/smart-earthquake-seismograph.jpg",
    topic: "Mechanics",
    classLevel: "Class 9",
    classBand: "Class 9\u201311",
    estimatedCostInr: 550,
    costRangeLabel: "\u20B9550",
    costTier: "500-1000",
    buildTimeMinutes: 120,
    buildTimeLabel: "2 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Classic inertial-mass pendulum seismometer paired with a rotating paper drum and piezo buzzer alarm that triggers above Richter 4.5.",
    spec: {
      id: "wm-seismograph",
      title: "Earthquake Seismograph & Alarm",
      subtitle: "Inertial Pendulum & Piezo Tremor Detector",
      category: "Mechanics",
      archetype: "wm_seismograph",
      explanation: "A heavy brass bob remains nearly stationary by inertia while the base frame shakes beneath it, tracing seismic waves onto a rotating chart drum.",
      funFact: "Modern smartphone accelerometers use microscopic MEMS silicon masses on springs working on this exact same inertial principle.",
      equations: [
        { label: "Inertial Pendulum", formula: "x\u0308 + 2\u03B6\u03C9\u2080x\u0307 + \u03C9\u2080\xB2x = \u2212\xFC_g", description: "Relative stylus deflection tracks ground acceleration \xFC_g." },
        { label: "Peak Ground Accel", formula: "a_max = A \xB7 (2\u03C0f)\xB2", description: "Harmonic tremor acceleration scales with frequency squared." }
      ],
      controls: [
        { key: "quakeMagnitude", label: "Quake Magnitude", unit: "Mw", min: 1.5, max: 8.5, step: 0.1, defaultValue: 4.8 },
        { key: "waveFreq", label: "Seismic Frequency", unit: "Hz", min: 1, max: 8, step: 0.2, defaultValue: 3.5 },
        { key: "damping", label: "Pendulum Damping", unit: "", min: 0.05, max: 0.8, step: 0.05, defaultValue: 0.25 }
      ],
      hotspots: [
        {
          id: "brass-bob",
          number: 1,
          label: "Inertial Brass Mass",
          role: "Stationary Reference",
          description: "High mass resists sudden horizontal acceleration (Newton\u2019s 1st Law).",
          position: [-0.35, 0.85, 0],
          cameraPos: [-2.4, 2, 2.8],
          lookAt: [-0.35, 0.7, 0],
          layerTag: "internal"
        },
        {
          id: "paper-drum",
          number: 2,
          label: "Rotating Chart Drum",
          role: "Time-Series Recorder",
          description: "Geared motor spreads tremor oscillations into a readable seismogram.",
          position: [0.95, 1.05, 0],
          cameraPos: [2.8, 2, 2.8],
          lookAt: [0.95, 0.65, 0],
          layerTag: "outer"
        },
        {
          id: "alarm-beacon",
          number: 3,
          label: "Early-Warning Beacon",
          role: "Piezo Threshold Alarm",
          description: "Triggers automatically when ground acceleration crosses 4.5 Mw.",
          position: [-1.35, 2.08, 0],
          cameraPos: [-2.8, 2.8, 2.8],
          lookAt: [-1.2, 1.8, 0],
          layerTag: "field"
        }
      ],
      cameraDistance: 7.2,
      cameraHeight: 2.9,
      theme: DARK_THEME("#EF4444", "#F59E0B"),
      initialParams: { quakeMagnitude: 4.8, waveFreq: 3.5, damping: 0.25 }
    },
    howItWorks: {
      overview: "Inertia keeps the heavy bob still while the shaking frame moves the paper drum beneath the stylus.",
      physicsSteps: [
        { title: "Ground Tremor Input", detail: "Simulated S-wave oscillates the rigid A-frame.", linkedControlKey: "quakeMagnitude", linkedLayer: "outer" },
        { title: "Inertial Lag", detail: "Heavy brass bob lags behind, deflecting the marker across the drum.", linkedControlKey: "damping", linkedLayer: "internal" },
        { title: "Piezo Warning Strobe", detail: "Base vibration sensor flashes alarm above 4.5 Mw.", linkedLayer: "field" }
      ],
      safetyNote: "Use a low-voltage 9V buzzer and secure the heavy pendulum bob firmly to its suspension wire."
    },
    partsList: [
      { name: "Metal A-Frame + Brass Bob", spec: "300 g pendulum mass", quantity: "1 set", estimatedInr: 180 },
      { name: "10 RPM Geared Motor + Drum", spec: "Chart paper cylinder", quantity: "1 set", estimatedInr: 170 },
      { name: "Piezo Disc + Red LED + Buzzer", spec: "9V alarm circuit", quantity: "1 set", estimatedInr: 120 },
      { name: "Felt-Tip Marker + MDF Base", spec: "Hinged stylus arm", quantity: "1 set", estimatedInr: 80 }
    ],
    troubleshooting: [
      { symptom: "Pen skips on paper", cause: "Too much friction or gap", fix: "Hinge a lightweight felt-tip marker with a soft spring." },
      { symptom: "False alarms from footsteps", cause: "Over-sensitive piezo", fix: "Mount the plinth on soft foam/rubber feet." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Assemble A-Frame & Pendulum", instruction: "Suspend the heavy bob from the top crossbar so it swings freely." },
      { stepNumber: 2, title: "Mount Geared Paper Drum", instruction: "Wrap graph paper around a cylinder coupled to the 10 RPM motor." },
      { stepNumber: 3, title: "Wire Piezo Tremor Alarm", instruction: "Connect the piezo disc to a buzzer and red LED alarm circuit." }
    ],
    vivaQuestions: [
      { question: "Why must the pendulum mass be heavy?", answer: "Greater inertia keeps the bob stationary relative to the moving Earth during rapid vibrations.", conceptTag: "Inertia" },
      { question: "What is the difference between P-waves and S-waves?", answer: "P-waves are fast longitudinal compression waves; S-waves are slower transverse shear waves.", conceptTag: "Seismology" }
    ]
  },
  // 14. Copper-Coil Homopolar / Magnetic Train
  {
    slug: "electromagnetic-coil-train",
    id: "wm-coil-train",
    title: "Electromagnetic Coil Train",
    subtitle: "Bare Copper Helix & Neodymium Propulsion",
    thumbnail: "/thumbs/working/electromagnetic-coil-train.jpg",
    topic: "Mechanics",
    classLevel: "Class 10",
    classBand: "Class 10\u201312",
    estimatedCostInr: 490,
    costRangeLabel: "\u20B9490",
    costTier: "under-500",
    buildTimeMinutes: 90,
    buildTimeLabel: "1.5 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Self-propelled AAA battery + twin neodymium magnet shuttle that zips endlessly through a bare uninsulated copper wire tunnel.",
    spec: {
      id: "wm-coil-train",
      title: "Electromagnetic Coil Train",
      subtitle: "Bare Copper Helix & Neodymium Propulsion",
      category: "Engineering",
      archetype: "wm_coil_train",
      explanation: "Conductive neodymium magnets short the battery terminals across only the copper turns beneath the train, creating a local solenoid that pushes and pulls it forward.",
      funFact: "This tabletop experiment demonstrates both Ampere\u2019s Law and magnetic dipole gradient thrust with zero moving gears or external wires.",
      equations: [
        { label: "Solenoid Field", formula: "B = \u03BC\u2080 \xB7 n \xB7 I", description: "Magnetic flux density inside the energized copper turns." },
        { label: "Dipole Thrust", formula: "F_x = \u03BC \xB7 (\u2202B / \u2202x)", description: "Net axial force on opposing end-cap magnets." }
      ],
      controls: [
        { key: "batteryVoltage", label: "Cell Voltage", unit: "V", min: 0.5, max: 3, step: 0.1, defaultValue: 1.5 },
        { key: "magnetStrength", label: "Magnet Flux (B)", unit: "T", min: 0.5, max: 2, step: 0.1, defaultValue: 1.2 }
      ],
      hotspots: [
        {
          id: "copper-helix",
          number: 1,
          label: "Bare Copper Tunnel",
          role: "Self-Switching Solenoid",
          description: "Uninsulated 18 AWG copper wire lets magnets complete the circuit locally.",
          position: [1.5, 1.1, 0],
          cameraPos: [3.2, 2, 2.8],
          lookAt: [1, 0.72, 0],
          layerTag: "outer"
        },
        {
          id: "magnet-shuttle",
          number: 2,
          label: "AAA + N52 Magnet Shuttle",
          role: "Self-Propelled Dipole",
          description: "Opposing end magnets experience net forward thrust from the energized turns.",
          position: [0, 1.05, 0],
          cameraPos: [2.4, 2, 2.8],
          lookAt: [0, 0.72, 0],
          layerTag: "internal"
        }
      ],
      cameraDistance: 6.8,
      cameraHeight: 2.5,
      theme: DARK_THEME("#F59E0B", "#22D3EE"),
      initialParams: { batteryVoltage: 1.5, magnetStrength: 1.2 }
    },
    howItWorks: {
      overview: "The moving battery-magnet shuttle energizes only the copper turns it touches, creating a traveling solenoid.",
      physicsSteps: [
        { title: "Sliding Contact Circuit", detail: "Nickel-plated N52 magnets conduct current from AAA terminals into bare copper.", linkedControlKey: "batteryVoltage", linkedLayer: "internal" },
        { title: "Local Solenoid Field", detail: "Current through the segment creates an axial B-field.", linkedLayer: "field" },
        { title: "Push-Pull Dipole Force", detail: "Opposing end magnets receive net forward thrust.", linkedControlKey: "magnetStrength", linkedLayer: "outer" }
      ],
      safetyNote: "Do not leave the battery stationary inside a pinched coil\u2014the short-circuit current warms the AAA cell."
    },
    partsList: [
      { name: "Bare Copper Wire (18 AWG)", spec: "Uninsulated 15 m", quantity: "1 coil", estimatedInr: 220 },
      { name: "N52 Neodymium Discs (12 mm)", spec: "Nickel-plated", quantity: "4 pcs", estimatedInr: 180 },
      { name: "Fresh AAA Battery + Cradles", spec: "1.5V alkaline", quantity: "1 set", estimatedInr: 90 }
    ],
    troubleshooting: [
      { symptom: "Train vibrates without moving", cause: "Magnets oriented same way", fix: "Flip one end\u2019s magnet stack so like poles face each other (N-S + cell + S-N)." },
      { symptom: "Train stalls mid-coil", cause: "Oxide film or kinked turn", fix: "Polish copper lightly and keep coil diameter uniform." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Wind Uniform Copper Helix", instruction: "Wrap bare 18 AWG copper wire around a 16 mm dowel rod, then stretch slightly." },
      { stepNumber: 2, title: "Build Magnet Shuttle", instruction: "Snap 2 neodymium magnets onto each end of an AAA cell with opposing poles." },
      { stepNumber: 3, title: "Launch Inside Tunnel", instruction: "Slide the shuttle into the coil; flip the shuttle to reverse." }
    ],
    vivaQuestions: [
      { question: "Why must the copper wire be bare?", answer: "The conductive magnets act as sliding electrical contacts completing the local solenoid circuit.", conceptTag: "Circuits" },
      { question: "Why does the shuttle move one way?", answer: "The magnetic field gradient across opposing dipole ends creates net axial thrust.", conceptTag: "Electromagnetism" }
    ]
  },
  // 15. DC Electroplating & Metal Purification Cell
  {
    slug: "electroplating-copper-cell",
    id: "wm-electroplating",
    title: "DC Copper Electroplating Cell",
    subtitle: "Faraday\u2019s Laws of Electrolysis Rig",
    thumbnail: "/thumbs/working/electroplating-copper-cell.jpg",
    topic: "Chemistry",
    classLevel: "Class 10",
    classBand: "Class 9\u201312",
    estimatedCostInr: 520,
    costRangeLabel: "\u20B9520",
    costTier: "500-1000",
    buildTimeMinutes: 90,
    buildTimeLabel: "1.5 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Plates a bright metallic copper layer onto a steel key or spoon inside blue CuSO\u2084 electrolyte while demonstrating Faraday\u2019s First Law of Electrolysis.",
    spec: {
      id: "wm-electroplating",
      title: "DC Copper Electroplating Cell",
      subtitle: "Faraday\u2019s Laws of Electrolysis Rig",
      category: "Biology & Chemistry",
      archetype: "wm_electroplating",
      explanation: "DC current oxidizes the copper anode into Cu\xB2\u207A ions that migrate through copper(II) sulfate solution and reduce onto the steel cathode.",
      funFact: "The same electrolytic refining process produces 99.99% pure copper for every EV motor winding and house wire.",
      equations: [
        { label: "Faraday\u2019s 1st Law", formula: "m = Z \xB7 I \xB7 t", description: "Mass of copper plated is directly proportional to charge I\xB7t." },
        { label: "Cathode Reduction", formula: "Cu\xB2\u207A + 2e\u207B \u2192 Cu(s)", description: "Copper ions gain electrons at the negative steel cathode." }
      ],
      controls: [
        { key: "dcCurrent", label: "DC Current", unit: "A", min: 0.5, max: 5, step: 0.1, defaultValue: 2.2 },
        { key: "platingTime", label: "Plating Duration", unit: "min", min: 2, max: 30, step: 1, defaultValue: 12 }
      ],
      hotspots: [
        {
          id: "copper-anode",
          number: 1,
          label: "Copper Anode (+)",
          role: "Oxidation Source",
          description: "Copper atoms oxidize into Cu\xB2\u207A ions, replenishing the blue electrolyte.",
          position: [0.42, 1.4, 0],
          cameraPos: [2.2, 2, 2.8],
          lookAt: [0.42, 1.05, 0],
          layerTag: "internal"
        },
        {
          id: "steel-cathode",
          number: 2,
          label: "Steel Cathode (\u2212)",
          role: "Plated Target Object",
          description: "Receives electrons from DC supply, reducing Cu\xB2\u207A into solid copper coat.",
          position: [1.28, 1.4, 0],
          cameraPos: [3, 2, 2.8],
          lookAt: [1.28, 1.05, 0],
          layerTag: "internal"
        },
        {
          id: "cuso4-bath",
          number: 3,
          label: "CuSO\u2084 Electrolyte Bath",
          role: "Ionic Conductor",
          description: "Aqueous copper(II) sulfate conducts ionic current between electrodes.",
          position: [0.85, 0.75, 0.7],
          cameraPos: [2.6, 1.7, 3],
          lookAt: [0.85, 0.85, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 6.8,
      cameraHeight: 2.7,
      theme: DARK_THEME("#0284C7", "#F59E0B"),
      initialParams: { dcCurrent: 2.2, platingTime: 12 }
    },
    howItWorks: {
      overview: "DC voltage drives Cu\xB2\u207A cations from the copper anode through CuSO\u2084 solution onto the steel cathode.",
      physicsSteps: [
        { title: "Anodic Dissolution", detail: "Pure copper strip oxidizes into aqueous Cu\xB2\u207A ions.", linkedLayer: "internal" },
        { title: "Ionic Migration", detail: "Electric field drifts Cu\xB2\u207A ions across the beaker.", linkedControlKey: "dcCurrent", linkedLayer: "field" },
        { title: "Cathodic Reduction", detail: "Steel key reduces Cu\xB2\u207A into a bright metallic copper film.", linkedControlKey: "platingTime", linkedLayer: "internal" }
      ],
      safetyNote: "Wear gloves when handling CuSO\u2084 solution and wash hands thoroughly after the demonstration."
    },
    partsList: [
      { name: "Copper(II) Sulfate Crystals", spec: "CuSO\u2084\xB75H\u2082O, 100 g", quantity: "1 jar", estimatedInr: 160 },
      { name: "Copper Strip + Steel Key", spec: "Cleaned electrodes", quantity: "1 pair", estimatedInr: 110 },
      { name: "250 mL Beaker + Alligator Leads", spec: "Borosilicate glass", quantity: "1 set", estimatedInr: 140 },
      { name: "6V DC Supply / Battery Pack", spec: "4\xD7 AA or bench PSU", quantity: "1 pc", estimatedInr: 110 }
    ],
    troubleshooting: [
      { symptom: "Dark powdery copper rubs off", cause: "Current density too high", fix: "Lower voltage to 3V\u20136V and polish steel key before plating." },
      { symptom: "No copper deposits", cause: "Reversed polarity", fix: "Connect the target steel key to the negative (\u2212) cathode." }
    ],
    buildSteps: [
      { stepNumber: 1, title: "Prepare CuSO\u2084 Electrolyte", instruction: "Dissolve 25 g copper sulfate in 200 mL warm distilled water." },
      { stepNumber: 2, title: "Clean & Suspend Electrodes", instruction: "Scrub the steel key with sandpaper and hang both electrodes apart." },
      { stepNumber: 3, title: "Apply DC Current", instruction: "Connect 6V DC and observe reddish-copper plating within 3\u20135 minutes." }
    ],
    vivaQuestions: [
      { question: "Why is the object to be plated always made the cathode?", answer: "Positive Cu\xB2\u207A cations migrate toward the negative cathode where reduction deposits solid metal.", conceptTag: "Electrochemistry" },
      { question: "What is the electrochemical equivalent Z of copper?", answer: "Approximately 0.329 mg per Coulomb of charge passed (m = Z\xB7I\xB7t).", conceptTag: "Faraday\u2019s Law" }
    ]
  }
];

// src/data/workingModels.ts
var WORKING_MODELS = [
  {
    slug: "footstep-piezo-generator",
    id: "wm-footstep-piezo",
    thumbnail: "/thumbs/working/footstep-piezo-generator.jpg",
    title: "Footstep Piezo/Dynamo Generator",
    subtitle: "Harvesting Mechanical Footstep Energy into Regulated DC Power",
    topic: "Energy",
    classLevel: "Class 8",
    classBand: "Class 8\u201310",
    estimatedCostInr: 650,
    costRangeLabel: "\u20B9650",
    costTier: "500-1000",
    buildTimeMinutes: 90,
    buildTimeLabel: "1.5 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Step on a spring-suspended tile to compress a 6-disc piezoelectric array and spin a micro-dynamo, rectifying AC pulses into stored capacitor energy that powers streetlamp LEDs.",
    spec: {
      id: "wm-footstep-piezo",
      title: "Footstep Piezo/Dynamo Generator",
      subtitle: "Piezoelectric Compression & Bridge Rectification Rig",
      category: "Optics & Energy",
      archetype: "wm_footstep_piezo",
      explanation: "When a pedestrian steps on the spring-loaded floor tile, mechanical work compresses lead zirconate titanate (PZT) discs and spins a micro-dynamo flywheel. Each compression deforms the crystal lattice, generating an alternating voltage spike that a 4-diode bridge rectifier converts to DC and stores in a smoothing capacitor.",
      funFact: "A single brisk footstep can deliver 400\u2013700 N of peak force, enough to flash high-efficiency LEDs or charge low-power pedestrian counters at railway stations.",
      equations: [
        {
          label: "Piezoelectric Charge",
          formula: "Q = d\u2083\u2083 \xB7 F",
          description: "Induced electric charge scales linearly with applied normal force F and crystal coefficient d\u2083\u2083."
        },
        {
          label: "Capacitor Energy",
          formula: "E = \xBD \xB7 C \xB7 V\xB2",
          description: "Rectified voltage pulses accumulate as electrostatic energy inside the 1000 \xB5F storage capacitor."
        },
        {
          label: "Output Power",
          formula: "P = V\xB2 / R_load",
          description: "Instantaneous power delivered to the LED tower rises quadratically with rectified voltage."
        }
      ],
      controls: [
        {
          key: "stepCadence",
          label: "Footstep Cadence",
          unit: "steps/min",
          min: 20,
          max: 140,
          step: 5,
          defaultValue: 60
        },
        {
          key: "stepForce",
          label: "Footstep Load",
          unit: "N",
          min: 150,
          max: 800,
          step: 25,
          defaultValue: 450
        },
        {
          key: "piezoCount",
          label: "Active Piezo Discs",
          unit: "discs",
          min: 2,
          max: 8,
          step: 1,
          defaultValue: 6
        },
        {
          key: "loadBrightness",
          label: "LED Array Load",
          unit: "\xD7",
          min: 0.2,
          max: 1.5,
          step: 0.1,
          defaultValue: 1
        }
      ],
      hotspots: [
        {
          id: "step-plate",
          number: 1,
          label: "Spring-Loaded Tile",
          role: "Mechanical Force Collector",
          description: "Transfers downward footstep force into uniform crystal compression while return springs reset the stroke.",
          position: [-0.65, 1.62, 0.2],
          cameraPos: [2.6, 3.6, 4.4],
          lookAt: [-0.65, 1.35, 0],
          layerTag: "outer"
        },
        {
          id: "piezo-array",
          number: 2,
          label: "Piezo Disc Array",
          role: "Crystal Stress Transducer",
          description: "Parallel-wired brass-ceramic PZT discs convert mechanical strain into high-impedance AC voltage spikes.",
          position: [-0.65, 0.52, 0],
          cameraPos: [2.2, 2.4, 3.6],
          lookAt: [-0.65, 0.5, 0],
          layerTag: "internal"
        },
        {
          id: "rectifier-cap",
          number: 3,
          label: "Bridge Rectifier & Capacitor",
          role: "AC-to-DC Conditioning",
          description: "Four 1N4007 diodes steer both positive and negative piezo pulses into the 1000 \xB5F storage capacitor.",
          position: [1.55, 0.65, 0.5],
          cameraPos: [4.2, 2.3, 3.3],
          lookAt: [1.55, 0.55, 0.25],
          layerTag: "internal"
        },
        {
          id: "led-tower",
          number: 4,
          label: "Output LED Tower",
          role: "Visual Energy Readout",
          description: "High-efficiency LED array converts stored capacitor energy into steady illumination on every step.",
          position: [1.85, 1.92, -0.45],
          cameraPos: [4.3, 3, 3.1],
          lookAt: [1.85, 1.75, -0.55],
          layerTag: "outer"
        }
      ],
      cameraDistance: 8.6,
      cameraHeight: 3.8,
      theme: {
        accentHex: "#F59E0B",
        secondaryHex: "#22D3EE",
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: false
      },
      initialParams: {
        stepCadence: 60,
        stepForce: 450,
        piezoCount: 6,
        loadBrightness: 1
      }
    },
    howItWorks: {
      overview: "Each footstep depresses the spring-mounted top plate onto a padded striker over brass-backed piezo discs. Because flexing the disc creates a positive pulse on compression and a negative pulse on release, a full-wave bridge rectifier captures both halves of the cycle into a capacitor.",
      physicsSteps: [
        {
          title: "1. Mechanical Compression & Strain",
          detail: "Increasing Footstep Load pushes the striker deeper against the four corner helical springs, concentrating stress onto the ceramic crystal discs.",
          linkedControlKey: "stepForce",
          linkedLayer: "outer"
        },
        {
          title: "2. Parallel Piezo Array Current Addition",
          detail: "Piezo discs behave like tiny voltage sources with very low current. Wiring more Active Piezo Discs in parallel multiplies available charge per step.",
          linkedControlKey: "piezoCount",
          linkedLayer: "internal"
        },
        {
          title: "3. Rectification & Capacitor Smoothing",
          detail: "Charge pulses flow through the diode bridge into the capacitor, feeding the LED Array Load cleanly instead of flickering only for a millisecond.",
          linkedControlKey: "loadBrightness",
          linkedLayer: "field"
        }
      ],
      safetyNote: "Interactive educational and visual aid only \u2014 not certified engineering validation. Use stiff EVA foam pads over piezo discs so direct heel strikes do not crack the brittle ceramic layer."
    },
    partsList: [
      {
        name: "Piezoelectric Disc Transducers (35 mm)",
        spec: "Brass + PZT ceramic buzzers without housing",
        quantity: "6 pcs",
        estimatedInr: 150,
        note: "Connect in parallel with matching polarity"
      },
      {
        name: "1N4007 Diodes + 1000 \xB5F 25V Capacitor",
        spec: "Full-wave bridge rectifier & smoothing bank",
        quantity: "4 diodes + 1 cap",
        estimatedInr: 60
      },
      {
        name: "Compression Springs + EVA Top Tile",
        spec: "4 corner helical springs + 20\xD720 cm rigid tile",
        quantity: "4 springs + 1 tile",
        estimatedInr: 120
      },
      {
        name: "5 mm High-Brightness LEDs + 330 \u03A9 + Mini Voltmeter",
        spec: "3\u201330V DC LED panel meter & 4 LEDs",
        quantity: "1 set",
        estimatedInr: 160
      },
      {
        name: "MDF Baseboard, Jumper Wires & Hot Glue",
        spec: "30\xD720 cm wooden plinth & hookup wire",
        quantity: "1 kit",
        estimatedInr: 160
      }
    ],
    troubleshooting: [
      {
        symptom: "LEDs barely blink even when pressing hard",
        cause: "Piezo discs connected in reverse polarity canceling out each other, or no EVA cushion concentrating flex.",
        fix: "Verify all red (center ceramic) leads tie to one busbar and all black (brass rim) leads tie to the other; glue a 4 mm rubber dot at each disc center."
      },
      {
        symptom: "Capacitor voltage never climbs above 0.5 V",
        cause: "One diode in the 1N4007 bridge is reversed, shorting the output.",
        fix: "Confirm the silver cathode bands on two diodes point to capacitor (+) and the other two anodes point to capacitor (\u2212)."
      },
      {
        symptom: "Ceramic layer cracked during testing",
        cause: "Missing corner stoppers allowed tile to slam flat onto the piezo discs.",
        fix: "Add 6 mm wood/foam mechanical stop blocks beside the springs to limit maximum stroke."
      }
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: "Prepare the MDF Base & Corner Springs",
        instruction: "Glue four compression springs at the corners of a 20\xD720 cm square on the wooden baseplate and add 6 mm stopper blocks.",
        tip: "Leave the center clear so the piezo array sits slightly proud of the board."
      },
      {
        stepNumber: 2,
        title: "Mount & Wire the 6 Piezo Discs",
        instruction: "Support each piezo disc by its outer brass rim using foam rings so the center can flex, then solder all center leads together and all brass rims together."
      },
      {
        stepNumber: 3,
        title: "Assemble the 1N4007 Bridge Rectifier",
        instruction: "Connect four 1N4007 diodes in a diamond bridge on a mini breadboard or perfboard, wiring the AC input pair to the piezo busbars."
      },
      {
        stepNumber: 4,
        title: "Add Smoothing Capacitor & LED Load",
        instruction: "Connect the 1000 \xB5F capacitor across the DC (+) and (\u2212) rails, then wire the LED array and mini voltmeter through a slide switch."
      },
      {
        stepNumber: 5,
        title: "Attach Top Step Tile & Calibrate",
        instruction: "Fix EVA striker dots under the top tile aligned with each disc, press the tile rhythmically at 60 steps/min, and verify capacitor buildup."
      }
    ],
    vivaQuestions: [
      {
        question: "What is the direct piezoelectric effect?",
        answer: "It is the generation of an electric potential across certain non-centrosymmetric crystals (like quartz or PZT ceramics) when subjected to mechanical stress.",
        conceptTag: "Transduction"
      },
      {
        question: "Why do we need a bridge rectifier if a piezo disc produces DC?",
        answer: "A piezo disc generates an alternating pulse: positive polarity when compressed and negative polarity when springing back. A bridge rectifier flips the negative pulse so both add charge to the capacitor.",
        conceptTag: "Rectification"
      },
      {
        question: "Why wire the piezo discs in parallel instead of series?",
        answer: "Single piezo discs already produce high voltage peaks (10\u201330 V) but tiny microampere currents. Parallel wiring sums the currents to charge the capacitor faster.",
        conceptTag: "Circuit Design"
      },
      {
        question: "What role does the 1000 \xB5F capacitor play in this generator?",
        answer: "It acts as an energy reservoir, smoothing spiky millisecond pulses into steady DC current that keeps the LEDs lit between footsteps.",
        conceptTag: "Energy Storage"
      }
    ]
  },
  {
    slug: "co2-to-hydrogen-converter",
    id: "wm-co2-hydrogen",
    thumbnail: "/thumbs/working/co2-hydrogen-converter.jpg",
    title: "CO\u2082 to Hydrogen Converter Rig",
    subtitle: "Electrolysis\u2013Catalyst Demonstration with Gas Capture Burettes",
    topic: "Chemistry",
    classLevel: "Class 11",
    classBand: "Class 10\u201312",
    estimatedCostInr: 1450,
    costRangeLabel: "\u20B91,450",
    costTier: "1000-2000",
    buildTimeMinutes: 150,
    buildTimeLabel: "2.5 hrs",
    buildTimeTier: "half-day",
    difficulty: "Intermediate",
    summary: "Channel laboratory-generated CO\u2082 through a bicarbonate electrolyte chamber with a nickel-mesh catalyst and DC electrodes to observe hydrogen evolution and gas capture ratios.",
    spec: {
      id: "wm-co2-hydrogen",
      title: "CO\u2082 to Hydrogen Converter Rig",
      subtitle: "Electrolysis & Nickel-Catalyst Gas Evolution Apparatus",
      category: "Biology & Chemistry",
      archetype: "wm_co2_hydrogen",
      explanation: "A bicarbonate\u2013citric acid flask feeds dissolved CO\u2082 into an aqueous electrolyte tank. Applying DC voltage above the decomposition overpotential splits water at the cathode into rising H\u2082 bubbles while the perforated nickel catalyst mesh demonstrates surface-mediated reduction pathways.",
      funFact: "By Faraday\u2019s First Law of Electrolysis, the volume of hydrogen gas collected at the cathode is always double the oxygen volume at the anode during pure water splitting.",
      equations: [
        {
          label: "Cathode Hydrogen Evolution",
          formula: "2H\u2082O + 2e\u207B \u2192 H\u2082(g) + 2OH\u207B",
          description: "Reduction at the negative stainless-steel electrode releases H\u2082 gas bubbles."
        },
        {
          label: "Faraday\u2019s First Law",
          formula: "m = (M \xB7 I \xB7 t) / (n \xB7 F)",
          description: "Mass of evolved hydrogen scales directly with current I and electrolysis time t."
        },
        {
          label: "CO\u2082 Bicarbonate Buffer",
          formula: "CO\u2082 + H\u2082O \u21CC H\u2082CO\u2083 \u21CC H\u207A + HCO\u2083\u207B",
          description: "Dissolved CO\u2082 increases ionic species available near the nickel catalyst surface."
        }
      ],
      controls: [
        {
          key: "cellVoltage",
          label: "DC Cell Voltage",
          unit: "V",
          min: 2,
          max: 12,
          step: 0.5,
          defaultValue: 6
        },
        {
          key: "co2FeedRate",
          label: "CO\u2082 Bubble Feed",
          unit: "mL/min",
          min: 10,
          max: 100,
          step: 5,
          defaultValue: 45
        },
        {
          key: "catalystActivity",
          label: "Catalyst Surface",
          unit: "\xD7",
          min: 0.4,
          max: 2,
          step: 0.1,
          defaultValue: 1.2
        },
        {
          key: "electrolyteConc",
          label: "Electrolyte Strength",
          unit: "M",
          min: 0.2,
          max: 2,
          step: 0.1,
          defaultValue: 1
        }
      ],
      hotspots: [
        {
          id: "co2-generator",
          number: 1,
          label: "CO\u2082 Source Flask",
          role: "Acid\u2013Bicarbonate Feed",
          description: "Controlled reaction between baking soda and citric acid produces a steady stream of CO\u2082 gas.",
          position: [-2.1, 1.25, 0],
          cameraPos: [-4.4, 2.9, 4.2],
          lookAt: [-2, 1.2, 0],
          layerTag: "outer"
        },
        {
          id: "electrolysis-cell",
          number: 2,
          label: "Electrolysis Tank & Electrodes",
          role: "Cathode / Anode Split",
          description: "Submerged stainless cathode and graphite anode drive ion migration across the aqueous cell.",
          position: [0, 1.25, 0],
          cameraPos: [2.2, 2.6, 4.5],
          lookAt: [0, 1.25, 0],
          layerTag: "internal"
        },
        {
          id: "catalyst-mesh",
          number: 3,
          label: "Nickel-Mesh Catalyst",
          role: "Reduction Surface",
          description: "High-surface-area perforated nickel mesh lowers activation overpotential along the cathode zone.",
          position: [0, 0.92, 0],
          cameraPos: [1.8, 1.9, 3.4],
          lookAt: [0, 0.92, 0],
          layerTag: "internal"
        },
        {
          id: "h2-collector",
          number: 4,
          label: "H\u2082 & O\u2082 Collection Burettes",
          role: "2:1 Gas Volume Ratio",
          description: "Inverted graduated tubes trap rising gas bubbles so students can compare H\u2082 yield visually.",
          position: [-0.42, 2.95, 0],
          cameraPos: [2.8, 3.8, 4.3],
          lookAt: [0, 2.75, 0],
          layerTag: "outer"
        }
      ],
      cameraDistance: 9.4,
      cameraHeight: 4,
      theme: {
        accentHex: "#22D3EE",
        secondaryHex: "#10B981",
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: false
      },
      initialParams: {
        cellVoltage: 6,
        co2FeedRate: 45,
        catalystActivity: 1.2,
        electrolyteConc: 1
      }
    },
    howItWorks: {
      overview: "Gas from the left-hand CO\u2082 generator bubbles into a sodium-bicarbonate electrolyte tank powered by a variable 12 V DC supply. Above the 1.48 V thermodynamic threshold, electrons flow through the cathode to liberate H\u2082 gas trapped in the left graduated burette.",
      physicsSteps: [
        {
          title: "1. Overpotential & Faraday Current",
          detail: "Raising DC Cell Voltage above 1.48 V drives exponential current flow through the aqueous solution, accelerating hydrogen evolution.",
          linkedControlKey: "cellVoltage",
          linkedLayer: "field"
        },
        {
          title: "2. CO\u2082 Feed & Bicarbonate Equilibria",
          detail: "Increasing CO\u2082 Bubble Feed enriches dissolved carbonate/bicarbonate ions near the cathode without needing high-pressure cylinders.",
          linkedControlKey: "co2FeedRate",
          linkedLayer: "outer"
        },
        {
          title: "3. Catalytic Surface Area & Conductivity",
          detail: "Higher Catalyst Surface and Electrolyte Strength reduce ohmic resistance inside the cell, boosting mL/min hydrogen yield.",
          linkedControlKey: "catalystActivity",
          linkedLayer: "internal"
        }
      ],
      safetyNote: "Interactive educational and visual aid only \u2014 not certified engineering validation. Collect only small mL-scale hydrogen volumes in open, well-ventilated labs away from open flames or sparks; never use table salt (NaCl) as electrolyte as it evolves toxic chlorine gas."
    },
    partsList: [
      {
        name: "Acrylic Reaction Tank & Dual Gas Burettes",
        spec: "1.5 L clear tank + two 50 mL inverted collector tubes",
        quantity: "1 tank + 2 tubes",
        estimatedInr: 320
      },
      {
        name: "Stainless / Graphite Electrodes + Nickel Mesh",
        spec: "316L rod, carbon rod & perforated nickel catalyst strip",
        quantity: "1 set",
        estimatedInr: 260
      },
      {
        name: "12V DC Buck Converter Power Supply + Leads",
        spec: "Adjustable 2\u201312 V DC adapter + alligator clips",
        quantity: "1 unit",
        estimatedInr: 280
      },
      {
        name: "Silicone Tubing, Check Valve & Rubber Stoppers",
        spec: "6 mm aquarium tubing + non-return valve",
        quantity: "1 kit",
        estimatedInr: 240
      },
      {
        name: "Baking Soda & Citric Acid Reagents",
        spec: "Food-grade NaHCO\u2083 (electrolyte + CO\u2082 source)",
        quantity: "250 g pack",
        estimatedInr: 140
      },
      {
        name: "Acrylic Lab Base, Sealant & Mini Ammeter",
        spec: "Baseplate, silicone glue & panel current meter",
        quantity: "1 kit",
        estimatedInr: 210
      }
    ],
    troubleshooting: [
      {
        symptom: "No gas bubbles appear even at 9 V",
        cause: "Pure distilled water has near-zero conductivity or alligator clip corroded.",
        fix: "Dissolve 2 tablespoons of baking soda (NaHCO\u2083) per liter of water and sand the electrode tops clean."
      },
      {
        symptom: "Water turns brown/rusty after 2 minutes",
        cause: "Iron or mild-steel anode oxidizing rapidly into ferric hydroxide.",
        fix: "Use the carbon/graphite rod strictly as the positive (+) anode and stainless steel as the negative (\u2212) cathode."
      },
      {
        symptom: "Collected gas escapes from burette top",
        cause: "Unsealed stopper or leaky silicone joint on the CO\u2082 feed flask.",
        fix: "Apply aquarium-grade silicone sealant around tube pass-throughs and verify the check valve direction."
      }
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: "Mount Tank & Burette Clamps on Baseplate",
        instruction: "Secure the acrylic electrolysis chamber in the center of the baseplate and drill two holes in the lid directly above the electrode positions."
      },
      {
        stepNumber: 2,
        title: "Install Cathode, Anode & Nickel Catalyst",
        instruction: "Fix the stainless cathode and carbon anode 6 cm apart, wrapping the nickel catalyst mesh around the cathode zone without shorting to the anode."
      },
      {
        stepNumber: 3,
        title: "Assemble the CO\u2082 Generator Flask",
        instruction: "Connect a rubber-stoppered Erlenmeyer flask containing baking soda and citric acid solution via silicone tubing and a check valve into the main tank."
      },
      {
        stepNumber: 4,
        title: "Fill Electrolyte & Invert Collector Tubes",
        instruction: "Fill the tank and both inverted graduated tubes completely with 1 M NaHCO\u2083 solution so no trapped air skews the 2:1 gas ratio."
      },
      {
        stepNumber: 5,
        title: "Power On & Measure Gas Yield",
        instruction: "Set the DC supply to 6 V, observe rising H\u2082 and CO\u2082 streams, and time gas displacement in mL/min."
      }
    ],
    vivaQuestions: [
      {
        question: "Why must we use NaHCO\u2083 instead of NaCl as the electrolyte?",
        answer: "Sodium chloride (NaCl) causes chloride ions to oxidize at the anode, releasing hazardous chlorine (Cl\u2082) gas instead of oxygen.",
        conceptTag: "Electrochemistry"
      },
      {
        question: "Why is the volume of gas at the cathode roughly twice the anode gas?",
        answer: "Water splitting (2H\u2082O \u2192 2H\u2082 + O\u2082) produces 2 moles of hydrogen gas for every 1 mole of oxygen gas; by Avogadro\u2019s law, equal pressures yield a 2:1 volume ratio.",
        conceptTag: "Stoichiometry"
      },
      {
        question: "How does the nickel mesh catalyst help the reaction?",
        answer: "Catalysts provide an alternative pathway with lower activation energy (reduced overpotential) and high active surface area for proton/CO\u2082 adsorption.",
        conceptTag: "Catalysis"
      },
      {
        question: "How would you safely confirm that the cathode gas is hydrogen?",
        answer: 'In a supervised lab test, holding a glowing/burning splint to a tiny test-tube sample produces a characteristic mild "pop" sound as H\u2082 combusts with air.',
        conceptTag: "Gas Testing"
      }
    ]
  },
  {
    slug: "acid-base-neutralization-rig",
    id: "wm-acid-base-ph",
    thumbnail: "/thumbs/working/acid-base-neutralization-rig.jpg",
    title: "Acid\u2013Base Neutralization & pH Rig",
    subtitle: "Magnetic Stirrer Titration with Live Universal Indicator Color Shift",
    topic: "Chemistry",
    classLevel: "Class 9",
    classBand: "Class 8\u201310",
    estimatedCostInr: 480,
    costRangeLabel: "\u20B9480",
    costTier: "under-500",
    buildTimeMinutes: 75,
    buildTimeLabel: "1.25 hrs",
    buildTimeTier: "quick",
    difficulty: "Beginner",
    summary: "Titrate sodium bicarbonate solution drop-by-drop into citric acid with red-cabbage anthocyanin indicator, watching live color transitions from crimson acid to violet neutral and teal base.",
    spec: {
      id: "wm-acid-base-ph",
      title: "Acid\u2013Base Neutralization & pH Rig",
      subtitle: "Controlled Burette Drip & Indicator Equivalence Titration",
      category: "Biology & Chemistry",
      archetype: "wm_acid_base_ph",
      explanation: "As basic sodium bicarbonate drips from the syringe burette into the acidic flask, OH\u207B ions neutralize H\u207A ions to form water and salt. Near the equivalence point, pH climbs steeply across a sigmoidal curve, shifting the anthocyanin pigment molecule from red (pH 2) through violet (pH 7) to emerald-teal (pH 11).",
      funFact: "Red cabbage extract contains anthocyanin molecules that naturally act as a full-spectrum universal pH indicator from pH 2 to pH 12 without expensive lab dyes.",
      equations: [
        {
          label: "Neutralization Reaction",
          formula: "H\u207A(aq) + OH\u207B(aq) \u2192 H\u2082O(l)",
          description: "Proton transfer forms neutral water and releases a small enthalpy of neutralization."
        },
        {
          label: "Equivalence Balance",
          formula: "M\u2081 \xB7 V\u2081 = M\u2082 \xB7 V\u2082",
          description: "Moles of added base equal initial moles of acid at the sharp pH inflection point."
        },
        {
          label: "pH Definition",
          formula: "pH = \u2212log\u2081\u2080[H\u207A]",
          description: "Each 1-unit rise in pH represents a tenfold drop in hydrogen ion concentration."
        }
      ],
      controls: [
        {
          key: "baseVolumeMl",
          label: "Base Added (NaHCO\u2083)",
          unit: "mL",
          min: 0,
          max: 50,
          step: 1,
          defaultValue: 18
        },
        {
          key: "acidStrength",
          label: "Initial Acid Molarity",
          unit: "M",
          min: 0.1,
          max: 1,
          step: 0.05,
          defaultValue: 0.5
        },
        {
          key: "dripRate",
          label: "Burette Drip Speed",
          unit: "drops/s",
          min: 0.5,
          max: 5,
          step: 0.5,
          defaultValue: 2
        },
        {
          key: "stirSpeed",
          label: "Magnetic Stirrer RPM",
          unit: "RPM",
          min: 0,
          max: 400,
          step: 20,
          defaultValue: 180
        }
      ],
      hotspots: [
        {
          id: "burette-column",
          number: 1,
          label: "Syringe Burette & Stopcock",
          role: "Controlled Base Titrant",
          description: "Graduated syringe reservoir and pinch-clamp valve dispense base drop-by-drop into the flask.",
          position: [0, 3.25, 0],
          cameraPos: [3.2, 3.8, 4],
          lookAt: [0, 3, 0],
          layerTag: "outer"
        },
        {
          id: "reaction-flask",
          number: 2,
          label: "Indicator Reaction Flask",
          role: "Live pH Color Shift",
          description: "Conical flask holds acid + anthocyanin indicator whose color shifts dramatically across pH 7.",
          position: [0, 1.15, 0],
          cameraPos: [3, 2.1, 3.8],
          lookAt: [0, 1.1, 0],
          layerTag: "internal"
        },
        {
          id: "magnetic-stirrer",
          number: 3,
          label: "Stirrer Base & PTFE Bar",
          role: "Homogeneous Mixing",
          description: "Spinning PTFE stir bar rapidly disperses each incoming droplet so pH equilibrates evenly.",
          position: [0, 0.55, 0],
          cameraPos: [2.9, 1.4, 3.6],
          lookAt: [0, 0.65, 0],
          layerTag: "internal"
        },
        {
          id: "ph-swatch-rack",
          number: 4,
          label: "Reference pH Vial Rack",
          role: "pH 2 \u2013 7 \u2013 12 Scale",
          description: "Side-by-side acidic, neutral, and basic control vials calibrate visual color matching.",
          position: [1.45, 0.72, 0.25],
          cameraPos: [3.8, 2.1, 3.6],
          lookAt: [1.45, 0.65, 0.25],
          layerTag: "outer"
        }
      ],
      cameraDistance: 8.4,
      cameraHeight: 3.8,
      theme: {
        accentHex: "#A855F7",
        secondaryHex: "#EC4899",
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: false
      },
      initialParams: {
        baseVolumeMl: 18,
        acidStrength: 0.5,
        dripRate: 2,
        stirSpeed: 180
      }
    },
    howItWorks: {
      overview: "A DIY burette made from a 20 mL syringe and pinch valve feeds base solution into an acidic indicator flask resting on a magnetic stirrer. Adjusting Base Added traces the sigmoidal titration curve across the equivalence point.",
      physicsSteps: [
        {
          title: "1. Sigmoidal pH Inflection",
          detail: "Moving Base Added near 25 mL (for 0.5 M acid) causes pH to jump rapidly from red/pink through neutral violet into deep teal.",
          linkedControlKey: "baseVolumeMl",
          linkedLayer: "internal"
        },
        {
          title: "2. Acid Molarity Shifts Equivalence",
          detail: "Increasing Initial Acid Molarity shifts the neutralization volume V_eq proportionally rightward because more H\u207A ions must be neutralized.",
          linkedControlKey: "acidStrength",
          linkedLayer: "outer"
        },
        {
          title: "3. Mixing Rate & Local Endpoints",
          detail: "Higher Magnetic Stirrer RPM spins the PTFE bar faster so localized base pockets mix immediately instead of giving false color flashes.",
          linkedControlKey: "stirSpeed",
          linkedLayer: "field"
        }
      ],
      safetyNote: "Interactive educational and visual aid only \u2014 not certified engineering validation. Wear splash goggles even with household vinegar/citric acid and baking soda, as CO\u2082 effervescence can fizz over if base is dumped too quickly."
    },
    partsList: [
      {
        name: "Clear PET Titration Flask & Comparison Vials",
        spec: "250 mL conical flask + three 30 mL reference vials",
        quantity: "1 flask + 3 vials",
        estimatedInr: 120
      },
      {
        name: "20 mL Syringe Burette + Pinch Valve + Tube",
        spec: "Graduated Luer syringe + silicone drip line",
        quantity: "1 set",
        estimatedInr: 85
      },
      {
        name: "Red Cabbage Indicator Powder + Litmus Strips",
        spec: "Natural anthocyanin extract & pH 1\u201314 strips",
        quantity: "1 pack",
        estimatedInr: 65
      },
      {
        name: "Citric Acid + Sodium Bicarbonate",
        spec: "Safe household acid & base titration reagents",
        quantity: "200 g pack",
        estimatedInr: 60
      },
      {
        name: "PVC Retort Stand, Clamp & Stirrer Mockup Base",
        spec: "15\xD722 cm baseboard, vertical rod & clamp arm",
        quantity: "1 kit",
        estimatedInr: 150
      }
    ],
    troubleshooting: [
      {
        symptom: "Solution overshoots directly from red to blue-green",
        cause: "Drip rate too fast near the steep equivalence region.",
        fix: "Tighten the pinch clamp to 1 drop every 2 seconds as soon as transient purple swirls linger for more than 1 second."
      },
      {
        symptom: "Drip flow stops midway through titration",
        cause: "Airlock inside syringe tip or undissolved baking soda crystals clogging the nozzle.",
        fix: "Filter the NaHCO\u2083 titrant through coffee filter paper before loading and leave the top syringe plunger removed."
      },
      {
        symptom: "Indicator color looks brownish or faded",
        cause: "Indicator prepared days in advance oxidized at room temperature.",
        fix: "Prepare fresh red cabbage extract right before the exhibition or store refrigerated in a dark bottle."
      }
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: "Assemble the Retort Stand & Base",
        instruction: "Fix the vertical PVC/metal rod onto the baseboard and mount the horizontal clamp arm 25 cm above the stirrer platform."
      },
      {
        stepNumber: 2,
        title: "Build the Syringe Burette",
        instruction: "Remove the plunger from a 20 mL graduated syringe, attach a 10 cm silicone tube with a pinch clamp at the tip, and clamp it vertically."
      },
      {
        stepNumber: 3,
        title: "Prepare Indicator & Reference Vials",
        instruction: "Steep shredded red cabbage in warm water for 10 minutes, strain, and fill three reference vials (acidic red, neutral purple, basic teal)."
      },
      {
        stepNumber: 4,
        title: "Load Acid Flask & Base Titrant",
        instruction: "Pour 50 mL of 0.5 M citric acid + 10 mL indicator into the reaction flask, and fill the syringe burette to the 0 mL mark with NaHCO\u2083 solution."
      },
      {
        stepNumber: 5,
        title: "Run Controlled Drip Titration",
        instruction: "Open the pinch valve to ~2 drops/sec while swirling/stirring continuously and record the exact mL volume at the violet neutral point."
      }
    ],
    vivaQuestions: [
      {
        question: "Write the general word and chemical equation for acid\u2013base neutralization.",
        answer: "Acid + Base \u2192 Salt + Water. For example, HCl + NaOH \u2192 NaCl + H\u2082O, or citric acid reacting with sodium bicarbonate to yield sodium citrate, water, and CO\u2082.",
        conceptTag: "Neutralization"
      },
      {
        question: "What is the equivalence point in a titration?",
        answer: "The exact volume at which the moles of added base chemically equal the initial moles of acid present in the flask.",
        conceptTag: "Stoichiometry"
      },
      {
        question: "Why does red cabbage juice change color at different pH levels?",
        answer: "Its anthocyanin pigment undergoes reversible structural protonation/deprotonation changes that alter which wavelengths of visible light the molecule absorbs.",
        conceptTag: "Indicators"
      },
      {
        question: "Why does the reaction flask warm slightly during neutralization?",
        answer: "Neutralization of H\u207A and OH\u207B to form strong covalent O\u2013H bonds in water is an exothermic process (\u0394H \u2248 \u221257.3 kJ/mol for strong acids and bases).",
        conceptTag: "Thermochemistry"
      }
    ]
  },
  {
    slug: "motion-sensor-robot",
    id: "wm-motion-robot",
    thumbnail: "/thumbs/working/motion-sensor-robot.jpg",
    title: "Motion Sensor Robot",
    subtitle: "HC-SR501 PIR Fresnel Detection with Servo Tracking & Alert Arm",
    topic: "Robotics",
    classLevel: "Class 10",
    classBand: "Class 9\u201312",
    estimatedCostInr: 1650,
    costRangeLabel: "\u20B91,650",
    costTier: "1000-2000",
    buildTimeMinutes: 180,
    buildTimeLabel: "3 hrs",
    buildTimeTier: "half-day",
    difficulty: "Intermediate",
    summary: "Build a desktop sentinel robot with a faceted PIR Fresnel lens, Arduino Uno brain, SG90 pan-neck servo, and alert arm that scans the room and locks onto moving heat signatures.",
    spec: {
      id: "wm-motion-robot",
      title: "Motion Sensor Robot",
      subtitle: "Pyroelectric Infrared (PIR) Tracking & Servo Actuator Rig",
      category: "Engineering",
      archetype: "wm_motion_robot",
      explanation: "Inside the white faceted Fresnel dome sits a dual-element pyroelectric sensor sensitive to mid-infrared radiation (~10 \xB5m) emitted by warm bodies. When a moving person crosses adjacent Fresnel zones, differential voltage triggers a digital HIGH signal to the Arduino Uno, which stops scanning, locks the servo head toward the intruder, flashes the alert LED, and waves the signal arm.",
      funFact: "A PIR sensor does not emit any infrared beam\u2014it is completely passive and detects rapid changes in background thermal radiation focused by its faceted plastic dome.",
      equations: [
        {
          label: "Pyroelectric Current",
          formula: "I_p = p \xB7 A \xB7 (dT / dt)",
          description: "Sensor current depends on temperature change rate dT/dt across the dual crystal elements."
        },
        {
          label: "Servo PWM Pulse",
          formula: "\u03B8 = (t_pulse \u2212 0.5 ms) \xB7 90\xB0 / ms",
          description: "Standard SG90 micro servos map 0.5\u20132.5 ms pulses at 50 Hz to 0\xB0\u2013180\xB0 pan angles."
        },
        {
          label: "Field of View",
          formula: "W_zone = 2 \xB7 d \xB7 tan(\u03C6 / 2)",
          description: "Detection cone width expands linearly with intruder distance d and lens aperture \u03C6."
        }
      ],
      controls: [
        {
          key: "intruderDistance",
          label: "Target Distance",
          unit: "m",
          min: 0.6,
          max: 3.6,
          step: 0.1,
          defaultValue: 2
        },
        {
          key: "detectionRange",
          label: "PIR Sensitivity Range",
          unit: "m",
          min: 1,
          max: 4,
          step: 0.2,
          defaultValue: 2.6
        },
        {
          key: "servoSweepSpeed",
          label: "Head Pan Speed",
          unit: "\xD7",
          min: 0.2,
          max: 2.5,
          step: 0.1,
          defaultValue: 1
        },
        {
          key: "alertIntensity",
          label: "Alarm & Arm Response",
          unit: "\xD7",
          min: 0.3,
          max: 1.5,
          step: 0.1,
          defaultValue: 1
        }
      ],
      hotspots: [
        {
          id: "pir-dome",
          number: 1,
          label: "HC-SR501 Fresnel Dome",
          role: "Infrared Motion Detector",
          description: "Multi-zone polyethylene lens segments focus body heat onto the pyroelectric crystal.",
          position: [0, 2.88, -0.32],
          cameraPos: [2.6, 3.6, 2.6],
          lookAt: [0, 2.86, -0.5],
          layerTag: "outer"
        },
        {
          id: "arduino-core",
          number: 2,
          label: "Arduino Uno & Battery Core",
          role: "Microcontroller Logic",
          description: "Reads digital pin 2 from the PIR sensor and drives PWM signals to both servos and buzzer.",
          position: [0, 1.62, -0.55],
          cameraPos: [3.2, 2.4, 2.4],
          lookAt: [0, 1.62, -0.75],
          layerTag: "internal"
        },
        {
          id: "neck-servo",
          number: 3,
          label: "SG90 Servo & Alert Arm",
          role: "Actuator Response",
          description: "Micro-servo sweeps the robot arm and sounds the active buzzer whenever motion enters range.",
          position: [0.88, 2.08, -0.75],
          cameraPos: [3.4, 2.8, 2.4],
          lookAt: [0.45, 2.15, -0.75],
          layerTag: "internal"
        },
        {
          id: "ir-cone",
          number: 4,
          label: "PIR Detection Zone",
          role: "110\xB0 Field of View",
          description: "Translucent cone shifts from cyan scan mode to crimson alert lock when target distance falls within range.",
          position: [0, 1.85, 1.25],
          cameraPos: [4.2, 3, 3.8],
          lookAt: [0, 1.75, 0.8],
          layerTag: "field"
        }
      ],
      cameraDistance: 8.8,
      cameraHeight: 3.8,
      theme: {
        accentHex: "#38BDF8",
        secondaryHex: "#F43F5E",
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: false
      },
      initialParams: {
        intruderDistance: 2,
        detectionRange: 2.6,
        servoSweepSpeed: 1,
        alertIntensity: 1
      }
    },
    howItWorks: {
      overview: "A servo-mounted robot head scans back and forth looking for infrared motion. When the moving target enters the configured PIR Sensitivity Range, the sensor flips HIGH, locking the head onto the target and activating the alarm arm.",
      physicsSteps: [
        {
          title: "1. Zone-Crossing & Range Threshold",
          detail: "Bringing Target Distance inside PIR Sensitivity Range puts the moving warm target within the active Fresnel field of view.",
          linkedControlKey: "intruderDistance",
          linkedLayer: "field"
        },
        {
          title: "2. Servo Scanning & Target Lock",
          detail: "Head Pan Speed drives the SG90 neck servo sweep; upon detection, the microcontroller halts the sweep and tracks the target angle.",
          linkedControlKey: "servoSweepSpeed",
          linkedLayer: "outer"
        },
        {
          title: "3. Actuator Alert Response",
          detail: "Arduino triggers PWM pulses to the shoulder servo arm, buzzer, and status LED proportional to Alarm & Arm Response.",
          linkedControlKey: "alertIntensity",
          linkedLayer: "internal"
        }
      ],
      safetyNote: "Interactive educational and visual aid only \u2014 not certified engineering validation. Power SG90 servos from the battery pack rather than Arduino\u2019s 5V USB pin to prevent brownout resets."
    },
    partsList: [
      {
        name: "Arduino Uno R3 Clone + USB Cable",
        spec: "ATmega328P microcontroller development board",
        quantity: "1 pc",
        estimatedInr: 420
      },
      {
        name: "HC-SR501 PIR Motion Sensor Module",
        spec: "Dual-element pyroelectric sensor with Fresnel dome",
        quantity: "1 pc",
        estimatedInr: 110
      },
      {
        name: "SG90 Micro Servo Motors",
        spec: "9 g plastic-gear 180\xB0 PWM servos (neck + arm)",
        quantity: "2 pcs",
        estimatedInr: 240
      },
      {
        name: "Active Piezo Buzzer, RGB LED & Resistors",
        spec: "5 V buzzer + common-cathode RGB LED + 220 \u03A9",
        quantity: "1 set",
        estimatedInr: 90
      },
      {
        name: "2\xD7 18650 Battery Holder, Switch & Breadboard",
        spec: "Power pack, 400-tie breadboard & jumper set",
        quantity: "1 kit",
        estimatedInr: 340
      },
      {
        name: "Acrylic/Sunboard Bipedal Chassis & Fasteners",
        spec: "Laser-cut torso frame, base mat & M3 standoffs",
        quantity: "1 kit",
        estimatedInr: 450
      }
    ],
    troubleshooting: [
      {
        symptom: "Robot triggers falsely with nobody moving",
        cause: "Sunlight patch, ceiling fan draft, or sensitivity potentiometer turned to max.",
        fix: "Turn the HC-SR501 sensitivity trimpot counterclockwise slightly and point the robot away from windows or AC vents."
      },
      {
        symptom: "Arduino resets whenever the arm servo moves",
        cause: "Servo stall current spike pulls down Arduino\u2019s internal 5 V regulator.",
        fix: "Connect servo V+ to a separate regulated 5 V rail sharing a common GND with Arduino."
      },
      {
        symptom: "Sensor stays stuck HIGH for 30+ seconds after trigger",
        cause: "Time-delay potentiometer on HC-SR501 set high and jumper in retriggering (H) mode.",
        fix: "Turn the time-delay pot fully counterclockwise (~3 seconds minimum hold) for snappy exhibition demos."
      }
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: "Assemble Torso, Legs & Feet",
        instruction: "Cut and bolt the sunboard/acrylic legs onto wide stabilizer feet and mount the torso enclosure on the test mat."
      },
      {
        stepNumber: 2,
        title: "Mount Arduino, Battery Pack & Servos",
        instruction: "Fix the Arduino Uno and battery holder inside the torso, attach the neck SG90 servo at the top collar, and mount the shoulder servo."
      },
      {
        stepNumber: 3,
        title: "Wire the HC-SR501 PIR Sensor",
        instruction: "Connect PIR VCC to 5 V, GND to GND, and OUT to digital pin 2; seat the Fresnel dome cleanly in the front head cutout."
      },
      {
        stepNumber: 4,
        title: "Upload Scan & Lock Sketch",
        instruction: "Program a loop that sweeps the neck servo from 35\xB0 to 145\xB0, interrupting immediately when digitalRead(2) == HIGH to wave the arm and beep."
      },
      {
        stepNumber: 5,
        title: "Calibrate Warm-Up & Range Trimpots",
        instruction: "Allow 30 seconds after power-on for the PIR sensor to stabilize to room ambient temperature, then test hand detection at 2 m."
      }
    ],
    vivaQuestions: [
      {
        question: 'What does "Passive" mean in a PIR sensor?',
        answer: "It means the sensor does not transmit any infrared or ultrasonic energy; it passively receives naturally emitted thermal infrared radiation from objects.",
        conceptTag: "Sensors"
      },
      {
        question: "What is the purpose of the white faceted dome over the sensor?",
        answer: "It is a Fresnel lens array that divides the room into alternating sensitive and blind zones so any motion causes sharp IR intensity pulses on the crystal.",
        conceptTag: "Optics"
      },
      {
        question: "How does Arduino control the exact angle of an SG90 servo?",
        answer: "Using Pulse Width Modulation (PWM) at 50 Hz\u2014a 1.0 ms pulse sets ~0\xB0, 1.5 ms sets 90\xB0 center, and 2.0\u20132.5 ms rotates toward 180\xB0.",
        conceptTag: "Actuators"
      },
      {
        question: "Why does the HC-SR501 need 30 seconds after power-up?",
        answer: "The pyroelectric elements must thermally stabilize to the room\u2019s baseline infrared background before differential motion changes read accurately.",
        conceptTag: "Calibration"
      }
    ]
  },
  {
    slug: "obstacle-avoiding-car",
    id: "wm-obstacle-car",
    thumbnail: "/thumbs/working/obstacle-avoiding-car.jpg",
    title: "Automatic Obstacle-Avoiding Car",
    subtitle: "40 kHz Ultrasonic Echo Ranging & L298N Differential Steering",
    topic: "Robotics",
    classLevel: "Class 10",
    classBand: "Class 8\u201312",
    estimatedCostInr: 1850,
    costRangeLabel: "\u20B91,850",
    costTier: "1000-2000",
    buildTimeMinutes: 210,
    buildTimeLabel: "3.5 hrs",
    buildTimeTier: "half-day",
    difficulty: "Intermediate",
    summary: "Construct an autonomous rover using an HC-SR04 ultrasonic transceiver on a pan servo, an Arduino Uno controller, and an L298N H-bridge motor driver that weaves smoothly around cones.",
    spec: {
      id: "wm-obstacle-car",
      title: "Automatic Obstacle-Avoiding Car",
      subtitle: "Time-of-Flight Ultrasonic Ranging & H-Bridge Avoidance",
      category: "Engineering",
      archetype: "wm_obstacle_car",
      explanation: "The front HC-SR04 module emits 40 kHz ultrasonic bursts and measures echo round-trip microsecond time to compute distance d = v\xB7t / 2. Whenever an obstacle approaches closer than the brake threshold, the Arduino commands the L298N H-bridge to decelerate, sweeps the SG90 servo left and right to find clear space, and steers around the barrier.",
      funFact: "At room temperature (25 \xB0C), sound travels at ~346 m/s (~29 \xB5s per centimeter), so a 28 cm obstacle returns its echo in just 1.6 milliseconds!",
      equations: [
        {
          label: "Ultrasonic Time-of-Flight",
          formula: "d = (v_sound \xB7 t_echo) / 2",
          description: "Dividing by two accounts for the outgoing pulse and reflected echo round trip."
        },
        {
          label: "Differential Turn Rate",
          formula: "\u03C9 = (v_R \u2212 v_L) / W_track",
          description: "Driving left and right wheels at opposite speeds pivots the rover smoothly around obstacles."
        },
        {
          label: "Stopping Distance",
          formula: "d_stop = v\xB2 / (2 \xB7 a_brake)",
          description: "Higher cruise speeds require larger ultrasonic brake thresholds to prevent bumper collisions."
        }
      ],
      controls: [
        {
          key: "cruiseSpeed",
          label: "Motor Drive Speed",
          unit: "%",
          min: 25,
          max: 100,
          step: 5,
          defaultValue: 70
        },
        {
          key: "stopThresholdCm",
          label: "Brake Threshold",
          unit: "cm",
          min: 12,
          max: 55,
          step: 2,
          defaultValue: 28
        },
        {
          key: "scanAngleDeg",
          label: "Ultrasonic Sweep Arc",
          unit: "\xB0",
          min: 20,
          max: 80,
          step: 5,
          defaultValue: 55
        },
        {
          key: "obstacleDensity",
          label: "Obstacle Spacing",
          unit: "\xD7",
          min: 0.5,
          max: 2,
          step: 0.1,
          defaultValue: 1
        }
      ],
      hotspots: [
        {
          id: "hc-sr04",
          number: 1,
          label: "HC-SR04 Ultrasonic Eyes",
          role: "40 kHz Echo Ranging",
          description: "Twin piezo transducers\u2014one transmitter (T) and one receiver (R)\u2014mounted on a pan servo.",
          position: [0.3, 1.32, 0],
          cameraPos: [2.8, 2.6, 2.8],
          lookAt: [0.15, 1.25, 0],
          layerTag: "outer"
        },
        {
          id: "l298n-driver",
          number: 2,
          label: "L298N H-Bridge Driver",
          role: "Dual Motor Reversal",
          description: "High-current dual H-bridge IC lets low-power Arduino pins spin or reverse both BO gear motors.",
          position: [-1.25, 0.72, 0],
          cameraPos: [-2.8, 2.6, 2.8],
          lookAt: [-1.2, 0.68, 0],
          layerTag: "internal"
        },
        {
          id: "arduino-chassis",
          number: 3,
          label: "Arduino Uno & Battery Deck",
          role: "Control Loop Brain",
          description: "Runs continuous echo polling and differential steering logic from dual 18650 Li-ion cells.",
          position: [-0.55, 0.68, 0],
          cameraPos: [1.5, 2.7, 3],
          lookAt: [-0.65, 0.65, 0],
          layerTag: "internal"
        },
        {
          id: "sonar-cone",
          number: 4,
          label: "Ultrasonic Echo Beam",
          role: "Time-of-Flight d = vt/2",
          description: "Sonar cone shifts from emerald cruise to amber avoidance sweep whenever a cone enters the brake threshold.",
          position: [1.45, 1.25, 0],
          cameraPos: [3.8, 2.8, 3.8],
          lookAt: [0.9, 1.15, 0],
          layerTag: "field"
        }
      ],
      cameraDistance: 9.6,
      cameraHeight: 4,
      theme: {
        accentHex: "#10B981",
        secondaryHex: "#F59E0B",
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: false
      },
      initialParams: {
        cruiseSpeed: 70,
        stopThresholdCm: 28,
        scanAngleDeg: 55,
        obstacleDensity: 1
      }
    },
    howItWorks: {
      overview: "A dual-deck acrylic rover continuously pings obstacles ahead using its servo-mounted HC-SR04 ultrasonic sensor. When measured distance drops below Brake Threshold, the sonar beam turns amber, the servo sweeps left and right across the Sweep Arc, and the car steers safely around incoming cones.",
      physicsSteps: [
        {
          title: "1. Cruise Velocity vs Stopping Margin",
          detail: "Higher Motor Drive Speed increases wheel RPM and encounter frequency, requiring a wider Brake Threshold to avoid clipping obstacles.",
          linkedControlKey: "cruiseSpeed",
          linkedLayer: "outer"
        },
        {
          title: "2. Servo-Assisted Left/Right Echo Scan",
          detail: "Adjusting Ultrasonic Sweep Arc sets how far the SG90 servo rotates the HC-SR04 head to compare left vs right clearance.",
          linkedControlKey: "scanAngleDeg",
          linkedLayer: "field"
        },
        {
          title: "3. H-Bridge Differential Steering",
          detail: "The L298N H-bridge reverses one motor pair briefly while driving the opposite pair forward, turning the chassis cleanly inside the inner electronics deck.",
          linkedControlKey: "stopThresholdCm",
          linkedLayer: "internal"
        }
      ],
      safetyNote: "Interactive educational and visual aid only \u2014 not certified engineering validation. Use a protected 2S 18650 battery holder with an inline power switch and avoid shorting battery terminals during wiring."
    },
    partsList: [
      {
        name: "2WD/4WD Acrylic Chassis Kit (BO Motors & Wheels)",
        spec: "Dual-deck chassis, 4 geared BO motors & rubber tires",
        quantity: "1 kit",
        estimatedInr: 480
      },
      {
        name: "Arduino Uno R3 Clone + Sensor Shield",
        spec: "ATmega328P + V5 plug-and-play pin shield",
        quantity: "1 set",
        estimatedInr: 450
      },
      {
        name: "L298N Dual H-Bridge Motor Driver",
        spec: "2 A per channel DC motor driver with heatsink",
        quantity: "1 pc",
        estimatedInr: 180
      },
      {
        name: "HC-SR04 Ultrasonic Sensor + SG90 Bracket",
        spec: "2\u2013400 cm sonar + pan servo mount",
        quantity: "1 set",
        estimatedInr: 210
      },
      {
        name: "2S 18650 Battery Pack, Switch & Jumpers",
        spec: "7.4 V Li-ion holder + rocker switch + M/F wires",
        quantity: "1 kit",
        estimatedInr: 380
      },
      {
        name: "Brass Standoffs, Foam Bumper & Status LEDs",
        spec: "M3 spacers, cable ties & front safety strip",
        quantity: "1 pack",
        estimatedInr: 150
      }
    ],
    troubleshooting: [
      {
        symptom: "Car resets or freezes the instant both motors start",
        cause: "Weak 9 V rectangular battery voltage drops below 6 V under motor startup current.",
        fix: "Always use high-discharge 2\xD7 18650 Li-ion cells (7.4 V) or 6\xD7 AA alkaline cells instead of a 9 V smoke-detector battery."
      },
      {
        symptom: "Car drives backward or spins in circles instead of forward",
        cause: "One motor pair\u2019s polarity wires swapped in the L298N screw terminals.",
        fix: "Swap the two wires of the backward-spinning motor at OUT1/OUT2 or OUT3/OUT4."
      },
      {
        symptom: "Sensor prints 0 cm or erratic spikes",
        cause: "Loose Trig/Echo jumper wire or polling faster than 30 ms causing previous echo crosstalk.",
        fix: "Add delay(40) between ultrasonic pings and ensure Trig/Echo pins match your Arduino sketch."
      }
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: "Build Lower Deck, BO Motors & Wheels",
        instruction: "Screw the yellow BO geared motors onto the lower acrylic deck using T-brackets, press-fit all four wheels, and solder leads."
      },
      {
        stepNumber: 2,
        title: "Wire the L298N H-Bridge Driver",
        instruction: "Mount the L298N on the lower deck, wire left motors to OUT1/OUT2, right motors to OUT3/OUT4, and connect IN1\u2013IN4 + ENA/ENB to Arduino pins."
      },
      {
        stepNumber: 3,
        title: "Install Upper Deck, Arduino & Power",
        instruction: "Bolt the upper deck on brass standoffs, mount Arduino Uno and battery pack, and wire 7.4 V through the rocker switch to L298N 12V & Arduino VIN."
      },
      {
        stepNumber: 4,
        title: "Mount Servo & HC-SR04 Sonar Head",
        instruction: "Fix the SG90 servo at the front nose, attach the ultrasonic bracket, and wire Trig/Echo pins to Arduino."
      },
      {
        stepNumber: 5,
        title: "Upload Avoidance Code & Track Test",
        instruction: "Upload the ping-and-steer sketch, set Brake Threshold to 28 cm, and test weaving through cardboard cones on the floor."
      }
    ],
    vivaQuestions: [
      {
        question: "Why do we divide speed \xD7 time by 2 in the ultrasonic distance formula?",
        answer: "Because the measured pulse duration includes both the outgoing sound wave traveling to the obstacle and the reflected echo returning to the receiver.",
        conceptTag: "Acoustics"
      },
      {
        question: "Why can\u2019t an Arduino directly power DC motors without an L298N driver?",
        answer: "Arduino digital pins supply at most ~20\u201340 mA at 5 V, whereas DC motors draw 300\u2013800 mA and inductive back-EMF that would burn out the microcontroller.",
        conceptTag: "Motor Control"
      },
      {
        question: "How does differential steering turn the car without a steering rack?",
        answer: "By driving the left wheels forward and the right wheels backward (or slower), creating a net torque that pivots the chassis in place.",
        conceptTag: "Kinematics"
      },
      {
        question: "Why do tilted or soft fabric obstacles sometimes go undetected by sonar?",
        answer: "Smooth angled surfaces reflect ultrasonic waves away from the receiver (specular reflection), while soft cloth absorbs acoustic energy.",
        conceptTag: "Wave Physics"
      }
    ]
  },
  ...WORKING_MODELS_BATCH_2
];
function getWorkingModelBySlug(slug) {
  return WORKING_MODELS.find((m) => m.slug === slug);
}

// src/seo/seoConfig.ts
var SEO_CATALOG = seoCatalog_default;
var TOPICS = [
  {
    slug: "biology-chemistry",
    name: "Biology & Chemistry",
    description: "Explore interactive 3D biology and chemistry models\u2014beating human heart, lungs, brain cortex, eye optics, and DNA double helix\u2014in Physica360.",
    intro: "Physica360 brings cellular biology, human anatomy, and molecular chemistry into real-time 3D so students can inspect living structures from every angle. Instead of memorizing flat textbook diagrams, you can orbit a beating four-chamber human heart, watch alveolar gas exchange in the respiratory system, trace neural pathways across the cerebral cortex, test light refraction through the human eye lens, and rotate the antiparallel base-pair geometry of the DNA double helix. Each 3D model explainer pairs accurate geometry with live physiological sliders, cutaway dissection layers, and concise equations so pre-med, high school, and curious learners can see how structure drives biological function."
  },
  {
    slug: "mechanics",
    name: "Mechanics",
    description: "Simulate 3D classical mechanics in Physica360: Newtons cradle, double pendulum chaos, simple harmonic motion, hydraulic press, and maglev physics.",
    intro: "Classical mechanics governs how forces, momentum, energy, and torque shape motion in the physical world. In this Physica360 Mechanics collection, you can interact with real-time 3D physics simulations including Newton\u2019s Cradle momentum transfer, chaotic double pendulum trajectories, simple harmonic pendulums, Pascal\u2019s Law hydraulic presses, and magnetic levitation trains. Adjust mass, gravity, drive speed, and initial release angles with live sliders while reading instantaneous kinetic energy, velocity, and force telemetry\u2014turning abstract differential equations and conservation laws into clear, visual intuition."
  },
  {
    slug: "engineering",
    name: "Engineering",
    description: "Inspect cutaway 3D engineering models in Physica360: turbofan jet engines, steam locomotives, DC electric motors, Tesla coils, and wind turbines.",
    intro: "Engineering turns physical laws into working machines. Physica360\u2019s Engineering lab lets you orbit, slow down, and inspect cutaway 3D assemblies of high-bypass turbofan jet engines, reciprocating steam engines, brushed DC electric motors, high-voltage Tesla coils, Van de Graaff electrostatic generators, and utility-scale wind turbines. Observe how blades, armatures, pistons, commutators, and electromagnetic fields coordinate in three dimensions at 60 FPS, complete with governing thermodynamic and Faraday induction formulas."
  },
  {
    slug: "space-rockets",
    name: "Space & Rockets",
    description: "Explore 3D astrophysics and orbital mechanics in Physica360: Kerr black holes, solar system orrery, multi-stage rockets, Mars, and gravity assists.",
    intro: "From planetary orbits to relativistic spacetime curvature, Space & Rockets in Physica360 lets you experiment with orbital mechanics and astrophysics in interactive 3D. Fly around a Kerr supermassive black hole\u2019s accretion disk, trace Keplerian orbits across the Solar System orrery, launch a multi-stage orbital rocket through atmospheric drag, inspect Planet Mars geology, and test gravitational slingshot trajectories. Real-time orbital parameters and astrophysical equations accompany every scene."
  },
  {
    slug: "optics-energy",
    name: "Optics & Energy",
    description: "Visualize 3D optics, electromagnetism, and quantum physics in Physica360: prism dispersion, periscopes, laser alarms, tokamak fusion, and qubits.",
    intro: "Optics, electromagnetism, and quantum systems are notoriously hard to picture on paper. Physica360\u2019s Optics & Energy exhibits render Snell\u2019s law prism dispersion, mirror-based periscope reflection, laser security beams, Lorentz force cyclotrons, electromagnets, ITER-style tokamak magnetic confinement fusion, and quantum Bloch-sphere computers in live 3D. Tune refractive indices, magnetic field strength, and beam frequencies to watch wave and particle behavior respond instantaneously."
  },
  {
    slug: "earth-nature",
    name: "Earth & Nature",
    description: "Simulate 3D Earth science in Physica360: volcanic magma eruptions, Earth magnetosphere solar-wind shielding, and the atmospheric water cycle.",
    intro: "Earth\u2019s geological and atmospheric systems operate across vast scales of temperature, pressure, and magnetic force. Physica360\u2019s Earth & Nature models visualize active volcanic magma chambers and pyroclastic plumes, Earth\u2019s dipole magnetosphere deflecting charged solar wind particles, and the continuous evaporation-condensation-precipitation water cycle in interactive 3D\u2014helping Earth science students connect planetary-scale forces to everyday phenomena."
  }
];
var LEARN_GUIDES = [
  {
    slug: "what-is-a-3d-model-explainer",
    title: "What Is a 3D Model Explainer?",
    seoTitle: "What Is a 3D Model Explainer? | Physica360",
    description: "Learn how a 3D model physics explainer turns static diagrams into interactive WebGL2 simulations you can rotate, slice, and control in real time.",
    published: "2026-11-29",
    readTime: "4 min read",
    relatedModels: ["human-heart-anatomy", "turbofan-jet-engine", "supermassive-black-hole"]
  },
  {
    slug: "how-to-study-physics-with-3d-simulations",
    title: "How to Study Physics with 3D Simulations",
    seoTitle: "Study Physics with 3D Simulations | Physica360",
    description: "A practical study workflow for using interactive 3D physics simulations, live parameter sliders, and equations to master mechanics and optics.",
    published: "2026-11-29",
    readTime: "5 min read",
    relatedModels: ["newtons-cradle", "double-pendulum-chaos", "optical-prism-dispersion"]
  },
  {
    slug: "exploded-view-vs-cross-section-anatomy",
    title: "Exploded View vs Cross-Section: Reading 3D Anatomy",
    seoTitle: "Exploded View vs Cross-Section 3D Guide | Physica360",
    description: "Understand when to use exploded views, layer dissection, and cross-section slicing to inspect 3D anatomy and mechanical engines clearly.",
    published: "2026-11-29",
    readTime: "4 min read",
    relatedModels: ["human-heart-anatomy", "human-respiratory-lungs", "dc-electric-motor"]
  }
];
function clampTitle(raw, suffix = " | Physica360") {
  if (raw.length <= 60) return raw;
  const maxBody = 60 - suffix.length;
  const base = raw.replace(suffix, "").slice(0, Math.max(10, maxBody)).trim();
  return `${base}${suffix}`;
}
function fitDescription(raw, fallbackPad) {
  let text = raw.replace(/\s+/g, " ").trim();
  if (text.length < 140) {
    text = `${text}${text.endsWith(".") ? "" : "."} ${fallbackPad}`.replace(/\s+/g, " ").trim();
  }
  if (text.length > 160) {
    text = text.slice(0, 157).replace(/\s+\S*$/, "").trim() + "...";
  }
  return text;
}
function getTopicBySlug(slug) {
  const clean = toSlug(slug);
  return TOPICS.find((t) => t.slug === clean || toSlug(t.name) === clean);
}
function getTopicSlugForCategory(category) {
  const found = getTopicBySlug(category);
  return found ? found.slug : toSlug(category);
}
function buildBaseOrgAndSiteJsonLd(siteUrl) {
  const cleanUrl = siteUrl.replace(/\/+$/, "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Physica360",
      alternateName: ["Physica 360"],
      url: `${cleanUrl}/`,
      logo: `${cleanUrl}/icon-512.png`,
      sameAs: ["https://github.com/physica360/physica360.github.io"],
      founder: {
        "@type": "Person",
        name: "Swaraj Patil",
        url: "https://swarajpatil1.netlify.app",
        jobTitle: "Founder & Developer"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Physica360",
      alternateName: "Physica 360",
      url: `${cleanUrl}/`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${cleanUrl}/library?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    }
  ];
}
function resolveRouteSeoRaw(reqPath, siteUrl, extraModel) {
  const cleanUrl = siteUrl.replace(/\/+$/, "");
  const cleanPath = reqPath.split("?")[0].replace(/\/+$/, "") || "/";
  const defaultOg = `${cleanUrl}/og-default.jpg`;
  const robotsIndex = "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
  if (cleanPath === "/") {
    return {
      title: "Physica360 | 3D Model Physics Explainer & Interactive Lab",
      description: "Physica360 (Physica 360) is a 3D model explainer for physics, anatomy and engineering: rotate, slice and simulate 3D models, or generate your own.",
      canonical: `${cleanUrl}/`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 (Physica 360) 3D model physics explainer and interactive studio",
      h1: "Physica360: the 3D model explainer for physics, anatomy and engineering",
      jsonLd: [
        ...buildBaseOrgAndSiteJsonLd(cleanUrl),
        {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Physica360",
          alternateName: "Physica 360",
          url: `${cleanUrl}/`,
          applicationCategory: "EducationalApplication",
          operatingSystem: "Any (web browser)",
          browserRequirements: "Requires WebGL2 support",
          description: "Interactive 3D model physics explainer featuring 34+ WebGL2 simulations and Gemini AI 3D model generation.",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD"
          }
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "What is a 3D model physics explainer?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "A 3D model physics explainer is an interactive WebGL simulation where students can rotate, slice, and adjust real-time parameters of physical, anatomical, and engineering systems while viewing governing equations."
              }
            },
            {
              "@type": "Question",
              name: "How many 3D models are included in Physica360?",
              acceptedAnswer: {
                "@type": "Answer",
                text: `Physica360 includes ${SEO_CATALOG.length} curated interactive 3D models across physics, biology, chemistry, space, optics, and engineering, plus an AI studio to generate custom models.`
              }
            },
            {
              "@type": "Question",
              name: "Do I need to install software to run Physica360?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No installation is required. Physica360 runs directly in modern desktop and mobile web browsers using WebGL2."
              }
            },
            {
              "@type": "Question",
              name: "Can I generate my own 3D science model?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Open the AI 3D Studio to describe any scientific or engineering concept and synthesize a custom interactive Three.js 3D scene."
              }
            },
            {
              "@type": "Question",
              name: "What is the difference between Physica360 and Physica 360?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Physica360 and Physica 360 refer to the same interactive 3D science and physics explainer platform."
              }
            }
          ]
        }
      ]
    };
  }
  if (cleanPath === "/library") {
    return {
      title: "3D Model Explainer Library: Physics & Science | Physica360",
      description: fitDescription(
        `Browse all ${SEO_CATALOG.length}+ interactive 3D models in Physica360 across physics, human anatomy, space, optics, and mechanical engineering.`,
        "Filter by topic and launch in WebGL2."
      ),
      canonical: `${cleanUrl}/library`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 3D model library across physics, anatomy, and engineering",
      h1: "3D Model Explainer Library",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/create") {
    return {
      title: "AI 3D Model Generator for Physics & Science | Physica360",
      description: fitDescription(
        "Describe any physics, biology, or engineering system in plain English and generate an interactive 3D model explainer with Gemini AI.",
        "Orbit, inspect, and simulate live in 3D."
      ),
      canonical: `${cleanUrl}/create`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 AI 3D model generator workspace",
      h1: "AI 3D Model Generator for Physics & Science",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/pricing") {
    return {
      title: "Pricing for Institutes, Teachers & Students | Physica360",
      description: fitDescription(
        "Compare Free, Starter, and Pro institutional plans for Physica360\u2014built for coaching institutes, schools, teachers, and JEE/NEET students.",
        "Classroom seats, AI 3D builds, and GLB export."
      ),
      canonical: `${cleanUrl}/pricing`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 pricing plans for coaching institutes, teachers, and students",
      h1: "The 3D Physics Lab built for serious classrooms and coaching institutes",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/for-institutes" || cleanPath === "/education") {
    return {
      title: "For Coaching Institutes & Schools | Physica360",
      description: fitDescription(
        "Discover how coaching institutes, schools, and STEM faculty use Physica360 3D simulations on smartboards and student devices.",
        "Curriculum-aligned 3D science infrastructure."
      ),
      canonical: `${cleanUrl}/for-institutes`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 for coaching institutes and schools",
      h1: "Visual 3D Science Infrastructure for Coaching Institutes & Schools",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/docs" || cleanPath === "/guides") {
    return {
      title: "Documentation & Teaching Handbook | Physica360",
      description: fitDescription(
        "Learn how to navigate the 3D viewport, use dissect and cross-section modes, run classroom quizzes, and prompt the AI 3D Studio.",
        "Step-by-step Physica360 documentation."
      ),
      canonical: `${cleanUrl}/docs`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 documentation and teaching handbook",
      h1: "How to Teach, Study & Build with Physica360",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/learn") {
    return {
      title: "Study Guides & 3D Curriculum Tracks | Physica360",
      description: fitDescription(
        "Browse Physica360 study guides and 3D curriculum tracks covering mechanics, electromagnetism, optics, space, and human anatomy.",
        "Visual study guides for JEE, NEET, and university."
      ),
      canonical: `${cleanUrl}/learn`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 study guides and learning center",
      h1: "Study Guides & Interactive 3D Curriculum Tracks",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/build-lab" || cleanPath === "/working-models") {
    return {
      title: "Science Exhibition Ideas & 3D Working Models | Physica360",
      description: fitDescription(
        `Explore ${WORKING_MODELS.length} Class 8-12 science exhibition ideas & working models with interactive 3D rigs, Indian INR parts lists, build steps, and viva Q&A.`,
        "Interactive 3D school science project blueprints."
      ),
      canonical: `${cleanUrl}/build-lab`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: `${cleanUrl}/thumbs/working/obstacle-avoiding-car.jpg`,
      ogImageAlt: "Physica360 Science Exhibition Ideas and Student 3D Working Models",
      h1: "Student Working Models & Science Exhibition Build Lab",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath.startsWith("/build-lab/")) {
    const slug = decodeURIComponent(cleanPath.slice("/build-lab/".length));
    const project = getWorkingModelBySlug(slug);
    if (project) {
      const thumbAbs = project.thumbnail ? `${cleanUrl}${project.thumbnail.startsWith("/") ? project.thumbnail : `/${project.thumbnail}`}` : defaultOg;
      return {
        title: clampTitle(`${project.title} Science Project | Physica360`),
        description: fitDescription(
          `${project.summary} (${project.classBand}, ${project.costRangeLabel}, ${project.buildTimeLabel}).`,
          "Science exhibition working model with 3D view, INR parts list & viva Q&A."
        ),
        canonical: `${cleanUrl}/build-lab/${project.slug}`,
        robots: robotsIndex,
        ogType: "article",
        ogImage: thumbAbs,
        ogImageAlt: `${project.title} \u2014 ${project.classBand} science exhibition working model`,
        h1: project.title,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            "@context": "https://schema.org",
            "@type": "LearningResource",
            name: `${project.title} Science Exhibition Working Model`,
            description: project.summary,
            educationalLevel: project.classBand,
            learningResourceType: "Interactive 3D Working Model & Build Guide",
            image: thumbAbs,
            url: `${cleanUrl}/build-lab/${project.slug}/`
          }
        ]
      };
    }
  }
  if (cleanPath === "/studio") {
    return {
      title: "Interactive 3D Physics & Anatomy Studio | Physica360",
      description: fitDescription(
        "Inspect interactive 3D physics and anatomy models in Physica360 Studio with live parameter sliders, cutaway views, and guided tours.",
        "Explore science in 360 degrees."
      ),
      canonical: `${cleanUrl}/studio`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 fullscreen interactive 3D studio",
      h1: "Interactive 3D Simulation Studio",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/about") {
    return {
      title: "About Physica360 (Physica 360) | 3D Science Studio",
      description: fitDescription(
        "Learn about Physica360 (also written Physica 360), our mission to make physics, anatomy, and engineering visual through interactive 3D models.",
        "Built for students and educators."
      ),
      canonical: `${cleanUrl}/about`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "About Physica360 3D science and physics explainer platform",
      h1: "About Physica360 (Physica 360)",
      jsonLd: [
        ...buildBaseOrgAndSiteJsonLd(cleanUrl),
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About Physica360",
          url: `${cleanUrl}/about`,
          description: "Mission and overview of Physica360 (Physica 360)."
        }
      ]
    };
  }
  if (cleanPath === "/support") {
    return {
      title: "Support, Billing & Contact | Physica360",
      description: fitDescription(
        "Get help with Physica360 classrooms, institutional seats, billing, cancellation, refund terms, and direct creator support.",
        "Direct support for students, teachers, and institutes."
      ),
      canonical: `${cleanUrl}/support`,
      robots: robotsIndex,
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 Support and Billing Policy",
      h1: "Support, Billing & Cancellation Policy",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/privacy") {
    return {
      title: "Privacy Policy | Physica360",
      description: fitDescription(
        "Read the draft Privacy Policy for Physica360 covering Firebase authentication, saved 3D simulations, and browser storage.",
        "Transparent data handling for learners."
      ),
      canonical: `${cleanUrl}/privacy`,
      robots: "index,follow",
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 Privacy Policy",
      h1: "Privacy Policy (Draft)",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath === "/terms") {
    return {
      title: "Terms of Service | Physica360",
      description: fitDescription(
        "Read the draft Terms of Service for Physica360 interactive 3D simulations, AI-generated models, and educational use.",
        "Guidelines for using Physica360 safely."
      ),
      canonical: `${cleanUrl}/terms`,
      robots: "index,follow",
      ogType: "website",
      ogImage: defaultOg,
      ogImageAlt: "Physica360 Terms of Service",
      h1: "Terms of Service (Draft)",
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
    };
  }
  if (cleanPath.startsWith("/topics/")) {
    const slug = decodeURIComponent(cleanPath.slice("/topics/".length));
    const topic = getTopicBySlug(slug);
    if (topic) {
      const models = SEO_CATALOG.filter((m) => getTopicSlugForCategory(m.category) === topic.slug);
      return {
        title: clampTitle(`${topic.name} 3D Models & Simulations | Physica360`),
        description: fitDescription(topic.description, "Explore interactively in Physica360."),
        canonical: `${cleanUrl}/topics/${topic.slug}`,
        robots: robotsIndex,
        ogType: "website",
        ogImage: defaultOg,
        ogImageAlt: `${topic.name} 3D models and physics simulations in Physica360`,
        h1: `${topic.name} 3D Models & Simulations`,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${topic.name} 3D Models & Simulations`,
            url: `${cleanUrl}/topics/${topic.slug}`,
            description: topic.description
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: models.map((m, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: m.title,
              url: `${cleanUrl}/model/${m.slug}`
            }))
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
              { "@type": "ListItem", position: 2, name: "Library", item: `${cleanUrl}/library` },
              { "@type": "ListItem", position: 3, name: topic.name, item: `${cleanUrl}/topics/${topic.slug}` }
            ]
          }
        ]
      };
    }
  }
  if (cleanPath.startsWith("/learn/")) {
    const slug = decodeURIComponent(cleanPath.slice("/learn/".length));
    const guide = LEARN_GUIDES.find((g) => g.slug === slug);
    if (guide) {
      return {
        title: clampTitle(guide.seoTitle),
        description: fitDescription(guide.description, "Read the interactive guide on Physica360."),
        canonical: `${cleanUrl}/learn/${guide.slug}`,
        robots: robotsIndex,
        ogType: "article",
        ogImage: defaultOg,
        ogImageAlt: `${guide.title} \u2014 Physica360 Learning Guide`,
        h1: guide.title,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: guide.title,
            description: guide.description,
            datePublished: guide.published,
            dateModified: guide.published,
            author: { "@type": "Organization", name: "Physica360" },
            publisher: { "@type": "Organization", name: "Physica360", logo: { "@type": "ImageObject", url: `${cleanUrl}/icon-512.png` } },
            mainEntityOfPage: `${cleanUrl}/learn/${guide.slug}`
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
              { "@type": "ListItem", position: 2, name: guide.title, item: `${cleanUrl}/learn/${guide.slug}` }
            ]
          }
        ]
      };
    }
  }
  if (cleanPath.startsWith("/model/")) {
    const slug = decodeURIComponent(cleanPath.slice("/model/".length));
    const preset = SEO_CATALOG.find((p) => p.slug === slug || p.id === slug);
    const modelData = preset || extraModel;
    if (modelData) {
      const mSlug = preset ? preset.slug : modelData.slug || toSlug(modelData.title);
      const suffix = ": 3D Simulation | Physica360";
      const maxTitleLen = 60 - suffix.length;
      const shortName = modelData.title.length > maxTitleLen ? modelData.title.slice(0, maxTitleLen).trim() : modelData.title;
      const pageTitle = `${shortName}${suffix}`;
      const desc = fitDescription(
        `${modelData.title} 3D simulation: ${modelData.subtitle}`,
        "Rotate, inspect, and adjust live parameters in Physica360."
      );
      const ogImgPath = modelData.ogImagePath || `/og/${mSlug}.jpg`;
      const absOg = ogImgPath.startsWith("http") ? ogImgPath : `${cleanUrl}${ogImgPath}`;
      const topicSlug = getTopicSlugForCategory(modelData.category);
      return {
        title: pageTitle,
        description: desc,
        canonical: `${cleanUrl}/model/${mSlug}`,
        robots: robotsIndex,
        ogType: "article",
        ogImage: absOg,
        ogImageAlt: `${modelData.title} interactive 3D simulation explainer in Physica360`,
        h1: `${modelData.title} 3D Simulation`,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            "@context": "https://schema.org",
            "@type": "LearningResource",
            name: modelData.title,
            description: modelData.explanation || modelData.subtitle,
            about: modelData.category,
            educationalLevel: preset?.gradeLevel || "High School & University",
            learningResourceType: "Interactive simulation",
            inLanguage: "en",
            isAccessibleForFree: true,
            image: absOg,
            url: `${cleanUrl}/model/${mSlug}`,
            provider: { "@type": "Organization", name: "Physica360", url: `${cleanUrl}/` }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${cleanUrl}/` },
              { "@type": "ListItem", position: 2, name: modelData.category, item: `${cleanUrl}/topics/${topicSlug}` },
              { "@type": "ListItem", position: 3, name: modelData.title, item: `${cleanUrl}/model/${mSlug}` }
            ]
          }
        ]
      };
    }
  }
  return {
    title: "Page Not Found | Physica360",
    description: "The requested Physica360 page was not found. Browse our interactive 3D model physics explainer library and science topics.",
    canonical: `${cleanUrl}${cleanPath}`,
    robots: "noindex,follow",
    ogType: "website",
    ogImage: defaultOg,
    ogImageAlt: "Physica360 3D model physics explainer",
    h1: "404 \u2014 Page Not Found",
    jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl)
  };
}
function withTrailingSlash(url) {
  if (!url || url.endsWith("/")) return url;
  return `${url}/`;
}
function resolveRouteSeo(routePath, siteUrl, extraModel) {
  const result = resolveRouteSeoRaw(routePath, siteUrl, extraModel);
  return { ...result, canonical: withTrailingSlash(result.canonical) };
}

// server.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path2.dirname(__filename2);
var PORT = Number(process.env.PORT || 3e3);
var IS_PROD = process.env.NODE_ENV === "production";
var SITE_URL2 = (process.env.SITE_URL || "https://physica360.github.io").replace(/\/+$/, "");
function loadSeoCatalog() {
  try {
    const p = path2.resolve(__dirname2, "src/data/seoCatalog.json");
    if (fs2.existsSync(p)) {
      return JSON.parse(fs2.readFileSync(p, "utf-8"));
    }
  } catch (err) {
    console.warn("Warning: failed to load seoCatalog.json:", err);
  }
  return [];
}
var SEO_PRESET_CATALOG = loadSeoCatalog();
function toSlug2(input) {
  return String(input || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function escapeHtml(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeXml(str) {
  return escapeHtml(str).replace(/&apos;/g, "&apos;");
}
var DEFAULT_OFFERS = [
  {
    id: "offer-pro-launch",
    badge: "LIMITED LAUNCH OFFER \u2022 60% OFF",
    title: "Unlock Unlimited AI 3D Model Synthesis",
    subtitle: "Web-researched procedural Three.js models, 4K GLB export, & full Dissect Mode.",
    ctaText: "Claim Pro Access",
    ctaAction: "pricing",
    accentColor: "#38BDF8",
    highlightTag: "\u20B9499/mo",
    active: true
  },
  {
    id: "offer-studio-lab",
    badge: "NEW ENGINE \u2022 GEMINI WEB RESEARCH",
    title: "Generate Any Machine, Organ or Cosmos in 3D",
    subtitle: "Type a prompt \u2014 our AI researches real anatomy & engineering before sculpting.",
    ctaText: "Launch AI 3D Studio",
    ctaAction: "generator",
    accentColor: "#A855F7",
    highlightTag: "2-Stage AI",
    active: true
  },
  {
    id: "offer-annual-pass",
    badge: "CREATOR ANNUAL PASS \u2022 SAVE \u20B94,000",
    title: "30+ Interactive Exhibits + Custom Studio",
    subtitle: "Full access to Physics, Space, Cardiology & Engineering labs with zero limits.",
    ctaText: "Explore Pro Plans",
    ctaAction: "pricing",
    accentColor: "#10B981",
    highlightTag: "Best Value",
    active: true
  }
];
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}
var CUSTOM_3D_SCENE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Short, exciting title for the 3D model (3-6 words)."
    },
    subtitle: {
      type: Type.STRING,
      description: "Friendly 1-line description for students (6-14 words)."
    },
    category: {
      type: Type.STRING,
      enum: [
        "Space & Rockets",
        "Earth & Nature",
        "Mechanics",
        "Optics & Energy",
        "Biology & Chemistry",
        "Engineering"
      ]
    },
    explanation: {
      type: Type.STRING,
      description: "Clear, engaging 2-3 sentence explanation tailored for curious teens and students."
    },
    funFact: {
      type: Type.STRING,
      description: "One memorable, surprising real-world science fact about this model."
    },
    equations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          formula: {
            type: Type.STRING,
            description: "Clean Unicode math formula, e.g. g = GM / R\xB2."
          },
          description: { type: Type.STRING }
        },
        required: ["label", "formula", "description"]
      }
    },
    controls: {
      type: Type.ARRAY,
      description: "3 to 4 interactive sliders whose keys are referenced by builderCode update(dt, elapsed, params).",
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          label: { type: Type.STRING },
          unit: { type: Type.STRING },
          min: { type: Type.NUMBER },
          max: { type: Type.NUMBER },
          step: { type: Type.NUMBER },
          defaultValue: { type: Type.NUMBER }
        },
        required: ["key", "label", "unit", "min", "max", "step", "defaultValue"]
      }
    },
    hotspots: {
      type: Type.ARRAY,
      description: "3 to 5 interactive 3D callout pins pointing to specific sub-assemblies of the model.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          number: { type: Type.NUMBER },
          label: { type: Type.STRING },
          role: { type: Type.STRING },
          description: { type: Type.STRING },
          position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          cameraPos: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          lookAt: { type: Type.ARRAY, items: { type: Type.NUMBER } }
        },
        required: ["id", "number", "label", "role", "description", "position", "cameraPos", "lookAt"]
      }
    },
    cameraDistance: { type: Type.NUMBER },
    cameraHeight: { type: Type.NUMBER },
    showGrid: { type: Type.BOOLEAN },
    showStars: { type: Type.BOOLEAN },
    accentHex: { type: Type.STRING },
    secondaryHex: { type: Type.STRING },
    builderCode: {
      type: Type.STRING,
      description: "Executable Three.js ES6 body code building a museum-grade, multi-layered, sculpted 3D scene inside `root` (centered near [0, 2.6, 0]). Uses `THREE`, `root`, `params`, and `utils` (`utils.sculptSphere`, `utils.sculptCylinder`, `utils.createTube`, `utils.createLathe`, `utils.createHelix`, `utils.createMaterial`, `utils.createParticleFlow`, `utils.tagLayer`). Ends by defining `function update(dt, elapsed, params) { ... }` to animate parts smoothly based on slider `params`."
    },
    parts: {
      type: Type.ARRAY,
      description: "Optional fallback array of 4-10 structural parts in case builderCode needs backup.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          geometry: {
            type: Type.STRING,
            enum: [
              "sphere",
              "cylinder",
              "cone",
              "box",
              "torus",
              "ring",
              "icosahedron",
              "dodecahedron",
              "capsule",
              "hemisphere",
              "terrain_cone",
              "lathe_nozzle",
              "tube_helix",
              "organic_blob"
            ]
          },
          position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          rotation: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          scale: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          color: { type: Type.STRING },
          emissive: { type: Type.STRING },
          emissiveIntensity: { type: Type.NUMBER },
          roughness: { type: Type.NUMBER },
          metalness: { type: Type.NUMBER },
          opacity: { type: Type.NUMBER },
          wireframe: { type: Type.BOOLEAN },
          surfaceTexture: {
            type: Type.STRING,
            enum: [
              "none",
              "mars_craters",
              "earth_continents",
              "volcano_rock",
              "lava_glow",
              "gas_bands",
              "brushed_metal",
              "solar_plasma",
              "ice",
              "myocardium",
              "wood_grain",
              "polished_chrome",
              "copper_coil"
            ]
          },
          animationType: {
            type: Type.STRING,
            enum: ["none", "spin", "orbit", "launch", "bob", "pulse", "pendulum"]
          },
          animationAxis: { type: Type.STRING, enum: ["x", "y", "z"] },
          animationSpeed: { type: Type.NUMBER },
          animationAmplitude: { type: Type.NUMBER },
          orbitRadius: { type: Type.NUMBER },
          orbitTilt: { type: Type.NUMBER },
          linkedParam: { type: Type.STRING }
        },
        required: ["name", "geometry", "position", "scale", "color"]
      }
    },
    telemetryEnergyUnit: { type: Type.STRING },
    telemetryVelocityUnit: { type: Type.STRING },
    telemetryForceUnit: { type: Type.STRING },
    telemetryCustomLabel: { type: Type.STRING },
    telemetryCustomUnit: { type: Type.STRING }
  },
  required: [
    "title",
    "subtitle",
    "category",
    "explanation",
    "funFact",
    "equations",
    "controls",
    "hotspots",
    "cameraDistance",
    "cameraHeight",
    "showGrid",
    "showStars",
    "accentHex",
    "secondaryHex",
    "builderCode"
  ]
};
var SYSTEM_INSTRUCTION = `You are the KINETIX 3D Principal Three.js Sculpting Architect.
Your job is to turn ANY user prompt into a breathtaking, museum-grade, anatomically or mechanically authentic 3D Three.js scene via executable JavaScript in \`builderCode\`!

NEVER build lazy toy blocks or generic single-primitive shapes! Build sculpted, multi-layered, richly textured Three.js masterworks centered around y = 2.6 (or grounded nicely on y = 0).

AVAILABLE TOOLKIT INSIDE \`builderCode\`:
- \`THREE\`: Full Three.js namespace.
- \`root\`: THREE.Group already in the lit WebGL2 PBR studio scene. Add all meshes/groups to \`root\`.
- \`params\`: Initial numeric control values keyed by your \`controls[].key\`.
- \`utils.sculptSphere(radius, widthSegs, heightSegs, (x,y,z,nx,ny,nz) => [x2,y2,z2])\`: Sculpt any organic organ, planet with canyons/volcanoes, cell membrane, skull, or brain with real vertex deformation and recomputed normals!
- \`utils.sculptCylinder(rTop, rBottom, height, radSegs, heightSegs, (x,y,z,angle,yn) => [x2,y2,z2])\`: Sculpt organic trunks, bone shafts, tree bark, or grooved hulls!
- \`utils.createTube(pointsArray, radius, mat, { addRim, closed })\`: Smooth CatmullRomCurve3 vessels, arteries, cables, pipes, coolant lines, neural axons, or trusses!
- \`utils.createLathe([[r, y], ...], segments, mat)\`: Precision curved engine bells, lenses, flasks, domes, dishes, bells, or chambers!
- \`utils.createHelix(radius, height, turns, tubeRadius, mat)\`: Smooth 3D solenoid coils, springs, DNA strands, or magnetic flux coils!
- \`utils.createMaterial({ color, emissive, emissiveIntensity, roughness, metalness, clearcoat, transmission, thickness, opacity, texture, doubleSided })\`: Builds PBR MeshPhysicalMaterial! Valid textures: 'none', 'myocardium', 'mars_craters', 'earth_continents', 'volcano_rock', 'lava_glow', 'gas_bands', 'brushed_metal', 'solar_plasma', 'wood_grain', 'polished_chrome', 'copper_coil'.
- \`utils.createParticleFlow(count, { origin, direction, spread, speed, gravity, size, colorStart, colorEnd, linkedParam })\`: Adds animated InstancedMesh particles (blood cells, photons, plasma, sparks, exhaust)!
- \`utils.tagLayer(obj, 'outer' | 'internal' | 'field')\`: Enables X-Ray / Dissection layer toggles!

ANIMATION HOOK:
At the end of \`builderCode\`, ALWAYS define:
\`function update(dt, elapsed, params) { ... }\`
so objects rotate, pulse, beat, orbit, vibrate, or respond smoothly in real time to every slider in \`controls[]\`!

STRICT RULES FOR \`builderCode\`:
- Keep \`builderCode\` 100% valid, bug-free ES6 JavaScript (no TypeScript types, no imports, no DOM/window access).
- Every variable referenced in \`update()\` must be declared in \`builderCode\`.
- Always check \`params.yourKey ?? defaultValue\` cleanly inside \`update()\`.
- Construct at least 12\u201330 sculpted sub-elements grouped cleanly into \`THREE.Group\`s so Exploded View and Cross-Section Slicing look incredible!
- Always create 3\u20135 accurate \`hotspots\` matching real world positions inside \`root\`!`;
var NVIDIA_ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions";
var NVIDIA_MODELS = (process.env.NVIDIA_MODELS || "nvidia/nemotron-3.5-bolt-e4b,mistralai/mistral-large-4-1t-a52b").split(",").map((m) => m.trim()).filter(Boolean);
var NVIDIA_JSON_CONTRACT = `Return ONLY raw valid JSON (no markdown fences) with keys: title, subtitle, category, explanation, funFact, equations (array of {label,formula,description}), controls (array of {key,label,unit,min,max,step,defaultValue}), hotspots (array of {id,number,label,role,description,position:[x,y,z],cameraPos:[x,y,z],lookAt:[x,y,z]}), cameraDistance, cameraHeight, showGrid, showStars, accentHex, secondaryHex, builderCode.
builderCode must be valid ES6 JavaScript using only THREE, root, params and utils, must add at least 12 meshes to root, and must end with: function update(dt, elapsed, params) { }`;
async function generateWithNvidia(prompt) {
  const key = process.env.NVIDIA_API_KEY;
  if (!key || key.length < 20) return null;
  for (const model of NVIDIA_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 13e4);
      const res = await fetch(NVIDIA_ENDPOINT, {
        method: "POST",
        signal: controller.signal,
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: `${SYSTEM_INSTRUCTION}

${NVIDIA_JSON_CONTRACT}` },
            { role: "user", content: expandUserPromptFor3DArchitect(prompt) }
          ],
          temperature: 0.45,
          max_tokens: 8e3,
          response_format: { type: "json_object" }
        })
      });
      clearTimeout(timer);
      if (!res.ok) {
        console.warn(`[Physica360 AI] NVIDIA ${model} HTTP ${res.status}`);
        continue;
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content ?? "";
      if (text && text.trim().length > 200) return { text, model };
    } catch (err) {
      console.warn(`[Physica360 AI] NVIDIA ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }
  return null;
}
function extractApiErrorDetails(err) {
  const rawMessage = err instanceof Error ? err.message : String(err ?? "Unknown API error");
  const rawStatus = err?.status;
  let parsedMsg = rawMessage;
  let parsedStatus = typeof rawStatus === "number" && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  let parsedCode;
  const jsonStart = rawMessage.indexOf("{");
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart));
      if (parsed?.error) {
        if (typeof parsed.error.message === "string" && parsed.error.message.trim()) {
          parsedMsg = parsed.error.message.trim();
        }
        if (typeof parsed.error.code === "number" && parsed.error.code >= 400 && parsed.error.code < 600) {
          parsedStatus = parsed.error.code;
        }
        if (typeof parsed.error.status === "string") {
          parsedCode = parsed.error.status;
        }
      }
    } catch {
    }
  }
  if (parsedStatus === 400 || parsedStatus === 401 || parsedStatus === 403 || /API_KEY_INVALID|UNAUTHENTICATED|API key not valid|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      httpStatus: parsedStatus === 500 ? 401 : parsedStatus,
      message: `API Key / Permission Error (${parsedCode ?? parsedStatus}): ${parsedMsg}`,
      code: parsedCode ?? "UNAUTHENTICATED"
    };
  }
  if (parsedStatus === 429 || /RESOURCE_EXHAUSTED|QUOTA/i.test(rawMessage)) {
    return {
      httpStatus: 429,
      message: `Quota Limit Reached (429): ${parsedMsg}`,
      code: parsedCode ?? "RESOURCE_EXHAUSTED"
    };
  }
  if (parsedStatus === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      httpStatus: 404,
      message: `Model Not Found (404): ${parsedMsg}`,
      code: parsedCode ?? "NOT_FOUND"
    };
  }
  return {
    httpStatus: parsedStatus,
    message: parsedCode ? `${parsedCode} (${parsedStatus}): ${parsedMsg}` : parsedMsg,
    code: parsedCode
  };
}
function toVec3(arr, fallback) {
  if (Array.isArray(arr) && arr.length >= 3) {
    const x = Number(arr[0]);
    const y = Number(arr[1]);
    const z = Number(arr[2]);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
      return [x, y, z];
    }
  }
  return fallback;
}
function expandUserPromptFor3DArchitect(userPrompt) {
  const p = userPrompt.trim();
  const lower = p.toLowerCase();
  let scientificDomain = "Advanced Applied Physics & Engineering";
  let architecturalDirectives = "";
  if (/black\s*hole|singularity|event\s*horizon|gargantua|kerr/i.test(lower)) {
    scientificDomain = "General Relativistic Astrophysics & Spacetime Singularities";
    architecturalDirectives = `
The user is requesting a 3D Supermassive Kerr Black Hole (Gargantua General Relativistic Architecture).
You MUST design a breathtaking, mathematically rigorous 3D model featuring:
1. "Event Horizon Shadow Sphere": Center at [0, 2.8, 0], scale [1.75, 1.75, 1.75], pitch-black color "#000000", roughness 0.0, absorbing all incident light.
2. "ISCO Photon Sphere Halo": Thin torus at radius 1.85, glowing white-hot "#FFFFFF" with emissiveIntensity 3.5, representing the innermost stable circular orbit.
3. "Gravitational Lensing Upper Photon Arc": Tilted curved torus arching above the horizon (scale: [2.7, 2.7, 0.14], color "#FBBF24", emissive "#F59E0B", surfaceTexture "lava_glow"), visualizing light from the rear accretion disk bent over the top of the event horizon.
4. "Gravitational Lensing Lower Photon Arc": Symmetrical curved torus underneath (scale: [2.5, 2.5, 0.12], color "#F97316", emissive "#EA580C").
5. "Equatorial Accretion Disk (Inner High-Temp Plasma)": Wide rotating torus (scale: [3.6, 3.6, 0.12], color "#F59E0B", emissive "#D97706", surfaceTexture "lava_glow", animation spin on Y).
6. "Equatorial Accretion Disk (Outer Keplerian Ring)": Ring (scale: [3.2, 3.2, 1.0], color "#EA580C", emissive "#C2410C").
7. "Relativistic Doppler Beaming": Blue-shifted approaching plasma arc on the left side ("#38BDF8", emissive "#0284C7", intensity 2.6) and red-shifted receding plasma arc on the right side ("#B91C1C", intensity 1.2).
8. "Ergosphere Frame-Dragging Outer Boundary": Outer boundary torus at [0, 2.8, 0], scale [5.2, 5.2, 0.05], color "#7C3AED", emissive "#8B5CF6".
9. "Dual Relativistic Plasma Jets": Collimated cylinders along +Y and -Y axes (length 3.8, color "#60A5FA", emissive "#38BDF8", intensity 3.2) with synchrotron bow shock cones.
10. Particle Emitters: Accretion infall spiral particles into the singularity, plus twin relativistic jet particle streams at 0.99c.
11. Controls: blackHoleMass, kerrSpin, accretionRate, jetPower.
Equations: Schwarzschild radius r_s = 2GM/c^2, Photon sphere r_ph = 3GM/c^2, Doppler factor delta = 1/[gamma(1 - beta cos theta)].`;
  } else if (/lung|respirat|pulmon|alveol|trachea/i.test(lower)) {
    scientificDomain = "Pulmonary Anatomy & Respiratory Physiology";
    architecturalDirectives = `
The user is requesting a 3D Human Lungs & Respiratory System.
You MUST design a museum-grade anatomical dissection model featuring:
1. Cartilaginous Trachea with horizontal C-shaped rings (color "#E2E8F0", metalness 0.1).
2. Carina bifurcation splitting into left and right primary mainstem bronchi.
3. Right Lung with 3 distinct sculpted lobes (Superior, Middle, Inferior) with horizontal and oblique fissures.
4. Left Lung with 2 distinct sculpted lobes (Superior, Inferior) and the prominent anterior cardiac notch accommodating the heart.
5. Glistening pulmonary pleura physical material with clearcoat sheen (roughness 0.28, clearcoat 0.85).
6. Blue deoxygenated pulmonary artery trunk and red oxygenated pulmonary veins.
7. Dome-shaped muscular diaphragm base at the inferior boundary.
8. Synchronized breathing expansion and contraction (animation: "pulse" linked to respiration rate).
9. Particle Emitter: Dual-color oxygen (cyan/white) and carbon dioxide (amber/coral) alveolar gas exchange stream.
Controls: respirationRate (BPM), tidalVolume (L), pleuraOpacity (%).
Equations: Minute ventilation V_E = RR x V_T, Alveolar gas equation pAO2 = (Patm - PH2O)FiO2 - (pACO2/R).`;
  } else if (/heart|cardio|ventricle|aorta/i.test(lower)) {
    scientificDomain = "Cardiovascular Anatomy & Hemodynamics";
    architecturalDirectives = `
The user is requesting a 3D Human Heart & Cardiac Chamber Architecture.
You MUST design a museum-grade anatomical dissection model featuring:
1. Thick muscular Left Ventricle and Right Ventricle with anterior interventricular sulcus groove.
2. Ascending Aortic Arch curving superiorly with 3 branching brachiocephalic arteries.
3. Bifurcating Pulmonary Artery trunk and Superior Vena Cava inlet.
4. Glistening myocardium surface texture with branching coronary vascular network.
5. Realistic dual-phase cardiac cycle systole/diastole contraction (animation: "pulse" at 60-80 BPM).
6. High-velocity blood flow particle streams traversing chambers.
Controls: heartRate (BPM), strokeVolume (mL), vascularResistance.
Equations: Cardiac Output CO = HR x SV, Hemodynamic Ohm's Law Delta_P = Q x R.`;
  } else if (/fusion|tokamak|iter|plasma\s*reactor|stellarator/i.test(lower)) {
    scientificDomain = "Nuclear Fusion & Magnetic Confinement Plasma Physics";
    architecturalDirectives = `
The user is requesting a 3D Tokamak Magnetic Confinement Fusion Reactor (ITER style).
You MUST design an advanced nuclear engineering specimen featuring:
1. Toroidal Vacuum Vessel (hollow D-shaped torus cross section, brushed metal "#475569").
2. 18 D-shaped Superconducting Toroidal Field Coils encircling the torus (color "#D97706", surfaceTexture "copper_coil").
3. Central Solenoid induction magnet pillar at [0, 2.8, 0] providing inductive plasma current drive.
4. Swirling, ultra-hot Deuterium-Tritium Fusion Plasma Torus inside the chamber glowing incandescent violet-cyan ("#C084FC", emissive "#818CF8", intensity 2.5, animation spin).
5. Upper and lower Divertor Target Plates for exhaust heat extraction and helium ash removal.
6. Cryostat outer vacuum containment structure with cryogenic cooling lines.
7. Particle Emitter: High-energy 14.1 MeV fusion neutron flux and magnetic helical plasma drift.
Controls: magneticFieldB (Tesla), plasmaCurrent (MA), coreTempKeV (keV), confinementTau (s).
Equations: Lawson Criterion n x T x tau_E >= 3x10^21 keV s/m^3, Fusion reaction D + T -> 4He (3.5 MeV) + n (14.1 MeV).`;
  } else if (/quantum\s*comp|qubit|superconduct/i.test(lower)) {
    scientificDomain = "Superconducting Quantum Computing & Cryogenics";
    architecturalDirectives = `
The user is requesting a 3D Superconducting Quantum Computer Dilution Refrigerator ("Golden Chandelier").
You MUST design a breathtaking quantum engineering specimen featuring:
1. Multi-tier concentric gold-plated thermal radiation shields and staging plates (50K, 4K, 1K, 100mK, 15mK) descending vertically along Y.
2. Helical braided coaxial microwave RF wiring looms routing control pulses down to the processor.
3. Central stainless steel and titanium support structural columns with polished chrome collars.
4. Bottom Mixing Chamber containing the superconducting Quantum Processor Unit (QPU) silicon die with glowing Josephson junction transmon qubits.
5. Cryogenic vacuum flange top mounting plate.
6. Particle Emitter: Glowing microwave control photon pulses and quantum coherence probability clouds.
Controls: qubitCount, coherenceTimeT1 (us), gateFidelity (%), baseTempMillikelvin (mK).
Equations: Transmon Hamiltonian H = 4E_C(n - n_g)^2 - E_J cos(phi), Bloch sphere state |psi> = cos(theta/2)|0> + e^(i phi)sin(theta/2)|1>.`;
  } else if (/jet\s*engine|turbofan|turbine|airplane\s*engine/i.test(lower)) {
    scientificDomain = "Aerospace Propulsion & Gas Turbine Engineering";
    architecturalDirectives = `
The user is requesting a 3D High-Bypass Turbofan Jet Engine.
You MUST design a cutaway aerospace propulsion specimen featuring:
1. Outer Aerodynamic Nacelle Cowling in cutaway view revealing internal stages.
2. Titanium Front Fan stage with 24 curved wide-chord fan blades spinning at high RPM.
3. Low-Pressure and High-Pressure Axial Compressor multistage disks.
4. Annular Combustion Chamber with circular array of fuel spray nozzles glowing hot orange-red.
5. High-Pressure and Low-Pressure Turbine blade disks extracting energy to drive the shaft.
6. Central titanium spinner nose cone with spiral swirl painted indicator.
7. Dual-spool concentric central drive shafts.
8. Convergent Core Exhaust Nozzle and bypass duct.
9. Particle Emitter: Supersonic exhaust jet plume with Mach expansion diamonds.
Controls: throttlePercent (%), bypassRatio, turbineInletTemp (K), compressionRatio.
Equations: Net Thrust F_net = m_dot_core x v_core + m_dot_bypass x v_bypass - m_dot_air x v_0, Brayton cycle efficiency eta = 1 - (1 / r_p^((gamma-1)/gamma)).`;
  } else if (/solar\s*system|planet.*orbit|heliocentric/i.test(lower)) {
    scientificDomain = "Heliocentric Planetary Astronomy";
    architecturalDirectives = `
The user is requesting a 3D Heliocentric Solar System & Planetary Orbits.
You MUST design an astronomical simulation featuring:
1. Central Glowing Sun: sphere at [0, 2.5, 0], scale [2.2, 2.2, 2.2], surfaceTexture "solar_plasma", emissive "#F59E0B", intensity 2.5.
2. Concentric Keplerian orbital rings on the ecliptic plane.
3. Terrestrial planets: Mercury, Venus (golden atmosphere), Earth (with Moon), Mars (craters and polar caps).
4. Gas Giants: Jupiter (banded gas giant with Great Red Spot), Saturn (glorious multi-ring torus).
5. Distinct orbital inclinations and orbital speeds (animation: "orbit" around Sun).
6. Particle Emitter: Solar wind coronal mass ejection streaming outward into interplanetary space.
Controls: orbitalSpeedScale, timeWarp, gravityG, solarRadiationFlux.
Equations: Kepler's Third Law T^2 = (4 pi^2 / GM) a^3, Newton's Gravitation F = G m1 m2 / r^2.`;
  } else {
    scientificDomain = "Advanced 3D STEM Physics & Engineering";
    architecturalDirectives = `
The user prompt is: "${p}".
You MUST construct a comprehensive, multi-component 3D model with 10 to 16 distinct geometric parts.
NEVER return a simple single shape or a generic nozzle with rings!
Break down "${p}" into its authentic physical sub-assemblies:
- Heavy structural base, pedestal, or mounting chassis grounding the apparatus at y=0.
- Central primary operational mechanism, reaction vessel, or anatomical organ at y=2.5 to 3.5.
- Moving internal or external sub-assemblies with realistic animations (spin, orbit, pulse, or bob).
- Connective conduits, structural trusses, piping, coils, or sensory arrays.
- Rich PBR materials: physical metallicity, tuned roughness, clearcoat sheens, and vibrant emissive glow accents.
- 3 to 4 interactive control sliders with real-world physical units.
- Authentic governing scientific equations in clean Unicode.
- 1 to 2 dynamic particle emitters visualizing energy, fluid, matter, or radiation flow.`;
  }
  return `### KINETIX 3D ARCHITECTURAL SYNTHESIS BRIEF
**User Prompt:** "${p}"
**Scientific Domain:** ${scientificDomain}

**Architectural Directives:**
${architecturalDirectives.trim()}

**Strict Output Constraint:**
Return a complete, valid JSON object matching the schema. Write rich, clean ES6 Three.js sculpting code in \`builderCode\` creating 12 to 30 detailed sculpted sub-elements inside \`root\` (using \`utils.sculptSphere\`, \`utils.createTube\`, \`utils.createLathe\`, \`utils.createMaterial\`, \`utils.createParticleFlow\`) and ending with \`function update(dt, elapsed, params) { ... }\`. Also provide 3 to 5 accurate \`hotspots\`.
Every named part must be a separate mesh with a fitting shape (pulley = cylinder/torus with rope as a tube, frame = boxes, weight = box/cylinder). Never replace a part with a plain sphere.`;
}
var DEFAULT_GEMINI_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash"
];
function getConfiguredModelCascade() {
  const raw = (process.env.GEMINI_MODELS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const list = raw.length > 0 ? raw : DEFAULT_GEMINI_MODELS;
  return list.map((model) => ({
    model,
    useThinking: false,
    useSchema: !model.startsWith("gemma-"),
    // A full 3D scene is a large JSON payload; 14s was cutting working models off.
    timeoutMs: model.includes("lite") ? 7e4 : 3e4
  }));
}
async function researchSubjectWithWebSearch(ai, prompt) {
  const searchPrompt = `You are a Principal Scientific & Mechanical Illustrator. Use Google Search to research the real-world physical appearance, anatomy, engineering components, proportions, silhouettes, colors, and surface textures of: "${prompt}".

List a precise 12-to-20 part 3D sculptural breakdown so a Three.js artist can build an unmistakable, museum-grade 3D model (like an anatomical heart or cutaway engine):
1. Overall silhouette, bounding dimensions (approx 4 to 7 units wide/tall), and vertical/horizontal orientation.
2. Exact named structural components, how they connect physically, and their Three.js geometry primitives (sculptSphere, createLathe, createTube, createHelix, CylinderGeometry, TorusGeometry, ExtrudeGeometry).
3. Realistic material palette (hex colors, roughness, metalness, translucency; NO giant white glowing spheres!).
4. Dynamic motion/kinematics (how parts should animate in update(dt, elapsed, params)).`;
  const searchModels = ["gemini-3.8-flash", "gemini-3.6-flash"];
  for (const m of searchModels) {
    try {
      const searchCall = ai.models.generateContent({
        model: m,
        contents: searchPrompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      const timeoutPromise = new Promise(
        (_, reject) => setTimeout(() => reject(new Error("Web search timeout")), 5500)
      );
      const res = await Promise.race([searchCall, timeoutPromise]);
      const notes = (res.text ?? "").trim();
      if (notes.length > 80) {
        console.log(`[Physica360 Web Research] Grounded "${prompt}" via ${m} (${notes.length} chars).`);
        return notes.slice(0, 3200);
      }
    } catch (e) {
      const details = extractApiErrorDetails(e);
      console.warn(`[Physica360 Web Research] ${m} skipped (${details.httpStatus}): ${details.message}`);
    }
  }
  return "";
}
function evaluateBuilderQuality(code) {
  const trimmed = code.trim();
  if (trimmed.length < 800) {
    return {
      ok: false,
      score: Math.round(trimmed.length / 800 * 30),
      meshCount: 0,
      geometryTypes: 0,
      reason: `builderCode too short (${trimmed.length} < 800 chars)`
    };
  }
  try {
    new Function(
      "THREE",
      "root",
      "params",
      "utils",
      `${trimmed}
return typeof update === "function" ? update : null;`
    );
  } catch (err) {
    return {
      ok: false,
      score: 0,
      meshCount: 0,
      geometryTypes: 0,
      reason: err instanceof Error ? err.message : "Invalid JS syntax"
    };
  }
  const meshMatches = trimmed.match(
    /new\s+THREE\.Mesh\b|utils\.(?:sculptSphere|createTube|createLathe|createHelix|createParticleFlow)\b/g
  ) || [];
  const meshCount = meshMatches.length;
  const geomPatterns = [
    /\bBoxGeometry\b/,
    /\bCylinderGeometry\b/,
    /\bSphereGeometry\b/,
    /\bTorusGeometry\b/,
    /\bConeGeometry\b/,
    /\bTubeGeometry\b/,
    /\bLatheGeometry\b/,
    /\bExtrudeGeometry\b/,
    /\bPlaneGeometry\b/,
    /\bRingGeometry\b/,
    /\bIcosahedronGeometry\b/,
    /\bOctahedronGeometry\b/,
    /\bTorusKnotGeometry\b/,
    /utils\.sculptSphere\b/,
    /utils\.createTube\b/,
    /utils\.createLathe\b/,
    /utils\.createHelix\b/
  ];
  const geometryTypes = geomPatterns.filter((rx) => rx.test(trimmed)).length;
  const sphereMatches = trimmed.match(/\bSphereGeometry\b|utils\.sculptSphere\b/g) || [];
  const sphereCount = sphereMatches.length;
  const mainlySingleSphere = meshCount <= 2 && sphereCount >= 1 || sphereCount >= Math.max(1, meshCount - 1) && geometryTypes < 3;
  const hasUpdate = /function\s+update\s*\(/.test(trimmed);
  const score = Math.min(
    100,
    Math.round(
      Math.min(35, trimmed.length / 2500 * 35) + Math.min(35, meshCount * 3.5) + Math.min(20, geometryTypes * 5) + (hasUpdate ? 10 : 0)
    )
  );
  if (meshCount < 5 || geometryTypes < 3 || mainlySingleSphere) {
    return {
      ok: false,
      score,
      meshCount,
      geometryTypes,
      reason: `Quality gate failed (chars=${trimmed.length}, meshes=${meshCount}, geomTypes=${geometryTypes}, spheres=${sphereCount})`
    };
  }
  return { ok: true, score, meshCount, geometryTypes };
}
function validateGeneratedScenePayload(rawText) {
  try {
    const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace <= firstBrace) {
      return { valid: false, qualityScore: 0, reason: "No JSON object found" };
    }
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    const code = typeof parsed.builderCode === "string" ? parsed.builderCode.trim() : "";
    const quality = evaluateBuilderQuality(code);
    if (quality.ok) {
      return { valid: true, qualityScore: quality.score };
    }
    return {
      valid: false,
      qualityScore: quality.score,
      reason: quality.reason
    };
  } catch (err) {
    return {
      valid: false,
      qualityScore: 0,
      reason: err instanceof Error ? err.message : "Invalid JSON or JS syntax"
    };
  }
}
async function generateWithRetry(ai, prompt) {
  let lastError;
  const webResearchNotes = await researchSubjectWithWebSearch(ai, prompt);
  const basePrompt = expandUserPromptFor3DArchitect(prompt);
  const fittingPrimitiveRule = "Every named part must be a separate mesh with a fitting shape (pulley = cylinder/torus with rope as a tube, frame = boxes, weight = box/cylinder). Never replace a part with a plain sphere.";
  const detailedArchitecturalPrompt = webResearchNotes ? `${basePrompt}

**WEB VISUAL RESEARCH & REAL-WORLD ANATOMY REFERENCE:**
${webResearchNotes}

**CRITICAL QUALITY RULES:**
- Build EVERY part listed in the web visual research inside \`builderCode\` (at least 12 distinct sculpted meshes/tubes/lathes in \`root\`).
- ${fittingPrimitiveRule}
- NEVER create a single glowing white sphere! Keep \`emissiveIntensity\` <= 0.75 for organs, plants, and machines so bloom never washes out the silhouette.
- Center the model cleanly around \`y = 2.5\` with total bounding size ~4-6 units.` : `${basePrompt}

**CRITICAL QUALITY RULES:**
- Build at least 12 distinct sculpted meshes/tubes/lathes in \`builderCode\`.
- ${fittingPrimitiveRule}`;
  const cascade = getConfiguredModelCascade();
  for (const candidate of cascade) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const retryBoost = attempt === 1 ? "\n\nIMPORTANT RETRY INSTRUCTION: Build every named part from fitting primitives; never use a single sphere as a placeholder." : "";
        const promptText = candidate.useSchema ? `${detailedArchitecturalPrompt}${retryBoost}` : `${SYSTEM_INSTRUCTION}

${detailedArchitecturalPrompt}${retryBoost}

IMPORTANT: Return ONLY raw valid JSON (no markdown fences) containing keys: title, subtitle, category, explanation, funFact, equations (array of {label,formula,description}), controls (array of {key,label,unit,min,max,step,defaultValue}), hotspots (array of {id,number,label,role,description,position:[x,y,z],cameraPos:[x,y,z],lookAt:[x,y,z]}), cameraDistance (12), cameraHeight (5), showGrid (true), showStars (true), accentHex, secondaryHex, builderCode (ES6 Three.js string).`;
        const callPromise = ai.models.generateContent({
          model: candidate.model,
          contents: promptText,
          config: {
            ...candidate.useSchema ? {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: CUSTOM_3D_SCENE_SCHEMA
            } : {},
            ...candidate.useThinking ? {
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.LOW
              }
            } : {}
          }
        });
        const timeoutPromise = new Promise(
          (_, reject) => setTimeout(
            () => reject(Object.assign(new Error(`${candidate.model} request timed out after ${Math.round(candidate.timeoutMs / 1e3)}s`), { status: 503 })),
            candidate.timeoutMs
          )
        );
        const response = await Promise.race([callPromise, timeoutPromise]);
        const check = validateGeneratedScenePayload(response.text ?? "");
        if (!check.valid) {
          console.warn(
            `[Physica360 AI] ${candidate.model} attempt ${attempt + 1} failed quality gate (${check.reason}); ${attempt === 0 ? "retrying with primitive instruction" : "cascading to next model"}.`
          );
          lastError = new Error(check.reason || "Quality gate failed");
          continue;
        }
        return { response, modelUsed: candidate.model, qualityScore: check.qualityScore };
      } catch (err) {
        lastError = err;
        const details = extractApiErrorDetails(err);
        console.warn(
          `[Physica360 AI] ${candidate.model} failed (HTTP ${details.httpStatus}): ${details.message}`
        );
        if (details.httpStatus === 401 || details.httpStatus === 403) {
          throw err;
        }
        if (details.httpStatus === 400 || details.httpStatus === 429 || details.httpStatus === 404 || details.httpStatus === 503) {
          break;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }
  }
  throw lastError;
}
async function startServer() {
  if (IS_PROD) {
    const missing = [];
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
      missing.push("FIREBASE_SERVICE_ACCOUNT_JSON");
    }
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey || geminiKey === "MY_GEMINI_API_KEY") {
      missing.push("GEMINI_API_KEY");
    }
    if (!process.env.OWNER_EMAILS?.trim()) {
      missing.push("OWNER_EMAILS");
    }
    if (missing.length > 0) {
      console.error(
        `[Physica360 Startup Error] Missing required production environment variable(s): ${missing.join(", ")}`
      );
    }
  }
  const { auth: adminAuth, db: firestoreDb } = initFirebaseAdmin();
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  const defaultAllowedOrigins = IS_PROD ? ["https://physica360.github.io"] : ["https://physica360.github.io", "http://localhost:3000", "http://localhost:5173"];
  const envAllowedOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
  const allowedOriginSet = new Set(
    envAllowedOrigins.length > 0 ? envAllowedOrigins : defaultAllowedOrigins
  );
  app.use((req, res, next) => {
    const origin = req.headers.origin?.replace(/\/+$/, "");
    if (origin && allowedOriginSet.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    }
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.use((_req, res, next) => {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://*.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com wss://*.firebaseio.com",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://*.google.com",
        "worker-src 'self' blob:"
      ].join("; ")
    );
    next();
  });
  app.get("/api/health", (_req, res) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      version: "2026-12-01-ai-cascade-fix",
      ai: {
        geminiKeyConfigured: Boolean(key && key !== "MY_GEMINI_API_KEY"),
        models: getConfiguredModelCascade().map((m) => m.model),
        nvidiaConfigured: Boolean(process.env.NVIDIA_API_KEY && process.env.NVIDIA_API_KEY.length > 20)
      },
      firebase: Boolean(firestoreDb)
    });
  });
  const normalizePrompt = (p) => p.toLowerCase().trim().replace(/[^a-z0-9]/g, " ");
  const OWNER_EMAIL_SET = new Set(
    (process.env.OWNER_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const isOwnerEmail = (em) => Boolean(em && OWNER_EMAIL_SET.has(em.trim().toLowerCase()));
  let sitemapCache = null;
  const invalidateSitemapCache = () => {
    sitemapCache = null;
  };
  async function verifyAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match || !match[1]) {
      res.status(401).json({ error: "Authentication required (missing Bearer token)." });
      return;
    }
    if (!adminAuth) {
      res.status(401).json({ error: "Firebase Admin SDK is not configured on the server." });
      return;
    }
    try {
      const decoded = await adminAuth.verifyIdToken(match[1]);
      if (!decoded.email || decoded.email_verified !== true) {
        res.status(401).json({ error: "Verified email required." });
        return;
      }
      req.authUser = {
        uid: decoded.uid,
        email: decoded.email,
        name: typeof decoded.name === "string" ? decoded.name : decoded.email.split("@")[0],
        avatar: typeof decoded.picture === "string" ? decoded.picture : ""
      };
      next();
    } catch {
      res.status(401).json({ error: "Invalid or expired authentication token." });
    }
  }
  function requireOwner(req, res, next) {
    if (!req.authUser || !isOwnerEmail(req.authUser.email)) {
      res.status(403).json({ error: "Forbidden: Owner privileges required." });
      return;
    }
    next();
  }
  async function writeAuditLog(action, targetId, actor) {
    if (!firestoreDb) return;
    try {
      await firestoreDb.collection("auditLog").add({
        uid: actor.uid,
        email: actor.email,
        action,
        id: targetId,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (err) {
      console.warn("[KINETIX 3D AuditLog] Failed to write:", err);
    }
  }
  async function pingIndexNow(urlList) {
    const key = process.env.INDEXNOW_KEY?.trim();
    if (!key || urlList.length === 0) return;
    try {
      const host = new URL(SITE_URL2).host;
      await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key,
          keyLocation: `${SITE_URL2}/${key}.txt`,
          urlList
        })
      });
    } catch {
    }
  }
  app.get("/api/me", verifyAuth, async (req, res) => {
    const authUser = req.authUser;
    const isOwner = isOwnerEmail(authUser.email);
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    try {
      const userRef = firestoreDb.collection("users").doc(authUser.uid);
      const snap = await userRef.get();
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      if (!snap.exists) {
        const newDoc = {
          uid: authUser.uid,
          email: authUser.email,
          name: authUser.name,
          avatar: authUser.avatar,
          plan: isOwner ? "owner" : "free",
          credits: isOwner ? 999999999 : 500,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        await userRef.set(newDoc);
        res.json({
          uid: newDoc.uid,
          email: newDoc.email,
          name: newDoc.name,
          avatar: newDoc.avatar,
          plan: newDoc.plan,
          credits: newDoc.credits,
          isOwner
        });
        return;
      }
      const data = snap.data() || {};
      const plan = isOwner ? "owner" : data.plan || "free";
      const credits = isOwner ? 999999999 : typeof data.credits === "number" ? data.credits : 500;
      if (isOwner && (data.plan !== "owner" || data.credits !== 999999999)) {
        await userRef.set({ plan: "owner", credits: 999999999, updatedAt: nowIso }, { merge: true });
      }
      res.json({
        uid: authUser.uid,
        email: authUser.email,
        name: data.name || authUser.name,
        avatar: data.avatar || authUser.avatar,
        plan,
        credits,
        isOwner
      });
    } catch (err) {
      console.error("[/api/me] Firestore error:", err);
      res.status(500).json({ error: "Failed to load user profile." });
    }
  });
  app.get("/api/user/simulations", verifyAuth, async (req, res) => {
    if (!firestoreDb) {
      res.json({ simulations: [] });
      return;
    }
    try {
      const snap = await firestoreDb.collection("userSimulations").where("uid", "==", req.authUser.uid).limit(30).get();
      const simulations = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ simulations });
    } catch (err) {
      console.error("[GET /api/user/simulations]", err);
      res.status(500).json({ error: "Failed to fetch saved simulations." });
    }
  });
  app.post("/api/user/simulations", verifyAuth, async (req, res) => {
    const { simulation } = req.body || {};
    if (!simulation || typeof simulation !== "object" || !simulation.title) {
      res.status(400).json({ error: "Missing simulation data" });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    try {
      const docId = String(simulation.id || `sim_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100);
      const entry = {
        ...simulation,
        id: docId,
        uid: req.authUser.uid,
        savedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await firestoreDb.collection("userSimulations").doc(docId).set(entry, { merge: true });
      res.json({ ok: true, simulation: entry });
    } catch (err) {
      console.error("[POST /api/user/simulations]", err);
      res.status(500).json({ error: "Failed to save simulation." });
    }
  });
  app.get("/api/admin/models", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    if (!firestoreDb) {
      res.json({ models: [] });
      return;
    }
    try {
      const snap = await firestoreDb.collection("siteModels").where("active", "==", true).get();
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      res.json({ models });
    } catch (err) {
      console.error("[GET /api/admin/models]", err);
      res.json({ models: [] });
    }
  });
  app.post("/api/admin/models", verifyAuth, requireOwner, async (req, res) => {
    const { model } = req.body || {};
    if (!model || typeof model !== "object") {
      res.status(400).json({ error: "Invalid model payload." });
      return;
    }
    const cleanTitle = typeof model.title === "string" ? model.title.trim() : "";
    const cleanCode = typeof model.generatedCode === "string" ? model.generatedCode : "";
    if (cleanTitle.length < 1 || cleanTitle.length > 120) {
      res.status(400).json({ error: "Model title must be 1 to 120 characters." });
      return;
    }
    if (cleanCode.length < 30 || cleanCode.length > 204800) {
      res.status(400).json({ error: "Three.js builder code must be between 30 bytes and 200 KB." });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const rawId = typeof model.id === "string" && model.id.trim() ? model.id.trim() : `admin-${toSlug2(cleanTitle)}-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
    const slug = toSlug2(typeof model.slug === "string" && model.slug ? model.slug : cleanTitle) || id;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const rawThumb = typeof model.thumbnail === "string" ? model.thumbnail.trim() : "";
    const allowedEntry = {
      id,
      slug,
      title: cleanTitle,
      subtitle: typeof model.subtitle === "string" ? model.subtitle.slice(0, 260) : "",
      category: typeof model.category === "string" ? model.category.slice(0, 60) : "Engineering",
      archetype: "custom_procedural",
      explanation: typeof model.explanation === "string" ? model.explanation.slice(0, 4e3) : "",
      funFact: typeof model.funFact === "string" ? model.funFact.slice(0, 1e3) : "",
      equations: Array.isArray(model.equations) ? model.equations.slice(0, 8) : [],
      controls: Array.isArray(model.controls) ? model.controls.slice(0, 6) : [],
      hotspots: Array.isArray(model.hotspots) ? model.hotspots.slice(0, 8) : [],
      cameraDistance: typeof model.cameraDistance === "number" ? Math.min(50, Math.max(2, model.cameraDistance)) : 11,
      cameraHeight: typeof model.cameraHeight === "number" ? Math.min(30, Math.max(0.5, model.cameraHeight)) : 4.2,
      theme: model.theme && typeof model.theme === "object" ? model.theme : { accentHex: "#38BDF8", secondaryHex: "#A855F7", backgroundHex: "#06060C", showGrid: true, showStars: true },
      initialParams: model.initialParams && typeof model.initialParams === "object" ? model.initialParams : { driveSpeed: 1, oscAmp: 1 },
      generatedCode: cleanCode,
      ...rawThumb ? { thumbnail: rawThumb } : {},
      isAdminAdded: true,
      active: true,
      createdAt: typeof model.createdAt === "string" ? model.createdAt : nowIso,
      updatedAt: nowIso
    };
    const docBytes = Buffer.byteLength(JSON.stringify(allowedEntry), "utf8");
    if (docBytes > 8e5) {
      res.status(400).json({
        error: `Model document is too large (${Math.round(docBytes / 1024)} KB > 800 KB limit). Compress or use a smaller thumbnail.`
      });
      return;
    }
    try {
      await firestoreDb.collection("siteModels").doc(id).set(allowedEntry, { merge: true });
      await writeAuditLog("upsert_model", id, req.authUser);
      invalidateSitemapCache();
      void pingIndexNow([`${SITE_URL2}/model/${slug}`, `${SITE_URL2}/library`]);
      const snap = await firestoreDb.collection("siteModels").where("active", "==", true).get();
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, model: allowedEntry, models });
    } catch (err) {
      console.error("[POST /api/admin/models]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save model to Firestore: ${detail}` });
    }
  });
  app.delete("/api/admin/models/:id", verifyAuth, requireOwner, async (req, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const id = String(req.params.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!id) {
      res.status(400).json({ error: "Invalid model id." });
      return;
    }
    try {
      await firestoreDb.collection("siteModels").doc(id).delete();
      await writeAuditLog("delete_model", id, req.authUser);
      invalidateSitemapCache();
      const snap = await firestoreDb.collection("siteModels").where("active", "==", true).get();
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, models });
    } catch (err) {
      console.error("[DELETE /api/admin/models]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete model: ${detail}` });
    }
  });
  app.get("/api/admin/working-models", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    if (!firestoreDb) {
      res.json({ workingModels: [] });
      return;
    }
    try {
      const snap = await firestoreDb.collection("workingModels").where("active", "==", true).get();
      const workingModels = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      res.json({ workingModels });
    } catch (err) {
      console.error("[GET /api/admin/working-models]", err);
      res.json({ workingModels: [] });
    }
  });
  app.post("/api/admin/working-models/analyze", verifyAuth, requireOwner, async (req, res) => {
    const { title = "", topic = "Mechanics", classLevel = "Class 10", notes = "", generatedCode = "" } = req.body || {};
    const cleanCode = typeof generatedCode === "string" ? generatedCode.slice(0, 48e3) : "";
    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const fallbackAnalysis = () => {
      const safeTitle = cleanTitle || "Custom Science Working Model";
      return {
        title: safeTitle,
        subtitle: `Interactive 3D ${topic} Exhibition Rig`,
        topic,
        classLevel,
        classBand: classLevel === "Class 11" || classLevel === "Class 12" ? "Class 11\u201312" : "Class 8\u201310",
        estimatedCostInr: 650,
        costRangeLabel: "\u20B9650",
        costTier: "500-1000",
        buildTimeMinutes: 120,
        buildTimeLabel: "2 hrs",
        buildTimeTier: "quick",
        difficulty: "Intermediate",
        summary: notes || `Hands-on ${topic.toLowerCase()} working model demonstrating core physical principles with real-time 3D inspection.`,
        explanation: notes || `This ${safeTitle} demonstrates ${topic.toLowerCase()} concepts through interactive parameter control and exploded 3D component inspection.`,
        funFact: `Students who build physical ${topic.toLowerCase()} models retain core exam concepts up to 2x longer than passive textbook reading.`,
        equations: [
          { label: "Energy Conservation", formula: "E_in = E_out + E_loss", description: "Total energy input equals useful work plus thermal/frictional losses." }
        ],
        controls: [
          { key: "driveSpeed", label: "Drive Speed", unit: "\xD7", min: 0.2, max: 3, step: 0.1, defaultValue: 1 },
          { key: "oscAmp", label: "Amplitude / Load", unit: "\xD7", min: 0.2, max: 2.5, step: 0.1, defaultValue: 1 }
        ],
        hotspots: [
          { id: "main-assembly", number: 1, label: "Primary Assembly", role: "Core Working Mechanism", description: "Main functional hardware unit.", position: [0, 1.2, 0], cameraPos: [3.2, 2.4, 3.2], lookAt: [0, 1, 0], layerTag: "outer" }
        ],
        howItWorks: {
          overview: `Analyzed from the 3D assembly: ${safeTitle} converts input energy into observable mechanical, electrical, or chemical output.`,
          physicsSteps: [
            { title: "Input Stage", detail: "Energy enters the primary actuator or sensor module.", linkedControlKey: "driveSpeed", linkedLayer: "outer" },
            { title: "Core Transformation", detail: "Internal components process the physical signal or force.", linkedControlKey: "oscAmp", linkedLayer: "internal" },
            { title: "Observable Output", detail: "Measurable motion, light, or chemical change is produced.", linkedLayer: "field" }
          ],
          safetyNote: "Inspect all wiring and mechanical joints before powering on for exhibition."
        },
        partsList: [
          { name: "Base Plinth & Mounting Hardware", spec: "MDF / Acrylic", quantity: "1 set", estimatedInr: 180 },
          { name: "Primary Actuator / Sensor Kit", spec: "Lab-grade module", quantity: "1 set", estimatedInr: 320 },
          { name: "Power Supply & Wiring", spec: "5V\u201312V DC + jumpers", quantity: "1 set", estimatedInr: 150 }
        ],
        troubleshooting: [
          { symptom: "No response on power-up", cause: "Loose ground or reversed polarity", fix: "Verify common GND and supply polarity with a multimeter." }
        ],
        buildSteps: [
          { stepNumber: 1, title: "Mount Base & Frame", instruction: "Secure the main structural supports onto the plinth." },
          { stepNumber: 2, title: "Install Core Components", instruction: "Mount sensors, actuators, or glassware securely." },
          { stepNumber: 3, title: "Wire & Calibrate", instruction: "Connect power leads and verify smooth motion." }
        ],
        vivaQuestions: [
          { question: `What is the core scientific principle behind ${safeTitle}?`, answer: `It demonstrates ${topic.toLowerCase()} principles through controlled energy conversion and feedback.`, conceptTag: topic },
          { question: "How can you improve the efficiency of this working model?", answer: "Minimize friction, tighten electrical contacts, and calibrate sensor thresholds.", conceptTag: "Optimization" }
        ]
      };
    };
    const ai = getGeminiClient();
    if (!ai) {
      res.json({ ok: true, analysis: fallbackAnalysis(), source: "heuristic" });
      return;
    }
    try {
      const prompt = `You are Build Lab AI for Physica360, an educational 3D science exhibition platform for Class 8-12 students in India.
Analyze the following Three.js 3D model code and metadata, and generate a complete, accurate WorkingModelProject JSON specification.

Title hint: ${cleanTitle || "(derive from code)"}
Topic: ${topic}
Class Level: ${classLevel}
Admin Notes: ${notes || "(none)"}

Three.js Code:
\`\`\`js
${cleanCode}
\`\`\`

Return STRICT JSON matching these exact keys:
{
  "title": "string (3-6 words)",
  "subtitle": "string (4-8 words)",
  "topic": "Energy" | "Chemistry" | "Robotics" | "Mechanics",
  "classLevel": "Class 8" | "Class 9" | "Class 10" | "Class 11" | "Class 12",
  "classBand": "string (e.g. Class 9\u201311)",
  "estimatedCostInr": number (realistic Indian student kit cost in INR, e.g. 550),
  "costRangeLabel": "string (e.g. \u20B9550)",
  "costTier": "under-500" | "500-1000" | "1000-2000" | "above-2000",
  "buildTimeMinutes": number,
  "buildTimeLabel": "string (e.g. 2 hrs)",
  "buildTimeTier": "quick" | "half-day" | "weekend",
  "difficulty": "Beginner" | "Intermediate" | "Advanced",
  "summary": "1-2 sentence student-friendly summary",
  "explanation": "2-3 sentence scientific explanation",
  "funFact": "1 interesting real-world engineering fact",
  "equations": [{ "label": "string", "formula": "string", "description": "string" }],
  "controls": [{ "key": "driveSpeed", "label": "string", "unit": "string", "min": 0.2, "max": 3.0, "step": 0.1, "defaultValue": 1.0 }],
  "hotspots": [{ "id": "string", "number": 1, "label": "string", "role": "string", "description": "string", "position": [0, 1.2, 0], "cameraPos": [3, 2, 3], "lookAt": [0, 1, 0], "layerTag": "outer" }],
  "howItWorks": {
    "overview": "string",
    "physicsSteps": [{ "title": "string", "detail": "string", "linkedLayer": "outer" | "internal" | "field" }],
    "safetyNote": "string"
  },
  "partsList": [{ "name": "string", "spec": "string", "quantity": "string", "estimatedInr": number }],
  "troubleshooting": [{ "symptom": "string", "cause": "string", "fix": "string" }],
  "buildSteps": [{ "stepNumber": 1, "title": "string", "instruction": "string" }],
  "vivaQuestions": [{ "question": "string", "answer": "string", "conceptTag": "string" }]
}
Inspect any \`params.<name>\` used in the code's \`update()\` function and include matching keys in \`controls\`. Include 3-4 parts, 3 buildSteps, 2-3 troubleshooting items, and 3-4 teacher vivaQuestions.`;
      const aiRes = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.35
        }
      });
      const text = aiRes.text || "";
      const parsed = JSON.parse(text);
      res.json({ ok: true, analysis: parsed, source: "gemini" });
    } catch (err) {
      console.error("[POST /api/admin/working-models/analyze]", err);
      res.json({ ok: true, analysis: fallbackAnalysis(), source: "fallback" });
    }
  });
  app.post("/api/admin/working-models", verifyAuth, requireOwner, async (req, res) => {
    const { workingModel } = req.body || {};
    if (!workingModel || typeof workingModel !== "object") {
      res.status(400).json({ error: "Invalid workingModel payload." });
      return;
    }
    const cleanTitle = typeof workingModel.title === "string" ? workingModel.title.trim() : "";
    const cleanCode = typeof workingModel.spec?.generatedCode === "string" ? workingModel.spec.generatedCode : "";
    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      res.status(400).json({ error: "Title must be 2 to 120 characters." });
      return;
    }
    if (cleanCode.length < 30 || cleanCode.length > 204800) {
      res.status(400).json({ error: "Three.js builder code must be between 30 bytes and 200 KB." });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const rawId = typeof workingModel.id === "string" && workingModel.id.trim() ? workingModel.id.trim() : `wm-admin-${toSlug2(cleanTitle)}-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
    const slug = toSlug2(typeof workingModel.slug === "string" && workingModel.slug ? workingModel.slug : cleanTitle) || id;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const docData = {
      ...workingModel,
      id,
      slug,
      title: cleanTitle,
      spec: {
        ...workingModel.spec || {},
        id,
        slug,
        title: cleanTitle,
        archetype: "custom_procedural",
        generatedCode: cleanCode
      },
      isAdminAdded: true,
      active: true,
      createdAt: typeof workingModel.createdAt === "string" ? workingModel.createdAt : nowIso,
      updatedAt: nowIso
    };
    const docBytes = Buffer.byteLength(JSON.stringify(docData), "utf8");
    if (docBytes > 8e5) {
      res.status(400).json({
        error: `Document too large (${Math.round(docBytes / 1024)} KB > 800 KB). Use a smaller thumbnail.`
      });
      return;
    }
    try {
      await firestoreDb.collection("workingModels").doc(id).set(docData, { merge: true });
      await writeAuditLog("upsert_working_model", id, req.authUser);
      invalidateSitemapCache();
      const snap = await firestoreDb.collection("workingModels").where("active", "==", true).get();
      const workingModels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, model: docData, workingModels });
    } catch (err) {
      console.error("[POST /api/admin/working-models]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save working model: ${detail}` });
    }
  });
  app.delete("/api/admin/working-models/:id", verifyAuth, requireOwner, async (req, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const id = String(req.params.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!id) {
      res.status(400).json({ error: "Invalid working model id." });
      return;
    }
    try {
      await firestoreDb.collection("workingModels").doc(id).delete();
      await writeAuditLog("delete_working_model", id, req.authUser);
      invalidateSitemapCache();
      const snap = await firestoreDb.collection("workingModels").where("active", "==", true).get();
      const workingModels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, workingModels });
    } catch (err) {
      console.error("[DELETE /api/admin/working-models]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete working model: ${detail}` });
    }
  });
  app.get("/api/admin/offers", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    if (!firestoreDb) {
      res.json({ offers: DEFAULT_OFFERS });
      return;
    }
    try {
      const snap = await firestoreDb.collection("siteOffers").where("active", "==", true).get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ offers: offers.length > 0 ? offers : DEFAULT_OFFERS });
    } catch (err) {
      console.error("[GET /api/admin/offers]", err);
      res.json({ offers: DEFAULT_OFFERS });
    }
  });
  app.post("/api/admin/offers", verifyAuth, requireOwner, async (req, res) => {
    const { offer } = req.body || {};
    const cleanTitle = typeof offer?.title === "string" ? offer.title.trim() : "";
    if (cleanTitle.length < 1 || cleanTitle.length > 140) {
      res.status(400).json({ error: "Offer title must be 1 to 140 characters." });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const rawId = typeof offer.id === "string" && offer.id.trim() ? offer.id.trim() : `offer-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100);
    const entry = {
      id,
      badge: typeof offer.badge === "string" ? offer.badge.slice(0, 80) : "SPECIAL OFFER",
      title: cleanTitle,
      subtitle: typeof offer.subtitle === "string" ? offer.subtitle.slice(0, 240) : "",
      ctaText: typeof offer.ctaText === "string" ? offer.ctaText.slice(0, 40) : "Claim Offer",
      ctaAction: ["pricing", "generator", "library"].includes(offer.ctaAction) ? offer.ctaAction : "pricing",
      accentColor: typeof offer.accentColor === "string" && /^#[0-9A-Fa-f]{6}$/.test(offer.accentColor) ? offer.accentColor : "#38BDF8",
      highlightTag: typeof offer.highlightTag === "string" ? offer.highlightTag.slice(0, 24) : "PRO",
      active: offer.active !== false,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await firestoreDb.collection("siteOffers").doc(id).set(entry, { merge: true });
      await writeAuditLog("upsert_offer", id, req.authUser);
      const snap = await firestoreDb.collection("siteOffers").get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, offer: entry, offers });
    } catch (err) {
      console.error("[POST /api/admin/offers]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save offer: ${detail}` });
    }
  });
  app.delete("/api/admin/offers/:id", verifyAuth, requireOwner, async (req, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: "Firestore database unavailable." });
      return;
    }
    const id = String(req.params.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
    try {
      await firestoreDb.collection("siteOffers").doc(id).delete();
      await writeAuditLog("delete_offer", id, req.authUser);
      const snap = await firestoreDb.collection("siteOffers").get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, offers });
    } catch (err) {
      console.error("[DELETE /api/admin/offers]", err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete offer: ${detail}` });
    }
  });
  function synthesizeProceduralFallback(prompt) {
    const norm = normalizePrompt(prompt);
    const titleWords = prompt.split(" ").filter(Boolean).slice(0, 5).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    const title = titleWords.length > 3 ? titleWords : "Quantum Procedural Specimen";
    if (norm.includes("brain") || norm.includes("cortex") || norm.includes("cerebr") || norm.includes("neuron")) {
      return {
        id: "spec-human-brain",
        title: "Human Brain & Synaptic Cortex",
        subtitle: "3D cerebral hemispheres with gyri, sulci, cerebellum, brainstem, and pulsing action potentials",
        category: "Biology & Chemistry",
        archetype: "human_brain",
        explanation: "The human brain contains approximately 86 billion neurons communicating across 100 trillion synaptic junctions. The convoluted cerebral cortex maximizes surface area for cognition, motor planning, and sensory integration, while the cerebellum coordinates fine motor dexterity.",
        funFact: "Despite accounting for only about 2% of total human body mass, the brain consumes more than 20% of the body\u2019s total glucose and oxygen reserves at all times!",
        equations: [
          { label: "Hodgkin-Huxley Membrane Potential", formula: "C_m \xB7 (dV/dt) = -\u2211 I_ion + I_inj", description: "Calculates the propagation of action potentials across neural axon membranes via voltage-gated ion channels." },
          { label: "Nernst Reversal Potential", formula: "E_ion = (RT / zF) \xB7 ln([ion]_out / [ion]_in)", description: "Governs the equilibrium electrochemical gradient driving sodium and potassium flux during depolarization." }
        ],
        controls: [
          { key: "synapticRate", label: "Synaptic Firing Rate", unit: "Hz", min: 8, max: 60, step: 2, defaultValue: 40 },
          { key: "neurotransmitters", label: "Neurotransmitter Density", unit: "%", min: 20, max: 100, step: 5, defaultValue: 85 }
        ],
        cameraDistance: 6.5,
        cameraHeight: 2.2,
        theme: { accentHex: "#818CF8", secondaryHex: "#EC4899", backgroundHex: "#080812", showGrid: false, showStars: true },
        initialParams: { synapticRate: 40, neurotransmitters: 85 },
        hotspots: [
          { id: "frontal_lobe", number: 1, label: "Frontal Cortex & Prefrontal Area", role: "Executive Function & Motor Control", description: "Responsible for decision making, reasoning, working memory, and primary motor output from the precentral gyrus.", position: [0, 3.2, 1.4], cameraPos: [0, 3.4, 4.5], lookAt: [0, 3, 1] },
          { id: "longitudinal_fissure", number: 2, label: "Longitudinal Cerebral Fissure", role: "Hemispheric Separation & Falx Cerebri", description: "Deep sagittal groove separating the left and right cerebral hemispheres, connected deep inside by the corpus callosum.", position: [0, 3.6, -0.2], cameraPos: [0, 5.2, 1.8], lookAt: [0, 2.5, 0] },
          { id: "cerebellum", number: 3, label: "Cerebellar Hemispheres & Folia", role: "Motor Coordination & Timing", description: "Foliated structure containing more than half of all neurons in the central nervous system, refining precision movements.", position: [0, 1.4, -1.3], cameraPos: [0, 1.6, -4.5], lookAt: [0, 1.5, -0.8] },
          { id: "brainstem", number: 4, label: "Brainstem (Pons & Medulla)", role: "Autonomic Cardiorespiratory Center", description: "Conducts vital ascending and descending motor pathways and regulates subconscious autonomic breathing and heart rate.", position: [0, 0.8, -0.2], cameraPos: [2.5, 0.8, 3.2], lookAt: [0, 1, 0] }
        ]
      };
    }
    const isJellyfish = /jellyfish|medusa|cnidar|octopus|squid|deep.?sea/i.test(prompt);
    const isEngine = /engine|v8|v6|piston|crankshaft|combustion|motor|turbopump|apollo/i.test(prompt);
    const isBotanical = /plant|flower|botan|leaf|leaves|tree|fern|chloroplast|xylem|shrub/i.test(prompt);
    const isBio = /bio|cell|mitochond|brain|dna|organ|virus|bacter|neuro|muscle|pancreas|kidney|liver|stomach|eye/i.test(prompt);
    const isAstro = /satellit|planet|orbit|galaxy|space|star|moon|solar|rocket|telescope|nebula|comet/i.test(prompt);
    const isEnergy = /quantum|cyclotron|laser|plasma|fusion|atom|magnet|nuclear|reactor|turbine|jet/i.test(prompt);
    const accentHex = isJellyfish ? "#22D3EE" : isEngine ? "#F97316" : isBotanical ? "#22C55E" : isBio ? "#EC4899" : isAstro ? "#8B5CF6" : isEnergy ? "#06B6D4" : "#3B82F6";
    const secondaryHex = isJellyfish ? "#A855F7" : isEngine ? "#38BDF8" : isBotanical ? "#FACC15" : isBio ? "#38BDF8" : isAstro ? "#F59E0B" : isEnergy ? "#F59E0B" : "#10B981";
    const generatedCode = isJellyfish ? `
      const jelly = new THREE.Group();
      jelly.position.set(0, 3.0, 0);
      root.add(jelly);
      const bellMat = utils.createMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.42, roughness: 0.15, transmission: 0.65, thickness: 1.4, opacity: 0.78, doubleSided: true });
      const bellPts = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const r = Math.sin(t * Math.PI * 0.56) * 1.65;
        const y = Math.cos(t * Math.PI * 0.52) * 1.15;
        bellPts.push([Math.max(0.02, r), y]);
      }
      const bell = utils.createLathe(bellPts, 48, bellMat);
      jelly.add(bell);
      const organMat = utils.createMaterial({ color: '#a855f7', emissive: '#9333ea', emissiveIntensity: 0.55, roughness: 0.25, opacity: 0.88 });
      for (let g = 0; g < 4; g++) {
        const angle = (g / 4) * Math.PI * 2;
        const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 14, 28), organMat);
        lobe.position.set(Math.cos(angle) * 0.42, 0.38, Math.sin(angle) * 0.42);
        lobe.rotation.x = Math.PI / 2;
        utils.tagLayer(lobe, 'internal');
        jelly.add(lobe);
      }
      const oralMat = utils.createMaterial({ color: '#f472b6', emissive: '#db2777', emissiveIntensity: 0.45, roughness: 0.3, opacity: 0.85 });
      const tentacles = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const pts = [];
        for (let k = 0; k <= 14; k++) {
          const t = k / 14;
          pts.push([Math.cos(a) * (0.35 + Math.sin(t * 6) * 0.14), 0.15 - t * 2.5, Math.sin(a) * (0.35 + Math.cos(t * 5) * 0.14)]);
        }
        const arm = utils.createTube(pts, 0.085, oralMat, { tubularSegments: 36, radialSegments: 10 });
        jelly.add(arm);
        tentacles.push({ mesh: arm, baseRot: a, phase: i * 0.9 });
      }
      const tentMat = utils.createMaterial({ color: '#38bdf8', emissive: '#06b6d4', emissiveIntensity: 0.5, roughness: 0.2, opacity: 0.78 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = 1.38;
        const pts = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          pts.push([Math.cos(a) * (r - t * 0.25 + Math.sin(t * 7 + i) * 0.18), -0.05 - t * 3.1, Math.sin(a) * (r - t * 0.25 + Math.cos(t * 6 + i) * 0.18)]);
        }
        const tent = utils.createTube(pts, 0.028, tentMat, { tubularSegments: 32, radialSegments: 8 });
        jelly.add(tent);
        tentacles.push({ mesh: tent, baseRot: a, phase: i * 0.45 });
      }
      utils.createParticleFlow(70, { origin: [0, 2.2, 0], direction: [0, 0.35, 0], spread: 2.2, speed: 0.6, gravity: 0, size: 0.055, colorStart: '#38bdf8', colorEnd: '#c084fc', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        const pulse = Math.sin(elapsed * 2.6 * s);
        bell.scale.set(1 + pulse * 0.11 * amp, 1 - pulse * 0.12 * amp, 1 + pulse * 0.11 * amp);
        jelly.position.y = 3.0 + Math.sin(elapsed * 2.6 * s - 0.5) * 0.28 * amp;
        jelly.rotation.y += dt * 0.22 * s;
        tentacles.forEach((t, idx) => {
          t.mesh.rotation.z = Math.sin(elapsed * 2.2 * s + t.phase) * 0.09 * amp;
          t.mesh.rotation.x = Math.cos(elapsed * 1.9 * s + idx * 0.3) * 0.07 * amp;
        });
      }
    ` : isEngine ? `
      const engine = new THREE.Group();
      engine.position.set(0, 2.4, 0);
      root.add(engine);
      const blockMat = utils.createMaterial({ color: '#475569', metalness: 0.78, roughness: 0.32, clearcoat: 0.3 });
      const chromeMat = utils.createMaterial({ color: '#e2e8f0', metalness: 0.94, roughness: 0.14 });
      const exhaustMat = utils.createMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.45, metalness: 0.75, roughness: 0.28 });
      const intakeMat = utils.createMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.42 });
      const crankcase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 3.2), blockMat);
      crankcase.position.y = -0.35;
      utils.tagLayer(crankcase, 'outer');
      engine.add(crankcase);
      const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 20), chromeMat);
      crank.rotation.x = Math.PI / 2;
      crank.position.y = -0.35;
      utils.tagLayer(crank, 'internal');
      engine.add(crank);
      const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.2, 36), chromeMat);
      flywheel.rotation.x = Math.PI / 2;
      flywheel.position.set(0, -0.35, -1.85);
      engine.add(flywheel);
      const pistons = [];
      for (let bank = -1; bank <= 1; bank += 2) {
        const tilt = bank * (Math.PI / 4);
        const bankGroup = new THREE.Group();
        bankGroup.rotation.z = -tilt;
        engine.add(bankGroup);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 3.05), blockMat);
        head.position.set(0, 1.38, 0);
        utils.tagLayer(head, 'outer');
        bankGroup.add(head);
        for (let c = 0; c < 4; c++) {
          const z = -1.08 + c * 0.72;
          const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 22, 1, true), utils.createMaterial({ color: '#64748b', metalness: 0.8, roughness: 0.25, opacity: 0.45, doubleSided: true }));
          sleeve.position.set(0, 0.62, z);
          bankGroup.add(sleeve);
          const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 22), chromeMat);
          piston.position.set(0, 0.6, z);
          utils.tagLayer(piston, 'internal');
          bankGroup.add(piston);
          pistons.push({ mesh: piston, phase: c * (Math.PI / 2) + (bank > 0 ? 0 : Math.PI * 0.25) });
          const pipe = utils.createTube([[bank * 0.45, 1.3, z], [bank * 1.15, 1.15, z], [bank * 1.25, 0.55, z - 0.15]], 0.09, exhaustMat, { tubularSegments: 16, radialSegments: 10 });
          bankGroup.add(pipe);
        }
      }
      const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 2.7), intakeMat);
      plenum.position.set(0, 1.48, 0);
      engine.add(plenum);
      const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.1, 24), chromeMat);
      blower.rotation.x = Math.PI / 2;
      blower.position.set(0, 1.82, 0.1);
      engine.add(blower);
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        flywheel.rotation.y += dt * 4.5 * s;
        crank.rotation.y += dt * 4.5 * s;
        pistons.forEach((p) => {
          p.mesh.position.y = 0.62 + Math.sin(elapsed * 7.5 * s + p.phase) * 0.32 * amp;
        });
        engine.rotation.y = Math.sin(elapsed * 0.35) * 0.25;
      }
    ` : isBotanical ? `
      const plant = new THREE.Group();
      plant.position.set(0, 0.6, 0);
      root.add(plant);
      const potMat = utils.createMaterial({ color: '#c26d4b', roughness: 0.72, metalness: 0.05 });
      const pot = utils.createLathe([[0.01, 0], [0.85, 0], [1.12, 1.25], [1.22, 1.32], [1.16, 1.42], [0.98, 1.42], [0.95, 1.2]], 36, potMat);
      plant.add(pot);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.96, 0.16, 32), utils.createMaterial({ color: '#3b2416', roughness: 0.95 }));
      soil.position.y = 1.22;
      plant.add(soil);
      const stemMat = utils.createMaterial({ color: '#15803d', roughness: 0.45, clearcoat: 0.2 });
      const stem = utils.createTube([[0, 1.25, 0], [0.12, 2.2, 0.08], [-0.08, 3.25, -0.06], [0.05, 4.2, 0.02]], 0.1, stemMat, { tubularSegments: 32, radialSegments: 12 });
      plant.add(stem);
      const leafMat = utils.createMaterial({ color: '#22c55e', emissive: '#14532d', emissiveIntensity: 0.25, roughness: 0.32, clearcoat: 0.45, doubleSided: true });
      const leaves = [];
      for (let i = 0; i < 10; i++) {
        const t = 0.2 + (i / 10) * 0.75;
        const angle = i * 2.399;
        const leafGeo = utils.sculptSphere(0.65, 24, 18, (x, y, z) => [x * 1.55, y * 0.09, z * 0.62]);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        const h = 1.45 + t * 2.6;
        leaf.position.set(Math.cos(angle) * 0.65, h, Math.sin(angle) * 0.65);
        leaf.rotation.y = -angle;
        leaf.rotation.z = -0.35 + t * 0.15;
        plant.add(leaf);
        leaves.push(leaf);
      }
      const petalMat = utils.createMaterial({ color: '#f43f5e', emissive: '#be123c', emissiveIntensity: 0.3, roughness: 0.28, doubleSided: true });
      const bloom = new THREE.Group();
      bloom.position.set(0.05, 4.35, 0.02);
      plant.add(bloom);
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        const petal = new THREE.Mesh(utils.sculptSphere(0.38, 20, 16, (x, y, z) => [x * 1.2, y * 0.12, z * 0.65]), petalMat);
        petal.position.set(Math.cos(a) * 0.42, 0.12, Math.sin(a) * 0.42);
        petal.rotation.y = -a;
        petal.rotation.z = 0.35;
        bloom.add(petal);
      }
      const pistil = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), utils.createMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.35, roughness: 0.4 }));
      bloom.add(pistil);
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        plant.rotation.y += dt * 0.2 * s;
        leaves.forEach((l, i) => {
          l.rotation.z = (-0.35 + i * 0.012) + Math.sin(elapsed * 1.8 * s + i) * 0.06 * amp;
        });
        bloom.scale.setScalar(1 + Math.sin(elapsed * 2.0 * s) * 0.05 * amp);
      }
    ` : isBio ? `
      const group = new THREE.Group();
      group.position.set(0, 2.7, 0);
      root.add(group);
      const outerMat = utils.createMaterial({
        color: '${accentHex}',
        roughness: 0.22,
        clearcoat: 0.85,
        transmission: 0.38,
        thickness: 1.5,
        opacity: 0.72,
        doubleSided: true
      });
      const outerGeo = utils.sculptSphere(1.85, 64, 48, (x, y, z, nx, ny, nz) => {
        const stretchX = x * 1.45;
        const stretchY = y * 0.72;
        const stretchZ = z * 0.82;
        const fold = 1 + 0.08 * Math.sin(nx * 6 + ny * 4) * Math.cos(nz * 5);
        return [stretchX * fold, stretchY * fold, stretchZ * fold];
      });
      const membrane = new THREE.Mesh(outerGeo, outerMat);
      utils.tagLayer(membrane, 'outer');
      group.add(membrane);

      const innerMat = utils.createMaterial({ color: '#fb7185', emissive: '#9f1239', emissiveIntensity: 0.45, roughness: 0.35, clearcoat: 0.5 });
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const x = -1.9 + t * 3.8;
        const amp = Math.sin(t * Math.PI) * 0.65;
        pts.push([x, Math.sin(t * 24) * amp * 0.35, Math.cos(t * 18) * amp]);
      }
      const cristae = utils.createTube(pts, 0.12, innerMat, { tubularSegments: 80, radialSegments: 14 });
      utils.tagLayer(cristae, 'internal');
      group.add(cristae);

      const coreMat = utils.createMaterial({ color: '${secondaryHex}', emissive: '${secondaryHex}', emissiveIntensity: 0.9, roughness: 0.2, clearcoat: 0.9 });
      for (let k = 0; k < 5; k++) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), coreMat);
        node.position.set(-1.1 + k * 0.55, Math.sin(k * 1.4) * 0.25, Math.cos(k * 1.2) * 0.25);
        utils.tagLayer(node, 'internal');
        group.add(node);
      }
      utils.createParticleFlow(75, { origin: [0, 2.7, 0], direction: [0, 0.4, 0], spread: 1.5, speed: 0.9, gravity: 0, size: 0.06, colorStart: '#38bdf8', colorEnd: '#f43f5e', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        group.rotation.y += dt * 0.35 * s;
        const pulse = 1 + Math.sin(elapsed * 2.4 * s) * 0.045 * amp;
        group.scale.setScalar(pulse);
      }
    ` : isAstro ? `
      const sys = new THREE.Group();
      sys.position.set(0, 2.7, 0);
      root.add(sys);
      const starMat = utils.createMaterial({ color: '${secondaryHex}', emissive: '${secondaryHex}', emissiveIntensity: 1.6, roughness: 0.3, texture: 'solar_plasma' });
      const core = new THREE.Mesh(utils.sculptSphere(1.25, 56, 44, (x,y,z,nx,ny,nz) => {
        const f = 1 + 0.03 * Math.sin(nx*12+ny*9)*Math.cos(nz*10);
        return [x*f, y*f, z*f];
      }), starMat);
      sys.add(core);
      const coronaMat = utils.createMaterial({ color: '${accentHex}', emissive: '${accentHex}', emissiveIntensity: 0.8, opacity: 0.25, transparent: true, doubleSided: true });
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.52, 40, 32), coronaMat);
      utils.tagLayer(halo, 'field');
      sys.add(halo);
      const ringMat = utils.createMaterial({ color: '#c084fc', emissive: '#7c3aed', emissiveIntensity: 0.95, opacity: 0.68, doubleSided: true });
      const disk = new THREE.Mesh(new THREE.RingGeometry(1.85, 3.4, 72), ringMat);
      disk.rotation.x = Math.PI / 2 - 0.25;
      sys.add(disk);
      const moons = [];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.06, 24, 18), utils.createMaterial({ color: '#38bdf8', texture: i === 0 ? 'mars_craters' : 'earth_continents', roughness: 0.5 }));
        sys.add(m);
        moons.push({ mesh: m, r: 2.3 + i * 0.9, speed: 1.2 - i * 0.3 });
      }
      utils.createParticleFlow(90, { origin: [0, 2.7, 0], direction: [1, 0.2, 0], spread: 1.8, speed: 2.5, gravity: 0, size: 0.05, colorStart: '#fde047', colorEnd: '#8b5cf6', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        core.rotation.y += dt * 0.5 * s;
        disk.rotation.z += dt * 0.3 * s;
        moons.forEach((m, idx) => {
          const a = elapsed * m.speed * s + idx * 2.1;
          m.mesh.position.set(Math.cos(a) * m.r, Math.sin(a * 0.7) * 0.35, Math.sin(a) * m.r);
        });
      }
    ` : `
      const rig = new THREE.Group();
      root.add(rig);
      const baseMat = utils.createMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.88, texture: 'brushed_metal' });
      const copperMat = utils.createMaterial({ color: '#d97706', roughness: 0.22, metalness: 0.92, texture: 'copper_coil' });
      const chromeMat = utils.createMaterial({ color: '#f8fafc', roughness: 0.08, metalness: 0.98, texture: 'polished_chrome' });
      const plasmaMat = utils.createMaterial({ color: '${accentHex}', emissive: '${accentHex}', emissiveIntensity: 1.8, roughness: 0.2, clearcoat: 0.8 });
      const pedestal = utils.createLathe([[2.6, 0], [2.4, 0.3], [1.8, 0.48], [1.4, 0.65]], 36, baseMat);
      rig.add(pedestal);
      const rotor = new THREE.Group();
      rotor.position.set(0, 2.65, 0);
      rig.add(rotor);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 2), plasmaMat);
      utils.tagLayer(core, 'internal');
      rotor.add(core);
      const coil = utils.createHelix(1.55, 2.8, 7, 0.075, copperMat);
      coil.position.set(0, 2.65, 0);
      utils.tagLayer(coil, 'outer');
      rig.add(coil);
      const gimbal = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.09, 16, 64), chromeMat);
      gimbal.rotation.x = Math.PI / 3;
      rotor.add(gimbal);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const strut = utils.createTube([[Math.cos(a)*2.2, 0.5, Math.sin(a)*2.2], [Math.cos(a)*2.25, 2.65, Math.sin(a)*2.25], [Math.cos(a)*1.4, 4.3, Math.sin(a)*1.4]], 0.08, chromeMat);
        rig.add(strut);
      }
      utils.createParticleFlow(85, { origin: [0, 2.65, 0], direction: [0, 1, 0], spread: 0.8, speed: 2.8, gravity: 0, size: 0.06, colorStart: '#38bdf8', colorEnd: '#8b5cf6', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        rotor.rotation.y += dt * 1.1 * s;
        gimbal.rotation.z += dt * 0.7 * s;
        core.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.08 * amp);
      }
    `;
    return {
      id: `ai-proc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      subtitle: `Synthesized 3D scientific model of ${prompt}`,
      category: isBio ? "Biology & Chemistry" : isAstro ? "Space & Rockets" : isEnergy ? "Optics & Energy" : "Mechanics",
      archetype: "custom_procedural",
      explanation: `Interactive 3D simulation model synthesized for "${prompt}". Features sculpted WebGL2 geometry, physically based materials, interactive control parameters, and particle flow visualization.`,
      funFact: `Interactive 3D scientific models increase spatial retention by allowing learners to dissect layers and test variables directly.`,
      equations: [
        { label: "Kinetic Equilibrium", formula: "d\xB2r/dt\xB2 + \u03B3(dr/dt) + \u03C9\u2080\xB2r = F(t)/m", description: "Governing equation of motion with damping and driving potential" },
        { label: "Flux Density", formula: "\u03A6 = \u222E B \xB7 dA = const", description: "Conservative field flux continuity across the specimen boundary" }
      ],
      controls: [
        { key: "driveSpeed", label: "Drive Velocity", unit: "\xD7", min: 0.1, max: 3, step: 0.1, defaultValue: 1 },
        { key: "oscAmp", label: "Field Amplitude", unit: "AU", min: 0.1, max: 2, step: 0.05, defaultValue: 0.8 },
        { key: "particleRate", label: "Flux Intensity", unit: "%", min: 10, max: 100, step: 5, defaultValue: 65 }
      ],
      hotspots: [
        {
          id: "primary-core",
          number: 1,
          label: title,
          role: "Primary Specimen Core",
          description: `Sculpted central assembly for ${prompt}. Use Dissect & Slice to examine internal layers.`,
          position: [0, 2.7, 0.8],
          cameraPos: [4.2, 4, 5.2],
          lookAt: [0, 2.7, 0]
        },
        {
          id: "flux-envelope",
          number: 2,
          label: "Dynamic Field / Membrane",
          role: "Outer Boundary Layer",
          description: "Physical surface shell interacting dynamically with real-time particle flux.",
          position: [1.5, 3.2, 0.2],
          cameraPos: [5.5, 4.5, 3.8],
          lookAt: [0, 2.7, 0]
        }
      ],
      cameraDistance: 10.5,
      cameraHeight: 4.2,
      theme: {
        accentHex,
        secondaryHex,
        backgroundHex: "#06060C",
        showGrid: true,
        showStars: true
      },
      initialParams: { driveSpeed: 1, oscAmp: 0.8, particleRate: 65 },
      generatedCode,
      proceduralBlueprint: {
        parts: [],
        telemetryLabels: {
          energyLabel: "Flux Energy",
          energyUnit: "kJ",
          velocityLabel: "Angular Vel",
          velocityUnit: "rad/s",
          forceLabel: "Field Tension",
          forceUnit: "kN",
          customLabel: "3D Nodes",
          customUnit: "active"
        }
      },
      isAiGenerated: true,
      sourcePrompt: prompt
    };
  }
  const simRateBuckets = /* @__PURE__ */ new Map();
  function checkRateLimit(key, maxReq, windowMs) {
    const now = Date.now();
    const arr = (simRateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= maxReq) {
      simRateBuckets.set(key, arr);
      return false;
    }
    arr.push(now);
    simRateBuckets.set(key, arr);
    return true;
  }
  app.post("/api/simulate", verifyAuth, async (req, res) => {
    try {
      const authUser = req.authUser;
      const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
      if (!checkRateLimit(`ip:${clientIp}`, 20, 6e4) || !checkRateLimit(`uid:${authUser.uid}`, 12, 6e4)) {
        res.status(429).json({ error: "Too many generation requests. Please wait a minute and try again." });
        return;
      }
      const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      if (!prompt || prompt.length < 3) {
        res.status(400).json({
          error: "Please enter a science or physics concept (at least 3 characters)."
        });
        return;
      }
      if (prompt.length > 400) {
        res.status(400).json({
          error: "Prompt is too long. Please keep descriptions under 400 characters."
        });
        return;
      }
      const cacheKey = `v4:${normalizePrompt(prompt)}`;
      const cacheDocId = Buffer.from(cacheKey).toString("base64url").slice(0, 120);
      if (firestoreDb) {
        try {
          const cacheSnap = await firestoreDb.collection("simCache").doc(cacheDocId).get();
          const cacheData = cacheSnap.exists ? cacheSnap.data() : null;
          const cachedSpec = cacheData?.spec ?? null;
          const cachedModel = typeof cacheData?.modelUsed === "string" ? cacheData.modelUsed : "";
          const qualityCheck = cachedSpec && typeof cachedSpec.generatedCode === "string" ? evaluateBuilderQuality(cachedSpec.generatedCode) : { ok: false };
          if (cachedSpec && cachedModel !== "gemini-3.5-flash-lite" && qualityCheck.ok) {
            console.log(`[Physica360 Cache] Zero credits used! Serving "${prompt}" from Firestore v4 cache (${cachedModel}).`);
            res.json({ spec: cachedSpec, cached: true });
            return;
          }
        } catch (cacheReadErr) {
          console.warn("[Physica360 Cache] Firestore read error:", cacheReadErr);
        }
      }
      const userIsOwner = isOwnerEmail(authUser.email);
      if (!userIsOwner && firestoreDb) {
        const userSnap = await firestoreDb.collection("users").doc(authUser.uid).get();
        const userData = userSnap.data() || {};
        const currentCredits = typeof userData.credits === "number" ? userData.credits : 500;
        if (currentCredits < 1) {
          res.status(402).json({ error: "Insufficient credits. Please upgrade your plan to continue generating 3D models." });
          return;
        }
      }
      const ai = getGeminiClient();
      let spec = null;
      let modelUsed = "";
      let qualityScore = 0;
      let aiText = "";
      if (ai) {
        try {
          const result = await generateWithRetry(ai, prompt);
          aiText = result.response.text ?? "";
          modelUsed = result.modelUsed;
          qualityScore = result.qualityScore;
        } catch (geminiErr) {
          const details = extractApiErrorDetails(geminiErr);
          console.warn(`[Physica360 AI] Gemini synthesis failed (${details.httpStatus}): ${details.message}`);
        }
      }
      if (!aiText.trim()) {
        const nvidiaResult = await generateWithNvidia(prompt);
        if (nvidiaResult) {
          aiText = nvidiaResult.text;
          modelUsed = nvidiaResult.model;
          console.log(`[Physica360 AI] Falling back to NVIDIA ${nvidiaResult.model}`);
        }
      }
      if (aiText.trim()) {
        try {
          let rawText = aiText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
          const firstBrace = rawText.indexOf("{");
          const lastBrace = rawText.lastIndexOf("}");
          if (firstBrace !== -1 && lastBrace > firstBrace) {
            rawText = rawText.slice(firstBrace, lastBrace + 1);
          }
          if (rawText) {
            console.log(`[KINETIX 3D] Synthesized "${prompt}" using model: ${modelUsed}`);
            const parsed = JSON.parse(rawText);
            const initialParams = {};
            const controls = Array.isArray(parsed.controls) ? parsed.controls.slice(0, 4) : [];
            for (const ctrl of controls) {
              if (ctrl && typeof ctrl.key === "string" && typeof ctrl.defaultValue === "number") {
                initialParams[ctrl.key] = ctrl.defaultValue;
              }
            }
            const parts = Array.isArray(parsed.parts) ? parsed.parts.slice(0, 20).map((p, idx) => ({
              name: typeof p.name === "string" ? p.name : `Part ${idx + 1}`,
              geometry: typeof p.geometry === "string" ? p.geometry : "sphere",
              position: toVec3(p.position, [0, 2.5, 0]),
              rotation: toVec3(p.rotation, [0, 0, 0]),
              scale: toVec3(p.scale, [1, 1, 1]),
              color: typeof p.color === "string" && /^#[0-9A-Fa-f]{6}$/.test(p.color) ? p.color : "#F4B678",
              emissive: typeof p.emissive === "string" && /^#[0-9A-Fa-f]{6}$/.test(p.emissive) ? p.emissive : void 0,
              emissiveIntensity: typeof p.emissiveIntensity === "number" ? p.emissiveIntensity : void 0,
              roughness: typeof p.roughness === "number" ? p.roughness : 0.48,
              metalness: typeof p.metalness === "number" ? p.metalness : 0.22,
              opacity: typeof p.opacity === "number" ? p.opacity : 1,
              wireframe: Boolean(p.wireframe),
              surfaceTexture: typeof p.surfaceTexture === "string" ? p.surfaceTexture : "none",
              animation: typeof p.animationType === "string" && p.animationType !== "none" ? {
                type: p.animationType,
                axis: p.animationAxis === "x" || p.animationAxis === "z" ? p.animationAxis : "y",
                speed: typeof p.animationSpeed === "number" ? p.animationSpeed : 0.8,
                amplitude: typeof p.animationAmplitude === "number" ? p.animationAmplitude : 0.35,
                orbitRadius: typeof p.orbitRadius === "number" ? p.orbitRadius : void 0,
                orbitTilt: typeof p.orbitTilt === "number" ? p.orbitTilt : 0,
                linkedParam: typeof p.linkedParam === "string" ? p.linkedParam : void 0
              } : void 0
            })) : [];
            const emitters = Array.isArray(parsed.emitters) ? parsed.emitters.slice(0, 3).map((em, idx) => ({
              name: typeof em.name === "string" ? em.name : `Emitter ${idx + 1}`,
              style: typeof em.style === "string" ? em.style : "sparks",
              origin: toVec3(em.origin, [0, 2, 0]),
              direction: toVec3(em.direction, [0, 1, 0]),
              spread: typeof em.spread === "number" ? em.spread : 0.6,
              speed: typeof em.speed === "number" ? em.speed : 3.5,
              gravity: typeof em.gravity === "number" ? em.gravity : 4.5,
              colorStart: typeof em.colorStart === "string" && /^#[0-9A-Fa-f]{6}$/.test(em.colorStart) ? em.colorStart : "#FEF08A",
              colorEnd: typeof em.colorEnd === "string" && /^#[0-9A-Fa-f]{6}$/.test(em.colorEnd) ? em.colorEnd : "#EA580C",
              count: typeof em.count === "number" ? em.count : 75,
              size: typeof em.size === "number" ? em.size : 0.14,
              linkedParam: typeof em.linkedParam === "string" ? em.linkedParam : void 0
            })) : [];
            const hotspots = Array.isArray(parsed.hotspots) ? parsed.hotspots.slice(0, 6).map((h, idx) => ({
              id: typeof h.id === "string" ? h.id : `pin-${idx + 1}`,
              number: typeof h.number === "number" ? h.number : idx + 1,
              label: typeof h.label === "string" ? h.label : `Part ${idx + 1}`,
              role: typeof h.role === "string" ? h.role : "Component",
              description: typeof h.description === "string" ? h.description : "",
              position: toVec3(h.position, [0, 2.5, 0]),
              cameraPos: toVec3(h.cameraPos, [4, 4.5, 5]),
              lookAt: toVec3(h.lookAt, [0, 2.5, 0])
            })) : [];
            const builderCode = typeof parsed.builderCode === "string" && parsed.builderCode.trim().length > 20 ? parsed.builderCode.trim() : void 0;
            spec = {
              id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: parsed.title || "Custom 3D Model",
              subtitle: parsed.subtitle || prompt,
              category: parsed.category || "Space & Rockets",
              archetype: "custom_procedural",
              explanation: parsed.explanation || "Custom interactive 3D model synthesized live from your prompt.",
              funFact: typeof parsed.funFact === "string" && parsed.funFact.trim() ? parsed.funFact.trim() : void 0,
              equations: Array.isArray(parsed.equations) ? parsed.equations.slice(0, 3) : [],
              controls,
              hotspots,
              cameraDistance: typeof parsed.cameraDistance === "number" ? Math.min(22, Math.max(8, parsed.cameraDistance)) : 12,
              cameraHeight: typeof parsed.cameraHeight === "number" ? Math.min(13, Math.max(2.5, parsed.cameraHeight)) : 5.2,
              theme: {
                accentHex: /^#[0-9A-Fa-f]{6}$/.test(parsed.accentHex || "") ? parsed.accentHex : "#8B5CF6",
                secondaryHex: /^#[0-9A-Fa-f]{6}$/.test(parsed.secondaryHex || "") ? parsed.secondaryHex : "#38BDF8",
                backgroundHex: "#06060C",
                showGrid: Boolean(parsed.showGrid),
                showStars: Boolean(parsed.showStars)
              },
              initialParams,
              generatedCode: builderCode,
              proceduralBlueprint: {
                parts,
                emitters,
                telemetryLabels: {
                  energyLabel: "Energy",
                  energyUnit: parsed.telemetryEnergyUnit || "J",
                  velocityLabel: "Speed",
                  velocityUnit: parsed.telemetryVelocityUnit || "m/s",
                  forceLabel: "Force",
                  forceUnit: parsed.telemetryForceUnit || "N",
                  customLabel: parsed.telemetryCustomLabel || "3D Parts",
                  customUnit: parsed.telemetryCustomUnit || "meshes"
                }
              },
              isAiGenerated: true,
              sourcePrompt: prompt
            };
          }
        } catch (parseErr) {
          console.warn("[Physica360 AI] Could not parse model JSON:", parseErr);
        }
      }
      const finalQuality = spec && typeof spec.generatedCode === "string" ? evaluateBuilderQuality(spec.generatedCode) : { ok: false, score: 0, reason: "No generated model" };
      if (!spec || !finalQuality.ok) {
        const reason = !spec ? ai ? "Every Gemini model call failed" : "GEMINI_API_KEY is missing on the server" : `Generated model failed the quality gate (score ${finalQuality.score})`;
        console.warn(
          `[Physica360 AI] Rejecting response for "${prompt}" (model=${modelUsed || "none"}, quality=${finalQuality.score}, ok=${finalQuality.ok}, reason=${reason})`
        );
        res.status(503).json({
          error: "quality",
          message: `The 3D builder could not finish that model. ${reason}. Please try again, or rephrase the prompt.`,
          detail: { reason, model: modelUsed || null, quality: finalQuality.score, aiConfigured: Boolean(ai) }
        });
        return;
      }
      if (firestoreDb) {
        try {
          await firestoreDb.collection("simCache").doc(cacheDocId).set({
            cacheKey,
            spec,
            modelUsed,
            qualityScore: qualityScore || finalQuality.score,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          }, { merge: true });
        } catch (cacheErr) {
          console.warn("Failed to cache simulation in Firestore:", cacheErr);
        }
      }
      if (!userIsOwner && firestoreDb) {
        try {
          const userRef = firestoreDb.collection("users").doc(authUser.uid);
          await firestoreDb.runTransaction(async (tx) => {
            const doc = await tx.get(userRef);
            const data = doc.data() || { uid: authUser.uid, email: authUser.email, plan: "free", credits: 500 };
            const nextCredits = Math.max(0, (typeof data.credits === "number" ? data.credits : 500) - 1);
            tx.set(userRef, { ...data, credits: nextCredits, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
          });
        } catch (txErr) {
          console.warn("Credit decrement transaction warning:", txErr);
        }
      }
      res.json({ spec, cached: false, fallback: false, modelUsed, qualityScore: finalQuality.score });
    } catch (err) {
      const details = extractApiErrorDetails(err);
      console.error("[KINETIX 3D /api/simulate] Error:", details.message);
      res.status(details.httpStatus).json({
        error: details.message,
        code: details.code
      });
    }
  });
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  async function getActiveSiteModelsForSeo() {
    if (!firestoreDb) return [];
    try {
      const snap = await firestoreDb.collection("siteModels").where("active", "==", true).get();
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(
      `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin

Sitemap: ${SITE_URL2}/sitemap.xml
`
    );
  });
  app.get("/sitemap.xml", async (_req, res) => {
    const now = Date.now();
    if (sitemapCache && sitemapCache.expiresAt > now) {
      res.type("application/xml").send(sitemapCache.xml);
      return;
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const adminModels = await getActiveSiteModelsForSeo();
    const urls = [
      { loc: `${SITE_URL2}/`, lastmod: today, changefreq: "weekly", priority: "1.0", image: `${SITE_URL2}/og-default.jpg`, imageTitle: "Physica360 3D Model Explainer Studio" },
      { loc: `${SITE_URL2}/library`, lastmod: today, changefreq: "weekly", priority: "0.9" },
      { loc: `${SITE_URL2}/pricing`, lastmod: today, changefreq: "weekly", priority: "0.9" },
      { loc: `${SITE_URL2}/for-institutes`, lastmod: today, changefreq: "weekly", priority: "0.85" },
      { loc: `${SITE_URL2}/learn`, lastmod: today, changefreq: "weekly", priority: "0.85" },
      { loc: `${SITE_URL2}/docs`, lastmod: today, changefreq: "monthly", priority: "0.8" },
      { loc: `${SITE_URL2}/create`, lastmod: today, changefreq: "monthly", priority: "0.8" },
      { loc: `${SITE_URL2}/studio`, lastmod: today, changefreq: "monthly", priority: "0.7" },
      { loc: `${SITE_URL2}/about`, lastmod: today, changefreq: "monthly", priority: "0.7" },
      { loc: `${SITE_URL2}/support`, lastmod: today, changefreq: "monthly", priority: "0.7" },
      { loc: `${SITE_URL2}/privacy`, lastmod: today, changefreq: "yearly", priority: "0.3" },
      { loc: `${SITE_URL2}/terms`, lastmod: today, changefreq: "yearly", priority: "0.3" }
    ];
    for (const t of TOPICS) {
      urls.push({
        loc: `${SITE_URL2}/topics/${t.slug}`,
        lastmod: today,
        changefreq: "weekly",
        priority: "0.85"
      });
    }
    for (const g of LEARN_GUIDES) {
      urls.push({
        loc: `${SITE_URL2}/learn/${g.slug}`,
        lastmod: today,
        changefreq: "monthly",
        priority: "0.8"
      });
    }
    for (const p of SEO_CATALOG) {
      urls.push({
        loc: `${SITE_URL2}/model/${p.slug}`,
        lastmod: today,
        changefreq: "monthly",
        priority: "0.85",
        image: `${SITE_URL2}${p.ogImagePath}`,
        imageTitle: p.title
      });
    }
    for (const m of adminModels) {
      const slug = m.slug || toSlug2(m.title || m.id);
      const lastmod = typeof m.updatedAt === "string" ? m.updatedAt.slice(0, 10) : today;
      const img = typeof m.thumbnail === "string" && !m.thumbnail.startsWith("data:") ? m.thumbnail.startsWith("http") ? m.thumbnail : `${SITE_URL2}${m.thumbnail.startsWith("/") ? m.thumbnail : `/${m.thumbnail}`}` : void 0;
      urls.push({
        loc: `${SITE_URL2}/model/${slug}`,
        lastmod,
        changefreq: "weekly",
        priority: "0.8",
        image: img,
        imageTitle: m.title
      });
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${u.image ? `
    <image:image>
      <image:loc>${escapeXml(u.image)}</image:loc>${u.imageTitle ? `
      <image:title>${escapeXml(u.imageTitle)}</image:title>` : ""}
    </image:image>` : ""}
  </url>`
    ).join("\n")}
</urlset>
`;
    sitemapCache = { xml, expiresAt: now + 10 * 60 * 1e3 };
    res.type("application/xml").send(xml);
  });
  app.get("/llms.txt", async (_req, res) => {
    const adminModels = await getActiveSiteModelsForSeo();
    const allModels = [
      ...SEO_CATALOG.map((p) => ({
        title: p.title,
        slug: p.slug,
        category: p.category,
        subtitle: p.subtitle
      })),
      ...adminModels.map((m) => ({
        title: m.title,
        slug: m.slug || toSlug2(m.title || m.id),
        category: m.category || "Engineering",
        subtitle: m.subtitle || "Interactive procedural 3D exhibit"
      }))
    ];
    const byCat = /* @__PURE__ */ new Map();
    for (const item of allModels) {
      const list = byCat.get(item.category) || [];
      list.push(item);
      byCat.set(item.category, list);
    }
    let md = `# Physica360

> Interactive WebGL2 3D model explainer for physics, human anatomy, space, and engineering, plus Gemini-powered custom 3D model synthesis.

## Main pages

- [Home](${SITE_URL2}/): Interactive 3D science & engineering studio landing page
- [3D Model Library](${SITE_URL2}/library): Browse all ${allModels.length} interactive 3D exhibits
- [AI 3D Studio](${SITE_URL2}/create): Generate custom interactive 3D models from text prompts
- [Interactive 3D Sandbox](${SITE_URL2}/studio): Fullscreen WebGL2 simulation viewport with dissect & parameter controls
- [About Physica360](${SITE_URL2}/about): Mission, educational standards, and contact information

## Topics

`;
    for (const t of TOPICS) {
      md += `- [${t.name}](${SITE_URL2}/topics/${t.slug}): ${t.description}
`;
    }
    md += `
## Study Guides

`;
    for (const g of LEARN_GUIDES) {
      md += `- [${g.title}](${SITE_URL2}/learn/${g.slug}): ${g.description}
`;
    }
    md += `
## Models

`;
    for (const [cat, items] of byCat.entries()) {
      md += `### ${cat}

`;
      for (const m of items) {
        md += `- [${m.title}](${SITE_URL2}/model/${m.slug}): ${m.subtitle}
`;
      }
      md += "\n";
    }
    md += `## Optional

- [Full LLM Catalog](${SITE_URL2}/llms-full.txt): Detailed educational explanations and equations for all 3D models
- [Sitemap](${SITE_URL2}/sitemap.xml): XML sitemap of all public routes
`;
    res.type("text/plain; charset=utf-8").send(md);
  });
  app.get("/llms-full.txt", async (_req, res) => {
    const adminModels = await getActiveSiteModelsForSeo();
    let md = `# Physica360 \u2014 Full Educational Catalog

> Interactive WebGL2 3D physics, anatomy and engineering simulations, plus Gemini-powered custom 3D model generation.

## Topics

`;
    for (const t of TOPICS) {
      md += `### ${t.name}
- URL: ${SITE_URL2}/topics/${t.slug}
- Overview: ${t.intro}

`;
    }
    md += `## Study Guides

`;
    for (const g of LEARN_GUIDES) {
      md += `### ${g.title}
- URL: ${SITE_URL2}/learn/${g.slug}
- Summary: ${g.description}

`;
    }
    md += `## 3D Models

`;
    for (const p of SEO_CATALOG) {
      md += `### ${p.title}
- URL: ${SITE_URL2}/model/${p.slug}
- Category: ${p.category}
- Summary: ${p.subtitle}
- Key Equation: ${p.keyEquation}
- Explanation: ${p.explanation}

`;
    }
    for (const m of adminModels) {
      const slug = m.slug || toSlug2(m.title || m.id);
      md += `### ${m.title}
- URL: ${SITE_URL2}/model/${slug}
- Category: ${m.category || "Engineering"}
- Summary: ${m.subtitle || ""}
- Explanation: ${m.explanation || ""}

`;
    }
    res.type("text/plain; charset=utf-8").send(md);
  });
  app.get("/BingSiteAuth.xml", (_req, res, next) => {
    const bingUser = process.env.BING_SITE_AUTH_USER?.trim();
    if (!bingUser) {
      next();
      return;
    }
    res.type("application/xml").send(
      `<?xml version="1.0"?>
<users>
  <user>${escapeXml(bingUser)}</user>
</users>
`
    );
  });
  app.get("/:keyFile", (req, res, next) => {
    const key = process.env.INDEXNOW_KEY?.trim();
    if (key && req.params.keyFile === `${key}.txt`) {
      res.type("text/plain").send(key);
      return;
    }
    next();
  });
  async function injectRouteSeoHtml(rawHtml, reqPath) {
    const cleanPath = reqPath.split("?")[0].replace(/\/+$/, "") || "/";
    let extraModel;
    if (cleanPath.startsWith("/model/")) {
      const slug = decodeURIComponent(cleanPath.slice("/model/".length));
      const preset = SEO_CATALOG.find((p) => p.slug === slug || p.id === slug);
      if (!preset) {
        const adminModels = await getActiveSiteModelsForSeo();
        const adminModel = adminModels.find(
          (m) => m.slug === slug || toSlug2(m.title) === slug || m.id === slug
        );
        if (adminModel) {
          extraModel = {
            title: adminModel.title,
            subtitle: adminModel.subtitle || `Interactive 3D simulation of ${adminModel.title}`,
            category: adminModel.category || "Engineering",
            explanation: adminModel.explanation,
            ogImagePath: typeof adminModel.thumbnail === "string" ? adminModel.thumbnail : void 0,
            slug
          };
        }
      }
    }
    const seo = resolveRouteSeo(cleanPath, SITE_URL2, extraModel);
    const isNotFound = seo.robots.includes("noindex") && cleanPath !== "/admin";
    const routeJsonLd = seo.jsonLd.length ? `<script id="kinetix-route-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>` : "";
    const googleVer = process.env.GOOGLE_SITE_VERIFICATION?.trim();
    const bingVer = process.env.BING_SITE_VERIFICATION?.trim();
    const verificationTags = [
      googleVer ? `<meta name="google-site-verification" content="${escapeHtml(googleVer)}" />` : "",
      bingVer ? `<meta name="msvalidate.01" content="${escapeHtml(bingVer)}" />` : ""
    ].filter(Boolean).join("\n    ");
    const rootFallback = `<div id="root"><main style="min-height:100vh;padding:48px 24px;max-width:860px;margin:0 auto;background:#0A0A0B;color:#F5F5F7;font-family:'Outfit',sans-serif;"><h1 style="font-size:32px;font-weight:700;margin-bottom:12px;">${escapeHtml(seo.h1)}</h1><p style="font-size:16px;line-height:1.6;color:#A1A1AA;">${escapeHtml(seo.description)}</p><nav style="margin-top:24px;display:flex;gap:16px;flex-wrap:wrap;"><a href="/" style="color:#A855F7;">Home</a><a href="/library" style="color:#A855F7;">3D Model Library</a><a href="/create" style="color:#A855F7;">AI 3D Studio</a><a href="/about" style="color:#A855F7;">About Physica360</a></nav></main></div>`;
    const html = rawHtml.replace("<!--KINETIX_SITE_VERIFICATION-->", verificationTags).replace("<!--KINETIX_ROUTE_JSONLD-->", routeJsonLd).replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`).replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`).replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i, `<meta name="robots" content="${escapeHtml(seo.robots)}" />`).replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/i, `<meta name="description" content="${escapeHtml(seo.description)}" />`).replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/i, `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`).replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i, `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`).replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`).replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`).replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`).replace(/<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`).replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`).replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`).replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`).replace(/<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`).replace(/<div id="root">[\s\S]*?<\/body>/i, `${rootFallback}
  </body>`);
    return { html, isNotFound };
  }
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/") || /\.[a-z0-9]+$/i.test(req.path)) {
      next();
      return;
    }
    const targetUrl = new URL(SITE_URL2);
    if (IS_PROD && req.headers.host) {
      const reqHost = req.headers.host.toLowerCase();
      const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").toLowerCase();
      if ((reqHost === `www.${targetUrl.host}` || `www.${reqHost}` === targetUrl.host || proto !== targetUrl.protocol.replace(":", "")) && !reqHost.includes("localhost") && !reqHost.includes("127.0.0.1")) {
        const cleanPathname2 = req.path.length > 1 ? req.path.replace(/\/+$/, "") : "/";
        res.redirect(301, `${SITE_URL2}${cleanPathname2}`);
        return;
      }
    }
    const trackingKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"];
    const query = new URLSearchParams(req.url.includes("?") ? req.url.split("?")[1] : "");
    let changed = false;
    for (const k of trackingKeys) {
      if (query.has(k)) {
        query.delete(k);
        changed = true;
      }
    }
    let cleanPathname = req.path;
    if (cleanPathname.length > 1 && cleanPathname.endsWith("/")) {
      cleanPathname = cleanPathname.replace(/\/+$/, "");
      changed = true;
    }
    if (changed) {
      const qs = query.toString();
      res.redirect(301, `${cleanPathname}${qs ? `?${qs}` : ""}`);
      return;
    }
    next();
  });
  if (!IS_PROD) {
    app.use(express.static(path2.resolve(__dirname2, "public")));
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path2.resolve(__dirname2, "dist");
    const indexPath = path2.join(distPath, "index.html");
    if (fs2.existsSync(indexPath)) {
      app.use(express.static(distPath, { index: false }));
      app.get("*", async (req, res) => {
        try {
          const rawHtml = fs2.readFileSync(indexPath, "utf-8");
          const { html, isNotFound } = await injectRouteSeoHtml(rawHtml, req.originalUrl);
          res.status(isNotFound ? 404 : 200).setHeader("Content-Type", "text/html; charset=utf-8").send(html);
        } catch {
          res.sendFile(indexPath);
        }
      });
    } else {
      app.get("/", (_req, res) => {
        res.json({ ok: true, service: "physica360-api" });
      });
      app.use((_req, res) => {
        res.status(404).json({ error: "Not found (standalone API service)." });
      });
    }
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Physica360 server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start KINETIX 3D server:", err);
  process.exit(1);
});
