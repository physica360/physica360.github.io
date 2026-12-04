import seoCatalogRaw from '../data/seoCatalog.json';
import { toSlug } from '../config/site';
import { WORKING_MODELS, getWorkingModelBySlug } from '../data/workingModels';

export interface SeoCatalogItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  explanation: string;
  funFact: string;
  keyEquation: string;
  domainNote: string;
  gradeLevel: string;
  ogImagePath: string;
}

export const SEO_CATALOG: SeoCatalogItem[] = seoCatalogRaw as SeoCatalogItem[];

export interface TopicMeta {
  slug: string;
  name: string;
  intro: string;
  description: string;
}

export const TOPICS: TopicMeta[] = [
  {
    slug: 'biology-chemistry',
    name: 'Biology & Chemistry',
    description:
      'Explore interactive 3D biology and chemistry models—beating human heart, lungs, brain cortex, eye optics, and DNA double helix—in Physica360.',
    intro:
      'Physica360 brings cellular biology, human anatomy, and molecular chemistry into real-time 3D so students can inspect living structures from every angle. Instead of memorizing flat textbook diagrams, you can orbit a beating four-chamber human heart, watch alveolar gas exchange in the respiratory system, trace neural pathways across the cerebral cortex, test light refraction through the human eye lens, and rotate the antiparallel base-pair geometry of the DNA double helix. Each 3D model explainer pairs accurate geometry with live physiological sliders, cutaway dissection layers, and concise equations so pre-med, high school, and curious learners can see how structure drives biological function.',
  },
  {
    slug: 'mechanics',
    name: 'Mechanics',
    description:
      'Simulate 3D classical mechanics in Physica360: Newtons cradle, double pendulum chaos, simple harmonic motion, hydraulic press, and maglev physics.',
    intro:
      'Classical mechanics governs how forces, momentum, energy, and torque shape motion in the physical world. In this Physica360 Mechanics collection, you can interact with real-time 3D physics simulations including Newton’s Cradle momentum transfer, chaotic double pendulum trajectories, simple harmonic pendulums, Pascal’s Law hydraulic presses, and magnetic levitation trains. Adjust mass, gravity, drive speed, and initial release angles with live sliders while reading instantaneous kinetic energy, velocity, and force telemetry—turning abstract differential equations and conservation laws into clear, visual intuition.',
  },
  {
    slug: 'engineering',
    name: 'Engineering',
    description:
      'Inspect cutaway 3D engineering models in Physica360: turbofan jet engines, steam locomotives, DC electric motors, Tesla coils, and wind turbines.',
    intro:
      'Engineering turns physical laws into working machines. Physica360’s Engineering lab lets you orbit, slow down, and inspect cutaway 3D assemblies of high-bypass turbofan jet engines, reciprocating steam engines, brushed DC electric motors, high-voltage Tesla coils, Van de Graaff electrostatic generators, and utility-scale wind turbines. Observe how blades, armatures, pistons, commutators, and electromagnetic fields coordinate in three dimensions at 60 FPS, complete with governing thermodynamic and Faraday induction formulas.',
  },
  {
    slug: 'space-rockets',
    name: 'Space & Rockets',
    description:
      'Explore 3D astrophysics and orbital mechanics in Physica360: Kerr black holes, solar system orrery, multi-stage rockets, Mars, and gravity assists.',
    intro:
      'From planetary orbits to relativistic spacetime curvature, Space & Rockets in Physica360 lets you experiment with orbital mechanics and astrophysics in interactive 3D. Fly around a Kerr supermassive black hole’s accretion disk, trace Keplerian orbits across the Solar System orrery, launch a multi-stage orbital rocket through atmospheric drag, inspect Planet Mars geology, and test gravitational slingshot trajectories. Real-time orbital parameters and astrophysical equations accompany every scene.',
  },
  {
    slug: 'optics-energy',
    name: 'Optics & Energy',
    description:
      'Visualize 3D optics, electromagnetism, and quantum physics in Physica360: prism dispersion, periscopes, laser alarms, tokamak fusion, and qubits.',
    intro:
      'Optics, electromagnetism, and quantum systems are notoriously hard to picture on paper. Physica360’s Optics & Energy exhibits render Snell’s law prism dispersion, mirror-based periscope reflection, laser security beams, Lorentz force cyclotrons, electromagnets, ITER-style tokamak magnetic confinement fusion, and quantum Bloch-sphere computers in live 3D. Tune refractive indices, magnetic field strength, and beam frequencies to watch wave and particle behavior respond instantaneously.',
  },
  {
    slug: 'earth-nature',
    name: 'Earth & Nature',
    description:
      'Simulate 3D Earth science in Physica360: volcanic magma eruptions, Earth magnetosphere solar-wind shielding, and the atmospheric water cycle.',
    intro:
      'Earth’s geological and atmospheric systems operate across vast scales of temperature, pressure, and magnetic force. Physica360’s Earth & Nature models visualize active volcanic magma chambers and pyroclastic plumes, Earth’s dipole magnetosphere deflecting charged solar wind particles, and the continuous evaporation-condensation-precipitation water cycle in interactive 3D—helping Earth science students connect planetary-scale forces to everyday phenomena.',
  },
];

export interface LearnGuideMeta {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  published: string;
  readTime: string;
  relatedModels: string[];
}

export const LEARN_GUIDES: LearnGuideMeta[] = [
  {
    slug: 'what-is-a-3d-model-explainer',
    title: 'What Is a 3D Model Explainer?',
    seoTitle: 'What Is a 3D Model Explainer? | Physica360',
    description:
      'Learn how a 3D model physics explainer turns static diagrams into interactive WebGL2 simulations you can rotate, slice, and control in real time.',
    published: '2026-11-29',
    readTime: '4 min read',
    relatedModels: ['human-heart-anatomy', 'turbofan-jet-engine', 'supermassive-black-hole'],
  },
  {
    slug: 'how-to-study-physics-with-3d-simulations',
    title: 'How to Study Physics with 3D Simulations',
    seoTitle: 'Study Physics with 3D Simulations | Physica360',
    description:
      'A practical study workflow for using interactive 3D physics simulations, live parameter sliders, and equations to master mechanics and optics.',
    published: '2026-11-29',
    readTime: '5 min read',
    relatedModels: ['newtons-cradle', 'double-pendulum-chaos', 'optical-prism-dispersion'],
  },
  {
    slug: 'exploded-view-vs-cross-section-anatomy',
    title: 'Exploded View vs Cross-Section: Reading 3D Anatomy',
    seoTitle: 'Exploded View vs Cross-Section 3D Guide | Physica360',
    description:
      'Understand when to use exploded views, layer dissection, and cross-section slicing to inspect 3D anatomy and mechanical engines clearly.',
    published: '2026-11-29',
    readTime: '4 min read',
    relatedModels: ['human-heart-anatomy', 'human-respiratory-lungs', 'dc-electric-motor'],
  },
];

export interface RouteSeoResult {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  h1: string;
  jsonLd: Array<Record<string, unknown>>;
}

function clampTitle(raw: string, suffix = ' | Physica360'): string {
  if (raw.length <= 60) return raw;
  const maxBody = 60 - suffix.length;
  const base = raw.replace(suffix, '').slice(0, Math.max(10, maxBody)).trim();
  return `${base}${suffix}`;
}

function fitDescription(raw: string, fallbackPad: string): string {
  let text = raw.replace(/\s+/g, ' ').trim();
  if (text.length < 140) {
    text = `${text}${text.endsWith('.') ? '' : '.'} ${fallbackPad}`.replace(/\s+/g, ' ').trim();
  }
  if (text.length > 160) {
    text = text.slice(0, 157).replace(/\s+\S*$/, '').trim() + '...';
  }
  return text;
}

export function getTopicBySlug(slug: string): TopicMeta | undefined {
  const clean = toSlug(slug);
  return TOPICS.find((t) => t.slug === clean || toSlug(t.name) === clean);
}

export function getTopicSlugForCategory(category: string): string {
  const found = getTopicBySlug(category);
  return found ? found.slug : toSlug(category);
}

export function buildBaseOrgAndSiteJsonLd(siteUrl: string): Array<Record<string, unknown>> {
  const cleanUrl = siteUrl.replace(/\/+$/, '');
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Physica360',
      alternateName: ['Physica 360'],
      url: `${cleanUrl}/`,
      logo: `${cleanUrl}/icon-512.png`,
      sameAs: ['https://github.com/physica360/physica360.github.io'],
      founder: {
        '@type': 'Person',
        name: 'Swaraj Patil',
        url: 'https://swarajpatil1.netlify.app',
        jobTitle: 'Founder & Developer',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Physica360',
      alternateName: 'Physica 360',
      url: `${cleanUrl}/`,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${cleanUrl}/library?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

function resolveRouteSeoRaw(
  reqPath: string,
  siteUrl: string,
  extraModel?: {
    title: string;
    subtitle: string;
    category: string;
    explanation?: string;
    ogImagePath?: string;
    slug?: string;
  }
): RouteSeoResult {
  const cleanUrl = siteUrl.replace(/\/+$/, '');
  const cleanPath = (reqPath.split('?')[0].replace(/\/+$/, '') || '/');
  const defaultOg = `${cleanUrl}/og-default.jpg`;
  const robotsIndex = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';

  if (cleanPath === '/') {
    return {
      title: 'Physica360 | 3D Model Physics Explainer & Interactive Lab',
      description:
        'Physica360 (Physica 360) is a 3D model explainer for physics, anatomy and engineering: rotate, slice and simulate 3D models, or generate your own.',
      canonical: `${cleanUrl}/`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 (Physica 360) 3D model physics explainer and interactive studio',
      h1: 'Physica360: the 3D model explainer for physics, anatomy and engineering',
      jsonLd: [
        ...buildBaseOrgAndSiteJsonLd(cleanUrl),
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Physica360',
          alternateName: 'Physica 360',
          url: `${cleanUrl}/`,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Any (web browser)',
          browserRequirements: 'Requires WebGL2 support',
          description:
            'Interactive 3D model physics explainer featuring 34+ WebGL2 simulations and Gemini AI 3D model generation.',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'What is a 3D model physics explainer?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'A 3D model physics explainer is an interactive WebGL simulation where students can rotate, slice, and adjust real-time parameters of physical, anatomical, and engineering systems while viewing governing equations.',
              },
            },
            {
              '@type': 'Question',
              name: 'How many 3D models are included in Physica360?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `Physica360 includes ${SEO_CATALOG.length} curated interactive 3D models across physics, biology, chemistry, space, optics, and engineering, plus an AI studio to generate custom models.`,
              },
            },
            {
              '@type': 'Question',
              name: 'Do I need to install software to run Physica360?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'No installation is required. Physica360 runs directly in modern desktop and mobile web browsers using WebGL2.',
              },
            },
            {
              '@type': 'Question',
              name: 'Can I generate my own 3D science model?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. Open the AI 3D Studio to describe any scientific or engineering concept and synthesize a custom interactive Three.js 3D scene.',
              },
            },
            {
              '@type': 'Question',
              name: 'What is the difference between Physica360 and Physica 360?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Physica360 and Physica 360 refer to the same interactive 3D science and physics explainer platform.',
              },
            },
          ],
        },
      ],
    };
  }

  if (cleanPath === '/library') {
    return {
      title: '3D Model Explainer Library: Physics & Science | Physica360',
      description: fitDescription(
        `Browse all ${SEO_CATALOG.length}+ interactive 3D models in Physica360 across physics, human anatomy, space, optics, and mechanical engineering.`,
        'Filter by topic and launch in WebGL2.'
      ),
      canonical: `${cleanUrl}/library`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 3D model library across physics, anatomy, and engineering',
      h1: '3D Model Explainer Library',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/create') {
    return {
      title: 'AI 3D Model Generator for Physics & Science | Physica360',
      description: fitDescription(
        'Describe any physics, biology, or engineering system in plain English and generate an interactive 3D model explainer with Gemini AI.',
        'Orbit, inspect, and simulate live in 3D.'
      ),
      canonical: `${cleanUrl}/create`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 AI 3D model generator workspace',
      h1: 'AI 3D Model Generator for Physics & Science',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/pricing') {
    return {
      title: 'Pricing for Institutes, Teachers & Students | Physica360',
      description: fitDescription(
        'Compare Free, Starter, and Pro institutional plans for Physica360—built for coaching institutes, schools, teachers, and JEE/NEET students.',
        'Classroom seats, AI 3D builds, and GLB export.'
      ),
      canonical: `${cleanUrl}/pricing`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 pricing plans for coaching institutes, teachers, and students',
      h1: 'The 3D Physics Lab built for serious classrooms and coaching institutes',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/for-institutes' || cleanPath === '/education') {
    return {
      title: 'For Coaching Institutes & Schools | Physica360',
      description: fitDescription(
        'Discover how coaching institutes, schools, and STEM faculty use Physica360 3D simulations on smartboards and student devices.',
        'Curriculum-aligned 3D science infrastructure.'
      ),
      canonical: `${cleanUrl}/for-institutes`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 for coaching institutes and schools',
      h1: 'Visual 3D Science Infrastructure for Coaching Institutes & Schools',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/docs' || cleanPath === '/guides') {
    return {
      title: 'Documentation & Teaching Handbook | Physica360',
      description: fitDescription(
        'Learn how to navigate the 3D viewport, use dissect and cross-section modes, run classroom quizzes, and prompt the AI 3D Studio.',
        'Step-by-step Physica360 documentation.'
      ),
      canonical: `${cleanUrl}/docs`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 documentation and teaching handbook',
      h1: 'How to Teach, Study & Build with Physica360',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/learn') {
    return {
      title: 'Study Guides & 3D Curriculum Tracks | Physica360',
      description: fitDescription(
        'Browse Physica360 study guides and 3D curriculum tracks covering mechanics, electromagnetism, optics, space, and human anatomy.',
        'Visual study guides for JEE, NEET, and university.'
      ),
      canonical: `${cleanUrl}/learn`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 study guides and learning center',
      h1: 'Study Guides & Interactive 3D Curriculum Tracks',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/build-lab' || cleanPath === '/working-models') {
    return {
      title: 'Science Exhibition Ideas & 3D Working Models | Physica360',
      description: fitDescription(
        `Explore ${WORKING_MODELS.length} Class 8-12 science exhibition ideas & working models with interactive 3D rigs, Indian INR parts lists, build steps, and viva Q&A.`,
        'Interactive 3D school science project blueprints.'
      ),
      canonical: `${cleanUrl}/build-lab`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: `${cleanUrl}/thumbs/working/obstacle-avoiding-car.jpg`,
      ogImageAlt: 'Physica360 Science Exhibition Ideas and Student 3D Working Models',
      h1: 'Student Working Models & Science Exhibition Build Lab',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath.startsWith('/build-lab/')) {
    const slug = decodeURIComponent(cleanPath.slice('/build-lab/'.length));
    const project = getWorkingModelBySlug(slug);
    if (project) {
      const thumbAbs = project.thumbnail
        ? `${cleanUrl}${project.thumbnail.startsWith('/') ? project.thumbnail : `/${project.thumbnail}`}`
        : defaultOg;
      return {
        title: clampTitle(`${project.title} Science Project | Physica360`),
        description: fitDescription(
          `${project.summary} (${project.classBand}, ${project.costRangeLabel}, ${project.buildTimeLabel}).`,
          'Science exhibition working model with 3D view, INR parts list & viva Q&A.'
        ),
        canonical: `${cleanUrl}/build-lab/${project.slug}`,
        robots: robotsIndex,
        ogType: 'article',
        ogImage: thumbAbs,
        ogImageAlt: `${project.title} — ${project.classBand} science exhibition working model`,
        h1: project.title,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: `${project.title} Science Exhibition Working Model`,
            description: project.summary,
            educationalLevel: project.classBand,
            learningResourceType: 'Interactive 3D Working Model & Build Guide',
            image: thumbAbs,
            url: `${cleanUrl}/build-lab/${project.slug}/`,
          },
        ],
      };
    }
  }

  if (cleanPath === '/studio') {
    return {
      title: 'Interactive 3D Physics & Anatomy Studio | Physica360',
      description: fitDescription(
        'Inspect interactive 3D physics and anatomy models in Physica360 Studio with live parameter sliders, cutaway views, and guided tours.',
        'Explore science in 360 degrees.'
      ),
      canonical: `${cleanUrl}/studio`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 fullscreen interactive 3D studio',
      h1: 'Interactive 3D Simulation Studio',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/about') {
    return {
      title: 'About Physica360 (Physica 360) | 3D Science Studio',
      description: fitDescription(
        'Learn about Physica360 (also written Physica 360), our mission to make physics, anatomy, and engineering visual through interactive 3D models.',
        'Built for students and educators.'
      ),
      canonical: `${cleanUrl}/about`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'About Physica360 3D science and physics explainer platform',
      h1: 'About Physica360 (Physica 360)',
      jsonLd: [
        ...buildBaseOrgAndSiteJsonLd(cleanUrl),
        {
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About Physica360',
          url: `${cleanUrl}/about`,
          description: 'Mission and overview of Physica360 (Physica 360).',
        },
      ],
    };
  }

  if (cleanPath === '/support') {
    return {
      title: 'Support, Billing & Contact | Physica360',
      description: fitDescription(
        'Get help with Physica360 classrooms, institutional seats, billing, cancellation, refund terms, and direct creator support.',
        'Direct support for students, teachers, and institutes.'
      ),
      canonical: `${cleanUrl}/support`,
      robots: robotsIndex,
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 Support and Billing Policy',
      h1: 'Support, Billing & Cancellation Policy',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/privacy') {
    return {
      title: 'Privacy Policy | Physica360',
      description: fitDescription(
        'Read the draft Privacy Policy for Physica360 covering Firebase authentication, saved 3D simulations, and browser storage.',
        'Transparent data handling for learners.'
      ),
      canonical: `${cleanUrl}/privacy`,
      robots: 'index,follow',
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 Privacy Policy',
      h1: 'Privacy Policy (Draft)',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath === '/terms') {
    return {
      title: 'Terms of Service | Physica360',
      description: fitDescription(
        'Read the draft Terms of Service for Physica360 interactive 3D simulations, AI-generated models, and educational use.',
        'Guidelines for using Physica360 safely.'
      ),
      canonical: `${cleanUrl}/terms`,
      robots: 'index,follow',
      ogType: 'website',
      ogImage: defaultOg,
      ogImageAlt: 'Physica360 Terms of Service',
      h1: 'Terms of Service (Draft)',
      jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
    };
  }

  if (cleanPath.startsWith('/topics/')) {
    const slug = decodeURIComponent(cleanPath.slice('/topics/'.length));
    const topic = getTopicBySlug(slug);
    if (topic) {
      const models = SEO_CATALOG.filter((m) => getTopicSlugForCategory(m.category) === topic.slug);
      return {
        title: clampTitle(`${topic.name} 3D Models & Simulations | Physica360`),
        description: fitDescription(topic.description, 'Explore interactively in Physica360.'),
        canonical: `${cleanUrl}/topics/${topic.slug}`,
        robots: robotsIndex,
        ogType: 'website',
        ogImage: defaultOg,
        ogImageAlt: `${topic.name} 3D models and physics simulations in Physica360`,
        h1: `${topic.name} 3D Models & Simulations`,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `${topic.name} 3D Models & Simulations`,
            url: `${cleanUrl}/topics/${topic.slug}`,
            description: topic.description,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: models.map((m, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: m.title,
              url: `${cleanUrl}/model/${m.slug}`,
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Library', item: `${cleanUrl}/library` },
              { '@type': 'ListItem', position: 3, name: topic.name, item: `${cleanUrl}/topics/${topic.slug}` },
            ],
          },
        ],
      };
    }
  }

  if (cleanPath.startsWith('/learn/')) {
    const slug = decodeURIComponent(cleanPath.slice('/learn/'.length));
    const guide = LEARN_GUIDES.find((g) => g.slug === slug);
    if (guide) {
      return {
        title: clampTitle(guide.seoTitle),
        description: fitDescription(guide.description, 'Read the interactive guide on Physica360.'),
        canonical: `${cleanUrl}/learn/${guide.slug}`,
        robots: robotsIndex,
        ogType: 'article',
        ogImage: defaultOg,
        ogImageAlt: `${guide.title} — Physica360 Learning Guide`,
        h1: guide.title,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            '@context': 'https://schema.org',
            '@type': 'TechArticle',
            headline: guide.title,
            description: guide.description,
            datePublished: guide.published,
            dateModified: guide.published,
            author: { '@type': 'Organization', name: 'Physica360' },
            publisher: { '@type': 'Organization', name: 'Physica360', logo: { '@type': 'ImageObject', url: `${cleanUrl}/icon-512.png` } },
            mainEntityOfPage: `${cleanUrl}/learn/${guide.slug}`,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
              { '@type': 'ListItem', position: 2, name: guide.title, item: `${cleanUrl}/learn/${guide.slug}` },
            ],
          },
        ],
      };
    }
  }

  if (cleanPath.startsWith('/model/')) {
    const slug = decodeURIComponent(cleanPath.slice('/model/'.length));
    const preset = SEO_CATALOG.find((p) => p.slug === slug || p.id === slug);
    const modelData = preset || extraModel;
    if (modelData) {
      const mSlug = preset ? preset.slug : modelData.slug || toSlug(modelData.title);
      const suffix = ': 3D Simulation | Physica360';
      const maxTitleLen = 60 - suffix.length;
      const shortName =
        modelData.title.length > maxTitleLen
          ? modelData.title.slice(0, maxTitleLen).trim()
          : modelData.title;
      const pageTitle = `${shortName}${suffix}`;
      const desc = fitDescription(
        `${modelData.title} 3D simulation: ${modelData.subtitle}`,
        'Rotate, inspect, and adjust live parameters in Physica360.'
      );
      const ogImgPath = modelData.ogImagePath || `/og/${mSlug}.jpg`;
      const absOg = ogImgPath.startsWith('http') ? ogImgPath : `${cleanUrl}${ogImgPath}`;
      const topicSlug = getTopicSlugForCategory(modelData.category);
      return {
        title: pageTitle,
        description: desc,
        canonical: `${cleanUrl}/model/${mSlug}`,
        robots: robotsIndex,
        ogType: 'article',
        ogImage: absOg,
        ogImageAlt: `${modelData.title} interactive 3D simulation explainer in Physica360`,
        h1: `${modelData.title} 3D Simulation`,
        jsonLd: [
          ...buildBaseOrgAndSiteJsonLd(cleanUrl),
          {
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: modelData.title,
            description: modelData.explanation || modelData.subtitle,
            about: modelData.category,
            educationalLevel: preset?.gradeLevel || 'High School & University',
            learningResourceType: 'Interactive simulation',
            inLanguage: 'en',
            isAccessibleForFree: true,
            image: absOg,
            url: `${cleanUrl}/model/${mSlug}`,
            provider: { '@type': 'Organization', name: 'Physica360', url: `${cleanUrl}/` },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanUrl}/` },
              { '@type': 'ListItem', position: 2, name: modelData.category, item: `${cleanUrl}/topics/${topicSlug}` },
              { '@type': 'ListItem', position: 3, name: modelData.title, item: `${cleanUrl}/model/${mSlug}` },
            ],
          },
        ],
      };
    }
  }

  return {
    title: 'Page Not Found | Physica360',
    description:
      'The requested Physica360 page was not found. Browse our interactive 3D model physics explainer library and science topics.',
    canonical: `${cleanUrl}${cleanPath}`,
    robots: 'noindex,follow',
    ogType: 'website',
    ogImage: defaultOg,
    ogImageAlt: 'Physica360 3D model physics explainer',
    h1: '404 — Page Not Found',
    jsonLd: buildBaseOrgAndSiteJsonLd(cleanUrl),
  };
}

/**
 * GitHub Pages serves directory routes at /path/ and 301s /path to it, so the
 * canonical URL must carry the trailing slash or every canonical is a redirect.
 */
function withTrailingSlash(url: string): string {
  if (!url || url.endsWith('/')) return url;
  return `${url}/`;
}

export function resolveRouteSeo(
  routePath: string,
  siteUrl: string,
  extraModel?: {
    title: string;
    subtitle: string;
    category: string;
    explanation?: string;
    ogImagePath?: string;
    slug?: string;
  }
): RouteSeoResult {
  const result = resolveRouteSeoRaw(routePath, siteUrl, extraModel);
  return { ...result, canonical: withTrailingSlash(result.canonical) };
}
