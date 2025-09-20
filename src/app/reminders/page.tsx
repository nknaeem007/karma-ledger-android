
"use client";

import React, { useState, useContext, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, parseISO } from 'date-fns';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Bell, Plus, Edit, Trash2, Calendar as CalendarIcon, Clock, Loader2, Paperclip, Upload, Download, Eye } from 'lucide-react';
import type { Reminder, NewReminderData, UpdateReminderData } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import Image from 'next/image';

const reminderSchema = z.object({
  title: z.string().min(1, "Title is required."),
  note: z.string().optional(),
  date: z.date({ required_error: "Please select a date." }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)" }),
  attachmentFile: z.any().optional(),
});

type ReminderFormValues = z.infer<typeof reminderSchema>;

const ReminderDialog: React.FC<{
    reminder?: Reminder;
    onSave: (data: NewReminderData | UpdateReminderData) => Promise<void>;
    children: React.ReactNode;
}> = ({ reminder, onSave, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const form = useForm<ReminderFormValues>({
        resolver: zodResolver(reminderSchema),
        defaultValues: {
            title: '',
            note: '',
            date: new Date(),
            time: format(new Date(), "HH:mm"),
            attachmentFile: undefined,
        }
    });

    React.useEffect(() => {
        if (isOpen) {
            if (reminder) {
                const reminderDate = parseISO(reminder.date);
                form.reset({
                    title: reminder.title,
                    note: reminder.note,
                    date: reminderDate,
                    time: format(reminderDate, "HH:mm"),
                    attachmentFile: undefined,
                });
            } else {
                form.reset({
                    title: '',
                    note: '',
                    date: new Date(),
                    time: format(new Date(), "HH:mm"),
                    attachmentFile: undefined,
                });
            }
        }
    }, [isOpen, reminder, form]);

    const onSubmit = useCallback(async (values: ReminderFormValues) => {
        setIsLoading(true);
        const [hours, minutes] = values.time.split(':').map(Number);
        const combinedDateTime = new Date(values.date);
        combinedDateTime.setHours(hours, minutes);

        const data: NewReminderData | UpdateReminderData = {
            ...(reminder && { id: reminder.id }),
            title: values.title,
            note: values.note || '',
            date: combinedDateTime.toISOString(),
            attachmentFile: values.attachmentFile,
        };

        try {
            await onSave(data);
            toast({
                title: `Reminder ${reminder ? 'Updated' : 'Created'}`,
                description: `Your reminder "${values.title}" has been saved.`,
            });
            setIsOpen(false);
        } catch (error) {
             toast({
                variant: 'destructive',
                title: `Failed to save reminder`,
                description: 'An unexpected error occurred.',
            });
        } finally {
            setIsLoading(false);
        }
    }, [form, onSave, reminder, toast]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{reminder ? 'Edit Reminder' : 'Add Reminder'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title</FormLabel>
                                    <FormControl><Input {...field} placeholder="e.g., Follow up with client" /></FormControl>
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
                                                        {field.value ? format(field.value, "PP") : <span>Pick a date</span>}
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
                                            <FormControl><Input type="time" className="pl-8" {...field} /></FormControl>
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
                                    <FormLabel>Note</FormLabel>
                                    <FormControl><Textarea {...field} placeholder="Add any details here..." /></FormControl>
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
                                    <div className="flex items-center gap-2">
                                         {reminder?.attachmentDataUrl && !value && (
                                           <div className="flex items-center gap-2 text-sm text-muted-foreground p-2 border rounded-md">
                                              <Paperclip className="h-4 w-4"/>
                                              <span>{reminder.attachmentName || 'Current File'}</span>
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
                        <DialogFooter>
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (reminder ? <Edit className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />)}
                                {reminder ? 'Save Changes' : 'Add Reminder'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};


export default function RemindersPage() {
    const { reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion } = useContext(EmployeeContext);
    const [showCompleted, setShowCompleted] = useState(false);

    const sortedReminders = useMemo(() => {
        return [...reminders].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [reminders]);

    const filteredReminders = useMemo(() => {
        return sortedReminders.filter(r => showCompleted || !r.isCompleted);
    }, [sortedReminders, showCompleted]);

    const handleSave = useCallback((data: NewReminderData | UpdateReminderData) => {
        if ('id' in data) {
            return updateReminder(data as UpdateReminderData);
        } else {
            return addReminder(data as NewReminderData);
        }
    }, [addReminder, updateReminder]);
    
    return (
        <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-bold font-headline flex items-center gap-2">
                        <Bell /> Reminders
                    </h1>
                    <p className="text-sm text-muted-foreground">Keep track of your important tasks.</p>
                </div>
                 <ReminderDialog onSave={handleSave}>
                    <Button size="sm">
                        <Plus className="mr-2 h-4 w-4" /> Add Reminder
                    </Button>
                </ReminderDialog>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between p-4">
                     <CardTitle className="text-base">Your Reminders</CardTitle>
                    <div className="flex items-center space-x-2">
                        <Checkbox id="show-completed" checked={showCompleted} onCheckedChange={(checked) => setShowCompleted(Boolean(checked))} />
                        <label htmlFor="show-completed" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Show Completed
                        </label>
                    </div>
                </CardHeader>
                <CardContent className="p-2 space-y-2">
                    {filteredReminders.length > 0 ? (
                        filteredReminders.map(reminder => {
                            const isPastDue = !reminder.isCompleted && new Date(reminder.date) < new Date();
                            const isImage = reminder.attachmentDataUrl?.startsWith('data:image');
                            
                            return (
                                <div key={reminder.id} className={cn("flex items-start gap-4 p-3 border rounded-lg", reminder.isCompleted ? 'bg-muted/50' : 'bg-background')}>
                                    <Checkbox
                                        id={`reminder-${reminder.id}`}
                                        checked={reminder.isCompleted}
                                        onCheckedChange={() => toggleReminderCompletion(reminder.id)}
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <label
                                            htmlFor={`reminder-${reminder.id}`}
                                            className={cn(
                                                "font-medium leading-none cursor-pointer",
                                                reminder.isCompleted && "line-through text-muted-foreground"
                                            )}
                                        >
                                            {reminder.title}
                                        </label>
                                        <p className={cn("text-sm mt-1", reminder.isCompleted ? 'text-muted-foreground/70' : 'text-muted-foreground')}>
                                            Due: {format(parseISO(reminder.date), 'PP, p')}
                                            {isPastDue && <span className="text-destructive font-semibold"> (Past Due)</span>}
                                        </p>
                                        {reminder.note && <p className="text-sm mt-2 pt-2 border-t whitespace-pre-wrap">{reminder.note}</p>}

                                        {reminder.attachmentDataUrl && (
                                            <div className="mt-2 pt-2 border-t">
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="outline" size="sm" className="gap-2">
                                                            {isImage ? <Eye className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                                                            {reminder.attachmentName || 'View Attachment'}
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>{reminder.attachmentName || "Attachment"}</DialogTitle>
                                                        </DialogHeader>
                                                        {isImage ? (
                                                            <Image src={reminder.attachmentDataUrl} alt="Attachment preview" width={500} height={500} className="w-full h-auto max-h-[70vh] object-contain rounded" />
                                                        ) : (
                                                            <div className="text-center p-8">
                                                                <p>Cannot preview this file type.</p>
                                                            </div>
                                                        )}
                                                         <DialogFooter>
                                                            <Button asChild variant="default">
                                                                <a href={reminder.attachmentDataUrl} download={reminder.attachmentName || 'attachment'}>
                                                                    <Download className="mr-2 h-4 w-4" />
                                                                    Download
                                                                </a>
                                                            </Button>
                                                        </DialogFooter>
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <ReminderDialog reminder={reminder} onSave={handleSave}>
                                            <Button variant="ghost" size="icon" className="h-8 w-8"><Edit /></Button>
                                        </ReminderDialog>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteReminder(reminder.id)}><Trash2 /></Button>
                                    </div>
                                </div>
                            )
                        })
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>No reminders to show.</p>
                            <p className="text-xs">
                                {reminders.length > 0 ? "Clear the 'Show Completed' filter to see finished reminders." : "Click 'Add Reminder' to get started."}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
