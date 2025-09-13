
"use client";

import React, { useRef, useEffect, useState, useCallback } from 'react';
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
  const { toast } = useToast();
  const [isDrawing, setIsDrawing] = useState(false);
  const [remark, setRemark] = useState('');
  const [stylusMode, setStylusMode] = useState(false);
  
  // Safely get stylusMode from localStorage only on the client side
  useEffect(() => {
    if (isOpen) {
      const savedMode = localStorage.getItem('stylusMode') === 'true';
      setStylusMode(savedMode);

      // Clear canvas and remark when dialog opens
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
      setRemark('');
    }
  }, [isOpen]);


  const getCoords = (e: PointerEvent): { x: number; y: number; pressure: number, isPen: boolean } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5, isPen: false };
    const rect = canvas.getBoundingClientRect();
    return { 
        x: e.clientX - rect.left, 
        y: e.clientY - rect.top,
        pressure: e.pointerType === 'pen' ? e.pressure : 0.5,
        isPen: e.pointerType === 'pen',
    };
  };

  const startDrawing = useCallback((e: PointerEvent) => {
    e.preventDefault();
    const { x, y, isPen } = getCoords(e);
    
    // Logic: If stylus mode is ON, only allow PEN. If OFF, allow anything.
    if (stylusMode && !isPen) {
      return;
    }
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(x, y);

  }, [stylusMode]);


  const draw = useCallback((e: PointerEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    
    const { x, y, pressure, isPen } = getCoords(e);

    // Logic: If stylus mode is ON, only allow PEN. If OFF, allow anything.
    if (stylusMode && !isPen) {
        return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    let lineWidth = 2.5;
    if (stylusMode && isPen) {
        lineWidth = Math.max(1, pressure * 5);
    }
    
    ctx.lineWidth = lineWidth;
    ctx.lineTo(x, y);
    ctx.stroke();

  }, [isDrawing, stylusMode]);


  const stopDrawing = useCallback((e: PointerEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    
    ctx.closePath();
    setIsDrawing(false);

  }, [isDrawing]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isOpen) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#000000';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Prevent scrolling on touch devices
    const preventDefault = (e: TouchEvent) => e.preventDefault();
    canvas.addEventListener('touchmove', preventDefault, { passive: false });

    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointerleave', stopDrawing);

    return () => {
      canvas.removeEventListener('touchmove', preventDefault);
      canvas.removeEventListener('pointerdown', startDrawing);
      canvas.removeEventListener('pointermove', draw);
      canvas.removeEventListener('pointerup', stopDrawing);
      canvas.removeEventListener('pointerleave', stopDrawing);
    };
  }, [isOpen, startDrawing, draw, stopDrawing]);


  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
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
