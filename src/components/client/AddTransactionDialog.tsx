

"use client";

import React, { useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetTrigger
} from '@/components/ui/sheet';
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
import { Loader2, Plus, Minus, IndianRupee, Calendar as CalendarIcon, Clock, Tag, icons, Hash, Paperclip, Repeat } from 'lucide-react';
import { EmployeeContext, NewTransactionData } from '@/context/EmployeeContext';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import dynamic from 'next/dynamic';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';
import { Switch } from '../ui/switch';
import type { RecurringSettings } from '@/lib/types';


const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const recurringSchema = z.object({
  enabled: z.boolean().default(false),
  firstPaymentDate: z.string(),
  firstPaymentTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  numberOfInstallments: z.coerce.number().positive().optional(),
  frequency: z.enum(['weekly', '15-days', 'monthly']),
});

const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Please enter a valid date." }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().optional(),
  categoryId: z.string().optional(),
  counterValue: z.coerce.number().optional(),
  totalInstallments: z.coerce.number().optional(),
  attachmentFile: z.any().optional(),
  recurring: recurringSchema,
}).refine(data => {
    if (data.recurring?.enabled && (!data.recurring.numberOfInstallments || data.recurring.numberOfInstallments <= 0)) {
        return false;
    }
    return true;
}, {
    message: "Number of installments is required for recurring payments.",
    path: ["recurring.numberOfInstallments"],
});



type AddTransactionDialogProps = {
  type: 'Credit' | 'Debit';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  employeeId?: string;
  prefill?: {
    categoryId?: string;
    note?: string;
    amount?: number;
    totalInstallments?: number;
  }
};

const FormFields = React.memo(({ form, employeeOptions, categoryOptions }: { form: any, employeeOptions: any[], categoryOptions: any[] }) => {
    const isCredit = form.watch('type') === 'Credit';
    const watchedCategoryId = form.watch('categoryId');
    const selectedCategory = [...categoryOptions].find(c => c.id === watchedCategoryId);
    const showCounterSection = selectedCategory?.hasCounter;
    const recurringEnabled = form.watch('recurring.enabled');

    return (
        <div className="space-y-4">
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
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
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
            </div>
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
            {showCounterSection && (
                 <div className="p-3 border rounded-lg space-y-3 bg-muted/30">
                     <div className="flex items-center justify-between">
                         <h3 className="text-sm font-medium flex items-center gap-2"><Repeat className="h-4 w-4"/> Recurring Transaction</h3>
                         <FormField
                            control={form.control}
                            name="recurring.enabled"
                            render={({ field }) => (
                                <FormItem>
                                    <FormControl>
                                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                     </div>
                     {recurringEnabled ? (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="recurring.firstPaymentDate"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>First Payment Date</FormLabel>
                                            <FormControl><Input type="date" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                 <FormField
                                    control={form.control}
                                    name="recurring.firstPaymentTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Time</FormLabel>
                                            <FormControl><Input type="time" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                             <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="recurring.numberOfInstallments"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>No. of Installments</FormLabel>
                                        <div className="relative">
                                            <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <FormControl>
                                                <Input type="number" placeholder="e.g., 12" className="pl-8" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || undefined)} />
                                            </FormControl>
                                        </div>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="recurring.frequency"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Frequency</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger><SelectValue placeholder="Select frequency..." /></SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="weekly">Weekly</SelectItem>
                                                    <SelectItem value="15-days">Every 15 Days</SelectItem>
                                                    <SelectItem value="monthly">Monthly</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                             </div>
                        </div>
                     ) : (
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="counterValue"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Installment No.</FormLabel>
                                    <div className="relative">
                                        <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <FormControl>
                                            <Input type="number" placeholder="Auto" className="pl-8" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || undefined)} />
                                        </FormControl>
                                    </div>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="totalInstallments"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Total Installments</FormLabel>
                                    <div className="relative">
                                        <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <FormControl>
                                            <Input type="number" placeholder="e.g., 12" className="pl-8" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || undefined)} />
                                        </FormControl>
                                    </div>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                        </div>
                     )}
                </div>
            )}
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note / Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={`e.g. ${isCredit ? 'Weekly Salary' : 'Advance'}`}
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
                name="attachmentFile"
                render={({ field: { onChange, value, ...rest }}) => (
                    <FormItem>
                    <FormLabel>Attachment (Optional)</FormLabel>
                        <div className="relative">
                        <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="file" 
                                className="pl-8 file:text-foreground" 
                                accept="image/jpeg,image/png,application/pdf"
                                onChange={(e) => onChange(e.target.files?.[0])}
                            />
                        </FormControl>
                    </div>
                    <FormMessage />
                    </FormItem>
                )}
            />
             <div className="grid grid-cols-2 gap-4">
               <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
               <FormField
                  control={form.control}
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
        </div>
    );
});
FormFields.displayName = 'FormFields';

const AddTransactionDialog = ({ type, open: openProp, onOpenChange, trigger: triggerProp, employeeId, prefill }: AddTransactionDialogProps) => {
  const { toast } = useToast();
  const { employees, addTransaction, creditCategories, debitCategories } = useContext(EmployeeContext);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const isMobile = useIsMobile();

  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const employeeOptions = useMemo(() => employees.map(e => ({ value: e.id, label: e.name })), [employees]);
  
  const defaultFormValues = {
      employeeIds: employeeId ? [employeeId] : [],
      type: type,
      amount: prefill?.amount || undefined,
      note: prefill?.note || '',
      date: format(new Date(), "yyyy-MM-dd"),
      time: format(new Date(), "HH:mm"),
      categoryId: prefill?.categoryId || "uncategorized",
      counterValue: undefined,
      totalInstallments: prefill?.totalInstallments || undefined,
      attachmentFile: undefined,
      recurring: {
        enabled: false,
        firstPaymentDate: format(new Date(), "yyyy-MM-dd"),
        firstPaymentTime: format(new Date(), "HH:mm"),
        numberOfInstallments: undefined,
        frequency: 'monthly' as 'monthly',
      }
  }

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultFormValues,
  });

  const watchedType = form.watch('type');
  const categoryOptions = useMemo(() => watchedType === 'Credit' ? creditCategories : debitCategories, [watchedType, creditCategories, debitCategories]);


  useEffect(() => {
    if (open) {
      form.reset({
        ...defaultFormValues,
        employeeIds: employeeId ? [employeeId] : [],
        type: type,
        amount: prefill?.amount,
        note: prefill?.note || '',
        categoryId: prefill?.categoryId || 'uncategorized',
        totalInstallments: prefill?.totalInstallments,
      });
    } else {
        form.reset(defaultFormValues);
    }
  }, [open, form, employeeId, type, prefill]);

  const onSubmit = useCallback(async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = parseISO(values.date);
    combinedDateTime.setHours(hours, minutes);

    const currentCategoryOptions = values.type === 'Credit' ? creditCategories : debitCategories;
    const finalCategoryId = values.categoryId === 'uncategorized' ? undefined : values.categoryId;
    const selectedCategory = currentCategoryOptions.find(c => c.id === finalCategoryId);
    
    try {
        await addTransaction({
            ...values,
            date: combinedDateTime.toISOString(),
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        });
        
        toast({
            title: `Transaction Added`,
            description: `${values.type} of ₹${values.amount} for ${values.employeeIds.length} employees has been recorded.`,
        });
        setOpen(false);
    } catch(error) {
         toast({
            variant: 'destructive',
            title: 'Failed to add transaction',
            description: 'An unexpected error occurred.',
        });
    } finally {
        setIsLoading(false);
    }
  }, [addTransaction, toast, setOpen, creditCategories, debitCategories]);

  const isCredit = form.watch('type') === 'Credit';

  const trigger = triggerProp ? (
     <div onClick={() => setOpen(true)}>{triggerProp}</div>
  ) : (
      <Button variant={type === 'Credit' ? 'default' : 'destructive'} onClick={() => setOpen(true)}>
            {type === 'Credit' ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />}
            Add {type}
      </Button>
  );
  
  const formContent = <FormFields form={form} employeeOptions={employeeOptions} categoryOptions={categoryOptions} />;

  if(isMobile) {
      return (
        <Sheet open={open} onOpenChange={setOpen}>
           <SheetTrigger asChild>
                {triggerProp ? <div className="w-full">{trigger}</div> : trigger}
            </SheetTrigger>
           <SheetContent side="bottom" className="flex h-svh flex-col p-0">
                <SheetHeader className="text-left p-4">
                    <SheetTitle>Add Transaction</SheetTitle>
                    <SheetDescription>
                         Record a new transaction for one or more employees.
                    </SheetDescription>
                </SheetHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                        <ScrollArea className="flex-1 px-4">
                            <div className="pb-4">
                                {formContent}
                            </div>
                        </ScrollArea>
                        <SheetFooter className="p-4 bg-background border-t">
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                                )}
                                Confirm Transaction
                            </Button>
                        </SheetFooter>
                    </form>
                </Form>
            </SheetContent>
        </Sheet>
      )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
          <DialogDescription className="text-sm">
            Record a new transaction for one or more employees.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             {formContent}
            <DialogFooter className="pt-4">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                )}
                Confirm Transaction
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
export default React.memo(AddTransactionDialog);

    