
"use client";

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTransactionContext } from '@/context/TransactionContext';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, GitMerge, IndianRupee, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Transaction, TransactionSplit } from '@/lib/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const formSchema = z.object({
    splits: z.array(z.object({
        employeeId: z.string(),
        amount: z.coerce.number().positive("Amount must be positive."),
    })).min(1, "At least one split is required.")
});

export default function SplitTransactionPage() {
    const { id } = useParams();
    const router = useRouter();
    const { transactions, splitTransaction } = useTransactionContext();
    const { employees } = useEmployeeContext();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(false);

    const originalTransaction = useMemo(() => {
        return transactions.find(t => t.id === id);
    }, [id, transactions]);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            splits: [{ employeeId: originalTransaction?.employeeId || '', amount: originalTransaction?.amount || 0 }]
        },
    });

    const watchedSplits = form.watch('splits');

    const selectedEmployeeIds = useMemo(() => watchedSplits.map(s => s.employeeId), [watchedSplits]);

    const employeeOptions = useMemo(() =>
        employees.map(e => ({ value: e.id, label: e.name })),
        [employees]
    );

    const handleEmployeeSelectionChange = (newIds: string[]) => {
        const currentSplits = form.getValues('splits');
        const newSplits = newIds.map(empId => {
            const existing = currentSplits.find(s => s.employeeId === empId);
            return existing || { employeeId: empId, amount: 0 };
        });
        form.setValue('splits', newSplits, { shouldValidate: true });
    };
    
     const totalSplitAmount = useMemo(() => {
        return watchedSplits.reduce((sum, split) => sum + (Number(split.amount) || 0), 0);
    }, [watchedSplits]);

    const remainingAmount = useMemo(() => {
        if (!originalTransaction) return 0;
        return originalTransaction.amount - totalSplitAmount;
    }, [originalTransaction, totalSplitAmount]);

    const handleDistributeEqually = useCallback(() => {
        if (!originalTransaction || selectedEmployeeIds.length === 0) return;
        
        const amountPerEmployee = originalTransaction.amount / selectedEmployeeIds.length;
        const roundedAmount = Math.floor(amountPerEmployee * 100) / 100;
        const remainder = originalTransaction.amount - (roundedAmount * selectedEmployeeIds.length);

        const newSplits = selectedEmployeeIds.map((empId, index) => ({
            employeeId: empId,
            amount: index === 0 ? roundedAmount + remainder : roundedAmount,
        }));
        
        form.setValue('splits', newSplits, { shouldValidate: true });

    }, [originalTransaction, selectedEmployeeIds, form]);

    const onSubmit = async (data: z.infer<typeof formSchema>) => {
        if (!originalTransaction) return;
        
        if (Math.abs(totalSplitAmount - originalTransaction.amount) > 0.01) {
            toast({
                variant: 'destructive',
                title: 'Amount Mismatch',
                description: 'The total split amount must equal the original transaction amount.',
            });
            return;
        }

        setIsLoading(true);
        try {
            await splitTransaction(originalTransaction, data.splits);
            toast({
                title: 'Transaction Split',
                description: 'The transaction has been successfully split.',
            });
            router.push(`/employees/${originalTransaction.employeeId}`);
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error Splitting Transaction',
                description: 'Could not split the transaction. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    };
    
     if (!originalTransaction) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Transaction Not Found</CardTitle>
                    <CardDescription>The transaction you are trying to split does not exist.</CardDescription>
                </CardHeader>
                <CardFooter>
                    <Button onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4"/> Go Back</Button>
                </CardFooter>
            </Card>
        );
    }

    return (
       <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                 <Card>
                    <CardHeader>
                        <CardTitle>Split Transaction</CardTitle>
                        <CardDescription>
                            Divide the transaction of ₹{originalTransaction.amount.toLocaleString()} among multiple employees.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Select Employees</Label>
                            <MultiSelect
                                options={employeeOptions}
                                onValueChange={handleEmployeeSelectionChange}
                                defaultValue={selectedEmployeeIds}
                                placeholder="Select employees to split with..."
                            />
                        </div>
                        
                        <div className="space-y-2">
                             <div className="flex justify-between items-center">
                                <Label>Enter Amounts</Label>
                                <Button type="button" variant="outline" size="sm" onClick={handleDistributeEqually}>Distribute Equally</Button>
                             </div>
                             <FormField
                                control={form.control}
                                name="splits"
                                render={({ field }) => (
                                    <FormItem>
                                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                                            {field.value.map((split, index) => {
                                                const employee = employees.find(e => e.id === split.employeeId);
                                                return (
                                                    <div key={split.employeeId} className="flex items-center gap-2">
                                                        <span className="flex-1 text-sm font-medium">{employee?.name || 'Unknown'}</span>
                                                        <div className="relative w-32">
                                                            <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                            <Input
                                                                type="number"
                                                                step="0.01"
                                                                className="pl-8 text-right"
                                                                {...form.register(`splits.${index}.amount` as const)}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                         <FormMessage />
                                    </FormItem>
                                )}
                             />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col items-stretch gap-4 bg-muted/50 p-4">
                        <div className="flex justify-between text-sm">
                            <span>Total Split Amount:</span>
                            <span className="font-mono font-medium">₹{totalSplitAmount.toFixed(2)}</span>
                        </div>
                         <div className="flex justify-between text-sm font-bold">
                            <span>Remaining to Split:</span>
                             <span className="font-mono">₹{remainingAmount.toFixed(2)}</span>
                        </div>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <GitMerge className="mr-2 h-4 w-4"/>}
                            Save Split
                        </Button>
                    </CardFooter>
                </Card>
            </form>
       </Form>
    );
}

    