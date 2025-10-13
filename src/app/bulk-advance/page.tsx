
"use client";

import { useState, useContext, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, IndianRupee, Check, User, Users, Search, Save, Signature } from 'lucide-react';
import { CreateTransactionPayload } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { SignatureDialog } from '@/components/SignatureDialog';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { ScrollArea } from '@/components/ui/scroll-area';

type AdvanceEntry = {
    employeeId: string;
    amount: number;
    isSubmitting?: boolean;
    isSubmitted?: boolean;
    signatureData?: string;
    remark?: string;
}

const BulkAdvancePageComponent = () => {
    const { toast } = useToast();
    const { employees } = useEmployeeContext();
    const { addTransaction } = useTransactionContext();
    const { debitCategories } = useSettingsContext();
    const [entries, setEntries] = useState<Record<string, AdvanceEntry>>({});
    const [searchTerm, setSearchTerm] = useState('');
    const [signatureRequest, setSignatureRequest] = useState<string | null>(null);


    const handleAmountChange = useCallback((employeeId: string, amount: number) => {
        setEntries(prev => ({
            ...prev,
            [employeeId]: {
                ...prev[employeeId],
                employeeId,
                amount: amount,
            }
        }));
    }, []);

    const handleSignatureSave = useCallback(async (employeeId: string, signatureData: string, remark?: string, timestamp?: string) => {
         const entry = entries[employeeId];
        const employee = employees.find(e => e.id === employeeId);

        if (!entry || !entry.amount || !employee) {
            toast({
                variant: 'destructive',
                title: 'Invalid Entry',
                description: 'Please enter a valid amount.',
            });
            return;
        }
        
        setEntries(prev => ({ ...prev, [employeeId]: { ...prev[employeeId], isSubmitting: true } }));
        
        const advanceCategory = debitCategories?.find(c => c.name.toLowerCase().includes('advance'));

        const newTransaction: CreateTransactionPayload = {
            employeeIds: [employeeId],
            type: 'Debit',
            amount: entry.amount,
            note: 'Bulk Advance',
            date: timestamp || new Date().toISOString(),
            categoryId: advanceCategory?.id,
            attachmentFile: undefined, // Explicitly undefined if not used
            signatureData,
            remark,
        };

        try {
            await addTransaction(newTransaction);
            setEntries(prev => ({
                ...prev,
                [employeeId]: {
                    ...prev[employeeId],
                    isSubmitting: false,
                    isSubmitted: true,
                }
            }));
            
            toast({
                title: 'Advance Recorded',
                description: `Advance for ${employee.name} has been successfully recorded.`,
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Submission Failed',
                description: 'Could not record the advance. Please try again.',
            });
             setEntries(prev => ({ ...prev, [employeeId]: { ...prev[employeeId], isSubmitting: false } }));
        }
        setSignatureRequest(null);
    }, [addTransaction, debitCategories, employees, entries, toast]);
    
    const filteredEmployees = useMemo(() => employees.filter(employee =>
        employee.name.toLowerCase().includes(searchTerm.toLowerCase())
    ), [employees, searchTerm]);


    return (
    <>
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <CardTitle>Bulk Advance Debit</CardTitle>
                        <CardDescription>Record advance payments for multiple employees at once.</CardDescription>
                    </div>
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search employees..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[70vh] pr-4">
                    <div className="space-y-2">
                        {filteredEmployees.map((employee) => {
                            const entry = entries[employee.id];
                            const hasAdvance = entry?.amount > 0;
                            const isSubmitting = entry?.isSubmitting;
                            const isSubmitted = entry?.isSubmitted;

                            return(
                            <div 
                                key={employee.id} 
                                className={cn(
                                    "flex items-center gap-2 p-2 border rounded-lg transition-colors",
                                    isSubmitted ? "bg-green-100 dark:bg-green-900/30 border-green-500/50" : "bg-card"
                                )}
                            >
                            <Avatar className="h-8 w-8 border">
                                    <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                                    <AvatarFallback>{employee.initials}</AvatarFallback>
                                </Avatar>
                            <div className="flex-1">
                                    <p className="font-medium text-sm">{employee.name}</p>
                                    <p className="text-xs text-muted-foreground">{employee.company}</p>
                            </div>
                            <div className="w-28 sm:w-32">
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            type="number" 
                                            placeholder="0.00"
                                            className="pl-8 text-right" 
                                            step="0.01"
                                            value={entries[employee.id]?.amount || ''}
                                            onChange={(e) => handleAmountChange(employee.id, parseFloat(e.target.value) || 0)}
                                            disabled={isSubmitting || isSubmitted}
                                        />
                                    </div>
                                </div>
                                <Button 
                                    variant={isSubmitted ? "secondary" : "default"} 
                                    size="default" 
                                    className="w-20"
                                    onClick={() => setSignatureRequest(employee.id)}
                                    disabled={!hasAdvance || isSubmitting || isSubmitted}
                                >
                                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin"/> :
                                    isSubmitted ? <Check className="h-4 w-4"/> :
                                    (
                                        <>
                                            <Signature className="h-4 w-4 sm:mr-1"/>
                                            <span className="hidden sm:inline">Sign</span>
                                        </>
                                    )
                                    }
                                </Button>
                            </div>
                        )})}
                        {filteredEmployees.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No employees found.</p>
                                {employees.length > 0 && <p className="text-xs">Try adjusting your search term.</p>}
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>

        {signatureRequest && (
            <SignatureDialog
                open={!!signatureRequest}
                onOpenChange={(isOpen) => !isOpen && setSignatureRequest(null)}
                onSave={handleSignatureSave}
                employeeId={signatureRequest}
                title="Confirm Advance"
                description={`Please ask ${employees.find(e => e.id === signatureRequest)?.name} to sign to confirm the advance of ₹${entries[signatureRequest]?.amount.toLocaleString() || '0'}.`}
            />
        )}
    </>
  );
}

export default React.memo(BulkAdvancePageComponent);
