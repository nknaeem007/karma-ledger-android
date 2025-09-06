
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
import type { StoredSlip, SlipStatus } from '@/app/gallery/page';
import Image from 'next/image';
import { Eraser, Save } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

interface SignatureDialogProps {
  isOpen: boolean;
  onClose: () => void;
  slip: StoredSlip;
  newStatus: SlipStatus;
  onConfirm: (slipId: string, newStatus: SlipStatus, signedImageData: string, signatureOnlyData: string) => void;
}

export function SignatureDialog({ isOpen, onClose, slip, newStatus, onConfirm }: SignatureDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const { toast } = useToast();

  const getCoords = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (e.nativeEvent instanceof MouseEvent) {
      return { x: e.nativeEvent.clientX - rect.left, y: e.nativeEvent.clientY - rect.top };
    }
    if (e.nativeEvent instanceof TouchEvent) {
      return { x: e.nativeEvent.touches[0].clientX - rect.left, y: e.nativeEvent.touches[0].clientY - rect.top };
    }
    return { x: 0, y: 0 };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = (e: React.MouseEvent | React.TouchEvent) => {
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

    const preventScroll = (e: TouchEvent) => {
      e.preventDefault();
    };

    canvas.addEventListener('touchstart', preventScroll, { passive: false });
    canvas.addEventListener('touchmove', preventScroll, { passive: false });
    canvas.addEventListener('touchend', preventScroll, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', preventScroll);
      canvas.removeEventListener('touchmove', preventScroll);
      canvas.removeEventListener('touchend', preventScroll);
    };

  }, [isOpen]);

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
            description: 'Please provide a signature before confirming payment.',
        });
        return;
    }

    // Create signature-only image
    const signatureOnlyData = signatureCanvas.toDataURL('image/png');

    const slipImage = new window.Image();
    slipImage.src = slip.imageData;
    slipImage.onload = () => {
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = slipImage.width;
        finalCanvas.height = slipImage.height;
        const ctx = finalCanvas.getContext('2d');
        if (!ctx) return;

        // Draw original slip image
        ctx.drawImage(slipImage, 0, 0);

        // Draw "Received By" text
        ctx.font = 'bold 32px sans-serif';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        const textX = finalCanvas.width - 350;
        const textY = finalCanvas.height - 150;
        ctx.fillText('Received By:', textX, textY);

        // Draw signature image onto the final canvas
        // This positions the signature below the "Received By" text
        ctx.drawImage(signatureCanvas, textX, textY + 10, 300, 150);

        const signedImageData = finalCanvas.toDataURL('image/jpeg', 0.9);
        onConfirm(slip.id, newStatus, signedImageData, signatureOnlyData);
    };
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md md:max-w-xl">
        <DialogHeader>
          <DialogTitle>Signature Required</DialogTitle>
          <DialogDescription>
            Have the employee sign to confirm receipt of payment marked as "{newStatus}".
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 my-4 grid-cols-1 md:grid-cols-[1fr_2fr]">
            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-center">Payment Slip Preview</p>
                <ScrollArea className="rounded-lg border max-h-[25vh] md:max-h-[40vh]">
                    <Image
                        src={slip.imageData}
                        alt={`Payment slip for ${slip.data.employee.name}`}
                        width={63}
                        height={89}
                        className="w-full h-auto object-contain p-2"
                    />
                </ScrollArea>
            </div>

            <div className="flex flex-col gap-2 justify-center items-center">
                 <p className="font-medium text-center">Employee Signature:</p>
                <canvas
                    ref={canvasRef}
                    width="400"
                    height="200"
                    className="border-2 border-dashed rounded-lg cursor-crosshair bg-gray-50 touch-none w-full max-w-sm"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                ></canvas>
                <Button variant="outline" size="sm" onClick={clearSignature}>
                    <Eraser className="mr-2 h-4 w-4"/>
                    Clear Signature
                </Button>
            </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            <Save className="mr-2 h-4 w-4"/>
            Save Signature & Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    