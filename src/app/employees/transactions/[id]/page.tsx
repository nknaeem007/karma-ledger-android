
"use client";

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTransactionContext } from '@/context/TransactionContext';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { IndianRupee, ArrowLeft, GitMerge, Loader2, Divide } from 'lucide-react';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { format } from 'date-fns';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Transaction } from '@/lib/types';

const DynamicMultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, 'Please select at least one employee.'),
  amounts: z.record(z.coerce.number().min(0, 'Amount cannot be negative.')),
});

type FormValues = z.infer<typeof formSchema>;

export default function SplitTransactionPage() {
    const { id: transactionId } = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const { transactions, updateAndSplitTransaction } = useTransactionContext();
    const { employees } = useEmployeeContext();
    const [isLoading, setIsLoading] = useState(false);
    const multiSelectId = React.useId();
    
    const originalTransaction = useMemo(() => {
        return transactions.find(t => t.id === transactionId);
    }, [transactions, transactionId]);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            employeeIds: [],
            amounts: {},
        },
    });

    const { control, watch, handleSubmit, setValue, getValues, trigger } = form;

    const watchedEmployeeIds = watch('employeeIds');
    const watchedAmounts = watch('amounts');

    const selectedEmployees = useMemo(() => 
        employees.filter(e => watchedEmployeeIds.includes(e.id))
    , [employees, watchedEmployeeIds]);

    const { totalSplit, remaining } = useMemo(() => {
        const total = Object.values(watchedAmounts).reduce((sum, amount) => sum + (amount || 0), 0);
        return {
            totalSplit: total,
            remaining: (originalTransaction?.amount || 0) - total,
        };
    }, [watchedAmounts, originalTransaction]);

    const employeeOptions = useMemo(() => 
        employees.map(e => ({ value: e.id, label: e.name }))
    , [employees]);

    const handleDistributeEqually = useCallback(() => {
        if (!originalTransaction || watchedEmployeeIds.length === 0) return;
        
        const amount = originalTransaction.amount;
        const numEmployees = watchedEmployeeIds.length;
        const amountPerEmployee = Math.floor((amount / numEmployees) * 100) / 100;
        let remainder = parseFloat((amount - (amountPerEmployee * numEmployees)).toFixed(2));

        const newAmounts: { [key: string]: number } = {};

        watchedEmployeeIds.forEach((id, index) => {
            let value = amountPerEmployee;
            if (remainder > 0) {
                value += 0.01;
                remainder = parseFloat((remainder - 0.01).toFixed(2));
            }
            newAmounts[id] = parseFloat(value.toFixed(2));
        });
        
        setValue('amounts', newAmounts, { shouldValidate: true });
        trigger('amounts');

    }, [originalTransaction, watchedEmployeeIds, setValue, trigger]);

    const onSubmit = useCallback((data: FormValues) => {
        if (!originalTransaction) return;

        // Use a small tolerance for floating point comparisons
        if (Math.abs(remaining) > 0.01) {
            toast({
                variant: 'destructive',
                title: 'Split Mismatch',
                description: `The total split amount must equal the original amount of ₹${originalTransaction.amount.toLocaleString()}.`,
            });
            return;
        }
        
        const splits = data.employeeIds.map(id => ({
            employeeId: id,
            amount: data.amounts[id] || 0
        })).filter(s => s.amount > 0);

        if (splits.length === 0) {
             toast({
                variant: 'destructive',
                title: 'No splits entered',
                description: `Please enter an amount for at least one employee.`,
            });
            return;
        }

        setIsLoading(true);

        try {
            const { id, employeeId, amount, isDiscarded, discardRemark, ...masterData } = originalTransaction;

            updateAndSplitTransaction(
                originalTransaction.id,
                {
                    type: masterData.type,
                    date: masterData.date,
                    note: masterData.note,
                    categoryId: masterData.categoryId,
                    signatureData: masterData.signatureData,
                    remark: masterData.remark,
                    attachmentDataUrl: masterData.attachmentDataUrl,
                    attachmentName: masterData.attachmentName,
                },
                splits
            );

            toast({
                title: 'Transaction Split Successfully',
                description: `The original transaction was split into ${splits.length} new transactions.`,
            });
            router.push(`/employees/${originalTransaction.employeeId}`);
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error Splitting Transaction',
                description: 'An unexpected error occurred. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }

    }, [originalTransaction, remaining, toast, updateAndSplitTransaction, router]);

    if (!originalTransaction) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Transaction Not Found</CardTitle>
                    <CardDescription>The transaction you are trying to split could not be found.</CardDescription>
                </CardHeader>
                 <CardFooter>
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Button>
                </CardFooter>
            </Card>
        );
    }
    
    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-bold font-headline flex items-center gap-2">
                        <GitMerge /> Split Transaction
                    </CardTitle>
                    <CardDescription>Divide a single transaction among multiple employees.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <Card className="bg-muted/50">
                        <CardHeader className="p-4">
                            <CardTitle className="text-base">Original Transaction</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 space-y-2">
                            <div className="flex justify-between items-center">
                                <div>
                                    <p className="text-sm text-muted-foreground">{originalTransaction.categoryName}</p>
                                    <p className="text-xs text-muted-foreground">
                                        From: {employees.find(e => e.id === originalTransaction.employeeId)?.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Date: {format(new Date(originalTransaction.date), 'dd MMM yyyy')}
                                    </p>
                                </div>
                                <p className={cn("text-2xl font-mono font-bold", originalTransaction.type === 'Credit' ? 'text-green-500' : 'text-red-500')}>
                                    {originalTransaction.type === 'Credit' ? '+' : '-'}₹{originalTransaction.amount.toLocaleString('en-IN')}
                                </p>
                            </div>
                            {originalTransaction.remark && (
                                <div className="text-xs bg-background/50 p-2 rounded-md">
                                    <p className="font-semibold text-muted-foreground">ORIGINAL NOTE:</p>
                                    <p>{originalTransaction.remark}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <div>
                             <Label>Employees to split with</Label>
                             <Controller
                                name="employeeIds"
                                control={control}
                                render={({ field }) => (
                                    <DynamicMultiSelect
                                        options={employeeOptions}
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        placeholder="Select employees to split transaction..."
                                        variant="inverted"
                                        animation={2}
                                        maxCount={3}
                                    />
                                )}
                            />
                        </div>

                        {selectedEmployees.length > 0 && (
                            <div className="space-y-2">
                                 <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-semibold">Enter Amounts</h3>
                                     <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleDistributeEqually}
                                        disabled={watchedEmployeeIds.length === 0 || !originalTransaction || originalTransaction.amount <= 0}
                                    >
                                        <Divide className="mr-2 h-4 w-4" />
                                        Distribute Equally
                                    </Button>
                                </div>
                                {selectedEmployees.map((employee) => (
                                    <div key={employee.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2 border rounded-lg">
                                        <div className="flex items-center gap-2 flex-1">
                                            <Avatar className="h-9 w-9 border">
                                                <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                                                <AvatarFallback>{employee.initials}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1">
                                                <p className="font-medium text-sm">{employee.name}</p>
                                            </div>
                                        </div>
                                        <div className="w-full sm:w-40">
                                            <div className="relative">
                                                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <Controller
                                                    control={control}
                                                    name={`amounts.${employee.id}`}
                                                    defaultValue={0}
                                                    render={({ field }) => (
                                                        <Input
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="0.00"
                                                            className="pl-8"
                                                            {...field}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>


                    <Card className="bg-muted/50">
                        <CardContent className="p-4 space-y-2">
                             <div className="flex justify-between items-center text-sm font-medium">
                                <span>Total Split Amount:</span>
                                <span className="font-mono">₹{totalSplit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                             <div className={cn("flex justify-between items-center text-sm font-bold", Math.abs(remaining) > 0.01 ? 'text-destructive' : 'text-green-500')}>
                                <span>Remaining to Split:</span>
                                <span className="font-mono">₹{remaining.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                        </CardContent>
                    </Card>

                </CardContent>
                <CardFooter className="gap-2">
                    <Button type="submit" disabled={Math.abs(remaining) > 0.01 || isLoading || watchedEmployeeIds.length === 0}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GitMerge className="mr-2 h-4 w-4" />}
                        Save Split
                    </Button>
                     <Button type="button" variant="outline" onClick={() => router.back()}>
                        Cancel
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}
