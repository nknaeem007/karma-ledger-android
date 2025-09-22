

"use client";

import { useState, useContext, useEffect, useCallback } from 'react';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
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
import { Loader2, IndianRupee, Calendar as CalendarIcon, Clock, Save, ArrowLeft, Trash2, PlusCircle, AlertTriangle, GitMerge, Tag, icons } from 'lucide-react';
import { EmployeeContext, Transaction, TransactionSplit } from '@/context/EmployeeContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useParams, useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import dynamic from 'next/dynamic';

const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const splitSchema = z.object({
    employeeId: z.string().min(1, "Employee is required"),
    amount: z.coerce.number().positive("Amount must be positive"),
});

const formSchema = z.object({
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.date({ required_error: "Please select a date."}),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().min(2, { message: 'Note must be at least 2 characters.' }),
  categoryId: z.string().optional(),
  splits: z.array(splitSchema).min(1, "At least one split is required."),
});

type EditTransactionFormValues = z.infer<typeof formSchema>;


export default function SplitTransactionPage() {
    const { id: transactionId } = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const { transactions, updateAndSplitTransaction, creditCategories, debitCategories, employees } = useContext(EmployeeContext);
    const [isLoading, setIsLoading] = useState(false);

    const transaction = transactions.find(t => t.id === transactionId);
    
    const form = useForm<EditTransactionFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            type: 'Debit',
            amount: 0,
            note: '',
            date: new Date(),
            time: format(new Date(), "HH:mm"),
            categoryId: "uncategorized",
            splits: [],
        }
    });

    const { register, control, handleSubmit, watch, formState: { errors }, reset, getValues, setValue } = form;

    const { fields, append, remove, update } = useFieldArray({
        control,
        name: 'splits',
    });

    useEffect(() => {
        if (transaction) {
            const transactionDate = typeof transaction.date === 'string' ? parseISO(transaction.date) : transaction.date;
            reset({
                type: transaction.type,
                amount: transaction.amount,
                note: transaction.note,
                date: transactionDate,
                time: format(transactionDate, "HH:mm"),
                categoryId: transaction.categoryId || "uncategorized",
                splits: [{ employeeId: transaction.employeeId, amount: transaction.amount }],
            });
        }
    }, [transaction, reset]);
    
    const watchedType = watch('type');
    const watchedSplits = watch('splits') || [];
    const categoryOptions = watchedType === 'Credit' ? creditCategories : debitCategories;
    const employeeOptions = employees.map(e => ({ value: e.id, label: e.name }));

    const totalSplitAmount = watchedSplits.reduce((sum, split) => sum + (Number(split.amount) || 0), 0);
    const masterAmount = watch('amount');
    const amountMismatch = masterAmount.toFixed(2) !== totalSplitAmount.toFixed(2);
    
    const distributeAmountEqually = useCallback(() => {
        const totalAmount = getValues('amount');
        const currentSplits = getValues('splits');
        if (currentSplits.length === 0) return;
        
        const amountPerPerson = totalAmount / currentSplits.length;
        
        currentSplits.forEach((_, index) => {
            setValue(`splits.${index}.amount`, amountPerPerson);
        });
    }, [getValues, setValue]);

    const addEmployeeSplits = useCallback((employeeIds: string[]) => {
        const currentFields = getValues('splits');
        const existingEmployeeIds = currentFields.map(f => f.employeeId);
        
        // Remove splits for employees that are no longer in the selection
        const removedSplits = currentFields.filter(f => !employeeIds.includes(f.employeeId));
        removedSplits.forEach(splitToRemove => {
            const indexToRemove = fields.findIndex(f => f.employeeId === splitToRemove.employeeId);
            if (indexToRemove > -1) {
                remove(indexToRemove);
            }
        });

        // Add new employees
        const newEmployeeIds = employeeIds.filter(id => !existingEmployeeIds.includes(id));
        newEmployeeIds.forEach(id => {
            append({ employeeId: id, amount: 0 });
        });
        
        // This is a workaround to ensure the state updates before we distribute the amount
        setTimeout(() => {
            const updatedSplits = getValues('splits');
            const totalAmount = getValues('amount');
            if (updatedSplits.length > 0) {
                 const amountPerPerson = totalAmount / updatedSplits.length;
                 updatedSplits.forEach((_, index) => {
                    setValue(`splits.${index}.amount`, amountPerPerson);
                });
            }
        }, 0);
    }, [append, fields, getValues, remove, setValue]);
    
     useEffect(() => {
        const subscription = watch((value, { name, type }) => {
            if (name === 'amount' && type === 'change') {
                distributeAmountEqually();
            }
        });
        return () => subscription.unsubscribe();
    }, [watch, distributeAmountEqually]);


    async function onSubmit(values: EditTransactionFormValues) {
        if (amountMismatch) {
            toast({
                variant: 'destructive',
                title: 'Amount Mismatch',
                description: 'The total of all splits must equal the master transaction amount.',
            });
            return;
        }

        setIsLoading(true);

        const [hours, minutes] = values.time.split(':').map(Number);
        const combinedDateTime = new Date(values.date);
        combinedDateTime.setHours(hours, minutes);

        const currentCategoryOptions = values.type === 'Credit' ? creditCategories : debitCategories;
        const finalCategoryId = values.categoryId === 'uncategorized' ? undefined : values.categoryId;
        const selectedCategory = currentCategoryOptions.find(c => c.id === finalCategoryId);
        
        const masterData = {
            type: values.type,
            note: values.note,
            date: combinedDateTime.toISOString(),
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        };

        const splitsData: TransactionSplit[] = values.splits.map(s => ({
            employeeId: s.employeeId,
            amount: s.amount,
        }));
        
        updateAndSplitTransaction(transactionId as string, masterData, splitsData);
        
        toast({
            title: `Transaction Split`,
            description: `The transaction has been successfully updated and split.`,
        });
        
        setIsLoading(false);
        router.back();
    }


    if (!transaction) {
        return (
             <div className="flex flex-col items-center justify-center min-h-[70vh] text-center">
                 <h1 className="text-2xl font-bold">Transaction Not Found</h1>
                 <p className="text-muted-foreground">The transaction you are looking for does not exist.</p>
                 <Button onClick={() => router.push('/')} className="mt-4">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go to Dashboard
                 </Button>
            </div>
        )
    }

    return (
    <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft/>
            </Button>
            <div>
                <h1 className="text-xl font-bold font-headline">Split Transaction</h1>
                <p className="text-xs text-muted-foreground">Modify, re-assign, and split this transaction.</p>
            </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Master Details</CardTitle>
                    <CardDescription>Changes here will apply to all splits.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                       <FormField
                        control={control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Credit">Credit</SelectItem>
                                <SelectItem value="Debit">Debit</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                       <FormField
                          control={control}
                          name="amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Amount</FormLabel>
                               <div className="relative">
                                 <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                 <FormControl>
                                    <Input type="number" placeholder="0.00" className="pl-8" {...field} step="0.01"/>
                                </FormControl>
                               </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                     <FormField
                        control={control}
                        name="categoryId"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a category..." />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {categoryOptions.map(cat => {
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
                                  <SelectItem value="uncategorized">
                                    <div className="flex items-center gap-2">
                                        <Tag className="h-4 w-4"/>
                                        <span>Uncategorized</span>
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                     <div className="grid grid-cols-2 gap-4">
                       <FormField
                        control={control}
                        name="date"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Date</FormLabel>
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
                                      format(field.value, "PP")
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
                       <FormField
                          control={control}
                          name="time"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Time</FormLabel>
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
                    <FormField
                      control={control}
                      name="note"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Note / Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={`e.g. Weekly Salary`}
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Transaction Splits</CardTitle>
                            <CardDescription>Assign portions of the total amount to employees.</CardDescription>
                        </div>
                         <MultiSelect
                            options={employeeOptions}
                            onValueChange={addEmployeeSplits}
                            defaultValue={fields.map(f => f.employeeId)}
                            placeholder="Add Employees to Split"
                            variant="inverted"
                            animation={2}
                            maxCount={1}
                        />
                    </div>
                </CardHeader>
                <CardContent className="space-y-2">
                    {fields.map((field, index) => (
                        <div key={field.id} className="flex items-center gap-2 p-2 border rounded-lg">
                            <div className="flex-1">
                                <Controller
                                    control={control}
                                    name={`splits.${index}.employeeId`}
                                    render={({ field: controllerField }) => (
                                        <Select onValueChange={controllerField.onChange} value={controllerField.value}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select employee..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {employeeOptions.map(opt => (
                                                    <SelectItem key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="w-32">
                                <FormField
                                    control={control}
                                    name={`splits.${index}.amount`}
                                    render={({ field: controllerField }) => (
                                        <div className="relative">
                                            <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                type="number" 
                                                className="pl-8 text-right" 
                                                step="0.01"
                                                {...controllerField}
                                            />
                                        </div>
                                    )}
                                />
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                                <Trash2 className="h-4 w-4 text-destructive"/>
                            </Button>
                        </div>
                    ))}
                    <Separator/>
                    <div className="flex justify-between items-center text-sm font-medium p-2">
                        <span>Total Split Amount:</span>
                        <span className={cn("font-mono", amountMismatch && "text-destructive")}>₹{totalSplitAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    {amountMismatch && (
                         <div className="flex items-center gap-2 text-xs text-destructive p-2 bg-destructive/10 rounded-lg">
                            <AlertTriangle className="h-4 w-4"/>
                            <span>Total of splits (₹{totalSplitAmount.toFixed(2)}) does not match master amount (₹{masterAmount.toFixed(2)}).</span>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isLoading || amountMismatch} className="w-full">
                        {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <GitMerge className="mr-2 h-4 w-4" />
                        )}
                        Confirm Split
                    </Button>
                </CardFooter>
            </Card>

          </form>
        </Form>
    </div>
  );
}
    

    