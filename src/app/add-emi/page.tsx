
"use client";

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addMonths } from 'date-fns';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { EmployeeContext } from '@/context/EmployeeContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, IndianRupee, Repeat, User, Calendar as CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const emiSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required.'),
  categoryId: z.string().min(1, 'EMI category is required.'),
  totalAmount: z.coerce.number().positive('Total amount must be positive.'),
  installments: z.coerce.number().min(2, 'Must have at least 2 installments.').int(),
  startDate: z.date({ required_error: "A start date is required." }),
  note: z.string().optional(),
});

type EmiFormValues = z.infer<typeof emiSchema>;

const AddEmiPage = () => {
    const { employees, addTransaction, debitCategories } = React.useContext(EmployeeContext);
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [calculatedAmount, setCalculatedAmount] = React.useState(0);

    const emiCategories = React.useMemo(() => 
        debitCategories.filter(c => c.hasCounter)
    , [debitCategories]);

    const form = useForm<EmiFormValues>({
        resolver: zodResolver(emiSchema),
        defaultValues: {
            employeeId: '',
            categoryId: emiCategories[0]?.id || '',
            totalAmount: 0,
            installments: 12,
            startDate: new Date(),
            note: '',
        },
    });

    const { watch, control, handleSubmit } = form;

    const watchedFields = watch(['totalAmount', 'installments']);

    React.useEffect(() => {
        const [totalAmount, installments] = watchedFields;
        if (totalAmount > 0 && installments > 0) {
            setCalculatedAmount(totalAmount / installments);
        } else {
            setCalculatedAmount(0);
        }
    }, [watchedFields]);

    const onSubmit = async (values: EmiFormValues) => {
        setIsLoading(true);
        try {
            const installmentAmount = values.totalAmount / values.installments;
            
            for (let i = 0; i < values.installments; i++) {
                const transactionDate = addMonths(values.startDate, i);
                await addTransaction({
                    employeeIds: [values.employeeId],
                    type: 'Debit',
                    amount: installmentAmount,
                    date: transactionDate.toISOString(),
                    note: `${values.note || 'EMI'} (Installment ${i + 1}/${values.installments})`,
                    categoryId: values.categoryId,
                    counterValue: i + 1,
                    totalCount: values.installments,
                    isDiscarded: i > 0, // Discard all but the first installment
                });
            }

            toast({
                title: 'EMI Schedule Created',
                description: `${values.installments} installments have been scheduled for ${employees.find(e => e.id === values.employeeId)?.name}.`,
            });
            form.reset();

        } catch (error) {
            console.error('Failed to create EMI schedule:', error);
            toast({
                variant: 'destructive',
                title: 'Operation Failed',
                description: 'Could not create the EMI schedule. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 max-w-2xl mx-auto">
            <div>
                <h1 className="text-xl font-bold font-headline">Add New EMI Schedule</h1>
                <p className="text-sm text-muted-foreground">
                    Set up a recurring debit for an employee loan or advance.
                </p>
            </div>
            <Form {...form}>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <Card>
                        <CardHeader>
                            <CardTitle>EMI Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <FormField
                                control={control}
                                name="employeeId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Employee</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select an employee" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {employees.map(e => (
                                                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={control}
                                name="categoryId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>EMI Category</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select an EMI category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {emiCategories.map(c => (
                                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={control}
                                name="note"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Note / Purpose</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="e.g., Personal Loan, Phone Purchase" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={control}
                                    name="totalAmount"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Total Loan Amount</FormLabel>
                                            <div className="relative">
                                                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <FormControl>
                                                    <Input type="number" placeholder="e.g., 10000" className="pl-8" {...field} />
                                                </FormControl>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={control}
                                    name="installments"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>No. of Installments</FormLabel>
                                             <div className="relative">
                                                <Repeat className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <FormControl>
                                                    <Input type="number" placeholder="e.g., 12" className="pl-8" {...field} />
                                                </FormControl>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                             <FormField
                                control={control}
                                name="startDate"
                                render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel>First Installment Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "w-full pl-3 text-left font-normal",
                                                        !field.value && "text-muted-foreground"
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(field.value, "PPP")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={field.value}
                                                onSelect={field.onChange}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <div className="!mt-6 p-4 border-2 border-dashed rounded-lg flex justify-between items-center">
                                <p className="font-medium">Calculated EMI Amount:</p>
                                <p className="text-xl font-bold font-mono">
                                    ₹{calculatedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Repeat className="h-4 w-4 mr-2" />}
                                Create EMI Schedule
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </Form>
        </div>
    );
};

export default AddEmiPage;

    