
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
}

function BulkAdvancePageComponent() {
    const { toast } = useToast();
    const { employees, addTransaction, debitCategories } = useContext(EmployeeContext);
    const [isLoading, setIsLoading] = useState(false);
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
        if (signingEmployee) {
             setEntries(prev => ({
                ...prev,
                [signingEmployee.id]: {
                    ...prev[signingEmployee.id],
                    employeeId: signingEmployee.id,
                    signatureData: signatureData,
                }
            }));
            setSigningEmployee(null);
        }
    };
    
    const hasAnyEntry = Object.values(entries).some(e => e.amount > 0);

    async function onSubmit() {
        const advancesToProcess = Object.values(entries).filter(e => e.amount > 0);

        if (advancesToProcess.length === 0) {
            toast({
                variant: 'destructive',
                title: 'No Advances Entered',
                description: 'Please enter an amount for at least one employee.',
            });
            return;
        }

        setIsLoading(true);

        const advanceCategory = debitCategories.find(c => c.name.toLowerCase().includes('advance'));

        const newTransactions: NewTransactionData[] = advancesToProcess.map(entry => ({
            employeeId: entry.employeeId,
            type: 'Debit',
            amount: entry.amount,
            note: 'Bulk Advance',
            date: new Date().toISOString(),
            categoryId: advanceCategory?.id,
            categoryName: advanceCategory?.name || 'Salary Advance',
            categoryIcon: advanceCategory?.icon || 'Coins',
            categoryColor: advanceCategory?.color,
            signatureData: entry.signatureData,
        }));

        addTransaction(newTransactions);

        toast({
            title: 'Bulk Advances Processed',
            description: `${newTransactions.length} advance transactions have been recorded.`,
        });

        setEntries({});
        setIsLoading(false);
    }
    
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
                            <CardDescription>Enter the advance amount for each employee and capture their signature.</CardDescription>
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
                        const hasAdvance = entries[employee.id]?.amount > 0;
                        return(
                        <div 
                            key={employee.id} 
                            className={cn(
                                "flex items-center gap-2 p-2 border rounded-lg transition-colors",
                                hasAdvance ? "bg-green-100 dark:bg-green-900/30 border-green-500/50" : "bg-card"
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
                                    />
                                </div>
                            </div>
                            <Button 
                                variant={entries[employee.id]?.signatureData ? "secondary" : "outline"} 
                                size="sm" 
                                className="h-9"
                                onClick={() => setSigningEmployee(employee)}
                                disabled={!hasAdvance}
                            >
                                {entries[employee.id]?.signatureData ? <Check className="mr-2 h-4 w-4 text-green-500"/> : <Edit className="mr-2 h-4 w-4"/>}
                                Sign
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
                <CardFooter>
                    <Button onClick={onSubmit} disabled={isLoading || !hasAnyEntry} className="w-full">
                        {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Users className="mr-2 h-4 w-4" />
                        )}
                        Submit All Advances
                    </Button>
                </CardFooter>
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
