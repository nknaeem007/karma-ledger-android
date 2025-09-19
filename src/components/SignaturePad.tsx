
"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from 'react';

const baseStyle: React.CSSProperties = {
  width: '100%',
  height: '200px',
  touchAction: 'none',
  cursor: 'crosshair',
};

export interface SignaturePadProps {
  style?: React.CSSProperties;
  onSignStart?: () => void;
}

export interface SignaturePadHandle {
  clear: () => void;
  toDataURL: (type?: string, quality?: number) => string;
}

const SignaturePadComponent = forwardRef<SignaturePadHandle, SignaturePadProps>(
  ({ style = {}, onSignStart }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);
    const [stylusMode, setStylusMode] = useState(false);
    const activePointerId = useRef<number | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const handleStorageChange = () => {
          const savedStylusMode = localStorage.getItem('stylusMode') === 'true';
          setStylusMode(savedStylusMode);
      };

      handleStorageChange(); // Initial load

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      ctx.scale(ratio, ratio);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      setContext(ctx);

      window.addEventListener('storage', handleStorageChange);

      return () => {
          window.removeEventListener('storage', handleStorageChange);
      }
    }, []);

    const getCoords = (e: PointerEvent): [number, number] => {
      if (!canvasRef.current) return [0, 0];
      const rect = canvasRef.current.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const startDrawing = (e: PointerEvent) => {
      if (e.button !== 0 || !context) return; // Only main button
      
      // If stylus mode is on, only accept pen input. This is our palm rejection.
      if (stylusMode && e.pointerType !== 'pen') {
          return;
      }
      // If not in stylus mode, or if it's a pen, start drawing.
      // We only track one pointer at a time to avoid multi-touch issues.
      if (activePointerId.current === null) {
        activePointerId.current = e.pointerId;
        setIsDrawing(true);
        onSignStart?.();
        const [x, y] = getCoords(e);
        context.beginPath();
        context.moveTo(x, y);
      }
    };

    const draw = (e: PointerEvent) => {
      if (!isDrawing || !context || e.pointerId !== activePointerId.current) return;
      
      // Additional check for palm rejection during movement.
      if (stylusMode && e.pointerType !== 'pen') {
          return;
      }
      
      const [x, y] = getCoords(e);
      context.lineTo(x, y);
      context.stroke();
    };

    const stopDrawing = (e: PointerEvent) => {
      if (e.pointerId === activePointerId.current && context) {
        context.closePath();
        setIsDrawing(false);
        activePointerId.current = null;
      }
    };

    useImperativeHandle(ref, () => ({
      clear() {
        if (context && canvasRef.current) {
          context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
      },
      toDataURL(type = 'image/png', quality = 0.95) {
        if (canvasRef.current) {
          return canvasRef.current.toDataURL(type, quality);
        }
        return '';
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        style={{ ...baseStyle, ...style }}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerLeave={stopDrawing}
      />
    );
  }
);

SignaturePadComponent.displayName = 'SignaturePad';
export const SignaturePad = SignaturePadComponent;
