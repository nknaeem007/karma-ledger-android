
"use client";

import React, { useState } from 'react';
import { SignaturePad } from '@/components/SignaturePad';
import type { StoredSlip, SlipStatus } from '@/app/gallery/page';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import html2canvas from 'html2canvas';

interface SignatureDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (slipId: string, newStatus: SlipStatus, signedSlipImage: string, signatureImage: string, remark: string) => void;
  slip: StoredSlip;
  newStatus: SlipStatus;
}

export function SignatureDialog({ isOpen, onClose, onConfirm, slip, newStatus }: SignatureDialogProps) {
  const slipRef = React.useRef<HTMLDivElement>(null);
  
  const handleConfirmSignature = async (signatureData: string, remark: string) => {
    if (!slipRef.current) return;

     try {
        const slipCanvas = await html2canvas(slipRef.current, {
            scale: 2,
            useCORS: true,
            backgroundColor: null,
        });

        // Create a new canvas to merge slip and signature
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = slipCanvas.width;
        finalCanvas.height = slipCanvas.height;
        const ctx = finalCanvas.getContext('2d');

        if (!ctx) return;

        // Draw original slip
        ctx.drawImage(slipCanvas, 0, 0);

        // Draw signature on top
        const signatureImage = new Image();
        signatureImage.onload = () => {
            // Position signature at the bottom right corner
            const margin = 20;
            const sigWidth = signatureImage.width / 2; // Adjust size if needed
            const sigHeight = signatureImage.height / 2;
            const x = finalCanvas.width - sigWidth - margin;
            const y = finalCanvas.height - sigHeight - margin;

            ctx.drawImage(signatureImage, x, y, sigWidth, sigHeight);
            
            const finalImageData = finalCanvas.toDataURL('image/jpeg', 0.9);
            
            onConfirm(slip.id, newStatus, finalImageData, signatureData, remark);
            onClose();
        };
        signatureImage.src = signatureData;
        
    } catch (error) {
        console.error("Error creating signed slip:", error);
    }
  };

  return (
    <>
      <SignaturePad
        isOpen={isOpen}
        onClose={onClose}
        onConfirm={handleConfirmSignature}
        title={`Signature for ${slip.data.employee.name}`}
        description={`Please ask the employee to sign to confirm receipt of payment for this slip.`}
      />
      
      {/* Hidden element for rendering the slip template to canvas */}
       <div className="absolute left-[-9999px] top-[-9999px] w-[800px]">
          <div ref={slipRef} className="w-full">
            <img src={slip.imageData} alt="slip" className="w-full h-auto" />
          </div>
       </div>
    </>
  );
}
