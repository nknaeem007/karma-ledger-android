
"use client";

import React, { useRef, useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Eraser, Save } from 'lucide-react';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';

interface SignaturePadProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (signatureData: string, remark: string) => void;
  title: string;
  description: string;
}

export function SignaturePad({ isOpen, onClose, onConfirm, title, description }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [remark, setRemark] = useState('');
  const { toast } = useToast();
  const [stylusMode, setStylusMode] = useState(false);

  // Safely read from localStorage only on the client-side after mount
  useEffect(() => {
    const handleStorageChange = () => {
        if (typeof window !== 'undefined') {
            const savedStylusMode = localStorage.getItem('stylusMode') === 'true';
            setStylusMode(savedStylusMode);
        }
    };

    if (isOpen) {
        handleStorageChange(); // Initial check
        window.addEventListener('storage', handleStorageChange);
        
        // When dialog opens, clear the canvas
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx && canvas) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        setRemark('');

    }
    
    return () => {
        if (typeof window !== 'undefined') {
            window.removeEventListener('storage', handleStorageChange);
        }
    };
  }, [isOpen]);

  const getCoords = (e: PointerEvent): { x: number; y: number; pressure: number; tiltX: number; tiltY: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5, tiltX: 0, tiltY: 0 };
    const rect = canvas.getBoundingClientRect();
    return { 
        x: e.clientX - rect.left, 
        y: e.clientY - rect.top,
        pressure: e.pointerType === 'pen' ? e.pressure : 0.5,
        tiltX: e.tiltX,
        tiltY: e.tiltY,
    };
  };

  const startDrawing = (e: PointerEvent) => {
    // Correct logic: If stylus mode is on, only allow 'pen'. Otherwise, allow all.
    if (stylusMode && e.pointerType !== 'pen') {
        return; // Ignore finger/mouse in stylus mode
    }

    // This check is for mouse clicks, ensuring it's the primary button.
    if (e.pointerType === 'mouse' && e.buttons !== 1) {
        return;
    }
    
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);

    setIsDrawing(true);
  };

  const draw = (events: PointerEvent[]) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    for (const e of events) {
       // Correct logic: If stylus mode is on, only draw for 'pen'.
       if (stylusMode && e.pointerType !== 'pen') {
          continue;
       }
      
      const { x, y, pressure, tiltX } = getCoords(e);
      
      const baseWidth = 2.5;
      let dynamicWidth = baseWidth;

      if (stylusMode) {
        dynamicWidth = baseWidth * Math.max(0.2, pressure * 2);
        const tiltFactor = 1 - Math.abs(tiltX) / 90;
        dynamicWidth *= (0.5 + tiltFactor * 0.5);
      }
      
      ctx.lineWidth = dynamicWidth;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const stopDrawing = (e: PointerEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    ctx.closePath();
    setIsDrawing(false);
  };
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isOpen) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set drawing style
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const handlePointerMove = (e: PointerEvent) => {
        // use getCoalescedEvents for higher-precision input
        const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        draw(events);
    }

    const preventDefault = (e: Event) => e.preventDefault();

    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointerleave', stopDrawing);
    canvas.addEventListener('pointercancel', stopDrawing);
    // Prevents page scrolling on touch devices
    canvas.addEventListener('touchmove', preventDefault, { passive: false });


    return () => {
      canvas.removeEventListener('pointerdown', startDrawing);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', stopDrawing);
      canvas.removeEventListener('pointerleave', stopDrawing);
      canvas.removeEventListener('pointercancel', stopDrawing);
      canvas.removeEventListener('touchmove', preventDefault);
    };

  }, [isOpen, isDrawing, stylusMode]); // stylusMode is a dependency now

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };
  
  const handleConfirm = () => {
    const signatureCanvas = canvasRef.current;
    if (!signatureCanvas) return;

    const isCanvasBlank = !signatureCanvas.getContext('2d')
        ?.getImageData(0, 0, signatureCanvas.width, signatureCanvas.height).data
        .some(channel => channel !== 0);

    if (isCanvasBlank) {
        toast({
            variant: 'destructive',
            title: 'Signature Required',
            description: 'Please provide a signature.',
        });
        return;
    }

    const signatureData = signatureCanvas.toDataURL('image/png');
    onConfirm(signatureData, remark);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-4 justify-center items-center py-4">
            <canvas
                ref={canvasRef}
                width="400"
                height="200"
                className="border-2 border-dashed rounded-lg cursor-crosshair bg-gray-50 touch-none w-full max-w-sm"
            ></canvas>
            <Button variant="outline" size="sm" onClick={clearSignature}>
                <Eraser className="mr-2 h-4 w-4"/>
                Clear Signature
            </Button>

            <div className="w-full max-w-sm space-y-2">
                <Label htmlFor="remark">Remark (Optional)</Label>
                <Textarea 
                    id="remark"
                    placeholder="Add a note for this transaction..."
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                />
            </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            <Save className="mr-2 h-4 w-4"/>
            Confirm Signature
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
