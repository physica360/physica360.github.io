import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { AnimatedTabs, type AnimatedTabItem } from './ui/AnimatedTabs';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 1. CursorGravityField
 * Lightweight pointer-reactive 2D gravitational star-constellation canvas
 * layered subtly behind the hero section. Respects prefers-reduced-motion.
 */
export function CursorGravityField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const count = 42;
    const nodes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 1.0 + Math.random() * 1.4,
    }));

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const n of nodes) {
        if (n.x <= 1) n.x *= width;
        if (n.y <= 1) n.y *= height;
      }
    }

    resize();
    window.addEventListener('resize', resize);

    function onMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 &&
        pointer.x <= rect.width &&
        pointer.y >= 0 &&
        pointer.y <= rect.height;
    }

    function onLeave() {
      pointer.active = false;
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);

    function frame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < count; i++) {
        const n = nodes[i];
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 180 && d2 < 45000) {
            const d = Math.sqrt(d2);
            const pull = 0.028 * (1 - d / 210);
            n.vx += (dx / d) * pull;
            n.vy += (dy / d) * pull;
          }
        }

        n.vx *= 0.985;
        n.vy *= 0.985;
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0) n.x = width;
        if (n.x > width) n.x = 0;
        if (n.y < 0) n.y = height;
        if (n.y > height) n.y = 0;

        // Draw subtle monochrome tether to cursor
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - dist / 140) * 0.12})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = 'rgba(245, 245, 247, 0.35)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
    />
  );
}

/**
 * 2. SpotlightTiltCard
 * Cursor-reactive 3D perspective tilt card with subtle hairline edge,
 * border-glow illumination, and hover shadow elevation.
 */
interface SpotlightTiltCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  disableTilt?: boolean;
}

export function SpotlightTiltCard({
  children,
  className = '',
  onClick,
  disableTilt = false,
}: SpotlightTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setSpot({ x: px, y: py, active: true });

    if (disableTilt || prefersReducedMotion()) {
      setTilt({ rx: 0, ry: 0 });
      return;
    }
    const rx = ((py - 50) / 50) * -2.8;
    const ry = ((px - 50) / 50) * 2.8;
    setTilt({ rx, ry });
  }

  function handleMouseLeave() {
    setSpot((prev) => ({ ...prev, active: false }));
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform:
          tilt.rx === 0 && tilt.ry === 0
            ? undefined
            : `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: spot.active
          ? 'transform 120ms ease-out, border-color 550ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 550ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1), border-color 550ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 550ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`physica-card relative overflow-hidden rounded-2xl border border-violet-500/15 bg-[#0C0B14] will-change-transform ${className}`}
    >
      {/* Subtle cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:hidden"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(340px circle at ${spot.x}% ${spot.y}%, rgba(139, 92, 246, 0.15), transparent 70%)`,
        }}
      />
      {/* Illuminated border ring following pointer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] border border-violet-400/35 transition-opacity duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:hidden"
        style={{
          opacity: spot.active ? 1 : 0,
          maskImage: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, black, transparent 75%)`,
          WebkitMaskImage: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, black, transparent 75%)`,
        }}
      />
      {children}
    </div>
  );
}

/**
 * 3. MagneticButton
 * Tactile cursor-following micro-shift button for primary CTAs with
 * 0.55s cubic-bezier(0.22, 1, 0.36, 1) ease, border-glow sweep, and active:scale-[0.97].
 */
interface MagneticButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'onClick' | 'disabled' | 'className' | 'children'
  > {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}

export function MagneticButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function handleMove(e: MouseEvent<HTMLButtonElement>) {
    if (disabled || !btnRef.current || prefersReducedMotion()) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setOffset({ x: dx * 3.5, y: dy * 2.5 });
  }

  function handleLeave() {
    setOffset({ x: 0, y: 0 });
  }

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 550ms cubic-bezier(0.22, 1, 0.36, 1), background-color 500ms cubic-bezier(0.22, 1, 0.36, 1), border-color 500ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 90ms ease-out',
      }}
      className={`physica-border-sweep active:scale-[0.97] [&_svg.lucide]:stroke-[1.75] [&_svg]:shrink-0 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * 4. PlanetGravityLab
 * Interactive scientific bouncing ball experiment:
 * Solves real Newtonian kinematics: dy/dt = v, dv/dt = -g, collision with restitution.
 * Compares live continuous bounce dynamics across Moon, Mars, Earth, and Jupiter!
 */
interface PlanetChoice {
  id: string;
  name: string;
  g: number;
  color: string;
  note: string;
}

const PLANETS: PlanetChoice[] = [
  { id: 'moon', name: 'Moon', g: 1.62, color: '#CBD5E1', note: 'Floaty slow-motion, huge rebounds' },
  { id: 'mars', name: 'Mars', g: 3.72, color: '#E07A5F', note: '38% Earth gravity — extended arc' },
  { id: 'earth', name: 'Earth', g: 9.81, color: '#60A5FA', note: 'Terrestrial 1g standard bounce' },
  { id: 'jupiter', name: 'Jupiter', g: 24.79, color: '#F4B678', note: '2.5× Earth pull — rapid heavy impacts' },
];

interface PlanetGravityLabProps {
  onLaunchWithGravity: (planetName: string, g: number) => void;
}

export function PlanetGravityLab({ onLaunchWithGravity }: PlanetGravityLabProps) {
  const [selected, setSelected] = useState<PlanetChoice>(PLANETS[2]); // Default Earth
  const [heightMeters, setHeightMeters] = useState(100);
  const [velocity, setVelocity] = useState(0);
  const [bounceCount, setBounceCount] = useState(0);
  const [isSimulating, setIsSimulating] = useState(true);
  const [impactFlash, setImpactFlash] = useState(false);

  const physicsRef = useRef({
    y: 100, // meters
    v: 0, // m/s
    bounces: 0,
    lastTime: performance.now(),
  });
  const resetTimerRef = useRef<number | null>(null);

  const planetTabs = useMemo<ReadonlyArray<AnimatedTabItem<string>>>(
    () =>
      PLANETS.map((planet) => ({
        value: planet.id,
        label: planet.name,
        badge: `${planet.g.toFixed(1)} m/s²`,
      })),
    [],
  );

  // Reset & drop from 100m when planet changes
  useEffect(() => {
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    physicsRef.current = {
      y: 100,
      v: 0,
      bounces: 0,
      lastTime: performance.now(),
    };
    setHeightMeters(100);
    setVelocity(0);
    setBounceCount(0);
    setIsSimulating(true);
  }, [selected]);

  // Real-time continuous Newtonian gravity & collision loop
  useEffect(() => {
    if (!isSimulating) return;

    let raf = 0;
    const restitution = 0.76; // Coeff of restitution (steel on stone)
    const timeScale = selected.g > 15 ? 1.0 : selected.g < 2 ? 1.4 : 1.2;
    const reduced = prefersReducedMotion();

    function loop(now: number) {
      const dt = Math.min(0.035, (now - physicsRef.current.lastTime) / 1000) * timeScale;
      physicsRef.current.lastTime = now;

      const state = physicsRef.current;

      if (state.y > 0 || state.v !== 0) {
        // dv/dt = -g
        state.v -= selected.g * dt;
        // dy/dt = v
        state.y += state.v * dt;

        // Ground collision check at y = 0 when moving downward
        if (state.y <= 0 && state.v < 0) {
          state.y = 0;
          state.v = -state.v * restitution;
          state.bounces += 1;
          setBounceCount(state.bounces);
          if (!reduced) {
            setImpactFlash(true);
            window.setTimeout(() => setImpactFlash(false), 90);
          }

          // If bounce energy has decayed, settle and re-drop from 100m
          if (state.v < 1.2 && state.bounces >= 4) {
            state.v = 0;
            state.y = 0;
            if (!resetTimerRef.current) {
              resetTimerRef.current = window.setTimeout(() => {
                state.y = 100;
                state.v = 0;
                state.bounces = 0;
                state.lastTime = performance.now();
                setBounceCount(0);
                resetTimerRef.current = null;
              }, 700);
            }
          }
        }
      }

      setHeightMeters(Math.max(0, state.y));
      setVelocity(state.v);

      raf = requestAnimationFrame(loop);
    }

    physicsRef.current.lastTime = performance.now();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };
  }, [isSimulating, selected]);

  function handleReDrop() {
    physicsRef.current = {
      y: 100,
      v: 0,
      bounces: 0,
      lastTime: performance.now(),
    };
    setHeightMeters(100);
    setVelocity(0);
    setBounceCount(0);
    setIsSimulating(true);
  }

  // Visual position: 100m is top (0px offset), 0m is bottom (175px offset)
  const shaftHeightPx = 175;
  const visualTopPx = ((100 - heightMeters) / 100) * shaftHeightPx;

  return (
    <div className="physica-card rounded-2xl border border-white/[0.08] bg-[#111113] p-6 lg:p-8">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#8A8A93]">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none"></span>
            <span>Continuous Bouncing Kinematics · Real Physics</span>
          </div>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F7]">
            Planetary Gravity &amp; Multi-Bounce Simulator
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8A8A93]">
            Watch how a 100-meter dropped sphere behaves under different planetary gravities.
            On the Moon, low gravity produces majestic slow-motion, high rebounds. On Jupiter, crushing
            gravitational acceleration causes violent, rapid-fire impacts.
          </p>

          {/* Animated Planet Switcher */}
          <div className="mt-5">
            <AnimatedTabs
              items={planetTabs}
              value={selected.id}
              onChange={(planetId) => {
                const next = PLANETS.find((p) => p.id === planetId);
                if (next) setSelected(next);
              }}
              variant="glass"
              size="sm"
              wrap
              ariaLabel="Select planet gravity"
              className="inline-flex border-white/[0.08] bg-[#0A0A0B]"
            />
          </div>

          {/* Live Scientific Telemetry Grid */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/[0.08] pt-5">
            <div>
              <div className="font-mono text-[10px] text-[#8A8A93]">ALTITUDE</div>
              <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                {heightMeters.toFixed(1)}
                <span className="ml-1 text-[10px] font-normal text-[#8A8A93]">m</span>
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#8A8A93]">VELOCITY</div>
              <div className={`mt-1 font-mono text-lg font-semibold tabular-nums ${velocity > 0 ? 'text-emerald-400' : 'text-sky-400'}`}>
                {velocity.toFixed(1)}
                <span className="ml-1 text-[10px] font-normal text-[#8A8A93]">m/s</span>
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#8A8A93]">BOUNCES</div>
              <div className="mt-1 font-mono text-lg font-semibold text-amber-400 tabular-nums">
                {bounceCount}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#8A8A93]">ACCELERATION</div>
              <div className="mt-1 font-mono text-lg font-semibold text-purple-400 tabular-nums">
                {selected.g.toFixed(2)}
                <span className="ml-1 text-[10px] font-normal text-[#8A8A93]">m/s²</span>
              </div>
            </div>
          </div>

          {/* Interactive CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReDrop}
              className="group physica-interactive physica-border-sweep inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-violet-400/40 hover:bg-white/10 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw
                className="h-3.5 w-3.5 text-emerald-400 physica-icon-nudge group-hover:-rotate-45"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Drop Again from 100m</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWithGravity(selected.name, selected.g)}
              className="group physica-interactive physica-border-sweep inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#0A0A0B] shadow-md transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-violet-100 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Simulate 3D Rocket on {selected.name}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-diag"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Live Visual Drop Tower with Continuous Bouncing Ball */}
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <div className="relative flex h-72 w-full max-w-xs flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0B] p-4 shadow-2xl">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#8A8A93]">
              <span>Vacuum Chamber: 100m</span>
              <span className="text-white font-semibold">{selected.name}</span>
            </div>

            {/* Vertical calibrated scale shaft */}
            <div className="relative mx-auto my-2 flex-1 w-24 border-x border-dashed border-white/[0.1]">
              {/* Distance markers */}
              {[25, 50, 75].map((pct) => (
                <div
                  key={pct}
                  style={{ top: `${pct}%` }}
                  className="absolute inset-x-0 border-t border-white/[0.08] flex justify-between px-1"
                >
                  <span className="text-[9px] font-mono text-[#8A8A93]/60">{100 - pct}m</span>
                </div>
              ))}

              {/* Animated bouncing sphere */}
              <div
                style={{
                  transform: `translate3d(-50%, ${visualTopPx}px, 0)`,
                  backgroundColor: selected.color,
                  boxShadow: `0 0 16px ${selected.color}88`,
                }}
                className="absolute top-0 left-1/2 size-7 rounded-full border-2 border-white/60 will-change-transform flex items-center justify-center pointer-events-none"
              >
                <div className="size-1.5 rounded-full bg-white/90"></div>
              </div>

              {/* Ground Impact Flash Wave */}
              <div
                className={`absolute bottom-0 inset-x-0 h-1.5 bg-emerald-400 transition-opacity duration-100 ${
                  impactFlash ? 'opacity-100 shadow-[0_0_12px_#34d399]' : 'opacity-20'
                }`}
              />
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-[11px] font-mono text-[#8A8A93]">
              <span className="truncate">{selected.note}</span>
              <span className="text-white font-semibold tabular-nums ml-2 shrink-0">
                {heightMeters.toFixed(0)}m
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
