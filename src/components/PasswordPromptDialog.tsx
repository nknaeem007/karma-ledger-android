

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
import { VirtualKeyboard } from './ui/virtual-keyboard';

interface PasswordPromptDialogProps {
  onConfirm: () => void;
  title: string;
  description: string;
  children: React.ReactElement;
  action: ProtectedAction | null;
}

export function PasswordPromptDialog({
  onConfirm,
  title,
  description,
  children,
  action,
}: PasswordPromptDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { adminPassword, passwordSettings, setAdminPassword } = useContext(EmployeeContext);
  const { toast } = useToast();
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  
  const isActionProtected = action ? passwordSettings.protectedActions.includes(action) : false;
  const isProtected = !!adminPassword && isActionProtected;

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

   const handlePasswordReset = (newPasswordValue: string | null) => {
    if (newPasswordValue) {
        setAdminPassword(newPasswordValue);
        toast({ title: 'Password Reset Successful', description: 'Your admin password has been updated.' });
    }
    setIsForgotPasswordOpen(false);
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const trigger = children as React.ReactElement;
    if (trigger.props.disabled) return;
    setIsOpen(true);
  };
  
  const onKeyboardInput = (char: string) => {
    setPassword(prev => prev + char);
  };

  const onKeyboardDelete = () => {
    setPassword(prev => prev.slice(0, -1));
  };
  
  // Clone the trigger and attach our onClick handler.
  const trigger = cloneElement(children, {
      ...children.props,
      onClick: handleTriggerClick,
  });

  return (
    <>
      {trigger}
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
              {isProtected && (
                <div className="space-y-4 pt-4 text-left">
                    <div className="space-y-2">
                        <Label htmlFor="admin-password-prompt">Admin Password</Label>
                        <Input
                          id="admin-password-prompt"
                          type="password"
                          value={password}
                          readOnly
                          placeholder="Enter admin password to confirm"
                          className="text-center text-lg tracking-widest"
                        />
                    </div>
                    <VirtualKeyboard onInput={onKeyboardInput} onDelete={onKeyboardDelete} />
                </div>
              )}
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <div>
                    {isProtected && passwordSettings.securityQuestions.some(q => q.question && q.answer) && (
                        <Button variant="link" size="sm" className="p-0 h-auto" onClick={handleForgotPassword}>
                            Forgot Password?
                        </Button>
                    )}
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleAction}>
                        Confirm
                    </AlertDialogAction>
                </div>
            </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
      
       <ForgotPasswordDialog 
            open={isForgotPasswordOpen}
            onOpenChange={setIsForgotPasswordOpen}
            onReset={handlePasswordReset}
        />

    </>
  );
}


interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset: (newPassword: string | null) => void;
}

function ForgotPasswordDialog({ open, onOpenChange, onReset }: ForgotPasswordDialogProps) {
    const { passwordSettings } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [securityAnswers, setSecurityAnswers] = useState<string[]>([]);
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');

    useEffect(() => {
        if (open) {
            setSecurityAnswers(new Array(passwordSettings.securityQuestions.length).fill(''));
            setNewPassword('');
            setConfirmNewPassword('');
        }
    }, [open, passwordSettings.securityQuestions.length]);

    const handleReset = () => {
        const correctAnswers = passwordSettings.securityQuestions.every(
            (q, i) => q.answer.toLowerCase() === (securityAnswers[i] || '').toLowerCase()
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
        onReset(newPassword);
    };

    return (
         <Dialog open={open} onOpenChange={onOpenChange}>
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
                    <Button onClick={handleReset}>Reset Password</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

    
