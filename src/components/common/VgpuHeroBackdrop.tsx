import React, { useEffect, useRef } from 'react';
import { clock, effect, frameLoop, init, surface } from 'vgpu';
import heroFlowShader from '../../shaders/heroFlow.wgsl';

interface VgpuHeroBackdropProps {
  disabled?: boolean;
}

export const VgpuHeroBackdrop: React.FC<VgpuHeroBackdropProps> = ({
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (disabled) return;
    if (typeof navigator === 'undefined' || !('gpu' in navigator)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let stopLoop: (() => void) | null = null;
    let disposeGpu: (() => void) | null = null;

    (async () => {
      try {
        const gpu = await init();
        if (cancelled) {
          gpu.dispose();
          return;
        }
        disposeGpu = () => gpu.dispose();

        const canvasSurface = surface(gpu, canvas, { dpr: [1, 2] });
        const ambientEffect = effect(gpu, heroFlowShader);
        const timer = clock(gpu);

        const handle = frameLoop(gpu, (f) => {
          ambientEffect.set({ u: { time: timer.time } });
          f.pass(canvasSurface, ambientEffect);
        });
        stopLoop = () => handle.stop();
      } catch {
        // Gracefully fall back to static CSS scrim when WebGPU adapter is unavailable
      }
    })();

    return () => {
      cancelled = true;
      stopLoop?.();
      disposeGpu?.();
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
    />
  );
};

export default VgpuHeroBackdrop;
