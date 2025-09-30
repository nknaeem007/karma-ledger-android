
"use client";

import React, { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTransactionContext } from '@/context/TransactionContext';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { IndianRupee, Trash2, PlusCircle, ArrowLeft, GitMerge, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import type { Employee } from '@/lib/types';
import { format } from 'date-fns';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const splitSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
});

const formSchema = z.object({
  splits: z.array(splitSchema),
});

type FormValues = z.infer<typeof formSchema>;

export default function SplitTransactionPage() {
    const { id: transactionId } = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const { transactions, updateAndSplitTransaction } = useTransactionContext();
    const { employees } = useEmployeeContext();
    const [isLoading, setIsLoading] = useState(false);

    const originalTransaction = useMemo(() => {
        return transactions.find(t => t.id === transactionId);
    }, [transactions, transactionId]);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            splits: [{ employeeId: '', amount: 0 }],
        },
    });

    const { control, watch, handleSubmit } = form;

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'splits',
    });

    const watchedSplits = watch('splits');

    const { totalSplit, remaining } = useMemo(() => {
        const total = watchedSplits.reduce((sum, split) => sum + (split.amount || 0), 0);
        return {
            totalSplit: total,
            remaining: (originalTransaction?.amount || 0) - total,
        };
    }, [watchedSplits, originalTransaction]);

    const employeeOptions = useMemo(() => 
        employees.map(e => ({ value: e.id, label: e.name }))
    , [employees]);

    const onSubmit = useCallback((data: FormValues) => {
        if (!originalTransaction) return;

        if (remaining !== 0) {
            toast({
                variant: 'destructive',
                title: 'Split Mismatch',
                description: `The total split amount must equal the original amount of ₹${originalTransaction.amount.toLocaleString()}.`,
            });
            return;
        }

        setIsLoading(true);

        try {
            const { id, employeeId, isDiscarded, discardRemark, categoryInstanceCount, ...masterData } = originalTransaction;

            updateAndSplitTransaction(
                originalTransaction.id,
                masterData,
                data.splits
            );

            toast({
                title: 'Transaction Split Successfully',
                description: `The original transaction was split into ${data.splits.length} new transactions.`,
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
                            {originalTransaction.note && (
                                <div className="text-xs bg-background/50 p-2 rounded-md">
                                    <p className="font-semibold text-muted-foreground">ORIGINAL NOTE:</p>
                                    <p>{originalTransaction.remark || originalTransaction.note}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div>
                        <h3 className="text-lg font-semibold mb-2">Splits</h3>
                        <div className="space-y-2">
                            {fields.map((field, index) => (
                                <div key={field.id} className="flex flex-col sm:flex-row sm:items-end gap-2 p-2 border rounded-lg">
                                    <div className="flex-1 space-y-1">
                                        <Label>Employee</Label>
                                        <Controller
                                            control={control}
                                            name={`splits.${index}.employeeId`}
                                            render={({ field: controllerField }) => (
                                                 <DynamicEmployeeSelector
                                                    instanceId={`split-${index}`}
                                                    options={employeeOptions}
                                                    value={controllerField.value}
                                                    onChange={controllerField.onChange}
                                                />
                                            )}
                                        />
                                    </div>
                                    <div className="sm:w-40 space-y-1">
                                        <Label>Amount</Label>
                                        <div className="relative">
                                            <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Controller
                                                control={control}
                                                name={`splits.${index}.amount`}
                                                render={({ field: controllerField }) => (
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        placeholder="0.00"
                                                        className="pl-8"
                                                        {...controllerField}
                                                    />
                                                )}
                                            />
                                        </div>
                                    </div>
                                    <Button type="button" variant="ghost" size="icon" className="text-destructive shrink-0 h-9 w-9 self-end" onClick={() => remove(index)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                         <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => append({ employeeId: '', amount: 0 })}
                            className="mt-2"
                        >
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Split
                        </Button>
                    </div>

                    <Card className="bg-muted/50">
                        <CardContent className="p-4 space-y-2">
                             <div className="flex justify-between items-center text-sm font-medium">
                                <span>Total Split Amount:</span>
                                <span className="font-mono">₹{totalSplit.toLocaleString('en-IN')}</span>
                            </div>
                             <div className={cn("flex justify-between items-center text-sm font-bold", remaining !== 0 ? 'text-destructive' : 'text-green-500')}>
                                <span>Remaining to Split:</span>
                                <span className="font-mono">₹{remaining.toLocaleString('en-IN')}</span>
                            </div>
                        </CardContent>
                    </Card>

                </CardContent>
                <CardFooter className="gap-2">
                    <Button type="submit" disabled={remaining !== 0 || isLoading}>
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
