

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
import { Loader2, Plus, Users, Paperclip, Edit } from 'lucide-react';
import { EmployeeContext, Employee, NewEmployeeData } from '@/context/EmployeeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';
import { Progress } from '../ui/progress';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  mobileNumber: z.string().optional(),
  company: z.string().optional(),
  group: z.string().optional(),
  notes: z.string().optional(),
  avatarFile: z.any().optional(),
});

type AddEmployeeDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  employee?: Employee;
};

const FormFields = ({ form, onUploadProgress }: { form: any, onUploadProgress: (progress: number | null) => void; }) => {
    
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
        render={({ field: { onChange, value, ...rest }}) => (
            <FormItem>
            <FormLabel>Profile Photo (Optional)</FormLabel>
                <div className="relative">
                <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <FormControl>
                    <Input 
                        type="file" 
                        className="pl-8 file:text-foreground" 
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, onChange)}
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
}


function AddEmployeeDialogComponent({ open: openProp, onOpenChange, trigger: triggerProp, employee }: AddEmployeeDialogProps) {
  const { toast } = useToast();
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { addEmployee, updateEmployee } = useContext(EmployeeContext);
  const isMobile = useIsMobile();

  const isEditMode = !!employee;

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
    if (open) {
        if(isEditMode) {
             form.reset({
                name: employee.name,
                mobileNumber: employee.mobileNumber,
                company: employee.company,
                group: employee.group,
                notes: employee.notes,
                avatarFile: undefined
             });
        } else {
            form.reset({
              name: '',
              mobileNumber: '',
              company: '',
              group: '',
              notes: '',
              avatarFile: undefined
            });
        }
        setUploadProgress(null);
    }
  }, [open, form, isEditMode, employee]);

  const onUploadProgress = (progress: number | null) => {
    setUploadProgress(progress);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    
    try {
        if(isEditMode) {
            await updateEmployee(employee.id, values, onUploadProgress);
            toast({
                title: 'Employee Updated',
                description: `${values.name} has been successfully updated.`,
            });
        } else {
            await addEmployee(values, onUploadProgress);
            toast({
              title: 'Employee Added',
              description: `${values.name} has been successfully added.`,
            });
        }
        setOpen(false);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: `Failed to ${isEditMode ? 'update' : 'add'} employee`,
            description: 'An unexpected error occurred.',
        });
    } finally {
        setIsLoading(false);
        setUploadProgress(null);
    }
  }

  const trigger = triggerProp ?? (
      <Button>
        <Plus className="mr-2 h-4 w-4" /> Add Employee
      </Button>
  );

  const title = isEditMode ? 'Edit Employee' : 'Add New Employee';
  const description = isEditMode ? `Update the details for ${employee.name}.` : 'Enter the details of the new employee below.';
  const buttonText = isEditMode ? 'Save Changes' : 'Save Employee';
  const ButtonIcon = isEditMode ? Edit : Users;

  const formContent = (
    <>
      <FormFields form={form} onUploadProgress={setUploadProgress} />
      {uploadProgress !== null && (
        <div className="space-y-2 mt-4">
          <Label>Upload Progress</Label>
          <Progress value={uploadProgress} className="w-full" />
          <p className="text-xs text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
        </div>
      )}
    </>
  );

  if (isMobile) {
     return (
        <Sheet open={open} onOpenChange={setOpen}>
           <SheetTrigger asChild>
                {triggerProp ? <div className="w-full">{trigger}</div> : trigger}
            </SheetTrigger>
           <SheetContent side="bottom" className="flex h-svh flex-col p-0">
                <SheetHeader className="text-left p-4">
                    <SheetTitle>{title}</SheetTitle>
                    <SheetDescription>{description}</SheetDescription>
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
                                <ButtonIcon className="mr-2 h-4 w-4" />
                                )}
                                {buttonText}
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
          <DialogTitle className="text-lg">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                 <div className="py-4">
                   {formContent}
                 </div>
                <DialogFooter>
                    <Button type="submit" disabled={isLoading} className="w-full">
                        {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                        <ButtonIcon className="mr-2 h-4 w-4" />
                        )}
                        {buttonText}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default memo(AddEmployeeDialogComponent);
