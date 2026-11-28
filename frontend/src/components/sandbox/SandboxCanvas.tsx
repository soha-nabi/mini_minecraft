import { useEffect, useRef } from 'react';
import { GameEngine3D } from '../../systems/GameEngine3D';

export function SandboxCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new GameEngine3D(el);
    let animId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      const delta = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      engine.update(delta);
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      engine.renderer.dispose();
      while (el.firstChild) {
        el.removeChild(el.firstChild);
      }
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-crosshair" />;
}
