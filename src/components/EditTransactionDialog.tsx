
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
import { Loader2, IndianRupee, Clock, Edit, Tag, icons, Paperclip, Upload, Calendar as CalendarIcon } from 'lucide-react';
import type { Transaction, UpdateTransactionData } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { ScrollArea } from './ui/scroll-area';


const formSchema = z.object({
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.date({ required_error: "Please select a date." }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().min(2, { message: 'Note must be at least 2 characters.' }),
  categoryId: z.string().optional(),
  attachmentFile: z.any().optional(),
});


type EditTransactionDialogProps = {
  transaction: Transaction;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function EditTransactionDialog({ transaction, open, onOpenChange }: EditTransactionDialogProps) {
  const { toast } = useToast();
  const { updateTransaction } = useTransactionContext();
  const { creditCategories, debitCategories } = useSettingsContext();
  const [isLoading, setIsLoading] = useState(false);
  
  const transactionDate = typeof transaction.date === 'string' ? parseISO(transaction.date) : transaction.date;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        type: transaction.type,
        amount: transaction.amount || 0,
        note: transaction.note || '',
        date: transactionDate,
        time: format(transactionDate, "HH:mm"),
        categoryId: transaction.categoryId || "uncategorized",
        attachmentFile: undefined,
    },
  });
  
  const watchedType = form.watch('type');
  const categoryOptions = watchedType === 'Credit' ? creditCategories : debitCategories;


  useEffect(() => {
    if (open) {
      const dateToSet = typeof transaction.date === 'string' ? parseISO(transaction.date) : transaction.date;
      form.reset({
        type: transaction.type,
        amount: transaction.amount || 0,
        note: transaction.note || '',
        date: dateToSet,
        time: format(dateToSet, "HH:mm"),
        categoryId: transaction.categoryId || "uncategorized",
        attachmentFile: undefined,
      });
    }
  }, [open, form, transaction]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);

    const currentCategoryOptions = values.type === 'Credit' ? creditCategories : debitCategories;
    const finalCategoryId = values.categoryId === 'uncategorized' ? undefined : values.categoryId;
    const selectedCategory = currentCategoryOptions.find(c => c.id === finalCategoryId);
    
    const updatedTransaction: UpdateTransactionData = {
        id: transaction.id,
        employeeId: transaction.employeeId,
        ...values,
        date: combinedDateTime.toISOString(),
        categoryId: selectedCategory?.id,
        categoryName: selectedCategory?.name,
        categoryIcon: selectedCategory?.icon,
        categoryColor: selectedCategory?.color,
    };
    
    await updateTransaction(updatedTransaction);
    
    toast({
        title: `Transaction Updated`,
        description: `The transaction has been successfully updated.`,
    });
    
    setIsLoading(false);
    onOpenChange?.(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md flex flex-col max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Edit Transaction</DialogTitle>
          <DialogDescription className="text-sm">
            Make changes to this transaction.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-hidden -mx-6 px-6">
            <ScrollArea className="h-full pr-1">
                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" id="edit-transaction-form">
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
                                    <Input type="number" placeholder="0.00" className="pl-8" {...field} step="0.01"/>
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
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a category..." />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {categoryOptions.map(cat => {
                                    const IconComponent = cat.icon ? icons[cat.icon as keyof typeof icons] : Tag;
                                    return (
                                        <SelectItem key={cat.id} value={cat.id}>
                                            <div className="flex items-center gap-2">
                                                <IconComponent className="h-4 w-4" style={{color: cat.color}}/>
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
                        control={form.control}
                        name="date"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>Date</FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button variant="outline" className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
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
                            placeholder={`e.g. Weekly Salary`}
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
                            <FormLabel>Attachment</FormLabel>
                                <div className="flex items-center gap-2">
                                    {transaction.attachmentDataUrl && !value && (
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground p-2 border rounded-md">
                                        <Paperclip className="h-4 w-4"/>
                                        <span>{transaction.attachmentName || 'Current Attachment'}</span>
                                    </div>
                                    )}
                                    <div className="relative flex-grow">
                                        <Button asChild variant="outline" size="sm" className="w-full justify-start text-muted-foreground font-normal">
                                            <Label className="flex items-center gap-2 cursor-pointer">
                                                <Upload className="h-4 w-4" />
                                                <span>{value ? value.name : 'Upload new file...'}</span>
                                                <FormControl>
                                                    <Input 
                                                        type="file" 
                                                        className="sr-only" 
                                                        accept="image/jpeg,image/png,application/pdf"
                                                        onChange={(e) => onChange(e.target.files?.[0])}
                                                    />
                                                </FormControl>
                                            </Label>
                                        </Button>
                                    </div>
                                </div>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </form>
                </Form>
            </ScrollArea>
        </div>
        <DialogFooter className="pt-4">
            <Button type="submit" form="edit-transaction-form" disabled={isLoading} className="w-full">
            {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Edit className="mr-2 h-4 w-4" />
            )}
            Save Changes
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
