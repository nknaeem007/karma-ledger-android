
"use client";

import React, { useState, useContext } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Repeat, Loader2, IndianRupee, User, icons, Tag } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const installmentSchema = z.object({
  employeeId: z.string().min(1, "Employee is required."),
  totalAmount: z.coerce.number().positive("Total amount must be positive."),
  installments: z.coerce.number().int().min(1, "Must have at least one installment.").max(120),
  categoryId: z.string().min(1, "Category is required."),
});

type InstallmentFormValues = z.infer<typeof installmentSchema>;

export default function InstallmentLoanPage() {
    const { employees } = useEmployeeContext();
    const { addTransaction } = useTransactionContext();
    const { debitCategories } = useSettingsContext();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const employeeSelectorId = React.useId();

    const counterCategories = debitCategories.filter(c => c.hasCounter);

    const form = useForm<InstallmentFormValues>({
        resolver: zodResolver(installmentSchema),
        defaultValues: {
            employeeId: '',
            totalAmount: 0,
            installments: 12,
            categoryId: counterCategories[0]?.id || '',
        },
    });

    const onSubmit = async (values: InstallmentFormValues) => {
        setIsLoading(true);
        try {
            await addTransaction({
                employeeIds: [values.employeeId],
                type: 'Debit',
                amount: values.totalAmount,
                date: new Date().toISOString(),
                categoryId: values.categoryId,
                installments: values.installments,
            });

            toast({
                title: "Installment Loan Created",
                description: `A loan of ₹${values.totalAmount} over ${values.installments} installments has been recorded.`,
            });
            form.reset();

        } catch (error) {
            console.error(error);
            toast({
                variant: 'destructive',
                title: 'Failed to create loan',
                description: 'An unexpected error occurred.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 max-w-2xl mx-auto">
            <div className="flex items-center gap-2">
                <Repeat className="h-6 w-6" />
                <div>
                    <h1 className="text-xl font-bold font-headline">Add Installment Loan</h1>
                    <p className="text-xs text-muted-foreground">Create a new loan with automated installment tracking.</p>
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Loan Details</CardTitle>
                            <CardDescription>Fill out the form to create a new installment-based loan for an employee.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="employeeId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Employee</FormLabel>
                                        <FormControl>
                                            <DynamicEmployeeSelector
                                                instanceId={employeeSelectorId}
                                                employees={employees}
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="categoryId"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Loan Category</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a loan category..." />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {counterCategories.map(cat => {
                                            const Icon = icons[cat.icon] || Tag;
                                            return (
                                                <SelectItem key={cat.id} value={cat.id}>
                                                    <div className="flex items-center gap-2">
                                                        <Icon className="h-4 w-4" style={{color: cat.color}}/>
                                                        <span>{cat.name}</span>
                                                    </div>
                                                </SelectItem>
                                            )
                                        })}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    {counterCategories.length === 0 && <p className="text-xs text-muted-foreground pt-1">No installment categories found. Go to Settings to enable counters on a category.</p>}
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="totalAmount"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Total Loan Amount</FormLabel>
                                            <div className="relative">
                                                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <FormControl>
                                                    <Input type="number" placeholder="0.00" className="pl-8" {...field} />
                                                </FormControl>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="installments"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel># of Installments</FormLabel>
                                            <FormControl>
                                                <Input type="number" placeholder="e.g. 12" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={isLoading || counterCategories.length === 0} className="w-full">
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Repeat className="mr-2 h-4 w-4" />
                                )}
                                Create Loan & Installments
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </Form>
        </div>
    );
}
