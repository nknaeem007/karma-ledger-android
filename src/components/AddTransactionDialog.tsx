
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


const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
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
  const categoryOptions = type === 'Credit' ? creditCategories : debitCategories;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeIds: employeeId ? [employeeId] : [],
      amount: 0,
      note: '',
      date: new Date(),
      time: format(new Date(), "HH:mm"),
      categoryId: '',
    },
  });

  useEffect(() => {
    if (open) {
        if (isEditMode && transactionToEdit) {
            const transactionDate = parseISO(transactionToEdit.date);
            form.reset({
                employeeIds: [transactionToEdit.employeeId],
                amount: transactionToEdit.amount,
                note: transactionToEdit.note,
                date: transactionDate,
                time: format(transactionDate, "HH:mm"),
                categoryId: transactionToEdit.categoryId || '',
            });
        } else {
            form.reset({
                employeeIds: employeeId ? [employeeId] : [],
                amount: 0,
                note: '',
                date: new Date(),
                time: format(new Date(), "HH:mm"),
                categoryId: '',
            });
        }
    }
  }, [transactionToEdit, isEditMode, open, form, employeeId]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);

    const selectedCategory = categoryOptions.find(c => c.id === values.categoryId);
    
    if (isEditMode && transactionToEdit) {
         const updatedTransaction: Transaction = {
            ...transactionToEdit,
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
            amount: values.amount,
            note: values.note,
            attachment: values.attachment,
            type,
            date: combinedDateTime.toISOString(),
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        }));
        
        addTransaction(newTransactions);
        
        toast({
            title: `Bulk Transaction Added`,
            description: `${type} of ₹${values.amount} for ${values.employeeIds.length} employees has been recorded.`,
        });
    }
    
    setIsLoading(false);
    setOpen(false);
  }

  const isCredit = type === 'Credit';

  const trigger = triggerProp ? (
     <div onClick={() => setOpen(true)}>{triggerProp}</div>
  ) : (
      <DialogTrigger asChild>
        <Button variant={isCredit ? 'default' : 'destructive'} onClick={() => setOpen(true)}>
            {isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />}
            Add {type}
        </Button>
      </DialogTrigger>
  );


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isEditMode && trigger}
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit' : 'Add'} {type}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details of the transaction.' : `Record a new ${type.toLowerCase()} transaction. Fill in the details below.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <FormField
              control={form.control}
              name="employeeIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee</FormLabel>
                  <FormControl>
                    <MultiSelect
                        options={employeeOptions}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        placeholder="Select employee..."
                        variant="inverted"
                        animation={2}
                        maxCount={1}
                        disabled={true}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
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
                <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Category</FormLabel>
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
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            <div className="grid grid-cols-2 gap-3">
               <FormField
                control={form.control}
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
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note / Description</FormLabel>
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
                  <FormLabel>Attachment (Optional)</FormLabel>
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
            <DialogFooter className="pt-2">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : isEditMode ? (
                  <Save className="mr-2 h-4 w-4" />
                ) : (
                  isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                )}
                {isEditMode ? 'Save Changes' : `Confirm ${type}`}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export const AddTransactionDialog = memo(AddTransactionDialogComponent);
