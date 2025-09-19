

"use client";

import { useState, useContext, cloneElement, Children } from 'react';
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
import type { ProtectedAction } from '@/lib/types';

interface PasswordPromptDialogProps {
  onConfirm: () => void;
  title: string;
  description: string;
  children: React.ReactElement;
  action: ProtectedAction;
  triggerDisabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PasswordPromptDialog({
  onConfirm,
  title,
  description,
  children,
  action,
  triggerDisabled = false,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: PasswordPromptDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { adminPassword, securitySettings } = useContext(EmployeeContext);
  const { toast } = useToast();

  const isOpen = openProp ?? internalOpen;
  const onOpenChange = onOpenChangeProp ?? setInternalOpen;
  
  const isProtected = adminPassword && (securitySettings[action] ?? false);

  const handleAction = () => {
    if (isProtected && password !== adminPassword) {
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

    if(isProtected) {
      e.preventDefault(); // Prevent default action if password is required
      onOpenChange(true);
    } else {
      onConfirm(); // If not protected, just run the confirm action
    }
  };
  
  // A special case for DropdownMenuItems which use onSelect instead of onClick
  const handleSelect = (e: Event) => {
      if (triggerDisabled) {
          e.preventDefault();
          return;
      }
      if(isProtected) {
         e.preventDefault();
         onOpenChange(true);
      } else {
         onConfirm();
      }
  };

  const child = Children.only(children);
  const triggerProps: any = {
      disabled: triggerDisabled,
  };
  
  // DropdownMenuItem uses onSelect, most others use onClick
  if (child.type.displayName?.includes('DropdownMenuItem')) {
      triggerProps.onSelect = (e: Event) => {
          handleSelect(e);
          child.props.onSelect?.(e);
      }
  } else {
      triggerProps.onClick = (e: React.MouseEvent) => {
          handleTriggerClick(e);
          child.props.onClick?.(e);
      }
  }

  const trigger = cloneElement(child, triggerProps);

  return (
    <>
      {trigger}
      {isProtected && (
        <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                <AlertDialogDescription>{description}</AlertDialogDescription>
                <div className="space-y-2 pt-4 text-left">
                    <Label htmlFor="admin-password-prompt">Admin Password</Label>
                    <Input
                      id="admin-password-prompt"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password to confirm"
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAction(); } }}
                    />
                  </div>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleAction}>
                  Confirm
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
