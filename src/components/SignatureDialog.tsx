
"use client";

import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { SignaturePad } from './SignaturePad';
import { RotateCcw, Save } from 'lucide-react';
import type { SignaturePadHandle } from './SignaturePad';

interface SignatureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (signatureData: string) => void;
  title?: string;
  description?: string;
}

export function SignatureDialog({
  open,
  onOpenChange,
  onSave,
  title = "Provide Signature",
  description = "Please sign in the box below."
}: SignatureDialogProps) {
  const signaturePadRef = useRef<SignaturePadHandle>(null);
  const [hasSigned, setHasSigned] = useState(false);

  const handleSave = () => {
    if (signaturePadRef.current) {
      const dataUrl = signaturePadRef.current.toDataURL();
      onSave(dataUrl);
    }
  };

  const handleClear = () => {
    if (signaturePadRef.current) {
      signaturePadRef.current.clear();
      setHasSigned(false);
    }
  };
  
  const handleSignStart = () => {
      setHasSigned(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        
        <div className="p-4 bg-muted rounded-lg border my-4">
            <SignaturePad ref={signaturePadRef} onSignStart={handleSignStart}/>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2">
           <Button variant="outline" onClick={handleClear}>
               <RotateCcw className="mr-2 h-4 w-4"/>
               Clear
           </Button>
          <Button onClick={handleSave} disabled={!hasSigned}>
            <Save className="mr-2 h-4 w-4"/>
            Save Signature
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
