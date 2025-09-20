
"use client";

import React, { useState, useRef, useEffect } from 'react';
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
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { format } from 'date-fns';

interface SignatureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (employeeId: string, signatureData: string, remark?: string, timestamp?: string) => void;
  employeeId: string;
  title?: string;
  description?: string;
}

export function SignatureDialog({
  open,
  onOpenChange,
  onSave,
  employeeId,
  title = "Provide Signature",
  description = "Please sign in the box below."
}: SignatureDialogProps) {
  const signaturePadRef = useRef<SignaturePadHandle>(null);
  const [hasSigned, setHasSigned] = useState(false);
  const [remark, setRemark] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (open) {
      setCurrentTime(new Date());
      // Update time every second for live clock effect
      timer = setInterval(() => setCurrentTime(new Date()), 1000);
    }
    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [open]);

  const handleSave = () => {
    if (signaturePadRef.current) {
      const dataUrl = signaturePadRef.current.toDataURL();
      const timestamp = new Date().toISOString();
      onSave(employeeId, dataUrl, remark, timestamp);
      // Clear fields after saving
      signaturePadRef.current.clear();
      setHasSigned(false);
      setRemark('');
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

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      // Reset state when dialog is closed without saving
      handleClear();
      setRemark('');
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 my-4">
            <div className="p-4 bg-muted rounded-lg border">
                <SignaturePad ref={signaturePadRef} onSignStart={handleSignStart}/>
            </div>
             <p className="text-center text-xs text-muted-foreground">
                {format(currentTime, 'dd MMM, yyyy - hh:mm:ss a')}
            </p>
            <div>
                <Label htmlFor="remark">Remark (Optional)</Label>
                <Textarea 
                    id="remark"
                    placeholder="Add an optional remark..." 
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)} 
                    className="mt-2"
                />
            </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-end sm:space-x-2">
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
