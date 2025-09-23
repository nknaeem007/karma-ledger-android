

"use client";

import React, { useState, useContext, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, IndianRupee, Clock, Tag, icons, Banknote, Repeat, Calendar } from 'lucide-react';
import { EmployeeContext, NewTransactionData } from '@/context/EmployeeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import dynamic from 'next/dynamic';
import { format } from 'date-fns';

const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  note: z.string().optional(),
  categoryId: z.string().min(1, "Category is required."),
  installments: z.coerce.number().min(1, "Must have at least 1 installment.").max(120, "Cannot exceed 120 installments."),
  frequency: z.enum(['default', 'daily', 'weekly', 'every_15_days', 'monthly']),
  scheduleType: z.enum(['default', 'custom']),
  startDate: z.string().optional(),
  startTime: z.string().optional(),
}).refine(data => {
    if (data.scheduleType === 'custom') {
        return !!data.startDate && !!data.startTime && !isNaN(Date.parse(data.startDate)) && data.frequency !== 'default';
    }
    if(data.scheduleType === 'default') {
        return data.frequency === 'default';
    }
    return true;
}, {
    message: "For custom scheduling, you must select a frequency other than 'Default' and provide a start date/time. For default scheduling, frequency must also be 'Default'.",
    path: ["scheduleType"],
});

type EmiFormValues = z.infer<typeof formSchema>;

const EmiPage = () => {
    const { toast } = useToast();
    const { employees, addTransaction, debitCategories } = useContext(EmployeeContext);
    const [isLoading, setIsLoading] = useState(false);

    const counterCategories = useMemo(() => debitCategories.filter(c => c.hasCounter), [debitCategories]);
    const employeeOptions = useMemo(() => employees.map(e => ({ value: e.id, label: e.name })), [employees]);

    const form = useForm<EmiFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            employeeIds: [],
            amount: 0,
            note: '',
            categoryId: counterCategories.find(c => c.name.toLowerCase().includes('loan'))?.id || counterCategories[0]?.id || '',
            installments: 12,
            frequency: 'default',
            scheduleType: 'default',
            startDate: format(new Date(), "yyyy-MM-dd"),
            startTime: format(new Date(), "HH:mm"),
        }
    });

    const watchedScheduleType = form.watch('scheduleType');

    useEffect(() => {
        if (counterCategories.length > 0) {
            const defaultCategory = counterCategories.find(c => c.name.toLowerCase().includes('loan'))?.id || counterCategories[0]?.id || '';
            form.setValue('categoryId', defaultCategory);
        }
    }, [counterCategories, form]);
    
     useEffect(() => {
        if(watchedScheduleType === 'default') {
            form.setValue('frequency', 'default');
        }
    }, [watchedScheduleType, form]);

    const onSubmit = async (values: EmiFormValues) => {
        setIsLoading(true);

        const transactionData: NewTransactionData = {
            employeeIds: values.employeeIds,
            type: 'Debit',
            amount: values.amount,
            note: values.note,
            categoryId: values.categoryId,
            date: new Date().toISOString(), // This will be overridden by recurring logic
            recurring: {
                isRecurring: true,
                installments: values.installments,
                frequency: values.frequency,
                scheduleType: values.scheduleType,
                startDate: values.startDate,
                startTime: values.startTime,
            }
        };

        try {
            await addTransaction(transactionData);
            toast({
                title: 'EMI Schedule Created',
                description: `${values.installments} recurring transactions have been scheduled.`,
            });
            form.reset({
                ...form.getValues(),
                employeeIds: [],
                amount: 0,
                note: '',
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Failed to create EMI schedule',
                description: 'An unexpected error occurred.',
            });
        } finally {
            setIsLoading(false);
        }
    };

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
        <div>
            <h1 className="text-xl font-bold font-headline flex items-center gap-2">
                <Banknote/> Add Recurring EMI
            </h1>
            <p className="text-sm text-muted-foreground">Schedule automated debit transactions for loans or advances.</p>
        </div>

        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>EMI Details</CardTitle>
                        <CardDescription>All fields are required to set up a recurring payment schedule.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FormField
                            control={form.control}
                            name="employeeIds"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Employee(s)</FormLabel>
                                <FormControl>
                                    <MultiSelect
                                        options={employeeOptions}
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        placeholder="Select employee(s)..."
                                        variant="inverted"
                                        animation={2}
                                        maxCount={3}
                                    />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>EMI Amount</FormLabel>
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
                                name="categoryId"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Category</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a category..." />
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
                                     {counterCategories.length === 0 && <p className="text-xs text-muted-foreground pt-1">No counter-enabled debit categories found. Please add one in settings.</p>}
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="note"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Note / Description (Optional)</FormLabel>
                                <FormControl>
                                    <Textarea
                                    placeholder="e.g. Personal Loan EMI"
                                    className="resize-none"
                                    {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="installments"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>No. of Installments</FormLabel>
                                    <div className="relative">
                                    <Repeat className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <FormControl>
                                        <Input type="number" className="pl-8" placeholder="e.g., 12" {...field} />
                                    </FormControl>
                                </div>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="scheduleType"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Scheduling Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select scheduling type"/>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="default">Default (Automatic)</SelectItem>
                                            <SelectItem value="custom">Custom Date</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            {watchedScheduleType === 'custom' && (
                                <FormField
                                    control={form.control}
                                    name="frequency"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Frequency</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select frequency"/>
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="daily">Daily</SelectItem>
                                                <SelectItem value="weekly">Weekly</SelectItem>
                                                <SelectItem value="every_15_days">Every 15 Days</SelectItem>
                                                <SelectItem value="monthly">Monthly</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                             )}
                        </div>
                        
                        {watchedScheduleType === 'custom' && (
                             <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="startDate"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>First Payment Date</FormLabel>
                                            <div className="relative">
                                                <Calendar className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <FormControl>
                                                    <Input type="date" className="pl-8" {...field} />
                                                </FormControl>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="startTime"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Payment Time</FormLabel>
                                        <div className="relative">
                                            <Clock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <FormControl>
                                                <Input type="time" className="pl-8" {...field} />
                                            </FormControl>
                                        </div>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        )}
                    </CardContent>
                    <CardFooter>
                         <Button type="submit" disabled={isLoading || counterCategories.length === 0} className="w-full">
                            {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                            <Repeat className="mr-2 h-4 w-4" />
                            )}
                            Schedule EMI Transactions
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </Form>
    </div>
  );
}

export default EmiPage;
    

    
