import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { createSpringState2D, stepSpring2D } from '../motion/physics.ts';

export type TwinLayerFocus = 'all' | 'thermal' | 'power' | 'ai';

interface InfrastructureTwinCanvasProps {
  activeLayer: TwinLayerFocus;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function projectPoint(
  p: Vec3,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
  scale: number
): { x: number; y: number; depth: number } {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const rx = p.x * cosY - p.z * sinY;
  const rz1 = p.x * sinY + p.z * cosY;

  const ry = p.y * cosP - rz1 * sinP;
  const rz = p.y * sinP + rz1 * cosP;

  const cameraDist = 7.4;
  const perspective = cameraDist / (cameraDist + rz);

  return {
    x: width * 0.5 + rx * scale * perspective,
    y: height * 0.54 - ry * scale * perspective,
    depth: rz,
  };
}

export function InfrastructureTwinCanvas({ activeLayer }: InfrastructureTwinCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { hasFinePointer, isPageVisible } = useMotionCapabilities();
  const activeLayerRef = useRef<TwinLayerFocus>(activeLayer);
  activeLayerRef.current = activeLayer;
  const [canvasSupported, setCanvasSupported] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCanvasSupported(false);
      return;
    }

    const hoverSpring = createSpringState2D(0, 0);
    const dragSpring = createSpringState2D(0, 0);
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let baseDragYaw = 0;
    let baseDragPitch = 0;

    let width = Math.max(1, canvas.clientWidth);
    let height = Math.max(1, canvas.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let isInViewport = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isInViewport = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    observer?.observe(canvas);

    const handlePointerDown = (event: PointerEvent) => {
      if (prefersReducedMotion) return;
      isDragging = true;
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      baseDragYaw = dragSpring.targetX;
      baseDragPitch = dragSpring.targetY;
      canvas.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (prefersReducedMotion) return;
      if (isDragging) {
        const dx = (event.clientX - dragStartX) / Math.max(180, width * 0.45);
        const dy = (event.clientY - dragStartY) / Math.max(180, height * 0.65);
        dragSpring.targetX = Math.max(-1.15, Math.min(1.15, baseDragYaw + dx * 1.4));
        dragSpring.targetY = Math.max(-0.28, Math.min(0.42, baseDragPitch + dy * 0.65));
        return;
      }

      if (!hasFinePointer || event.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      hoverSpring.targetX = Math.max(-0.2, Math.min(0.2, nx * 0.18));
      hoverSpring.targetY = Math.max(-0.12, Math.min(0.12, ny * 0.1));
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.releasePointerCapture?.(event.pointerId);
    };

    const handlePointerLeave = () => {
      hoverSpring.targetX = 0;
      hoverSpring.targetY = 0;
    };

    const handleDoubleClick = () => {
      dragSpring.targetX = 0;
      dragSpring.targetY = 0;
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    canvas.addEventListener('dblclick', handleDoubleClick);

    const rackOffsets = [-1.6, -0.8, 0.0, 0.8, 1.6];
    const aisleZ = [-0.72, 0.72];

    const drawBox = (
      cx: number,
      cy: number,
      cz: number,
      w: number,
      h: number,
      d: number,
      yaw: number,
      pitch: number,
      scale: number,
      strokeColor: string,
      fillColor: string
    ) => {
      const hw = w / 2;
      const hh = h / 2;
      const hd = d / 2;

      const corners: Vec3[] = [
        { x: cx - hw, y: cy - hh, z: cz - hd },
        { x: cx + hw, y: cy - hh, z: cz - hd },
        { x: cx + hw, y: cy + hh, z: cz - hd },
        { x: cx - hw, y: cy + hh, z: cz - hd },
        { x: cx - hw, y: cy - hh, z: cz + hd },
        { x: cx + hw, y: cy - hh, z: cz + hd },
        { x: cx + hw, y: cy + hh, z: cz + hd },
        { x: cx - hw, y: cy + hh, z: cz + hd },
      ];

      const p = corners.map((c) => projectPoint(c, yaw, pitch, width, height, scale));

      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(p[4].x, p[4].y);
      ctx.lineTo(p[5].x, p[5].y);
      ctx.lineTo(p[6].x, p[6].y);
      ctx.lineTo(p[7].x, p[7].y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.lineTo(p[7].x, p[7].y);
      ctx.lineTo(p[6].x, p[6].y);
      ctx.closePath();
      ctx.fill();

      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(p[a].x, p[a].y);
        ctx.lineTo(p[b].x, p[b].y);
      }
      ctx.stroke();
    };

    const drawGlowDot = (x: number, y: number, radius: number, coreColor: string, glowColor: string) => {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.2);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    let rafId = 0;
    let lastTime = performance.now();

    const drawScene = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (prefersReducedMotion || (isInViewport && isPageVisible)) {
        stepSpring2D(
          hoverSpring,
          { stiffness: 120, damping: 22, mass: 1, maxDisplacement: 0.25, maxVelocity: 4 },
          dt
        );
        stepSpring2D(
          dragSpring,
          { stiffness: 150, damping: 24, mass: 1, maxDisplacement: 1.5, maxVelocity: 6 },
          dt
        );

        const timeSec = prefersReducedMotion ? 0 : now * 0.001;
        const autoSway = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.25) * 0.055;
        const baseYaw = -0.52 + autoSway + hoverSpring.x + dragSpring.x;
        const basePitch = 0.34 + hoverSpring.y + dragSpring.y;
        const scale = Math.min(width * 0.19, height * 0.44);
        const focus = activeLayerRef.current;

        ctx.clearRect(0, 0, width, height);

        // Floor architectural grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = -2.4; gx <= 2.41; gx += 0.8) {
          const p1 = projectPoint({ x: gx, y: -0.58, z: -1.6 }, baseYaw, basePitch, width, height, scale);
          const p2 = projectPoint({ x: gx, y: -0.58, z: 1.6 }, baseYaw, basePitch, width, height, scale);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        for (let gz = -1.6; gz <= 1.61; gz += 0.8) {
          const p1 = projectPoint({ x: -2.4, y: -0.58, z: gz }, baseYaw, basePitch, width, height, scale);
          const p2 = projectPoint({ x: 2.4, y: -0.58, z: gz }, baseYaw, basePitch, width, height, scale);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }

        // Server Rack Geometry (2 aisles x 5 racks)
        const rackAlpha = focus === 'all' ? 0.44 : 0.22;
        for (const z of aisleZ) {
          for (const x of rackOffsets) {
            drawBox(
              x,
              0,
              z,
              0.44,
              1.08,
              0.52,
              baseYaw,
              basePitch,
              scale,
              `rgba(148, 163, 184, ${rackAlpha})`,
              'rgba(15, 34, 68, 0.42)'
            );
          }
        }

        // Cooling-Channel Closed-Loop Paths (Thermal Management)
        const thermalHighlighted = focus === 'all' || focus === 'thermal';
        ctx.lineWidth = thermalHighlighted ? 2 : 1;
        ctx.strokeStyle = thermalHighlighted
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(56, 189, 248, 0.2)';

        for (const z of [-0.28, 0.28]) {
          ctx.beginPath();
          for (let i = 0; i <= 32; i++) {
            const t = i / 32;
            const px = -2.2 + t * 4.4;
            const py = -0.42 + Math.sin(t * Math.PI * 3 - timeSec * 1.4) * 0.03;
            const pt = projectPoint({ x: px, y: py, z }, baseYaw, basePitch, width, height, scale);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          if (thermalHighlighted && !prefersReducedMotion) {
            for (const offset of [0, 0.5]) {
              const pulseT = ((timeSec * 0.28 + (z > 0 ? 0.25 : 0) + offset) % 1 + 1) % 1;
              const px = -2.2 + pulseT * 4.4;
              const py = -0.42 + Math.sin(pulseT * Math.PI * 3 - timeSec * 1.4) * 0.03;
              const pt = projectPoint({ x: px, y: py, z }, baseYaw, basePitch, width, height, scale);
              drawGlowDot(pt.x, pt.y, 3.1, '#7DD3FC', 'rgba(56, 189, 248, 0.45)');
            }
          }
        }

        // Overhead Behind-the-Meter Power Busbars
        const powerHighlighted = focus === 'all' || focus === 'power';
        ctx.lineWidth = powerHighlighted ? 2 : 1;
        ctx.strokeStyle = powerHighlighted
          ? 'rgba(59, 130, 246, 0.9)'
          : 'rgba(59, 130, 246, 0.22)';

        for (const z of aisleZ) {
          const start = projectPoint({ x: -2.1, y: 0.72, z }, baseYaw, basePitch, width, height, scale);
          const end = projectPoint({ x: 2.1, y: 0.72, z }, baseYaw, basePitch, width, height, scale);
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();

          if (powerHighlighted && !prefersReducedMotion) {
            const pulseT = ((timeSec * 0.36 + (z > 0 ? 0.35 : 0)) % 1 + 1) % 1;
            const px = -2.1 + pulseT * 4.2;
            const pt = projectPoint({ x: px, y: 0.72, z }, baseYaw, basePitch, width, height, scale);
            drawGlowDot(pt.x, pt.y, 2.9, '#93C5FD', 'rgba(59, 130, 246, 0.5)');
          }
        }

        // Predictive Facility AI Intelligence Mesh
        const aiHighlighted = focus === 'all' || focus === 'ai';
        const aiNodes: Vec3[] = [
          { x: -1.45, y: 1.05, z: 0 },
          { x: -0.45, y: 1.18, z: -0.38 },
          { x: 0.5, y: 1.12, z: 0.38 },
          { x: 1.48, y: 1.02, z: 0 },
        ];
        const projectedNodes = aiNodes.map((n) =>
          projectPoint(n, baseYaw, basePitch, width, height, scale)
        );

        ctx.strokeStyle = aiHighlighted
          ? 'rgba(125, 211, 252, 0.62)'
          : 'rgba(125, 211, 252, 0.16)';
        ctx.lineWidth = 1.25;
        for (let i = 0; i < projectedNodes.length - 1; i++) {
          ctx.beginPath();
          ctx.moveTo(projectedNodes[i].x, projectedNodes[i].y);
          ctx.lineTo(projectedNodes[i + 1].x, projectedNodes[i + 1].y);
          ctx.stroke();
        }
        // Cross-mesh link
        ctx.beginPath();
        ctx.moveTo(projectedNodes[0].x, projectedNodes[0].y);
        ctx.lineTo(projectedNodes[2].x, projectedNodes[2].y);
        ctx.moveTo(projectedNodes[1].x, projectedNodes[1].y);
        ctx.lineTo(projectedNodes[3].x, projectedNodes[3].y);
        ctx.stroke();

        for (let i = 0; i < projectedNodes.length; i++) {
          const node = projectedNodes[i];
          if (aiHighlighted) {
            drawGlowDot(node.x, node.y, 3.3, '#38BDF8', 'rgba(56, 189, 248, 0.38)');
          } else {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
            ctx.beginPath();
            ctx.arc(node.x, node.y, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawScene);
      }
    };

    drawScene(performance.now());

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('dblclick', handleDoubleClick);
      observer?.disconnect();
    };
  }, [prefersReducedMotion, hasFinePointer, isPageVisible]);

  if (!canvasSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#061021] p-6 text-center text-sm text-slate-300">
        Illustrative Infrastructure Architecture: Thermal Loop · Behind-the-Meter Power · Facility AI
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      title="Drag to orbit camera · Double-click to reset view"
      aria-label="Interactive illustrative 3D spatial schematic of server racks, cooling channels, power busbars, and facility intelligence nodes"
      className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
    />
  );
}
