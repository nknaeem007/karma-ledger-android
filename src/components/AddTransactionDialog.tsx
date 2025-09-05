
"use client";

import { useState, useContext, useEffect } from 'react';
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
import { Loader2, Plus, Minus, Paperclip, IndianRupee, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar } from './ui/calendar';
import { MultiSelect } from './ui/multi-select';


const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.date({ required_error: "Please select a date."}),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().min(2, { message: 'Note must be at least 2 characters.' }),
  attachment: z.any().optional(),
});

export type NewTransactionData = Omit<Transaction, 'id'>;

type AddTransactionDialogProps = {
  type: 'Credit' | 'Debit';
  onAddTransaction: (transaction: NewTransactionData) => void;
  useFab?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  employeeId?: string; // Optional: To pre-select employee
};

export function AddTransactionDialog({ type, onAddTransaction, useFab = false, open: openProp, onOpenChange, trigger: triggerProp, employeeId }: AddTransactionDialogProps) {
  const { toast } = useToast();
  const { employees } = useContext(EmployeeContext);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const employeeOptions = employees.map(e => ({ value: e.id, label: e.name }));

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeIds: employeeId ? [employeeId] : [],
      amount: 0,
      note: '',
      date: new Date(),
      time: format(new Date(), "HH:mm"),
    },
  });

  // If employeeId prop changes, or dialog opens, reset the form
  useEffect(() => {
    form.reset({
        employeeIds: employeeId ? [employeeId] : [],
        amount: 0,
        note: '',
        date: new Date(),
        time: format(new Date(), "HH:mm"),
    })
  }, [employeeId, open, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);
    
    values.employeeIds.forEach(employeeId => {
        const newTransaction: NewTransactionData = {
          employeeId: employeeId,
          amount: values.amount,
          note: values.note,
          attachment: values.attachment,
          type,
          date: combinedDateTime.toISOString(),
        };
        onAddTransaction(newTransaction);
    });
    
    setIsLoading(false);
    setOpen(false);

    toast({
      title: `Bulk Transaction Added`,
      description: `${type} of ₹${values.amount} for ${values.employeeIds.length} employees has been recorded.`,
    });
  }

  const isCredit = type === 'Credit';

  const trigger = triggerProp ? (
     <div onClick={() => setOpen(true)}>{triggerProp}</div>
  ) : useFab ? (
      <Button
        variant={isCredit ? 'default' : 'destructive'}
        className="rounded-full w-14 h-14 shadow-lg bg-green-500 hover:bg-green-600 text-white"
        size="icon"
        onClick={() => setOpen(true)}
      >
        {isCredit ? <Plus className="h-6 w-6" /> : <Minus className="h-6 w-6" />}
      </Button>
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
      {trigger}
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add {type}</DialogTitle>
          <DialogDescription>
            Record a new {type.toLowerCase()} transaction. Fill in the details below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="employeeIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employees</FormLabel>
                  <FormControl>
                    <MultiSelect
                        options={employeeOptions}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        placeholder="Select employees..."
                        variant="inverted"
                        animation={2}
                        maxCount={3}
                        disabled={!!employeeId}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (per employee)</FormLabel>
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
            <div className="grid grid-cols-2 gap-4">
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
                        <Input type="file" className="pl-8 file:text-foreground" onChange={(e) => field.onChange(e.target.files?.[0])} />
                    </FormControl>
                   </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  isCredit ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                )}
                Confirm {type}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
