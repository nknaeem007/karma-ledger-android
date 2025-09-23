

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
  SheetTrigger,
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
import { Loader2, Plus, Minus, IndianRupee, Tag, icons, Paperclip, Clock, Calendar, Repeat } from 'lucide-react';
import { EmployeeContext, NewTransactionData } from '@/context/EmployeeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import dynamic from 'next/dynamic';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';
import { Switch } from '../ui/switch';
import { format } from 'date-fns';

const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });

const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  note: z.string().optional(),
  categoryId: z.string().optional(),
  attachmentFile: z.any().optional(),
  isRecurring: z.boolean(),
  installments: z.coerce.number().optional(),
  frequency: z.enum(['default', 'daily', 'weekly', 'every_15_days', 'monthly']).optional(),
  startDate: z.string().optional(),
  startTime: z.string().optional(),
}).refine(data => {
    if (data.isRecurring) {
        return data.installments && data.installments > 0 && data.frequency && data.startDate && data.startTime;
    }
    return true;
}, {
    message: "Recurring fields are required when enabled.",
    path: ["isRecurring"],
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
  }
};

const FormFields = React.memo(({ form, employeeOptions, categoryOptions }: { form: any, employeeOptions: any[], categoryOptions: any[] }) => {
    const isCredit = form.watch('type') === 'Credit';
    const isRecurring = form.watch('isRecurring');
    const selectedCategoryId = form.watch('categoryId');
    const { debitCategories } = useContext(EmployeeContext);
    
    const showRecurring = useMemo(() => {
        if(isCredit) return false;
        const category = debitCategories.find(c => c.id === selectedCategoryId);
        return category?.hasCounter;
    }, [isCredit, selectedCategoryId, debitCategories]);

    useEffect(() => {
        if (!showRecurring) {
            form.setValue('isRecurring', false);
        }
    }, [showRecurring, form]);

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
                            <Input type="number" placeholder="0.00" className="pl-8" {...field} value={field.value || ''} />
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
            {showRecurring && (
                 <div className="space-y-4 p-4 border rounded-lg">
                    <FormField
                        control={form.control}
                        name="isRecurring"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between">
                                <FormLabel>Recurring Transaction</FormLabel>
                                <FormControl>
                                    <Switch
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                    {isRecurring && (
                        <>
                             <div className="grid grid-cols-2 gap-4">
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
                                                <SelectItem value="default">Default</SelectItem>
                                                <SelectItem value="weekly">Weekly</SelectItem>
                                                <SelectItem value="every_15_days">Every 15 Days</SelectItem>
                                                <SelectItem value="monthly">Monthly</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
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
                        </>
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
      amount: prefill?.amount || 0,
      note: prefill?.note || '',
      categoryId: prefill?.categoryId || "uncategorized",
      attachmentFile: undefined,
      isRecurring: false,
      installments: 12,
      frequency: 'default' as const,
      startDate: format(new Date(), "yyyy-MM-dd"),
      startTime: format(new Date(), "HH:mm"),
  };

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
        amount: prefill?.amount || 0,
        note: prefill?.note || '',
        categoryId: prefill?.categoryId || 'uncategorized',
      });
    } else {
        form.reset(defaultFormValues);
    }
  }, [open, form, employeeId, type, prefill]);

  const onSubmit = useCallback(async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);

    try {
        const transactionPayload: NewTransactionData = {
            ...values,
            date: new Date().toISOString(),
        };

        if(values.isRecurring) {
            transactionPayload.recurring = {
                isRecurring: true,
                installments: values.installments!,
                frequency: values.frequency!,
                scheduleType: 'default', // For now, only default is supported via this dialog
                startDate: values.startDate!,
                startTime: values.startTime!,
            }
        }
        
        await addTransaction(transactionPayload);
        
        const numEmployees = values.employeeIds.length;
        
        toast({
            title: 'Transaction Added',
            description: `${values.type} of ₹${values.amount} for ${numEmployees} employee${numEmployees > 1 ? 's' : ''} has been recorded.`,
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
  }, [addTransaction, toast, setOpen]);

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
           {triggerProp ? <div className="w-full">{triggerProp}</div> : <SheetTrigger asChild>{trigger}</SheetTrigger>}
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
      {triggerProp ? <div className="w-full">{triggerProp}</div> : <DialogTrigger asChild>{trigger}</DialogTrigger>}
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
