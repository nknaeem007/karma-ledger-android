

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
import { Loader2, Plus, Minus, IndianRupee, Calendar as CalendarIcon, Clock, Tag, icons, Hash, Paperclip, Upload } from 'lucide-react';
import { EmployeeContext, NewTransactionData } from '@/context/EmployeeContext';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar } from '../ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import dynamic from 'next/dynamic';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';
import { Progress } from '../ui/progress';
import { Label } from '../ui/label';

const MultiSelect = dynamic(() => import('@/components/ui/multi-select'), { ssr: false });


const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee."),
  type: z.enum(['Credit', 'Debit']),
  amount: z.coerce.number().positive({ message: 'Amount must be positive.' }),
  date: z.date({ required_error: "Please select a date."}),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  note: z.string().optional(),
  categoryId: z.string().optional(),
  totalInstallments: z.coerce.number().optional(),
  attachmentFile: z.any().optional(),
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

const FormFields = ({ form, employeeOptions, categoryOptions, onUploadProgress }: { form: any, employeeOptions: any[], categoryOptions: any[], onUploadProgress: (progress: number | null) => void; }) => {
    const isCredit = form.watch('type') === 'Credit';
    const watchedCategoryId = form.watch('categoryId');
    const selectedCategory = [...categoryOptions].find(c => c.id === watchedCategoryId);
    const showRecurringSection = selectedCategory?.hasCounter;
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldOnChange: (file: File | undefined) => void) => {
        const file = e.target.files?.[0];
        if (file) {
            onUploadProgress(0); // Reset progress
            fieldOnChange(file);
        } else {
            onUploadProgress(null);
            fieldOnChange(undefined);
        }
    };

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
            {showRecurringSection && (
                <div className="p-3 border rounded-lg space-y-3">
                     <h3 className="text-sm font-medium">Recurring Transaction</h3>
                    <FormField
                      control={form.control}
                      name="totalInstallments"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Installments (Optional)</FormLabel>
                           <div className="relative">
                             <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                             <FormControl>
                                <Input type="number" placeholder="e.g., 12" className="pl-8" {...field} />
                            </FormControl>
                           </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                name="attachmentFile"
                render={({ field: { onChange, value, ...rest }}) => (
                    <FormItem>
                        <FormLabel>Attachment (Optional)</FormLabel>
                        <div className="flex items-center gap-2">
                            <div className="relative flex-grow">
                                <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    readOnly
                                    className="pl-8"
                                    placeholder={value?.name || "No file selected"}
                                />
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="mr-2 h-4 w-4" />
                                Upload
                            </Button>
                            <FormControl className="sr-only">
                                <Input 
                                    {...rest}
                                    ref={fileInputRef}
                                    type="file" 
                                    onChange={(e) => handleFileChange(e, onChange)}
                                />
                            </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
    );
};

function AddTransactionDialogComponent({ type, open: openProp, onOpenChange, trigger: triggerProp, employeeId, prefill }: AddTransactionDialogProps) {
  const { toast } = useToast();
  const { employees, addTransaction, creditCategories, debitCategories } = useContext(EmployeeContext);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const isMobile = useIsMobile();

  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const employeeOptions = employees.map(e => ({ value: e.id, label: e.name }));
  

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeIds: employeeId ? [employeeId] : [],
      type: type,
      amount: prefill?.amount || 0,
      note: prefill?.note || '',
      date: new Date(),
      time: format(new Date(), "HH:mm"),
      categoryId: prefill?.categoryId || "uncategorized",
      totalInstallments: prefill?.totalInstallments || 0,
      attachmentFile: undefined,
    },
  });

  const watchedType = form.watch('type');
  const categoryOptions = watchedType === 'Credit' ? creditCategories : debitCategories;


  useEffect(() => {
    if (open) {
      form.reset({
        employeeIds: employeeId ? [employeeId] : [],
        type: type,
        amount: prefill?.amount || 0,
        note: prefill?.note || '',
        date: new Date(),
        time: format(new Date(), "HH:mm"),
        categoryId: prefill?.categoryId || 'uncategorized',
        totalInstallments: prefill?.totalInstallments || 0,
        attachmentFile: undefined,
      });
      setUploadProgress(null);
    }
  }, [open, form, employeeId, type, prefill]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);

    let finalCategoryId = values.categoryId;
    if (values.type === 'Debit' && (!finalCategoryId || finalCategoryId === 'uncategorized')) {
      const advanceCategory = debitCategories.find(c => c.name.toLowerCase().includes('advance'));
      if (advanceCategory) {
        finalCategoryId = advanceCategory.id;
      }
    }

    const currentCategoryOptions = values.type === 'Credit' ? creditCategories : debitCategories;
    const selectedCategory = currentCategoryOptions.find(c => c.id === finalCategoryId);
    
    try {
        await addTransaction({
            ...values,
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            categoryIcon: selectedCategory?.icon,
            categoryColor: selectedCategory?.color,
        }, (progress) => {
            setUploadProgress(progress);
        });
        
        toast({
            title: `Bulk Transaction Added`,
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
        setUploadProgress(null);
    }
  }
  
  const onUploadProgress = (progress: number | null) => {
    setUploadProgress(progress);
  };

  const isCredit = form.watch('type') === 'Credit';

  const trigger = triggerProp ? (
     <div onClick={() => setOpen(true)}>{triggerProp}</div>
  ) : (
      <Button variant={type === 'Credit' ? 'default' : 'destructive'} onClick={() => setOpen(true)}>
            {type === 'Credit' ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />}
            Add {type}
      </Button>
  );
  
  const formAndProgress = (
    <>
      <FormFields form={form} employeeOptions={employeeOptions} categoryOptions={categoryOptions} onUploadProgress={onUploadProgress} />
      {uploadProgress !== null && (
        <div className="space-y-2 mt-4">
          <Label>Attachment Upload Progress</Label>
          <Progress value={uploadProgress} className="w-full" />
          <p className="text-xs text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
        </div>
      )}
    </>
  );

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
                                {formAndProgress}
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
             {formAndProgress}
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
}

export default memo(AddTransactionDialogComponent);
