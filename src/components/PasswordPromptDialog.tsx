

"use client";

import { useState, useContext, cloneElement, Children, useEffect } from 'react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

interface PasswordPromptDialogProps {
  onConfirm: () => void;
  title: string;
  description: string;
  children: React.ReactElement;
  action: ProtectedAction | null;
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
  const { adminPassword, passwordSettings, setAdminPassword } = useContext(EmployeeContext);
  const { toast } = useToast();
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [securityAnswers, setSecurityAnswers] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  
  const isActionProtected = action ? passwordSettings.protectedActions.includes(action) : false;
  const isProtected = !!adminPassword && isActionProtected;

  useEffect(() => {
    if (isForgotPasswordOpen) {
      setSecurityAnswers(new Array(passwordSettings.securityQuestions.length).fill(''));
    }
  }, [isForgotPasswordOpen, passwordSettings.securityQuestions.length]);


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
  
  const handleForgotPassword = () => {
    setIsOpen(false);
    setIsForgotPasswordOpen(true);
  };

  const handlePasswordReset = () => {
    const correctAnswers = passwordSettings.securityQuestions.every(
      (q, i) => q.answer.toLowerCase() === securityAnswers[i].toLowerCase()
    );

    if (!correctAnswers) {
        toast({ variant: 'destructive', title: 'Incorrect Answers', description: 'One or more security answers are incorrect.' });
        return;
    }

    if (newPassword !== confirmNewPassword) {
        toast({ variant: 'destructive', title: 'Passwords Do Not Match', description: 'The new password and confirmation do not match.' });
        return;
    }
     if (!newPassword) {
        toast({ variant: 'destructive', title: 'Password Required', description: 'New password cannot be empty.' });
        return;
    }

    setAdminPassword(newPassword);
    toast({ title: 'Password Reset Successful', description: 'Your admin password has been updated.' });
    setIsForgotPasswordOpen(false);
    setNewPassword('');
    setConfirmNewPassword('');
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
      // If not protected, we may still need confirmation for dangerous actions.
      // We will use an AlertDialog for this.
      setIsOpen(true);
    }
  };
  
  // A special case for DropdownMenuItems which use onSelect instead of onClick
  const handleSelect = (e: Event) => {
      if (triggerDisabled) {
          e.preventDefault();
          return;
      }
      e.preventDefault();
      setIsOpen(true);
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
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
              {isProtected && (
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
                <div className="flex justify-between w-full items-center">
                    {isProtected ? (
                        <Button variant="link" size="sm" className="p-0 h-auto" onClick={handleForgotPassword}>
                            Forgot Password?
                        </Button>
                    ) : <div />}
                    <div className="flex gap-2">
                        <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleAction}>
                            Confirm
                        </AlertDialogAction>
                    </div>
                </div>
            </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
      
       <Dialog open={isForgotPasswordOpen} onOpenChange={setIsForgotPasswordOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Forgot Password</DialogTitle>
                    <DialogDescription>Answer your security questions to reset your password.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    {passwordSettings.securityQuestions.map((q, i) => (
                        <div key={i} className="space-y-2">
                            <Label htmlFor={`sq-${i}`}>{q.question}</Label>
                            <Input
                                id={`sq-${i}`}
                                value={securityAnswers[i] || ''}
                                onChange={(e) => {
                                    const newAnswers = [...securityAnswers];
                                    newAnswers[i] = e.target.value;
                                    setSecurityAnswers(newAnswers);
                                }}
                            />
                        </div>
                    ))}
                    <div className="space-y-2">
                        <Label htmlFor="new-password-recovery">New Password</Label>
                        <Input id="new-password-recovery" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="confirm-new-password-recovery">Confirm New Password</Label>
                        <Input id="confirm-new-password-recovery" type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handlePasswordReset}>Reset Password</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

    </>
  );
}

    