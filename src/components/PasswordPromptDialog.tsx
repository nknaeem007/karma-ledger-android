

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
}

export function PasswordPromptDialog({
  onConfirm,
  title,
  description,
  children,
  action,
  triggerDisabled = false,
}: PasswordPromptDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { adminPassword } = useContext(EmployeeContext);
  const { toast } = useToast();
  
  const isProtected = !!adminPassword;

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
    setIsOpen(false);
    setPassword('');
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    if (triggerDisabled) {
      e.preventDefault();
      return;
    }

    if(isProtected) {
      e.preventDefault(); // Prevent default action if password is required
      setIsOpen(true);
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
         setIsOpen(true);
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
      triggerProps.onSelect = handleSelect;
  } else {
      triggerProps.onClick = handleTriggerClick;
  }

  const trigger = cloneElement(child, triggerProps);

  return (
    <>
      {trigger}
      {isProtected && (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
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
