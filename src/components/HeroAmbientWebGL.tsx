import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';

interface HeroAmbientWebGLProps {
  pointerRef: React.RefObject<{ x: number; y: number }>;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Restrained fluid-thermal light diffusion shader tuned for crisp light-canvas contrast
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec2 u_pointer;
  uniform vec2 u_resolution;

  float waveField(vec2 p, float t) {
    float w1 = sin(p.x * 2.4 + t * 0.35 + cos(p.y * 2.1 - t * 0.22));
    float w2 = cos(p.y * 3.1 - t * 0.28 + sin(p.x * 1.9 + t * 0.18));
    float w3 = sin((p.x + p.y) * 2.2 + t * 0.2);
    return (w1 + w2 + w3) / 3.0;
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 uv = (v_uv - 0.5) * aspect;
    vec2 pOffset = u_pointer * vec2(0.08, -0.06);

    float f1 = waveField(uv + pOffset, u_time);
    float f2 = waveField(uv * 1.45 - pOffset * 0.7, u_time * 0.8 + 1.4);
    float combined = smoothstep(-0.6, 0.85, (f1 * 0.6 + f2 * 0.4));

    // Keep upper-left reading zone near pure alabaster white for WCAG AAA text contrast
    float readingMask = smoothstep(0.15, 0.88, v_uv.x * 0.55 + (1.0 - v_uv.y) * 0.65);

    vec3 baseWhite = vec3(0.985, 0.992, 1.0);
    vec3 softCobalt = vec3(0.875, 0.922, 0.996);
    vec3 subtleCyan = vec3(0.84, 0.945, 0.996);

    vec3 flowColor = mix(softCobalt, subtleCyan, smoothstep(-0.4, 0.6, f2));
    vec3 finalColor = mix(baseWhite, flowColor, combined * readingMask * 0.88);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function HeroAmbientWebGL({ pointerRef }: HeroAmbientWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isPageVisible } = useMotionCapabilities();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion || webglFailed) {
      return;
    }

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const compileShader = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglFailed(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglFailed(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLoc = gl.getAttribLocation(program, 'a_position');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const pointerLoc = gl.getUniformLocation(program, 'u_pointer');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');

    let isVisibleInViewport = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisibleInViewport = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.01 }
          )
        : null;
    observer?.observe(canvas);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      if (isVisibleInViewport && isPageVisible) {
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(positionLoc);
        gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform1f(timeLoc, (now - startTime) * 0.001);
        gl.uniform2f(pointerLoc, pointerRef.current.x, pointerRef.current.y);
        gl.uniform2f(resLoc, canvas.width, canvas.height);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [prefersReducedMotion, webglFailed, isPageVisible, pointerRef]);

  if (prefersReducedMotion || webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white via-[#F4F8FF] to-[#EAF2FF]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
