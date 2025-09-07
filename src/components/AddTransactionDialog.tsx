
"use client";

import { useState, useContext, useEffect, memo } from 'react';
import { useForm, Controller } from 'react-hook-form';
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
import { Loader2, Plus, Minus, Paperclip, IndianRupee, Calendar as CalendarIcon, Clock, Tag, Save } from 'lucide-react';
import { EmployeeContext, Transaction, NewTransactionData } from '@/context/EmployeeContext';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { Calendar } from './ui/calendar';
import { MultiSelect } from './ui/multi-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { ScrollArea } from './ui/scroll-area';


const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.date({ required_error: "Please select a date."}),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().min(2, { message: 'Note must be at least 2 characters.' }),
  attachment: z.any().optional(),
  categoryId: z.string().optional(),
});


type AddTransactionDialogProps = {
  type: 'Credit' | 'Debit';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  employeeId?: string;
  transactionToEdit?: Transaction | null;
};

function AddTransactionDialogComponent({ type, open: openProp, onOpenChange, trigger: triggerProp, employeeId, transactionToEdit }: AddTransactionDialogProps) {
  const { toast } = useToast();
  const { employees, addTransaction, updateTransaction, creditCategories, debitCategories } = useContext(EmployeeContext);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const isEditMode = !!transactionToEdit;

  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const employeeOptions = employees.map(e => ({ value: e.id, label: e.name }));
  

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeIds: employeeId ? [employeeId] : [],
      type: type,
      amount: 0,
      note: '',
      date: new Date(),
      time: format(new Date(), "HH:mm"),
      categoryId: 'uncategorized',
    },
  });

  const watchedType = form.watch('type');
  const categoryOptions = watchedType === 'Credit' ? creditCategories : debitCategories;


  useEffect(() => {
    if (open) {
        if (isEditMode && transactionToEdit) {
            const transactionDate = parseISO(transactionToEdit.date);
            form.reset({
                employeeIds: [transactionToEdit.employeeId],
                type: transactionToEdit.type,
                amount: transactionToEdit.amount,
                note: transactionToEdit.note,
                date: transactionDate,
                time: format(transactionDate, "HH:mm"),
                categoryId: transactionToEdit.categoryId || 'uncategorized',
            });
        } else {
            form.reset({
                employeeIds: employeeId ? [employeeId] : [],
                type: type,
                amount: 0,
                note: '',
                date: new Date(),
                time: format(new Date(), "HH:mm"),
                categoryId: 'uncategorized',
            });
        }
    }
  }, [transactionToEdit, isEditMode, open, form, employeeId, type]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);

    const currentCategoryOptions = values.type === 'Credit' ? creditCategories : debitCategories;
    const finalCategoryId = values.categoryId === 'uncategorized' ? undefined : values.categoryId;
    const selectedCategory = currentCategoryOptions.find(c => c.id === finalCategoryId);
    
    if (isEditMode && transactionToEdit) {
         const updatedTransaction: Transaction = {
            ...transactionToEdit,
            type: values.type,
            amount: values.amount,
            note: values.note,
            date: combinedDateTime.toISOString(),
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        };
        updateTransaction(updatedTransaction);
         toast({
            title: 'Transaction Updated',
            description: `The transaction has been successfully updated.`,
        });
    } else {
        const newTransactions: NewTransactionData[] = values.employeeIds.map(employeeId => ({
            employeeId: employeeId,
            type: values.type,
            amount: values.amount,
            note: values.note,
            attachment: values.attachment,
            date: combinedDateTime.toISOString(),
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        }));
        
        addTransaction(newTransactions);
        
        toast({
            title: `Bulk Transaction Added`,
            description: `${values.type} of ₹${values.amount} for ${values.employeeIds.length} employees has been recorded.`,
        });
    }
    
    setIsLoading(false);
    setOpen(false);
  }

  const isCredit = form.watch('type') === 'Credit';

  const trigger = triggerProp ? (
     <div onClick={() => setOpen(true)}>{triggerProp}</div>
  ) : (
      <DialogTrigger asChild>
        <Button variant={type === 'Credit' ? 'default' : 'destructive'} onClick={() => setOpen(true)}>
            {type === 'Credit' ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />}
            Add {type}
        </Button>
      </DialogTrigger>
  );


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isEditMode && trigger}
      <DialogContent className="max-w-sm grid-rows-[auto_1fr_auto] max-h-[90vh] p-4">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit' : 'Add'} Transaction</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details of the transaction.' : `Record a new transaction. Fill in the details below.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="h-full flex flex-col">
            <ScrollArea className="pr-2 -mr-2">
              <div className="space-y-2">
                {!isEditMode ? (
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
                ) : (
                     <FormField
                        control={form.control}
                        name="employeeIds"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Employee</FormLabel>
                            <FormControl>
                                <Input value={employees.find(e => e.id === field.value?.[0])?.name || ''} disabled />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem className="space-y-1">
                      <FormLabel>Transaction Type</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="grid grid-cols-2 gap-2"
                        >
                          <FormItem>
                            <FormControl>
                              <RadioGroupItem value="Credit" id="credit" className="sr-only" />
                            </FormControl>
                            <FormLabel htmlFor="credit" className={cn(
                                "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground text-sm",
                                field.value === 'Credit' && "border-green-500"
                            )}>
                                <Plus className="mb-1 h-4 w-4 text-green-500"/>
                                Credit
                            </FormLabel>
                          </FormItem>
                          <FormItem>
                            <FormControl>
                                <RadioGroupItem value="Debit" id="debit" className="sr-only" />
                            </FormControl>
                             <FormLabel htmlFor="debit" className={cn(
                                "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground text-sm",
                                field.value === 'Debit' && "border-red-500"
                            )}>
                                <Minus className="mb-1 h-4 w-4 text-red-500"/>
                                Debit
                            </FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Amount</FormLabel>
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
                            <FormLabel className="text-xs">Category</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {categoryOptions.map(cat => (
                                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                ))}
                                 <SelectItem value="uncategorized">Uncategorized</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <div className="grid grid-cols-2 gap-2">
                   <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel className="text-xs">Date</FormLabel>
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
                      control={form.control}
                      name="time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Time</FormLabel>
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
                  control={form.control}
                  name="note"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Note / Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={`e.g. ${isCredit ? 'Weekly Salary' : 'Advance for expenses'}`}
                          className="resize-none"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="attachment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Attachment (Optional)</FormLabel>
                       <div className="relative">
                         <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                         <FormControl>
                            <Input type="file" className="pl-8 file:text-foreground text-xs" onChange={(e) => field.onChange(e.target.files?.[0])} />
                        </FormControl>
                       </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </ScrollArea>
             <DialogFooter className="pt-2 border-t mt-2">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : isEditMode ? (
                  <Save className="mr-2 h-4 w-4" />
                ) : (
                  isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                )}
                {isEditMode ? 'Save Changes' : `Confirm ${form.getValues('type')}`}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export const AddTransactionDialog = memo(AddTransactionDialogComponent);

    