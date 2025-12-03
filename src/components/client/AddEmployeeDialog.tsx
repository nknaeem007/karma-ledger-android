
"use client";

import React, { useState, useContext, useEffect, useCallback } from 'react';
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
import { Employee, NewEmployeeData } from '@/lib/types';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '../ui/scroll-area';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

const createFormSchema = (employees: Employee[], currentEmployeeId?: string) => {
    return z.object({
        name: z.string()
            .min(2, { message: 'Name must be at least 2 characters.' })
            .refine(
                (name) => {
                    if (!employees) return true;
                    const normalizedName = name.trim().toLowerCase();
                    return !employees.some(
                        (emp) =>
                            emp.id !== currentEmployeeId &&
                            emp.name.trim().toLowerCase() === normalizedName
                    );
                },
                { message: 'An employee with this name already exists.' }
            ),
        mobileNumber: z.string().optional(),
        company: z.string().optional(),
        group: z.string().optional(),
        notes: z.string().optional(),
        avatarFile: z.any().optional(),
        aadharFile: z.any().optional(),
    });
};

type AddEmployeeDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  employee?: Employee;
};

const FormFields = React.memo(({ form, employee }: { form: any, employee?: Employee }) => {
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (employee?.avatarDataUrl) {
            setAvatarPreview(employee.avatarDataUrl);
        } else if (employee?.avatar) {
            setAvatarPreview(employee.avatar);
        } else {
            setAvatarPreview(null);
        }
    }, [employee]);

    const compressImage = (file: File): Promise<File> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target?.result as string;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_WIDTH = 512;
                    const MAX_HEIGHT = 512;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width *= MAX_HEIGHT / height;
                            height = MAX_HEIGHT;
                        }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        return reject(new Error('Could not get canvas context'));
                    }
                    ctx.drawImage(img, 0, 0, width, height);
                    canvas.toBlob((blob) => {
                        if (blob) {
                            const newFile = new File([blob], file.name, {
                                type: 'image/jpeg',
                                lastModified: Date.now(),
                            });
                            resolve(newFile);
                        } else {
                            reject(new Error('Canvas to Blob conversion failed'));
                        }
                    }, 'image/jpeg', 0.8);
                };
                img.onerror = (error) => reject(error);
            };
            reader.onerror = (error) => reject(error);
        });
    };

    const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const compressedFile = await compressImage(file);
                form.setValue('avatarFile', compressedFile);
                setAvatarPreview(URL.createObjectURL(compressedFile));
            } catch (error) {
                console.error("Image compression failed:", error);
                toast({
                    variant: 'destructive',
                    title: 'Image Compression Failed',
                    description: 'Could not process the image. Please try another one.',
                });
            }
        }
    };
    
    const handleAadharFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
             try {
                const compressedFile = await compressImage(file);
                form.setValue('aadharFile', compressedFile);
            } catch (error) {
                console.error("Aadhar image compression failed:", error);
                toast({
                    variant: 'destructive',
                    title: 'Image Compression Failed',
                    description: 'Could not process the Aadhar image.',
                });
            }
        }
    }
    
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
                <Input placeholder="e.g. 9876543210" {...field} value={field.value ?? ''} />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <FormItem>
                <FormLabel>Profile Photo (Optional)</FormLabel>
                <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={avatarPreview || undefined} alt={form.getValues('name')} />
                        <AvatarFallback>{form.getValues('name')?.substring(0, 2).toUpperCase() || 'EM'}</AvatarFallback>
                    </Avatar>
                    <div className="relative flex-1">
                        <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="file" 
                                className="pl-8 file:text-foreground" 
                                accept="image/*"
                                onChange={handleAvatarFileChange}
                            />
                        </FormControl>
                    </div>
                </div>
                <FormMessage />
            </FormItem>
             <FormItem>
                <FormLabel>Aadhar Photo (Optional)</FormLabel>
                <div className="relative flex-1">
                    <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                     <FormControl>
                        <Input 
                            type="file" 
                            className="pl-8 file:text-foreground" 
                            accept="image/*"
                            onChange={handleAadharFileChange}
                        />
                    </FormControl>
                </div>
                 <FormMessage />
            </FormItem>
        </div>
        <FormField
        control={form.control}
        name="company"
        render={({ field }) => (
            <FormItem>
            <FormLabel>Company (Optional)</FormLabel>
            <FormControl>
                <Input placeholder="e.g. BuildCo" {...field} value={field.value ?? ''} />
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
                <Input placeholder="e.g. Team A" {...field} value={field.value ?? ''} />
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
                value={field.value ?? ''}
                />
            </FormControl>
            <FormMessage />
            </FormItem>
        )}
        />
    </div>
)});
FormFields.displayName = 'FormFields';


const AddEmployeeDialog = ({ open: openProp, onOpenChange: onOpenChangeProp, trigger: triggerProp, employee }: AddEmployeeDialogProps) => {
  const { toast } = useToast();
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { employees, addEmployee, updateEmployee } = useEmployeeContext();
  const isMobile = useIsMobile();

  const isEditMode = !!employee;
  const formSchema = createFormSchema(employees, employee?.id);


  const open = openProp ?? internalOpen;
  const onOpenChange = onOpenChangeProp ?? setInternalOpen;
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      mobileNumber: '',
      company: '',
      group: '',
      notes: '',
      avatarFile: undefined,
      aadharFile: undefined,
    },
  });

  useEffect(() => {
    if (open) {
        if(isEditMode) {
             form.reset({
                name: employee.name,
                mobileNumber: employee.mobileNumber || '',
                company: employee.company || '',
                group: employee.group || '',
                notes: employee.notes || '',
                avatarFile: undefined,
                aadharFile: undefined,
             });
        } else {
            form.reset({
              name: '',
              mobileNumber: '',
              company: '',
              group: '',
              notes: '',
              avatarFile: undefined,
              aadharFile: undefined,
            });
        }
    }
  }, [open, form, isEditMode, employee]);

  const onSubmit = useCallback(async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    
    try {
        if(isEditMode && employee) {
            await updateEmployee(employee.id, values);
            toast({
                title: 'Employee Updated',
                description: `${values.name} has been successfully updated.`,
            });
        } else {
            await addEmployee(values);
            toast({
              title: 'Employee Added',
              description: `${values.name} has been successfully added.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: `Failed to ${isEditMode ? 'update' : 'add'} employee`,
            description: 'An unexpected error occurred.',
        });
    } finally {
        setIsLoading(false);
    }
  }, [isEditMode, employee, updateEmployee, addEmployee, onOpenChange, toast]);

  const trigger = triggerProp ?? (
      <Button>
        <Plus className="mr-2 h-4 w-4" /> Add Employee
      </Button>
  );

  const title = isEditMode ? 'Edit Employee' : 'Add New Employee';
  const description = isEditMode ? `Update the details for ${employee.name}.` : 'Enter the details of the new employee below.';
  const buttonText = isEditMode ? 'Save Changes' : 'Save Employee';
  const ButtonIcon = isEditMode ? Edit : Users;

  const formContent = <FormFields form={form} employee={employee} />;

  if (isMobile) {
     return (
        <Sheet open={open} onOpenChange={onOpenChange}>
           {triggerProp ? (
             <SheetTrigger asChild>{trigger}</SheetTrigger>
           ) : (
             <SheetTrigger asChild>{trigger}</SheetTrigger>
           )}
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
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

export default React.memo(AddEmployeeDialog);
