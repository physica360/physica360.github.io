import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { SimulationController } from '../engine/SimulationController';
import type {
  CameraPresetId,
  ClippingPlaneState,
  HotspotSpec,
  LayerVisibilityState,
  ProjectedHotspot,
  SimulationSpec,
  TelemetrySnapshot,
} from '../types/simulation';

export interface ViewportHandle {
  reset: () => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  focusHotspot: (hotspot: HotspotSpec | null) => void;
  captureSnapshot: () => string | null;
  exportGLB: () => Promise<Blob | null>;
}

interface ViewportCanvasProps {
  spec: SimulationSpec;
  params: Record<string, number>;
  isPlaying: boolean;
  timeScale: number;
  showVectors: boolean;
  showTrails: boolean;
  showGrid: boolean;
  autoRotate: boolean;
  explodeAmount?: number;
  clipping?: ClippingPlaneState;
  layers?: LayerVisibilityState;
  performanceMode?: boolean;
  onTelemetry?: (snapshot: TelemetrySnapshot) => void;
  onHotspotsProjected?: (hotspots: ProjectedHotspot[]) => void;
  className?: string;
}

export const ViewportCanvas = forwardRef<ViewportHandle, ViewportCanvasProps>(
  function ViewportCanvas(
    {
      spec,
      params,
      isPlaying,
      timeScale,
      showVectors,
      showTrails,
      showGrid,
      autoRotate,
      explodeAmount = 0,
      clipping = { enabled: false, axis: 'x', position: 0 },
      layers = { outer: true, internal: true, field: true, labels: true },
      performanceMode = false,
      onTelemetry,
      onHotspotsProjected,
      className = 'w-full h-full',
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<SimulationController | null>(null);
    const telemetryCallbackRef = useRef(onTelemetry);
    telemetryCallbackRef.current = onTelemetry;
    const hotspotCallbackRef = useRef(onHotspotsProjected);
    hotspotCallbackRef.current = onHotspotsProjected;

    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const [renderError, setRenderError] = useState<string | null>(null);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      try {
        const controller = new SimulationController(container, spec, {
          onTelemetry: (snap) => telemetryCallbackRef.current?.(snap),
          onHotspotsProjected: (hs) => hotspotCallbackRef.current?.(hs),
          onContextLost: () => setWebglUnavailable(true),
        });
        controllerRef.current = controller;
        return () => {
          controller.dispose();
          controllerRef.current = null;
        };
      } catch (err) {
        setRenderError(err instanceof Error ? err.message : 'Failed to initialize 3D scene.');
        setWebglUnavailable(true);
        return undefined;
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const lastSpecIdRef = useRef(spec.id);
    useEffect(() => {
      if (lastSpecIdRef.current !== spec.id && controllerRef.current) {
        lastSpecIdRef.current = spec.id;
        try {
          setRenderError(null);
          controllerRef.current.loadSimulation(spec, params);
        } catch (err) {
          setRenderError(err instanceof Error ? err.message : 'Failed to render 3D model.');
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [spec]);

    useEffect(() => {
      controllerRef.current?.updateParams(params);
    }, [params]);

    useEffect(() => {
      controllerRef.current?.setPlaying(isPlaying);
    }, [isPlaying]);

    useEffect(() => {
      controllerRef.current?.setTimeScale(timeScale);
    }, [timeScale]);

    useEffect(() => {
      controllerRef.current?.setVisualFlags({
        showVectors,
        showTrails,
        showGrid,
        autoRotate,
      });
    }, [showVectors, showTrails, showGrid, autoRotate]);

    useEffect(() => {
      controllerRef.current?.setExplodeAmount(explodeAmount);
    }, [explodeAmount]);

    useEffect(() => {
      controllerRef.current?.setClippingPlane(clipping);
    }, [clipping.enabled, clipping.axis, clipping.position]);

    useEffect(() => {
      controllerRef.current?.setLayerVisibility(layers);
    }, [layers.outer, layers.internal, layers.field, layers.labels]);

    useEffect(() => {
      controllerRef.current?.setPerformanceMode(performanceMode);
    }, [performanceMode]);

    useImperativeHandle(
      ref,
      () => ({
        reset: () => controllerRef.current?.resetSimulation(),
        setCameraPreset: (preset: CameraPresetId) =>
          controllerRef.current?.setCameraPreset(preset, false),
        focusHotspot: (hotspot: HotspotSpec | null) =>
          controllerRef.current?.focusHotspot(hotspot),
        captureSnapshot: () => controllerRef.current?.captureSnapshot() || null,
        exportGLB: async () => (controllerRef.current ? await controllerRef.current.exportGLB() : null),
      }),
      []
    );

    if (renderError) {
      return (
        <div
          className={`${className} flex flex-col items-center justify-center bg-[#111113] border border-red-500/25 p-8 text-center`}
        >
          <p className="text-base font-medium text-red-300">
            Unable to render 3D model
          </p>
          <p className="mt-2 max-w-md text-sm text-[#8A8A93]">
            {renderError}
          </p>
        </div>
      );
    }

    if (webglUnavailable) {
      return (
        <div
          className={`${className} flex flex-col items-center justify-center bg-[#111113] border border-white/10 p-8 text-center`}
        >
          <p className="text-base font-medium text-[#F5F5F7]">
            WebGL2 viewport unavailable
          </p>
          <p className="mt-2 max-w-md text-sm text-[#8A8A93]">
            Hardware or software WebGL2 could not be initialized in this browser.
            Enable graphics acceleration and reload.
          </p>
        </div>
      );
    }

    return (
      <div
        ref={mountRef}
        className={`${className} relative overflow-hidden bg-[#0A0A0B] cursor-grab active:cursor-grabbing`}
        aria-label={`Interactive 3D simulation viewport: ${spec.title}`}
      />
    );
  }
);
