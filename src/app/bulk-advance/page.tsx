
"use client";

import { useState, useContext, memo } from 'react';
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
import { Loader2, IndianRupee, Edit, Check, Scale, User, Users, Search } from 'lucide-react';
import { EmployeeContext, NewTransactionData } from '@/context/EmployeeContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SignaturePad } from '@/components/SignaturePad';
import { cn } from '@/lib/utils';

type AdvanceEntry = {
    employeeId: string;
    amount: number;
    signatureData?: string;
    isSubmitting?: boolean;
    isSubmitted?: boolean;
}

function BulkAdvancePageComponent() {
    const { toast } = useToast();
    const { employees, addTransaction, debitCategories } = useContext(EmployeeContext);
    const [entries, setEntries] = useState<Record<string, AdvanceEntry>>({});
    const [signingEmployee, setSigningEmployee] = useState<(typeof employees[0]) | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const handleAmountChange = (employeeId: string, amount: number) => {
        setEntries(prev => ({
            ...prev,
            [employeeId]: {
                ...prev[employeeId],
                employeeId,
                amount: amount,
            }
        }));
    };

    const handleSignatureConfirm = (signatureData: string) => {
        if (!signingEmployee) return;
        
        const employeeId = signingEmployee.id;
        const entry = entries[employeeId];

        if (!entry || !entry.amount) {
            toast({
                variant: 'destructive',
                title: 'No Amount Entered',
                description: 'Please enter an amount before capturing a signature.',
            });
            setSigningEmployee(null);
            return;
        }
        
        setEntries(prev => ({ ...prev, [employeeId]: { ...prev[employeeId], isSubmitting: true } }));
        
        const advanceCategory = debitCategories.find(c => c.name.toLowerCase().includes('advance'));

        const newTransaction: NewTransactionData = {
            employeeId: employeeId,
            type: 'Debit',
            amount: entry.amount,
            note: 'Bulk Advance',
            date: new Date().toISOString(),
            categoryId: advanceCategory?.id,
            categoryName: advanceCategory?.name || 'Salary Advance',
            categoryIcon: advanceCategory?.icon || 'Coins',
            categoryColor: advanceCategory?.color,
            signatureData: signatureData,
        };

        try {
            addTransaction(newTransaction);

            setEntries(prev => ({
                ...prev,
                [employeeId]: {
                    ...prev[employeeId],
                    amount: 0,
                    isSubmitting: false,
                    isSubmitted: true,
                }
            }));
            
            toast({
                title: 'Advance Recorded',
                description: `Advance for ${signingEmployee.name} has been successfully recorded.`,
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Submission Failed',
                description: 'Could not record the advance. Please try again.',
            });
             setEntries(prev => ({ ...prev, [employeeId]: { ...prev[employeeId], isSubmitting: false } }));
        }

        setSigningEmployee(null);
    };
    
    const getEmployee = (id: string) => employees.find(e => e.id === id);

    const filteredEmployees = employees.filter(employee =>
        employee.name.toLowerCase().includes(searchTerm.toLowerCase())
    );


    return (
    <>
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <div>
                    <h1 className="text-xl font-bold font-headline">Bulk Advance Debit</h1>
                    <p className="text-xs text-muted-foreground">Record advance payments for multiple employees at once.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Employee List</CardTitle>
                            <CardDescription>Enter advance amount and capture signature to record the entry.</CardDescription>
                        </div>
                        <div className="relative max-w-xs">
                          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search employees..."
                            className="pl-8 h-9"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-2">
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
                                hasAdvance && !isSubmitted ? "bg-green-100 dark:bg-green-900/30 border-green-500/50" : "bg-card",
                                isSubmitted && "bg-muted"
                            )}
                        >
                           <Avatar className="h-8 w-8 border">
                                <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                                <AvatarFallback>{employee.initials}</AvatarFallback>
                            </Avatar>
                           <div className="flex-1">
                                <p className="font-medium text-sm">{employee.name}</p>
                                <p className="text-xs text-muted-foreground">{employee.company}</p>
                           </div>
                           <div className="w-32">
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
                                variant={isSubmitted ? "secondary" : "outline"} 
                                size="sm" 
                                className="h-9 w-[80px]"
                                onClick={() => setSigningEmployee(employee)}
                                disabled={!hasAdvance || isSubmitting || isSubmitted}
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin"/> :
                                 isSubmitted ? <Check className="mr-2 h-4 w-4 text-green-500"/> :
                                 <Edit className="mr-2 h-4 w-4"/>
                                }
                                {isSubmitted ? 'Done' : 'Sign'}
                            </Button>
                        </div>
                     )})}
                     {filteredEmployees.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                            <p>No employees found.</p>
                            {employees.length > 0 && <p className="text-xs">Try adjusting your search term.</p>}
                        </div>
                    )}
                </CardContent>
            </Card>

        </div>
        
        {signingEmployee && (
            <SignaturePad
                isOpen={!!signingEmployee}
                onClose={() => setSigningEmployee(null)}
                onConfirm={handleSignatureConfirm}
                title="Employee Signature"
                description={`Please ask ${signingEmployee.name} to sign to confirm receipt of the advance payment.`}
            />
        )}
    </>
  );
}

export default memo(BulkAdvancePageComponent);

    