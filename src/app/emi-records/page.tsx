
"use client";

import React, { useContext, useMemo, useState } from 'react';
import { EmployeeContext, Transaction, Employee } from '@/context/EmployeeContext';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { IndianRupee, Repeat, Search, ShieldX } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';

interface EmiSchedule {
    employee: Employee;
    categoryId: string;
    categoryName: string;
    installments: Transaction[];
    totalCount: number;
    paidCount: number;
    totalAmount: number;
    paidAmount: number;
    note: string;
}

const EmiRecordsPage = () => {
    const { employees, transactions, deleteTransaction } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');

    const emiSchedules = useMemo(() => {
        const schedules: { [key: string]: EmiSchedule } = {};

        const emiTransactions = transactions.filter(t => t.categoryId && t.totalCount && t.totalCount > 1);

        for (const transaction of emiTransactions) {
            const employee = employees.find(e => e.id === transaction.employeeId);
            if (!employee) continue;

            // Group by employee and the base note of the EMI (e.g., "Personal Loan")
            const baseNote = transaction.note.split(' (Installment')[0];
            const scheduleKey = `${employee.id}-${transaction.categoryId}-${baseNote}`;
            
            if (!schedules[scheduleKey]) {
                schedules[scheduleKey] = {
                    employee,
                    categoryId: transaction.categoryId!,
                    categoryName: transaction.categoryName || 'EMI',
                    installments: [],
                    totalCount: transaction.totalCount!,
                    paidCount: 0,
                    totalAmount: 0,
                    paidAmount: 0,
                    note: baseNote,
                };
            }
            
            schedules[scheduleKey].installments.push(transaction);
        }

        Object.values(schedules).forEach(schedule => {
            schedule.installments.sort((a, b) => a.counterValue! - b.counterValue!);
            
            const paidInstallments = schedule.installments.filter(i => !i.isDiscarded);
            schedule.paidCount = paidInstallments.length;
            schedule.paidAmount = paidInstallments.reduce((sum, i) => sum + i.amount, 0);
            
            // Calculate total amount based on the first installment's amount multiplied by total count
            if(schedule.installments.length > 0) {
                schedule.totalAmount = schedule.installments[0].amount * schedule.totalCount;
            }
        });
        
        return Object.values(schedules);

    }, [transactions, employees]);

    const filteredSchedules = useMemo(() => {
        if (!searchTerm) return emiSchedules;
        return emiSchedules.filter(schedule =>
            schedule.employee.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [emiSchedules, searchTerm]);

    const handleForceClose = (schedule: EmiSchedule) => {
        const discardedInstallmentIds = schedule.installments
            .filter(i => i.isDiscarded)
            .map(i => i.id);

        discardedInstallmentIds.forEach(id => deleteTransaction(id));

        toast({
            title: 'EMI Schedule Closed',
            description: `Future installments for "${schedule.note}" for ${schedule.employee.name} have been removed.`,
        });
    };

    if (emiSchedules.length === 0) {
        return (
             <div className="flex flex-col gap-4 items-center justify-center h-full text-center">
                <Repeat className="h-16 w-16 text-muted-foreground" />
                <h1 className="text-xl font-bold font-headline">No EMI Records Found</h1>
                <p className="text-sm text-muted-foreground">There are currently no active or past EMI schedules.</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h1 className="text-xl font-bold font-headline">EMI Records</h1>
                <p className="text-sm text-muted-foreground">
                    Review and manage all active and completed EMI schedules.
                </p>
            </div>
            <div className="relative max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by employee name..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <Accordion type="multiple" className="w-full space-y-4">
                {filteredSchedules.map((schedule, index) => (
                    <Card key={index} className="overflow-hidden">
                        <AccordionItem value={`item-${index}`} className="border-b-0">
                            <AccordionTrigger className="p-4 hover:no-underline hover:bg-muted/50">
                                <div className="flex items-center gap-3 text-left">
                                     <Avatar className="h-10 w-10 border">
                                        <AvatarImage src={schedule.employee.avatarDataUrl || schedule.employee.avatar} alt={schedule.employee.name} data-ai-hint="person portrait" />
                                        <AvatarFallback>{schedule.employee.initials}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-semibold">{schedule.employee.name}</p>
                                        <p className="text-xs text-muted-foreground">{schedule.note}</p>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-0">
                                <div className="border-t">
                                <CardContent className="p-4 space-y-4">
                                    <div className="space-y-2">
                                         <div className="flex justify-between items-center text-sm">
                                            <p className="font-medium text-muted-foreground">{schedule.paidCount} / {schedule.totalCount} paid</p>
                                            <p className="font-mono text-xs">
                                                <span className="font-semibold text-green-600">{schedule.paidAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</span>
                                                <span className="text-muted-foreground"> / {schedule.totalAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</span>
                                            </p>
                                         </div>
                                        <Progress value={(schedule.paidCount / schedule.totalCount) * 100} />
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <h4 className="font-semibold text-sm">Paid Installments</h4>
                                        <ScrollArea className="h-40 border rounded-lg">
                                             <div className="p-2 text-sm">
                                                {schedule.installments.filter(i => !i.isDiscarded).length > 0 ? (
                                                     schedule.installments
                                                        .filter(i => !i.isDiscarded)
                                                        .map(inst => (
                                                        <div key={inst.id} className="flex justify-between items-center p-1.5 rounded-md hover:bg-muted/50">
                                                            <p className="text-muted-foreground">{inst.note}</p>
                                                            <div className="flex items-center gap-4">
                                                                <p className="text-xs">{format(new Date(inst.date), 'dd MMM, yyyy')}</p>
                                                                <p className="font-mono text-xs w-20 text-right">{inst.amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</p>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="text-center py-8 text-muted-foreground">No installments paid yet.</div>
                                                )}
                                             </div>
                                        </ScrollArea>
                                    </div>

                                    {schedule.paidCount < schedule.totalCount && (
                                        <PasswordPromptDialog
                                            title="Force Close EMI?"
                                            description={`This will delete all future unpaid installments for this EMI. This action cannot be undone.`}
                                            onConfirm={() => handleForceClose(schedule)}
                                            action="deleteTransaction"
                                        >
                                            <Button variant="destructive" size="sm">
                                                <ShieldX className="mr-2 h-4 w-4" />
                                                Force Close Schedule
                                            </Button>
                                        </PasswordPromptDialog>
                                    )}

                                </CardContent>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Card>
                ))}
                 {filteredSchedules.length === 0 && (
                    <div className="text-center py-16 text-muted-foreground">
                        <p>No EMI records match your search.</p>
                    </div>
                )}
            </Accordion>
        </div>
    )
}

export default EmiRecordsPage;

    