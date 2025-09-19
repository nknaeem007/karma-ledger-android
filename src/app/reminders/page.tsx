
"use client";

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { EmployeeContext } from '@/context/EmployeeContext';
import { PlusCircle, Trash2, Edit, MoreVertical, Notebook, Clock, AlertTriangle } from 'lucide-react';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { Reminder } from '@/lib/types';
import { cn } from '@/lib/utils';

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
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {sortedReminders.map(reminder => {
                             const isReminderPast = isPast(new Date(reminder.dateTime));
                            return (
                            <Card key={reminder.id} className={cn("flex flex-col", isReminderPast && "bg-muted/60")}>
                                <CardHeader className="flex-row items-start justify-between pb-2">
                                     <div>
                                        <CardTitle className="text-base font-semibold">{reminder.title}</CardTitle>
                                        <CardDescription className="text-xs flex items-center gap-1.5 pt-1">
                                            <Clock className="h-3 w-3" />
                                            {format(new Date(reminder.dateTime), 'dd MMM, yyyy - hh:mm a')}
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
                                                        </AlertDialogDescription>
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
                                <CardContent className="flex-grow">
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{reminder.content}</p>
                                </CardContent>
                                <CardFooter className="text-xs text-muted-foreground/80 pt-4">
                                    Created: {format(new Date(reminder.createdAt), 'dd MMM, yyyy')}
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
