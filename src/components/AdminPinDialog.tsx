
"use client";

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { KeyRound, ShieldAlert } from 'lucide-react';
import { Label } from './ui/label';

interface AdminPinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
}

export function AdminPinDialog({ 
  open, 
  onOpenChange, 
  onConfirm, 
  title = "Admin Authorization Required", 
  description = "This is a protected action. Please enter the Admin PIN to proceed."
}: AdminPinDialogProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (!open) {
      setPin('');
      setError('');
    }
  }, [open]);

  const handleConfirm = () => {
    const storedPin = localStorage.getItem('adminPin');
    if (!storedPin) {
      toast({
        variant: 'destructive',
        title: 'Admin PIN Not Set',
        description: 'Please set an Admin PIN in the settings page first.',
      });
      onOpenChange(false);
      return;
    }

    if (pin === storedPin) {
      onConfirm();
      onOpenChange(false);
    } else {
      setError('Incorrect PIN. Please try again.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-destructive" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-2">
            <Label htmlFor="admin-pin-input">Admin PIN</Label>
            <Input
                id="admin-pin-input"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                maxLength={4}
                placeholder="Enter 4-digit PIN"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleConfirm();
                  }
                }}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            <KeyRound className="mr-2 h-4 w-4"/>
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    