
"use client";

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { EmployeeContext } from '@/context/EmployeeContext';
import { PlusCircle, Trash2, Edit, MoreVertical, Notebook, Clock, AlertTriangle, Paperclip, Eye, Download } from 'lucide-react';
import { format, isPast } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { Reminder } from '@/lib/types';
import { cn } from '@/lib/utils';
import Image from 'next/image';

const ReminderDialog = dynamic(() => import('@/components/client/ReminderDialog'), { ssr: false });

export default function RemindersPage() {
    const { reminders, deleteReminder } = React.useContext(EmployeeContext);
    const { toast } = useToast();
    const [dialogOpen, setDialogOpen] = React.useState(false);
    const [selectedReminder, setSelectedReminder] = React.useState<Reminder | null>(null);

    const handleEdit = (reminder: Reminder) => {
        setSelectedReminder(reminder);
        setDialogOpen(true);
    };

    const handleAddNew = () => {
        setSelectedReminder(null);
        setDialogOpen(true);
    };

    const handleDelete = (reminderId: string) => {
        deleteReminder(reminderId);
        toast({
            title: 'Reminder Deleted',
            description: 'The reminder has been successfully removed.',
        });
    };

    const handleDownloadAttachment = (reminder: Reminder) => {
      if (!reminder.attachmentDataUrl || !reminder.attachmentName) return;
      const link = document.createElement('a');
      link.href = reminder.attachmentDataUrl;
      link.download = reminder.attachmentName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    
    const sortedReminders = React.useMemo(() => {
        return [...reminders].sort((a,b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
    }, [reminders]);

    return (
        <>
            <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold font-headline">Reminders & Notes</h1>
                        <p className="text-sm text-muted-foreground">Keep track of important tasks and dates.</p>
                    </div>
                    <Button size="sm" onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Reminder
                    </Button>
                </div>
                
                {sortedReminders.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {sortedReminders.map(reminder => {
                             const isReminderPast = isPast(new Date(reminder.dateTime));
                            return (
                            <Card key={reminder.id} className={cn("flex flex-col text-sm", isReminderPast && "bg-muted/60")}>
                                <CardHeader className="flex-row items-start justify-between pb-2">
                                     <div>
                                        <CardTitle className="text-base font-semibold leading-tight">{reminder.title}</CardTitle>
                                        <CardDescription className="text-xs flex items-center gap-1.5 pt-1">
                                            <Clock className="h-3 w-3" />
                                            {format(new Date(reminder.dateTime), 'dd MMM, yy - hh:mm a')}
                                            {isReminderPast && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                                        </CardDescription>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                        <Eye className="mr-2 h-4 w-4" />
                                                        <span>View Note</span>
                                                    </DropdownMenuItem>
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader>
                                                        <DialogTitle>{reminder.title}</DialogTitle>
                                                        <DialogDescription>
                                                            {format(new Date(reminder.dateTime), 'PPPp')}
                                                        </DialogDescription>
                                                    </DialogHeader>
                                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap py-4">{reminder.content}</p>
                                                </DialogContent>
                                            </Dialog>
                                            {reminder.attachmentDataUrl && (
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                            <Paperclip className="mr-2 h-4 w-4" />
                                                            <span>View Attachment</span>
                                                        </DropdownMenuItem>
                                                    </DialogTrigger>
                                                    <DialogContent className="max-w-3xl">
                                                        <DialogHeader>
                                                            <DialogTitle>Attachment: {reminder.attachmentName}</DialogTitle>
                                                        </DialogHeader>
                                                        <div className="py-4">
                                                            <div className="relative h-96 bg-muted rounded-lg flex items-center justify-center">
                                                                {reminder.attachmentDataUrl.startsWith('data:image') ? (
                                                                    <Image src={reminder.attachmentDataUrl} alt={reminder.attachmentName || 'Attachment'} layout="fill" objectFit="contain" className="rounded-lg" />
                                                                ) : (
                                                                    <div className="text-center text-muted-foreground">
                                                                        <p>Cannot preview this file type.</p>
                                                                        <p className="text-xs">{reminder.attachmentName}</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <DialogFooter>
                                                             <Button onClick={() => handleDownloadAttachment(reminder)}>
                                                                <Download className="mr-2 h-4 w-4" />
                                                                Download
                                                            </Button>
                                                        </DialogFooter>
                                                    </DialogContent>
                                                </Dialog>
                                            )}
                                            <DropdownMenuSeparator/>
                                            <DropdownMenuItem onSelect={() => handleEdit(reminder)}>
                                                <Edit className="mr-2 h-4 w-4" />
                                                <span>Edit</span>
                                            </DropdownMenuItem>
                                             <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                                        <Trash2 className="mr-2 h-4 w-4"/>
                                                        <span>Delete</span>
                                                    </DropdownMenuItem>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete this reminder. This action cannot be undone.
                                                        </                         </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(reminder.id)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </CardHeader>
                                <CardContent className="flex-grow py-2">
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-4">{reminder.content}</p>
                                </CardContent>
                                <CardFooter className="text-xs text-muted-foreground/80 pt-2 pb-2 flex justify-between items-center">
                                    <span>Created: {format(new Date(reminder.createdAt), 'dd MMM, yyyy')}</span>
                                    {reminder.attachmentDataUrl && <Paperclip className="h-4 w-4" />}
                                </CardFooter>
                            </Card>
                        )})}
                    </div>
                ) : (
                     <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-lg">
                        <Notebook className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium">No reminders yet</h3>
                        <p className="mt-1 text-sm text-gray-500">Get started by creating a new reminder.</p>
                        <div className="mt-6">
                            <Button size="sm" onClick={handleAddNew}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Reminder
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <ReminderDialog 
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                reminder={selectedReminder}
            />
        </>
    );
}
