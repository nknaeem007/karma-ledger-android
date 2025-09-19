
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
    onOpenChange(true);
  };
  
  const child = Children.only(children);
  const trigger = cloneElement(child, {
    ...child.props,
    onClick: (e: React.MouseEvent) => {
      handleTriggerClick(e);
      child.props.onClick?.(e);
    },
    disabled: triggerDisabled,
  });

  return (
    <>
      {trigger}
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
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAction(); } }}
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
