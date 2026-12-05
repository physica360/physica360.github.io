import type { WorkingModelProject } from '../types/workingModels';
import { WORKING_MODELS_BATCH_2 } from './workingModels2';

export const WORKING_MODELS: WorkingModelProject[] = [
  {
    slug: 'footstep-piezo-generator',
    id: 'wm-footstep-piezo',
    thumbnail: '/thumbs/working/footstep-piezo-generator.jpg',
    title: 'Footstep Piezo/Dynamo Generator',
    subtitle: 'Harvesting Mechanical Footstep Energy into Regulated DC Power',
    topic: 'Energy',
    classLevel: 'Class 8',
    classBand: 'Class 8–10',
    estimatedCostInr: 650,
    costRangeLabel: '₹650',
    costTier: '500-1000',
    buildTimeMinutes: 90,
    buildTimeLabel: '1.5 hrs',
    buildTimeTier: 'quick',
    difficulty: 'Beginner',
    summary:
      'Step on a spring-suspended tile to compress a 6-disc piezoelectric array and spin a micro-dynamo, rectifying AC pulses into stored capacitor energy that powers streetlamp LEDs.',
    spec: {
      id: 'wm-footstep-piezo',
      title: 'Footstep Piezo/Dynamo Generator',
      subtitle: 'Piezoelectric Compression & Bridge Rectification Rig',
      category: 'Optics & Energy',
      archetype: 'wm_footstep_piezo',
      explanation:
        'When a pedestrian steps on the spring-loaded floor tile, mechanical work compresses lead zirconate titanate (PZT) discs and spins a micro-dynamo flywheel. Each compression deforms the crystal lattice, generating an alternating voltage spike that a 4-diode bridge rectifier converts to DC and stores in a smoothing capacitor.',
      funFact:
        'A single brisk footstep can deliver 400–700 N of peak force, enough to flash high-efficiency LEDs or charge low-power pedestrian counters at railway stations.',
      equations: [
        {
          label: 'Piezoelectric Charge',
          formula: 'Q = d₃₃ · F',
          description: 'Induced electric charge scales linearly with applied normal force F and crystal coefficient d₃₃.',
        },
        {
          label: 'Capacitor Energy',
          formula: 'E = ½ · C · V²',
          description: 'Rectified voltage pulses accumulate as electrostatic energy inside the 1000 µF storage capacitor.',
        },
        {
          label: 'Output Power',
          formula: 'P = V² / R_load',
          description: 'Instantaneous power delivered to the LED tower rises quadratically with rectified voltage.',
        },
      ],
      controls: [
        {
          key: 'stepCadence',
          label: 'Footstep Cadence',
          unit: 'steps/min',
          min: 20,
          max: 140,
          step: 5,
          defaultValue: 60,
        },
        {
          key: 'stepForce',
          label: 'Footstep Load',
          unit: 'N',
          min: 150,
          max: 800,
          step: 25,
          defaultValue: 450,
        },
        {
          key: 'piezoCount',
          label: 'Active Piezo Discs',
          unit: 'discs',
          min: 2,
          max: 8,
          step: 1,
          defaultValue: 6,
        },
        {
          key: 'loadBrightness',
          label: 'LED Array Load',
          unit: '×',
          min: 0.2,
          max: 1.5,
          step: 0.1,
          defaultValue: 1.0,
        },
      ],
      hotspots: [
        {
          id: 'step-plate',
          number: 1,
          label: 'Spring-Loaded Tile',
          role: 'Mechanical Force Collector',
          description: 'Transfers downward footstep force into uniform crystal compression while return springs reset the stroke.',
          position: [-0.65, 1.62, 0.2],
          cameraPos: [2.6, 3.6, 4.4],
          lookAt: [-0.65, 1.35, 0],
          layerTag: 'outer',
        },
        {
          id: 'piezo-array',
          number: 2,
          label: 'Piezo Disc Array',
          role: 'Crystal Stress Transducer',
          description: 'Parallel-wired brass-ceramic PZT discs convert mechanical strain into high-impedance AC voltage spikes.',
          position: [-0.65, 0.52, 0],
          cameraPos: [2.2, 2.4, 3.6],
          lookAt: [-0.65, 0.5, 0],
          layerTag: 'internal',
        },
        {
          id: 'rectifier-cap',
          number: 3,
          label: 'Bridge Rectifier & Capacitor',
          role: 'AC-to-DC Conditioning',
          description: 'Four 1N4007 diodes steer both positive and negative piezo pulses into the 1000 µF storage capacitor.',
          position: [1.55, 0.65, 0.5],
          cameraPos: [4.2, 2.3, 3.3],
          lookAt: [1.55, 0.55, 0.25],
          layerTag: 'internal',
        },
        {
          id: 'led-tower',
          number: 4,
          label: 'Output LED Tower',
          role: 'Visual Energy Readout',
          description: 'High-efficiency LED array converts stored capacitor energy into steady illumination on every step.',
          position: [1.85, 1.92, -0.45],
          cameraPos: [4.3, 3.0, 3.1],
          lookAt: [1.85, 1.75, -0.55],
          layerTag: 'outer',
        },
      ],
      cameraDistance: 8.6,
      cameraHeight: 3.8,
      theme: {
        accentHex: '#F59E0B',
        secondaryHex: '#22D3EE',
        backgroundHex: '#06060C',
        showGrid: true,
        showStars: false,
      },
      initialParams: {
        stepCadence: 60,
        stepForce: 450,
        piezoCount: 6,
        loadBrightness: 1.0,
      },
    },
    howItWorks: {
      overview:
        'Each footstep depresses the spring-mounted top plate onto a padded striker over brass-backed piezo discs. Because flexing the disc creates a positive pulse on compression and a negative pulse on release, a full-wave bridge rectifier captures both halves of the cycle into a capacitor.',
      physicsSteps: [
        {
          title: '1. Mechanical Compression & Strain',
          detail:
            'Increasing Footstep Load pushes the striker deeper against the four corner helical springs, concentrating stress onto the ceramic crystal discs.',
          linkedControlKey: 'stepForce',
          linkedLayer: 'outer',
        },
        {
          title: '2. Parallel Piezo Array Current Addition',
          detail:
            'Piezo discs behave like tiny voltage sources with very low current. Wiring more Active Piezo Discs in parallel multiplies available charge per step.',
          linkedControlKey: 'piezoCount',
          linkedLayer: 'internal',
        },
        {
          title: '3. Rectification & Capacitor Smoothing',
          detail:
            'Charge pulses flow through the diode bridge into the capacitor, feeding the LED Array Load cleanly instead of flickering only for a millisecond.',
          linkedControlKey: 'loadBrightness',
          linkedLayer: 'field',
        },
      ],
      safetyNote:
        'Interactive educational and visual aid only — not certified engineering validation. Use stiff EVA foam pads over piezo discs so direct heel strikes do not crack the brittle ceramic layer.',
    },
    partsList: [
      {
        name: 'Piezoelectric Disc Transducers (35 mm)',
        spec: 'Brass + PZT ceramic buzzers without housing',
        quantity: '6 pcs',
        estimatedInr: 150,
        note: 'Connect in parallel with matching polarity',
      },
      {
        name: '1N4007 Diodes + 1000 µF 25V Capacitor',
        spec: 'Full-wave bridge rectifier & smoothing bank',
        quantity: '4 diodes + 1 cap',
        estimatedInr: 60,
      },
      {
        name: 'Compression Springs + EVA Top Tile',
        spec: '4 corner helical springs + 20×20 cm rigid tile',
        quantity: '4 springs + 1 tile',
        estimatedInr: 120,
      },
      {
        name: '5 mm High-Brightness LEDs + 330 Ω + Mini Voltmeter',
        spec: '3–30V DC LED panel meter & 4 LEDs',
        quantity: '1 set',
        estimatedInr: 160,
      },
      {
        name: 'MDF Baseboard, Jumper Wires & Hot Glue',
        spec: '30×20 cm wooden plinth & hookup wire',
        quantity: '1 kit',
        estimatedInr: 160,
      },
    ],
    troubleshooting: [
      {
        symptom: 'LEDs barely blink even when pressing hard',
        cause: 'Piezo discs connected in reverse polarity canceling out each other, or no EVA cushion concentrating flex.',
        fix: 'Verify all red (center ceramic) leads tie to one busbar and all black (brass rim) leads tie to the other; glue a 4 mm rubber dot at each disc center.',
      },
      {
        symptom: 'Capacitor voltage never climbs above 0.5 V',
        cause: 'One diode in the 1N4007 bridge is reversed, shorting the output.',
        fix: 'Confirm the silver cathode bands on two diodes point to capacitor (+) and the other two anodes point to capacitor (−).',
      },
      {
        symptom: 'Ceramic layer cracked during testing',
        cause: 'Missing corner stoppers allowed tile to slam flat onto the piezo discs.',
        fix: 'Add 6 mm wood/foam mechanical stop blocks beside the springs to limit maximum stroke.',
      },
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: 'Prepare the MDF Base & Corner Springs',
        instruction:
          'Glue four compression springs at the corners of a 20×20 cm square on the wooden baseplate and add 6 mm stopper blocks.',
        tip: 'Leave the center clear so the piezo array sits slightly proud of the board.',
      },
      {
        stepNumber: 2,
        title: 'Mount & Wire the 6 Piezo Discs',
        instruction:
          'Support each piezo disc by its outer brass rim using foam rings so the center can flex, then solder all center leads together and all brass rims together.',
      },
      {
        stepNumber: 3,
        title: 'Assemble the 1N4007 Bridge Rectifier',
        instruction:
          'Connect four 1N4007 diodes in a diamond bridge on a mini breadboard or perfboard, wiring the AC input pair to the piezo busbars.',
      },
      {
        stepNumber: 4,
        title: 'Add Smoothing Capacitor & LED Load',
        instruction:
          'Connect the 1000 µF capacitor across the DC (+) and (−) rails, then wire the LED array and mini voltmeter through a slide switch.',
      },
      {
        stepNumber: 5,
        title: 'Attach Top Step Tile & Calibrate',
        instruction:
          'Fix EVA striker dots under the top tile aligned with each disc, press the tile rhythmically at 60 steps/min, and verify capacitor buildup.',
      },
    ],
    vivaQuestions: [
      {
        question: 'What is the direct piezoelectric effect?',
        answer:
          'It is the generation of an electric potential across certain non-centrosymmetric crystals (like quartz or PZT ceramics) when subjected to mechanical stress.',
        conceptTag: 'Transduction',
      },
      {
        question: 'Why do we need a bridge rectifier if a piezo disc produces DC?',
        answer:
          'A piezo disc generates an alternating pulse: positive polarity when compressed and negative polarity when springing back. A bridge rectifier flips the negative pulse so both add charge to the capacitor.',
        conceptTag: 'Rectification',
      },
      {
        question: 'Why wire the piezo discs in parallel instead of series?',
        answer:
          'Single piezo discs already produce high voltage peaks (10–30 V) but tiny microampere currents. Parallel wiring sums the currents to charge the capacitor faster.',
        conceptTag: 'Circuit Design',
      },
      {
        question: 'What role does the 1000 µF capacitor play in this generator?',
        answer:
          'It acts as an energy reservoir, smoothing spiky millisecond pulses into steady DC current that keeps the LEDs lit between footsteps.',
        conceptTag: 'Energy Storage',
      },
    ],
  },
  {
    slug: 'co2-to-hydrogen-converter',
    id: 'wm-co2-hydrogen',
    thumbnail: '/thumbs/working/co2-hydrogen-converter.jpg',
    title: 'CO₂ to Hydrogen Converter Rig',
    subtitle: 'Electrolysis–Catalyst Demonstration with Gas Capture Burettes',
    topic: 'Chemistry',
    classLevel: 'Class 11',
    classBand: 'Class 10–12',
    estimatedCostInr: 1450,
    costRangeLabel: '₹1,450',
    costTier: '1000-2000',
    buildTimeMinutes: 150,
    buildTimeLabel: '2.5 hrs',
    buildTimeTier: 'half-day',
    difficulty: 'Intermediate',
    summary:
      'Channel laboratory-generated CO₂ through a bicarbonate electrolyte chamber with a nickel-mesh catalyst and DC electrodes to observe hydrogen evolution and gas capture ratios.',
    spec: {
      id: 'wm-co2-hydrogen',
      title: 'CO₂ to Hydrogen Converter Rig',
      subtitle: 'Electrolysis & Nickel-Catalyst Gas Evolution Apparatus',
      category: 'Biology & Chemistry',
      archetype: 'wm_co2_hydrogen',
      explanation:
        'A bicarbonate–citric acid flask feeds dissolved CO₂ into an aqueous electrolyte tank. Applying DC voltage above the decomposition overpotential splits water at the cathode into rising H₂ bubbles while the perforated nickel catalyst mesh demonstrates surface-mediated reduction pathways.',
      funFact:
        'By Faraday’s First Law of Electrolysis, the volume of hydrogen gas collected at the cathode is always double the oxygen volume at the anode during pure water splitting.',
      equations: [
        {
          label: 'Cathode Hydrogen Evolution',
          formula: '2H₂O + 2e⁻ → H₂(g) + 2OH⁻',
          description: 'Reduction at the negative stainless-steel electrode releases H₂ gas bubbles.',
        },
        {
          label: 'Faraday’s First Law',
          formula: 'm = (M · I · t) / (n · F)',
          description: 'Mass of evolved hydrogen scales directly with current I and electrolysis time t.',
        },
        {
          label: 'CO₂ Bicarbonate Buffer',
          formula: 'CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻',
          description: 'Dissolved CO₂ increases ionic species available near the nickel catalyst surface.',
        },
      ],
      controls: [
        {
          key: 'cellVoltage',
          label: 'DC Cell Voltage',
          unit: 'V',
          min: 2.0,
          max: 12.0,
          step: 0.5,
          defaultValue: 6.0,
        },
        {
          key: 'co2FeedRate',
          label: 'CO₂ Bubble Feed',
          unit: 'mL/min',
          min: 10,
          max: 100,
          step: 5,
          defaultValue: 45,
        },
        {
          key: 'catalystActivity',
          label: 'Catalyst Surface',
          unit: '×',
          min: 0.4,
          max: 2.0,
          step: 0.1,
          defaultValue: 1.2,
        },
        {
          key: 'electrolyteConc',
          label: 'Electrolyte Strength',
          unit: 'M',
          min: 0.2,
          max: 2.0,
          step: 0.1,
          defaultValue: 1.0,
        },
      ],
      hotspots: [
        {
          id: 'co2-generator',
          number: 1,
          label: 'CO₂ Source Flask',
          role: 'Acid–Bicarbonate Feed',
          description: 'Controlled reaction between baking soda and citric acid produces a steady stream of CO₂ gas.',
          position: [-2.1, 1.25, 0],
          cameraPos: [-4.4, 2.9, 4.2],
          lookAt: [-2.0, 1.2, 0],
          layerTag: 'outer',
        },
        {
          id: 'electrolysis-cell',
          number: 2,
          label: 'Electrolysis Tank & Electrodes',
          role: 'Cathode / Anode Split',
          description: 'Submerged stainless cathode and graphite anode drive ion migration across the aqueous cell.',
          position: [0, 1.25, 0],
          cameraPos: [2.2, 2.6, 4.5],
          lookAt: [0, 1.25, 0],
          layerTag: 'internal',
        },
        {
          id: 'catalyst-mesh',
          number: 3,
          label: 'Nickel-Mesh Catalyst',
          role: 'Reduction Surface',
          description: 'High-surface-area perforated nickel mesh lowers activation overpotential along the cathode zone.',
          position: [0, 0.92, 0],
          cameraPos: [1.8, 1.9, 3.4],
          lookAt: [0, 0.92, 0],
          layerTag: 'internal',
        },
        {
          id: 'h2-collector',
          number: 4,
          label: 'H₂ & O₂ Collection Burettes',
          role: '2:1 Gas Volume Ratio',
          description: 'Inverted graduated tubes trap rising gas bubbles so students can compare H₂ yield visually.',
          position: [-0.42, 2.95, 0],
          cameraPos: [2.8, 3.8, 4.3],
          lookAt: [0, 2.75, 0],
          layerTag: 'outer',
        },
      ],
      cameraDistance: 9.4,
      cameraHeight: 4.0,
      theme: {
        accentHex: '#22D3EE',
        secondaryHex: '#10B981',
        backgroundHex: '#06060C',
        showGrid: true,
        showStars: false,
      },
      initialParams: {
        cellVoltage: 6.0,
        co2FeedRate: 45,
        catalystActivity: 1.2,
        electrolyteConc: 1.0,
      },
    },
    howItWorks: {
      overview:
        'Gas from the left-hand CO₂ generator bubbles into a sodium-bicarbonate electrolyte tank powered by a variable 12 V DC supply. Above the 1.48 V thermodynamic threshold, electrons flow through the cathode to liberate H₂ gas trapped in the left graduated burette.',
      physicsSteps: [
        {
          title: '1. Overpotential & Faraday Current',
          detail:
            'Raising DC Cell Voltage above 1.48 V drives exponential current flow through the aqueous solution, accelerating hydrogen evolution.',
          linkedControlKey: 'cellVoltage',
          linkedLayer: 'field',
        },
        {
          title: '2. CO₂ Feed & Bicarbonate Equilibria',
          detail:
            'Increasing CO₂ Bubble Feed enriches dissolved carbonate/bicarbonate ions near the cathode without needing high-pressure cylinders.',
          linkedControlKey: 'co2FeedRate',
          linkedLayer: 'outer',
        },
        {
          title: '3. Catalytic Surface Area & Conductivity',
          detail:
            'Higher Catalyst Surface and Electrolyte Strength reduce ohmic resistance inside the cell, boosting mL/min hydrogen yield.',
          linkedControlKey: 'catalystActivity',
          linkedLayer: 'internal',
        },
      ],
      safetyNote:
        'Interactive educational and visual aid only — not certified engineering validation. Collect only small mL-scale hydrogen volumes in open, well-ventilated labs away from open flames or sparks; never use table salt (NaCl) as electrolyte as it evolves toxic chlorine gas.',
    },
    partsList: [
      {
        name: 'Acrylic Reaction Tank & Dual Gas Burettes',
        spec: '1.5 L clear tank + two 50 mL inverted collector tubes',
        quantity: '1 tank + 2 tubes',
        estimatedInr: 320,
      },
      {
        name: 'Stainless / Graphite Electrodes + Nickel Mesh',
        spec: '316L rod, carbon rod & perforated nickel catalyst strip',
        quantity: '1 set',
        estimatedInr: 260,
      },
      {
        name: '12V DC Buck Converter Power Supply + Leads',
        spec: 'Adjustable 2–12 V DC adapter + alligator clips',
        quantity: '1 unit',
        estimatedInr: 280,
      },
      {
        name: 'Silicone Tubing, Check Valve & Rubber Stoppers',
        spec: '6 mm aquarium tubing + non-return valve',
        quantity: '1 kit',
        estimatedInr: 240,
      },
      {
        name: 'Baking Soda & Citric Acid Reagents',
        spec: 'Food-grade NaHCO₃ (electrolyte + CO₂ source)',
        quantity: '250 g pack',
        estimatedInr: 140,
      },
      {
        name: 'Acrylic Lab Base, Sealant & Mini Ammeter',
        spec: 'Baseplate, silicone glue & panel current meter',
        quantity: '1 kit',
        estimatedInr: 210,
      },
    ],
    troubleshooting: [
      {
        symptom: 'No gas bubbles appear even at 9 V',
        cause: 'Pure distilled water has near-zero conductivity or alligator clip corroded.',
        fix: 'Dissolve 2 tablespoons of baking soda (NaHCO₃) per liter of water and sand the electrode tops clean.',
      },
      {
        symptom: 'Water turns brown/rusty after 2 minutes',
        cause: 'Iron or mild-steel anode oxidizing rapidly into ferric hydroxide.',
        fix: 'Use the carbon/graphite rod strictly as the positive (+) anode and stainless steel as the negative (−) cathode.',
      },
      {
        symptom: 'Collected gas escapes from burette top',
        cause: 'Unsealed stopper or leaky silicone joint on the CO₂ feed flask.',
        fix: 'Apply aquarium-grade silicone sealant around tube pass-throughs and verify the check valve direction.',
      },
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: 'Mount Tank & Burette Clamps on Baseplate',
        instruction:
          'Secure the acrylic electrolysis chamber in the center of the baseplate and drill two holes in the lid directly above the electrode positions.',
      },
      {
        stepNumber: 2,
        title: 'Install Cathode, Anode & Nickel Catalyst',
        instruction:
          'Fix the stainless cathode and carbon anode 6 cm apart, wrapping the nickel catalyst mesh around the cathode zone without shorting to the anode.',
      },
      {
        stepNumber: 3,
        title: 'Assemble the CO₂ Generator Flask',
        instruction:
          'Connect a rubber-stoppered Erlenmeyer flask containing baking soda and citric acid solution via silicone tubing and a check valve into the main tank.',
      },
      {
        stepNumber: 4,
        title: 'Fill Electrolyte & Invert Collector Tubes',
        instruction:
          'Fill the tank and both inverted graduated tubes completely with 1 M NaHCO₃ solution so no trapped air skews the 2:1 gas ratio.',
      },
      {
        stepNumber: 5,
        title: 'Power On & Measure Gas Yield',
        instruction:
          'Set the DC supply to 6 V, observe rising H₂ and CO₂ streams, and time gas displacement in mL/min.',
      },
    ],
    vivaQuestions: [
      {
        question: 'Why must we use NaHCO₃ instead of NaCl as the electrolyte?',
        answer:
          'Sodium chloride (NaCl) causes chloride ions to oxidize at the anode, releasing hazardous chlorine (Cl₂) gas instead of oxygen.',
        conceptTag: 'Electrochemistry',
      },
      {
        question: 'Why is the volume of gas at the cathode roughly twice the anode gas?',
        answer:
          'Water splitting (2H₂O → 2H₂ + O₂) produces 2 moles of hydrogen gas for every 1 mole of oxygen gas; by Avogadro’s law, equal pressures yield a 2:1 volume ratio.',
        conceptTag: 'Stoichiometry',
      },
      {
        question: 'How does the nickel mesh catalyst help the reaction?',
        answer:
          'Catalysts provide an alternative pathway with lower activation energy (reduced overpotential) and high active surface area for proton/CO₂ adsorption.',
        conceptTag: 'Catalysis',
      },
      {
        question: 'How would you safely confirm that the cathode gas is hydrogen?',
        answer:
          'In a supervised lab test, holding a glowing/burning splint to a tiny test-tube sample produces a characteristic mild "pop" sound as H₂ combusts with air.',
        conceptTag: 'Gas Testing',
      },
    ],
  },
  {
    slug: 'acid-base-neutralization-rig',
    id: 'wm-acid-base-ph',
    thumbnail: '/thumbs/working/acid-base-neutralization-rig.jpg',
    title: 'Acid–Base Neutralization & pH Rig',
    subtitle: 'Magnetic Stirrer Titration with Live Universal Indicator Color Shift',
    topic: 'Chemistry',
    classLevel: 'Class 9',
    classBand: 'Class 8–10',
    estimatedCostInr: 480,
    costRangeLabel: '₹480',
    costTier: 'under-500',
    buildTimeMinutes: 75,
    buildTimeLabel: '1.25 hrs',
    buildTimeTier: 'quick',
    difficulty: 'Beginner',
    summary:
      'Titrate sodium bicarbonate solution drop-by-drop into citric acid with red-cabbage anthocyanin indicator, watching live color transitions from crimson acid to violet neutral and teal base.',
    spec: {
      id: 'wm-acid-base-ph',
      title: 'Acid–Base Neutralization & pH Rig',
      subtitle: 'Controlled Burette Drip & Indicator Equivalence Titration',
      category: 'Biology & Chemistry',
      archetype: 'wm_acid_base_ph',
      explanation:
        'As basic sodium bicarbonate drips from the syringe burette into the acidic flask, OH⁻ ions neutralize H⁺ ions to form water and salt. Near the equivalence point, pH climbs steeply across a sigmoidal curve, shifting the anthocyanin pigment molecule from red (pH 2) through violet (pH 7) to emerald-teal (pH 11).',
      funFact:
        'Red cabbage extract contains anthocyanin molecules that naturally act as a full-spectrum universal pH indicator from pH 2 to pH 12 without expensive lab dyes.',
      equations: [
        {
          label: 'Neutralization Reaction',
          formula: 'H⁺(aq) + OH⁻(aq) → H₂O(l)',
          description: 'Proton transfer forms neutral water and releases a small enthalpy of neutralization.',
        },
        {
          label: 'Equivalence Balance',
          formula: 'M₁ · V₁ = M₂ · V₂',
          description: 'Moles of added base equal initial moles of acid at the sharp pH inflection point.',
        },
        {
          label: 'pH Definition',
          formula: 'pH = −log₁₀[H⁺]',
          description: 'Each 1-unit rise in pH represents a tenfold drop in hydrogen ion concentration.',
        },
      ],
      controls: [
        {
          key: 'baseVolumeMl',
          label: 'Base Added (NaHCO₃)',
          unit: 'mL',
          min: 0,
          max: 50,
          step: 1,
          defaultValue: 18,
        },
        {
          key: 'acidStrength',
          label: 'Initial Acid Molarity',
          unit: 'M',
          min: 0.1,
          max: 1.0,
          step: 0.05,
          defaultValue: 0.5,
        },
        {
          key: 'dripRate',
          label: 'Burette Drip Speed',
          unit: 'drops/s',
          min: 0.5,
          max: 5.0,
          step: 0.5,
          defaultValue: 2.0,
        },
        {
          key: 'stirSpeed',
          label: 'Magnetic Stirrer RPM',
          unit: 'RPM',
          min: 0,
          max: 400,
          step: 20,
          defaultValue: 180,
        },
      ],
      hotspots: [
        {
          id: 'burette-column',
          number: 1,
          label: 'Syringe Burette & Stopcock',
          role: 'Controlled Base Titrant',
          description: 'Graduated syringe reservoir and pinch-clamp valve dispense base drop-by-drop into the flask.',
          position: [0, 3.25, 0],
          cameraPos: [3.2, 3.8, 4.0],
          lookAt: [0, 3.0, 0],
          layerTag: 'outer',
        },
        {
          id: 'reaction-flask',
          number: 2,
          label: 'Indicator Reaction Flask',
          role: 'Live pH Color Shift',
          description: 'Conical flask holds acid + anthocyanin indicator whose color shifts dramatically across pH 7.',
          position: [0, 1.15, 0],
          cameraPos: [3.0, 2.1, 3.8],
          lookAt: [0, 1.1, 0],
          layerTag: 'internal',
        },
        {
          id: 'magnetic-stirrer',
          number: 3,
          label: 'Stirrer Base & PTFE Bar',
          role: 'Homogeneous Mixing',
          description: 'Spinning PTFE stir bar rapidly disperses each incoming droplet so pH equilibrates evenly.',
          position: [0, 0.55, 0],
          cameraPos: [2.9, 1.4, 3.6],
          lookAt: [0, 0.65, 0],
          layerTag: 'internal',
        },
        {
          id: 'ph-swatch-rack',
          number: 4,
          label: 'Reference pH Vial Rack',
          role: 'pH 2 – 7 – 12 Scale',
          description: 'Side-by-side acidic, neutral, and basic control vials calibrate visual color matching.',
          position: [1.45, 0.72, 0.25],
          cameraPos: [3.8, 2.1, 3.6],
          lookAt: [1.45, 0.65, 0.25],
          layerTag: 'outer',
        },
      ],
      cameraDistance: 8.4,
      cameraHeight: 3.8,
      theme: {
        accentHex: '#A855F7',
        secondaryHex: '#EC4899',
        backgroundHex: '#06060C',
        showGrid: true,
        showStars: false,
      },
      initialParams: {
        baseVolumeMl: 18,
        acidStrength: 0.5,
        dripRate: 2.0,
        stirSpeed: 180,
      },
    },
    howItWorks: {
      overview:
        'A DIY burette made from a 20 mL syringe and pinch valve feeds base solution into an acidic indicator flask resting on a magnetic stirrer. Adjusting Base Added traces the sigmoidal titration curve across the equivalence point.',
      physicsSteps: [
        {
          title: '1. Sigmoidal pH Inflection',
          detail:
            'Moving Base Added near 25 mL (for 0.5 M acid) causes pH to jump rapidly from red/pink through neutral violet into deep teal.',
          linkedControlKey: 'baseVolumeMl',
          linkedLayer: 'internal',
        },
        {
          title: '2. Acid Molarity Shifts Equivalence',
          detail:
            'Increasing Initial Acid Molarity shifts the neutralization volume V_eq proportionally rightward because more H⁺ ions must be neutralized.',
          linkedControlKey: 'acidStrength',
          linkedLayer: 'outer',
        },
        {
          title: '3. Mixing Rate & Local Endpoints',
          detail:
            'Higher Magnetic Stirrer RPM spins the PTFE bar faster so localized base pockets mix immediately instead of giving false color flashes.',
          linkedControlKey: 'stirSpeed',
          linkedLayer: 'field',
        },
      ],
      safetyNote:
        'Interactive educational and visual aid only — not certified engineering validation. Wear splash goggles even with household vinegar/citric acid and baking soda, as CO₂ effervescence can fizz over if base is dumped too quickly.',
    },
    partsList: [
      {
        name: 'Clear PET Titration Flask & Comparison Vials',
        spec: '250 mL conical flask + three 30 mL reference vials',
        quantity: '1 flask + 3 vials',
        estimatedInr: 120,
      },
      {
        name: '20 mL Syringe Burette + Pinch Valve + Tube',
        spec: 'Graduated Luer syringe + silicone drip line',
        quantity: '1 set',
        estimatedInr: 85,
      },
      {
        name: 'Red Cabbage Indicator Powder + Litmus Strips',
        spec: 'Natural anthocyanin extract & pH 1–14 strips',
        quantity: '1 pack',
        estimatedInr: 65,
      },
      {
        name: 'Citric Acid + Sodium Bicarbonate',
        spec: 'Safe household acid & base titration reagents',
        quantity: '200 g pack',
        estimatedInr: 60,
      },
      {
        name: 'PVC Retort Stand, Clamp & Stirrer Mockup Base',
        spec: '15×22 cm baseboard, vertical rod & clamp arm',
        quantity: '1 kit',
        estimatedInr: 150,
      },
    ],
    troubleshooting: [
      {
        symptom: 'Solution overshoots directly from red to blue-green',
        cause: 'Drip rate too fast near the steep equivalence region.',
        fix: 'Tighten the pinch clamp to 1 drop every 2 seconds as soon as transient purple swirls linger for more than 1 second.',
      },
      {
        symptom: 'Drip flow stops midway through titration',
        cause: 'Airlock inside syringe tip or undissolved baking soda crystals clogging the nozzle.',
        fix: 'Filter the NaHCO₃ titrant through coffee filter paper before loading and leave the top syringe plunger removed.',
      },
      {
        symptom: 'Indicator color looks brownish or faded',
        cause: 'Indicator prepared days in advance oxidized at room temperature.',
        fix: 'Prepare fresh red cabbage extract right before the exhibition or store refrigerated in a dark bottle.',
      },
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: 'Assemble the Retort Stand & Base',
        instruction:
          'Fix the vertical PVC/metal rod onto the baseboard and mount the horizontal clamp arm 25 cm above the stirrer platform.',
      },
      {
        stepNumber: 2,
        title: 'Build the Syringe Burette',
        instruction:
          'Remove the plunger from a 20 mL graduated syringe, attach a 10 cm silicone tube with a pinch clamp at the tip, and clamp it vertically.',
      },
      {
        stepNumber: 3,
        title: 'Prepare Indicator & Reference Vials',
        instruction:
          'Steep shredded red cabbage in warm water for 10 minutes, strain, and fill three reference vials (acidic red, neutral purple, basic teal).',
      },
      {
        stepNumber: 4,
        title: 'Load Acid Flask & Base Titrant',
        instruction:
          'Pour 50 mL of 0.5 M citric acid + 10 mL indicator into the reaction flask, and fill the syringe burette to the 0 mL mark with NaHCO₃ solution.',
      },
      {
        stepNumber: 5,
        title: 'Run Controlled Drip Titration',
        instruction:
          'Open the pinch valve to ~2 drops/sec while swirling/stirring continuously and record the exact mL volume at the violet neutral point.',
      },
    ],
    vivaQuestions: [
      {
        question: 'Write the general word and chemical equation for acid–base neutralization.',
        answer:
          'Acid + Base → Salt + Water. For example, HCl + NaOH → NaCl + H₂O, or citric acid reacting with sodium bicarbonate to yield sodium citrate, water, and CO₂.',
        conceptTag: 'Neutralization',
      },
      {
        question: 'What is the equivalence point in a titration?',
        answer:
          'The exact volume at which the moles of added base chemically equal the initial moles of acid present in the flask.',
        conceptTag: 'Stoichiometry',
      },
      {
        question: 'Why does red cabbage juice change color at different pH levels?',
        answer:
          'Its anthocyanin pigment undergoes reversible structural protonation/deprotonation changes that alter which wavelengths of visible light the molecule absorbs.',
        conceptTag: 'Indicators',
      },
      {
        question: 'Why does the reaction flask warm slightly during neutralization?',
        answer:
          'Neutralization of H⁺ and OH⁻ to form strong covalent O–H bonds in water is an exothermic process (ΔH ≈ −57.3 kJ/mol for strong acids and bases).',
        conceptTag: 'Thermochemistry',
      },
    ],
  },
  {
    slug: 'motion-sensor-robot',
    id: 'wm-motion-robot',
    thumbnail: '/thumbs/working/motion-sensor-robot.jpg',
    title: 'Motion Sensor Robot',
    subtitle: 'HC-SR501 PIR Fresnel Detection with Servo Tracking & Alert Arm',
    topic: 'Robotics',
    classLevel: 'Class 10',
    classBand: 'Class 9–12',
    estimatedCostInr: 1650,
    costRangeLabel: '₹1,650',
    costTier: '1000-2000',
    buildTimeMinutes: 180,
    buildTimeLabel: '3 hrs',
    buildTimeTier: 'half-day',
    difficulty: 'Intermediate',
    summary:
      'Build a desktop sentinel robot with a faceted PIR Fresnel lens, Arduino Uno brain, SG90 pan-neck servo, and alert arm that scans the room and locks onto moving heat signatures.',
    spec: {
      id: 'wm-motion-robot',
      title: 'Motion Sensor Robot',
      subtitle: 'Pyroelectric Infrared (PIR) Tracking & Servo Actuator Rig',
      category: 'Engineering',
      archetype: 'wm_motion_robot',
      explanation:
        'Inside the white faceted Fresnel dome sits a dual-element pyroelectric sensor sensitive to mid-infrared radiation (~10 µm) emitted by warm bodies. When a moving person crosses adjacent Fresnel zones, differential voltage triggers a digital HIGH signal to the Arduino Uno, which stops scanning, locks the servo head toward the intruder, flashes the alert LED, and waves the signal arm.',
      funFact:
        'A PIR sensor does not emit any infrared beam—it is completely passive and detects rapid changes in background thermal radiation focused by its faceted plastic dome.',
      equations: [
        {
          label: 'Pyroelectric Current',
          formula: 'I_p = p · A · (dT / dt)',
          description: 'Sensor current depends on temperature change rate dT/dt across the dual crystal elements.',
        },
        {
          label: 'Servo PWM Pulse',
          formula: 'θ = (t_pulse − 0.5 ms) · 90° / ms',
          description: 'Standard SG90 micro servos map 0.5–2.5 ms pulses at 50 Hz to 0°–180° pan angles.',
        },
        {
          label: 'Field of View',
          formula: 'W_zone = 2 · d · tan(φ / 2)',
          description: 'Detection cone width expands linearly with intruder distance d and lens aperture φ.',
        },
      ],
      controls: [
        {
          key: 'intruderDistance',
          label: 'Target Distance',
          unit: 'm',
          min: 0.6,
          max: 3.6,
          step: 0.1,
          defaultValue: 2.0,
        },
        {
          key: 'detectionRange',
          label: 'PIR Sensitivity Range',
          unit: 'm',
          min: 1.0,
          max: 4.0,
          step: 0.2,
          defaultValue: 2.6,
        },
        {
          key: 'servoSweepSpeed',
          label: 'Head Pan Speed',
          unit: '×',
          min: 0.2,
          max: 2.5,
          step: 0.1,
          defaultValue: 1.0,
        },
        {
          key: 'alertIntensity',
          label: 'Alarm & Arm Response',
          unit: '×',
          min: 0.3,
          max: 1.5,
          step: 0.1,
          defaultValue: 1.0,
        },
      ],
      hotspots: [
        {
          id: 'pir-dome',
          number: 1,
          label: 'HC-SR501 Fresnel Dome',
          role: 'Infrared Motion Detector',
          description: 'Multi-zone polyethylene lens segments focus body heat onto the pyroelectric crystal.',
          position: [0, 2.88, -0.32],
          cameraPos: [2.6, 3.6, 2.6],
          lookAt: [0, 2.86, -0.5],
          layerTag: 'outer',
        },
        {
          id: 'arduino-core',
          number: 2,
          label: 'Arduino Uno & Battery Core',
          role: 'Microcontroller Logic',
          description: 'Reads digital pin 2 from the PIR sensor and drives PWM signals to both servos and buzzer.',
          position: [0, 1.62, -0.55],
          cameraPos: [3.2, 2.4, 2.4],
          lookAt: [0, 1.62, -0.75],
          layerTag: 'internal',
        },
        {
          id: 'neck-servo',
          number: 3,
          label: 'SG90 Servo & Alert Arm',
          role: 'Actuator Response',
          description: 'Micro-servo sweeps the robot arm and sounds the active buzzer whenever motion enters range.',
          position: [0.88, 2.08, -0.75],
          cameraPos: [3.4, 2.8, 2.4],
          lookAt: [0.45, 2.15, -0.75],
          layerTag: 'internal',
        },
        {
          id: 'ir-cone',
          number: 4,
          label: 'PIR Detection Zone',
          role: '110° Field of View',
          description: 'Translucent cone shifts from cyan scan mode to crimson alert lock when target distance falls within range.',
          position: [0, 1.85, 1.25],
          cameraPos: [4.2, 3.0, 3.8],
          lookAt: [0, 1.75, 0.8],
          layerTag: 'field',
        },
      ],
      cameraDistance: 8.8,
      cameraHeight: 3.8,
      theme: {
        accentHex: '#38BDF8',
        secondaryHex: '#F43F5E',
        backgroundHex: '#06060C',
        showGrid: true,
        showStars: false,
      },
      initialParams: {
        intruderDistance: 2.0,
        detectionRange: 2.6,
        servoSweepSpeed: 1.0,
        alertIntensity: 1.0,
      },
    },
    howItWorks: {
      overview:
        'A servo-mounted robot head scans back and forth looking for infrared motion. When the moving target enters the configured PIR Sensitivity Range, the sensor flips HIGH, locking the head onto the target and activating the alarm arm.',
      physicsSteps: [
        {
          title: '1. Zone-Crossing & Range Threshold',
          detail:
            'Bringing Target Distance inside PIR Sensitivity Range puts the moving warm target within the active Fresnel field of view.',
          linkedControlKey: 'intruderDistance',
          linkedLayer: 'field',
        },
        {
          title: '2. Servo Scanning & Target Lock',
          detail:
            'Head Pan Speed drives the SG90 neck servo sweep; upon detection, the microcontroller halts the sweep and tracks the target angle.',
          linkedControlKey: 'servoSweepSpeed',
          linkedLayer: 'outer',
        },
        {
          title: '3. Actuator Alert Response',
          detail:
            'Arduino triggers PWM pulses to the shoulder servo arm, buzzer, and status LED proportional to Alarm & Arm Response.',
          linkedControlKey: 'alertIntensity',
          linkedLayer: 'internal',
        },
      ],
      safetyNote:
        'Interactive educational and visual aid only — not certified engineering validation. Power SG90 servos from the battery pack rather than Arduino’s 5V USB pin to prevent brownout resets.',
    },
    partsList: [
      {
        name: 'Arduino Uno R3 Clone + USB Cable',
        spec: 'ATmega328P microcontroller development board',
        quantity: '1 pc',
        estimatedInr: 420,
      },
      {
        name: 'HC-SR501 PIR Motion Sensor Module',
        spec: 'Dual-element pyroelectric sensor with Fresnel dome',
        quantity: '1 pc',
        estimatedInr: 110,
      },
      {
        name: 'SG90 Micro Servo Motors',
        spec: '9 g plastic-gear 180° PWM servos (neck + arm)',
        quantity: '2 pcs',
        estimatedInr: 240,
      },
      {
        name: 'Active Piezo Buzzer, RGB LED & Resistors',
        spec: '5 V buzzer + common-cathode RGB LED + 220 Ω',
        quantity: '1 set',
        estimatedInr: 90,
      },
      {
        name: '2× 18650 Battery Holder, Switch & Breadboard',
        spec: 'Power pack, 400-tie breadboard & jumper set',
        quantity: '1 kit',
        estimatedInr: 340,
      },
      {
        name: 'Acrylic/Sunboard Bipedal Chassis & Fasteners',
        spec: 'Laser-cut torso frame, base mat & M3 standoffs',
        quantity: '1 kit',
        estimatedInr: 450,
      },
    ],
    troubleshooting: [
      {
        symptom: 'Robot triggers falsely with nobody moving',
        cause: 'Sunlight patch, ceiling fan draft, or sensitivity potentiometer turned to max.',
        fix: 'Turn the HC-SR501 sensitivity trimpot counterclockwise slightly and point the robot away from windows or AC vents.',
      },
      {
        symptom: 'Arduino resets whenever the arm servo moves',
        cause: 'Servo stall current spike pulls down Arduino’s internal 5 V regulator.',
        fix: 'Connect servo V+ to a separate regulated 5 V rail sharing a common GND with Arduino.',
      },
      {
        symptom: 'Sensor stays stuck HIGH for 30+ seconds after trigger',
        cause: 'Time-delay potentiometer on HC-SR501 set high and jumper in retriggering (H) mode.',
        fix: 'Turn the time-delay pot fully counterclockwise (~3 seconds minimum hold) for snappy exhibition demos.',
      },
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: 'Assemble Torso, Legs & Feet',
        instruction:
          'Cut and bolt the sunboard/acrylic legs onto wide stabilizer feet and mount the torso enclosure on the test mat.',
      },
      {
        stepNumber: 2,
        title: 'Mount Arduino, Battery Pack & Servos',
        instruction:
          'Fix the Arduino Uno and battery holder inside the torso, attach the neck SG90 servo at the top collar, and mount the shoulder servo.',
      },
      {
        stepNumber: 3,
        title: 'Wire the HC-SR501 PIR Sensor',
        instruction:
          'Connect PIR VCC to 5 V, GND to GND, and OUT to digital pin 2; seat the Fresnel dome cleanly in the front head cutout.',
      },
      {
        stepNumber: 4,
        title: 'Upload Scan & Lock Sketch',
        instruction:
          'Program a loop that sweeps the neck servo from 35° to 145°, interrupting immediately when digitalRead(2) == HIGH to wave the arm and beep.',
      },
      {
        stepNumber: 5,
        title: 'Calibrate Warm-Up & Range Trimpots',
        instruction:
          'Allow 30 seconds after power-on for the PIR sensor to stabilize to room ambient temperature, then test hand detection at 2 m.',
      },
    ],
    vivaQuestions: [
      {
        question: 'What does "Passive" mean in a PIR sensor?',
        answer:
          'It means the sensor does not transmit any infrared or ultrasonic energy; it passively receives naturally emitted thermal infrared radiation from objects.',
        conceptTag: 'Sensors',
      },
      {
        question: 'What is the purpose of the white faceted dome over the sensor?',
        answer:
          'It is a Fresnel lens array that divides the room into alternating sensitive and blind zones so any motion causes sharp IR intensity pulses on the crystal.',
        conceptTag: 'Optics',
      },
      {
        question: 'How does Arduino control the exact angle of an SG90 servo?',
        answer:
          'Using Pulse Width Modulation (PWM) at 50 Hz—a 1.0 ms pulse sets ~0°, 1.5 ms sets 90° center, and 2.0–2.5 ms rotates toward 180°.',
        conceptTag: 'Actuators',
      },
      {
        question: 'Why does the HC-SR501 need 30 seconds after power-up?',
        answer:
          'The pyroelectric elements must thermally stabilize to the room’s baseline infrared background before differential motion changes read accurately.',
        conceptTag: 'Calibration',
      },
    ],
  },
  {
    slug: 'obstacle-avoiding-car',
    id: 'wm-obstacle-car',
    thumbnail: '/thumbs/working/obstacle-avoiding-car.jpg',
    title: 'Automatic Obstacle-Avoiding Car',
    subtitle: '40 kHz Ultrasonic Echo Ranging & L298N Differential Steering',
    topic: 'Robotics',
    classLevel: 'Class 10',
    classBand: 'Class 8–12',
    estimatedCostInr: 1850,
    costRangeLabel: '₹1,850',
    costTier: '1000-2000',
    buildTimeMinutes: 210,
    buildTimeLabel: '3.5 hrs',
    buildTimeTier: 'half-day',
    difficulty: 'Intermediate',
    summary:
      'Construct an autonomous rover using an HC-SR04 ultrasonic transceiver on a pan servo, an Arduino Uno controller, and an L298N H-bridge motor driver that weaves smoothly around cones.',
    spec: {
      id: 'wm-obstacle-car',
      title: 'Automatic Obstacle-Avoiding Car',
      subtitle: 'Time-of-Flight Ultrasonic Ranging & H-Bridge Avoidance',
      category: 'Engineering',
      archetype: 'wm_obstacle_car',
      explanation:
        'The front HC-SR04 module emits 40 kHz ultrasonic bursts and measures echo round-trip microsecond time to compute distance d = v·t / 2. Whenever an obstacle approaches closer than the brake threshold, the Arduino commands the L298N H-bridge to decelerate, sweeps the SG90 servo left and right to find clear space, and steers around the barrier.',
      funFact:
        'At room temperature (25 °C), sound travels at ~346 m/s (~29 µs per centimeter), so a 28 cm obstacle returns its echo in just 1.6 milliseconds!',
      equations: [
        {
          label: 'Ultrasonic Time-of-Flight',
          formula: 'd = (v_sound · t_echo) / 2',
          description: 'Dividing by two accounts for the outgoing pulse and reflected echo round trip.',
        },
        {
          label: 'Differential Turn Rate',
          formula: 'ω = (v_R − v_L) / W_track',
          description: 'Driving left and right wheels at opposite speeds pivots the rover smoothly around obstacles.',
        },
        {
          label: 'Stopping Distance',
          formula: 'd_stop = v² / (2 · a_brake)',
          description: 'Higher cruise speeds require larger ultrasonic brake thresholds to prevent bumper collisions.',
        },
      ],
      controls: [
        {
          key: 'cruiseSpeed',
          label: 'Motor Drive Speed',
          unit: '%',
          min: 25,
          max: 100,
          step: 5,
          defaultValue: 70,
        },
        {
          key: 'stopThresholdCm',
          label: 'Brake Threshold',
          unit: 'cm',
          min: 12,
          max: 55,
          step: 2,
          defaultValue: 28,
        },
        {
          key: 'scanAngleDeg',
          label: 'Ultrasonic Sweep Arc',
          unit: '°',
          min: 20,
          max: 80,
          step: 5,
          defaultValue: 55,
        },
        {
          key: 'obstacleDensity',
          label: 'Obstacle Spacing',
          unit: '×',
          min: 0.5,
          max: 2.0,
          step: 0.1,
          defaultValue: 1.0,
        },
      ],
      hotspots: [
        {
          id: 'hc-sr04',
          number: 1,
          label: 'HC-SR04 Ultrasonic Eyes',
          role: '40 kHz Echo Ranging',
          description: 'Twin piezo transducers—one transmitter (T) and one receiver (R)—mounted on a pan servo.',
          position: [0.3, 1.32, 0],
          cameraPos: [2.8, 2.6, 2.8],
          lookAt: [0.15, 1.25, 0],
          layerTag: 'outer',
        },
        {
          id: 'l298n-driver',
          number: 2,
          label: 'L298N H-Bridge Driver',
          role: 'Dual Motor Reversal',
          description: 'High-current dual H-bridge IC lets low-power Arduino pins spin or reverse both BO gear motors.',
          position: [-1.25, 0.72, 0],
          cameraPos: [-2.8, 2.6, 2.8],
          lookAt: [-1.2, 0.68, 0],
          layerTag: 'internal',
        },
        {
          id: 'arduino-chassis',
          number: 3,
          label: 'Arduino Uno & Battery Deck',
          role: 'Control Loop Brain',
          description: 'Runs continuous echo polling and differential steering logic from dual 18650 Li-ion cells.',
          position: [-0.55, 0.68, 0],
          cameraPos: [1.5, 2.7, 3.0],
          lookAt: [-0.65, 0.65, 0],
          layerTag: 'internal',
        },
        {
          id: 'sonar-cone',
          number: 4,
          label: 'Ultrasonic Echo Beam',
          role: 'Time-of-Flight d = vt/2',
          description: 'Sonar cone shifts from emerald cruise to amber avoidance sweep whenever a cone enters the brake threshold.',
          position: [1.45, 1.25, 0],
          cameraPos: [3.8, 2.8, 3.8],
          lookAt: [0.9, 1.15, 0],
          layerTag: 'field',
        },
      ],
      cameraDistance: 9.6,
      cameraHeight: 4.0,
      theme: {
        accentHex: '#10B981',
        secondaryHex: '#F59E0B',
        backgroundHex: '#06060C',
        showGrid: true,
        showStars: false,
      },
      initialParams: {
        cruiseSpeed: 70,
        stopThresholdCm: 28,
        scanAngleDeg: 55,
        obstacleDensity: 1.0,
      },
    },
    howItWorks: {
      overview:
        'A dual-deck acrylic rover continuously pings obstacles ahead using its servo-mounted HC-SR04 ultrasonic sensor. When measured distance drops below Brake Threshold, the sonar beam turns amber, the servo sweeps left and right across the Sweep Arc, and the car steers safely around incoming cones.',
      physicsSteps: [
        {
          title: '1. Cruise Velocity vs Stopping Margin',
          detail:
            'Higher Motor Drive Speed increases wheel RPM and encounter frequency, requiring a wider Brake Threshold to avoid clipping obstacles.',
          linkedControlKey: 'cruiseSpeed',
          linkedLayer: 'outer',
        },
        {
          title: '2. Servo-Assisted Left/Right Echo Scan',
          detail:
            'Adjusting Ultrasonic Sweep Arc sets how far the SG90 servo rotates the HC-SR04 head to compare left vs right clearance.',
          linkedControlKey: 'scanAngleDeg',
          linkedLayer: 'field',
        },
        {
          title: '3. H-Bridge Differential Steering',
          detail:
            'The L298N H-bridge reverses one motor pair briefly while driving the opposite pair forward, turning the chassis cleanly inside the inner electronics deck.',
          linkedControlKey: 'stopThresholdCm',
          linkedLayer: 'internal',
        },
      ],
      safetyNote:
        'Interactive educational and visual aid only — not certified engineering validation. Use a protected 2S 18650 battery holder with an inline power switch and avoid shorting battery terminals during wiring.',
    },
    partsList: [
      {
        name: '2WD/4WD Acrylic Chassis Kit (BO Motors & Wheels)',
        spec: 'Dual-deck chassis, 4 geared BO motors & rubber tires',
        quantity: '1 kit',
        estimatedInr: 480,
      },
      {
        name: 'Arduino Uno R3 Clone + Sensor Shield',
        spec: 'ATmega328P + V5 plug-and-play pin shield',
        quantity: '1 set',
        estimatedInr: 450,
      },
      {
        name: 'L298N Dual H-Bridge Motor Driver',
        spec: '2 A per channel DC motor driver with heatsink',
        quantity: '1 pc',
        estimatedInr: 180,
      },
      {
        name: 'HC-SR04 Ultrasonic Sensor + SG90 Bracket',
        spec: '2–400 cm sonar + pan servo mount',
        quantity: '1 set',
        estimatedInr: 210,
      },
      {
        name: '2S 18650 Battery Pack, Switch & Jumpers',
        spec: '7.4 V Li-ion holder + rocker switch + M/F wires',
        quantity: '1 kit',
        estimatedInr: 380,
      },
      {
        name: 'Brass Standoffs, Foam Bumper & Status LEDs',
        spec: 'M3 spacers, cable ties & front safety strip',
        quantity: '1 pack',
        estimatedInr: 150,
      },
    ],
    troubleshooting: [
      {
        symptom: 'Car resets or freezes the instant both motors start',
        cause: 'Weak 9 V rectangular battery voltage drops below 6 V under motor startup current.',
        fix: 'Always use high-discharge 2× 18650 Li-ion cells (7.4 V) or 6× AA alkaline cells instead of a 9 V smoke-detector battery.',
      },
      {
        symptom: 'Car drives backward or spins in circles instead of forward',
        cause: 'One motor pair’s polarity wires swapped in the L298N screw terminals.',
        fix: 'Swap the two wires of the backward-spinning motor at OUT1/OUT2 or OUT3/OUT4.',
      },
      {
        symptom: 'Sensor prints 0 cm or erratic spikes',
        cause: 'Loose Trig/Echo jumper wire or polling faster than 30 ms causing previous echo crosstalk.',
        fix: 'Add delay(40) between ultrasonic pings and ensure Trig/Echo pins match your Arduino sketch.',
      },
    ],
    buildSteps: [
      {
        stepNumber: 1,
        title: 'Build Lower Deck, BO Motors & Wheels',
        instruction:
          'Screw the yellow BO geared motors onto the lower acrylic deck using T-brackets, press-fit all four wheels, and solder leads.',
      },
      {
        stepNumber: 2,
        title: 'Wire the L298N H-Bridge Driver',
        instruction:
          'Mount the L298N on the lower deck, wire left motors to OUT1/OUT2, right motors to OUT3/OUT4, and connect IN1–IN4 + ENA/ENB to Arduino pins.',
      },
      {
        stepNumber: 3,
        title: 'Install Upper Deck, Arduino & Power',
        instruction:
          'Bolt the upper deck on brass standoffs, mount Arduino Uno and battery pack, and wire 7.4 V through the rocker switch to L298N 12V & Arduino VIN.',
      },
      {
        stepNumber: 4,
        title: 'Mount Servo & HC-SR04 Sonar Head',
        instruction:
          'Fix the SG90 servo at the front nose, attach the ultrasonic bracket, and wire Trig/Echo pins to Arduino.',
      },
      {
        stepNumber: 5,
        title: 'Upload Avoidance Code & Track Test',
        instruction:
          'Upload the ping-and-steer sketch, set Brake Threshold to 28 cm, and test weaving through cardboard cones on the floor.',
      },
    ],
    vivaQuestions: [
      {
        question: 'Why do we divide speed × time by 2 in the ultrasonic distance formula?',
        answer:
          'Because the measured pulse duration includes both the outgoing sound wave traveling to the obstacle and the reflected echo returning to the receiver.',
        conceptTag: 'Acoustics',
      },
      {
        question: 'Why can’t an Arduino directly power DC motors without an L298N driver?',
        answer:
          'Arduino digital pins supply at most ~20–40 mA at 5 V, whereas DC motors draw 300–800 mA and inductive back-EMF that would burn out the microcontroller.',
        conceptTag: 'Motor Control',
      },
      {
        question: 'How does differential steering turn the car without a steering rack?',
        answer:
          'By driving the left wheels forward and the right wheels backward (or slower), creating a net torque that pivots the chassis in place.',
        conceptTag: 'Kinematics',
      },
      {
        question: 'Why do tilted or soft fabric obstacles sometimes go undetected by sonar?',
        answer:
          'Smooth angled surfaces reflect ultrasonic waves away from the receiver (specular reflection), while soft cloth absorbs acoustic energy.',
        conceptTag: 'Wave Physics',
      },
    ],
  },
  ...WORKING_MODELS_BATCH_2,
];

export function getWorkingModelBySlug(slug: string): WorkingModelProject | undefined {
  return WORKING_MODELS.find((m) => m.slug === slug);
}
