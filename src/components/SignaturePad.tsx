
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
  const lastPos = useRef<{ x: number, y: number } | null>(null);

  useEffect(() => {
    const handleStorageChange = () => {
        const savedStylusMode = localStorage.getItem('stylusMode') === 'true';
        setStylusMode(savedStylusMode);
    };

    if (isOpen) {
        handleStorageChange();
    }
    window.addEventListener('storage', handleStorageChange);
    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };

  }, [isOpen]);

  const getCoords = (e: PointerEvent): { x: number; y: number; pressure: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return { 
        x: e.clientX - rect.left, 
        y: e.clientY - rect.top,
        pressure: e.pointerType === 'pen' ? e.pressure : 0.5
    };
  };

  const startDrawing = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons !== 1) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    
    const { x, y, pressure } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);

    lastPos.current = { x, y };

    setIsDrawing(true);
  };

  const draw = (e: PointerEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const { x, y, pressure } = getCoords(e);
    
    // Vary line width based on pressure if stylus mode is on
    const baseWidth = 2.5;
    ctx.lineWidth = stylusMode ? baseWidth * (pressure * 2) : baseWidth;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = (e: PointerEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    ctx.closePath();
    setIsDrawing(false);
  };
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set drawing style
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointerleave', stopDrawing);
    canvas.addEventListener('pointercancel', stopDrawing);


    return () => {
      canvas.removeEventListener('pointerdown', startDrawing);
      canvas.removeEventListener('pointermove', draw);
      canvas.removeEventListener('pointerup', stopDrawing);
      canvas.removeEventListener('pointerleave', stopDrawing);
      canvas.removeEventListener('pointercancel', stopDrawing);
    };

  }, [isOpen, isDrawing, stylusMode]);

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
