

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
import { Loader2, Save, Calendar as CalendarIcon, Clock, Paperclip, X } from 'lucide-react';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { Calendar } from '../ui/calendar';
import type { Reminder } from '@/lib/types';


const formSchema = z.object({
  title: z.string().min(1, { message: 'Title is required.' }),
  content: z.string().min(1, { message: 'Content is required.' }),
  date: z.date({ required_error: "Please select a date."}),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)"}),
  attachmentFile: z.any().optional(),
});


type ReminderDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  reminder?: Reminder | null;
};

function ReminderDialogComponent({ open, onOpenChange, reminder }: ReminderDialogProps) {
  const { toast } = useToast();
  const { addReminder, updateReminder } = useContext(EmployeeContext);
  const [isLoading, setIsLoading] = useState(false);
  const [existingAttachmentName, setExistingAttachmentName] = useState<string | null>(null);
  
  const isEditMode = !!reminder;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      content: '',
      date: new Date(),
      time: format(new Date(), "HH:mm"),
      attachmentFile: undefined,
    },
  });

  useEffect(() => {
    if (open) {
      if (isEditMode && reminder) {
        const reminderDate = parseISO(reminder.dateTime);
        form.reset({
          title: reminder.title,
          content: reminder.content,
          date: reminderDate,
          time: format(reminderDate, "HH:mm"),
          attachmentFile: undefined,
        });
        setExistingAttachmentName(reminder.attachmentName || null);
      } else {
        form.reset({
          title: '',
          content: '',
          date: new Date(),
          time: format(new Date(), "HH:mm"),
          attachmentFile: undefined,
        });
        setExistingAttachmentName(null);
      }
    }
  }, [open, form, isEditMode, reminder]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const [hours, minutes] = values.time.split(':').map(Number);
    const combinedDateTime = new Date(values.date);
    combinedDateTime.setHours(hours, minutes);

    try {
        if (isEditMode && reminder) {
            await updateReminder({
                id: reminder.id,
                title: values.title,
                content: values.content,
                dateTime: combinedDateTime.toISOString(),
                attachmentFile: values.attachmentFile,
            });
            toast({
                title: 'Reminder Updated',
                description: 'Your reminder has been successfully updated.',
            });
        } else {
            await addReminder({
                title: values.title,
                content: values.content,
                dateTime: combinedDateTime.toISOString(),
                attachmentFile: values.attachmentFile,
            });
            toast({
                title: 'Reminder Created',
                description: 'Your new reminder has been saved.',
            });
        }
        onOpenChange?.(false);
    } catch(error) {
         toast({
            variant: 'destructive',
            title: `Failed to ${isEditMode ? 'update' : 'create'} reminder`,
            description: 'An unexpected error occurred.',
        });
    } finally {
        setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Reminder' : 'Add Reminder'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details for your reminder.' : 'Create a new reminder or note.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g., Meeting with client" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter the details of your note..."
                      className="resize-y"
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
                    {existingAttachmentName ? (
                      <div className="flex items-center justify-between p-2 border rounded-md text-sm">
                        <span className="truncate">{existingAttachmentName}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                            setExistingAttachmentName(null);
                            if(reminder) reminder.attachmentDataUrl = undefined;
                        }}>
                            <X className="h-4 w-4"/>
                        </Button>
                      </div>
                    ) : (
                       <div className="relative">
                        <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="file" 
                                className="pl-8 file:text-foreground" 
                                onChange={(e) => onChange(e.target.files?.[0])}
                            />
                        </FormControl>
                      </div>
                    )}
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
            <DialogFooter className="pt-4">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {isEditMode ? 'Save Changes' : 'Create Reminder'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const MemoizedReminderDialog = memo(ReminderDialogComponent);
MemoizedReminderDialog.displayName = "ReminderDialog";

export default MemoizedReminderDialog;
