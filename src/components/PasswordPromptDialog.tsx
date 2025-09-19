
"use client";

import { useState, useContext, cloneElement } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmployeeContext } from '@/context/EmployeeContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from './ui/button';

interface PasswordPromptDialogProps {
  onConfirm: () => void;
  title: string;
  description: string;
  children: React.ReactElement;
  triggerDisabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PasswordPromptDialog({
  onConfirm,
  title,
  description,
  children,
  triggerDisabled = false,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: PasswordPromptDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { adminPassword } = useContext(EmployeeContext);
  const { toast } = useToast();

  const isOpen = openProp ?? internalOpen;
  const onOpenChange = onOpenChangeProp ?? setInternalOpen;

  const handleAction = () => {
    if (adminPassword && password !== adminPassword) {
      toast({
        variant: 'destructive',
        title: 'Incorrect Password',
        description: 'The password you entered is incorrect.',
      });
      return;
    }
    onConfirm();
    onOpenChange(false);
    setPassword('');
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    if (triggerDisabled) {
      e.preventDefault();
      return;
    }
    if (!adminPassword) {
      // If no password is set, we still show the confirmation but without a password field.
      onOpenChange(true);
    } else {
      onOpenChange(true);
    }
  };

  const trigger = cloneElement(children, {
    onClick: handleTriggerClick,
    disabled: triggerDisabled,
  });


  return (
    <>
    {/* This is a workaround for DropdownMenuItem not working directly as a trigger */}
    <div onClick={(e) => e.stopPropagation()}>
      {trigger}
    </div>
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
           {adminPassword && (
            <div className="space-y-2 pt-4 text-left">
                <Label htmlFor="admin-password-prompt">Admin Password</Label>
                <Input
                    id="admin-password-prompt"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password to confirm"
                    onKeyDown={(e) => e.key === 'Enter' && handleAction()}
                />
            </div>
           )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleAction}>
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
