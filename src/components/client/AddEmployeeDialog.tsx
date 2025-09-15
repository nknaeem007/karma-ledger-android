
"use client";

import { useState, useContext, useEffect, memo } from 'react';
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
import { Loader2, Plus, Users, Paperclip } from 'lucide-react';
import { EmployeeContext } from '@/context/EmployeeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  mobileNumber: z.string().optional(),
  company: z.string().optional(),
  group: z.string().optional(),
  notes: z.string().optional(),
  avatarFile: z.instanceof(File).optional(),
});

type AddEmployeeDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
};

const FormFields = ({ form }: { form: any }) => (
    <div className="space-y-4">
        <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Full Name</FormLabel>
            <FormControl>
                <Input placeholder="e.g. Ramesh Kumar" {...field} />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
        <FormField
        control={form.control}
        name="mobileNumber"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Mobile Number (Optional)</FormLabel>
            <FormControl>
                <Input placeholder="e.g. 9876543210" {...field} />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
        <FormField
        control={form.control}
        name="avatarFile"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Profile Photo (Optional)</FormLabel>
                <div className="relative">
                <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <FormControl>
                    <Input 
                        type="file" 
                        className="pl-8 file:text-foreground" 
                        accept="image/*"
                        onChange={(e) => field.onChange(e.target.files?.[0])} 
                    />
                </FormControl>
            </div>
            <FormMessage />
            </FormItem>
        )}
        />
        <FormField
        control={form.control}
        name="company"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Company (Optional)</FormLabel>
            <FormControl>
                <Input placeholder="e.g. BuildCo" {...field} />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
        <FormField
        control={form.control}
        name="group"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Group / Team (Optional)</FormLabel>
            <FormControl>
                <Input placeholder="e.g. Team A" {...field} />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
        <FormField
        control={form.control}
        name="notes"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Notes (Optional)</FormLabel>
            <FormControl>
                <Textarea
                placeholder="Any additional notes about the employee."
                className="resize-none"
                {...field}
                />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
    </div>
);


function AddEmployeeDialogComponent({ open: openProp, onOpenChange, trigger: triggerProp }: AddEmployeeDialogProps) {
  const { toast } = useToast();
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { addEmployee } = useContext(EmployeeContext);
  const isMobile = useIsMobile();

  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      mobileNumber: '',
      company: '',
      group: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset();
    }
  }, [open, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    
    try {
        addEmployee(values);
        toast({
          title: 'Employee Added',
          description: `${values.name} has been successfully added.`,
        });
        setOpen(false);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Failed to add employee',
            description: 'An unexpected error occurred.',
        });
    } finally {
        setIsLoading(false);
    }
  }

  const trigger = triggerProp ?? (
      <Button>
        <Plus className="mr-2 h-4 w-4" /> Add Employee
      </Button>
  );

  if (isMobile) {
     return (
        <Sheet open={open} onOpenChange={setOpen}>
           <SheetTrigger asChild>
                {triggerProp ? <div className="w-full">{trigger}</div> : trigger}
            </SheetTrigger>
           <SheetContent side="bottom" className="flex h-svh flex-col p-0">
                <SheetHeader className="text-left p-4">
                    <SheetTitle>Add New Employee</SheetTitle>
                    <SheetDescription>
                        Enter the details of the new employee below. Only name is required.
                    </SheetDescription>
                </SheetHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                        <ScrollArea className="flex-1 px-4">
                            <div className="pb-4">
                                <FormFields form={form} />
                            </div>
                        </ScrollArea>
                        <SheetFooter className="p-4 bg-background border-t">
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                <Users className="mr-2 h-4 w-4" />
                                )}
                                Save Employee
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
      <DialogTrigger asChild>
        {triggerProp ? <div>{trigger}</div> : trigger}
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg">Add New Employee</DialogTitle>
          <DialogDescription>
            Enter the details of the new employee below. Only name is required.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                 <div className="py-4">
                    <FormFields form={form} />
                 </div>
                <DialogFooter>
                    <Button type="submit" disabled={isLoading} className="w-full">
                        {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                        <Users className="mr-2 h-4 w-4" />
                        )}
                        Save Employee
                    </Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const MemoizedAddEmployeeDialog = memo(AddEmployeeDialogComponent);
MemoizedAddEmployeeDialog.displayName = "AddEmployeeDialog";

export default MemoizedAddEmployeeDialog;
