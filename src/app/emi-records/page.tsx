
"use client";

import React, { useContext, useMemo, useState } from 'react';
import { EmployeeContext } from '@/context/EmployeeContext';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { ListCollapse, icons, IndianRupee, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const EmiRecordsPage = () => {
    const { transactions, employees } = useContext(EmployeeContext);
    const [searchTerm, setSearchTerm] = useState('');

    const employeeEmiSchedules = useMemo(() => {
        const schedulesByEmployee: { [key: string]: any[] } = {};

        const schedules: { [key: string]: any[] } = {};
        transactions.forEach(t => {
            if (t.recurringId) {
                if (!schedules[t.recurringId]) {
                    schedules[t.recurringId] = [];
                }
                schedules[t.recurringId].push(t);
            }
        });
        
        Object.values(schedules).forEach(scheduleTransactions => {
            const firstTransaction = scheduleTransactions[0];
            const employee = employees.find(e => e.id === firstTransaction.employeeId);
            if (!employee) return;

            const now = new Date();
            const paidInstallments = scheduleTransactions.filter(t => new Date(t.date) <= now).length;
            const totalInstallments = firstTransaction.totalInstallments || scheduleTransactions.length;
            
            if (paidInstallments >= totalInstallments) return;

            if (!schedulesByEmployee[employee.id]) {
                schedulesByEmployee[employee.id] = [];
            }

            schedulesByEmployee[employee.id].push({
                recurringId: firstTransaction.recurringId,
                categoryName: firstTransaction.categoryName,
                categoryIcon: firstTransaction.categoryIcon,
                categoryColor: firstTransaction.categoryColor,
                paidInstallments,
                totalInstallments,
                progress: (paidInstallments / totalInstallments) * 100,
                installments: scheduleTransactions.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            });
        });

        return employees
            .map(employee => ({
                employee,
                schedules: schedulesByEmployee[employee.id] || []
            }))
            .filter(item => item.schedules.length > 0)
            .filter(item => {
                if (searchTerm) {
                    return item.employee.name.toLowerCase().includes(searchTerm.toLowerCase());
                }
                return true;
            });

    }, [transactions, employees, searchTerm]);

    return (
        <div className="flex flex-col gap-4">
             <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-bold font-headline flex items-center gap-2">
                        <ListCollapse /> EMI Records
                    </h1>
                    <p className="text-sm text-muted-foreground">Track all active recurring payment schedules.</p>
                </div>
                <div className="relative max-w-xs">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by employee..."
                    className="pl-8 h-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
            </div>
            
            {employeeEmiSchedules.length === 0 ? (
                 <Card>
                    <CardContent className="py-20 text-center text-muted-foreground">
                        <p>No active EMI schedules found.</p>
                        <p className="text-xs">
                            {employees.length > 0 && transactions.some(t => t.recurringId) ? 'Try adjusting your search term.' : 'Create a new EMI from the EMI page.'}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardContent className="p-0">
                        <Accordion type="multiple" className="w-full">
                            {employeeEmiSchedules.map(({ employee, schedules }) => (
                                <AccordionItem key={employee.id} value={employee.id}>
                                    <AccordionTrigger className="px-4 py-3 hover:bg-muted/50">
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={employee?.avatarDataUrl || employee?.avatar} />
                                                <AvatarFallback>{employee?.initials}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-semibold text-base">{employee.name}</p>
                                                <p className="text-xs text-muted-foreground">{schedules.length} active EMI(s)</p>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="bg-muted/30">
                                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {schedules.map(schedule => {
                                                const CategoryIcon = schedule.categoryIcon ? icons[schedule.categoryIcon] : IndianRupee;
                                                return (
                                                     <Card key={schedule.recurringId} className="flex flex-col bg-card">
                                                        <CardHeader className="p-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="p-2 rounded-full" style={{ backgroundColor: `${schedule.categoryColor}20`}}>
                                                                    <CategoryIcon className="h-5 w-5" style={{color: schedule.categoryColor}}/>
                                                                </div>
                                                                <div>
                                                                    <CardTitle className="text-base">{schedule.categoryName}</CardTitle>
                                                                    <CardDescription className="text-xs">
                                                                        Recurring Payment Schedule
                                                                    </CardDescription>
                                                                </div>
                                                            </div>
                                                        </CardHeader>
                                                        <CardContent className="p-4 pt-0 flex-grow">
                                                            <div>
                                                                <div className="flex justify-between items-center mb-1">
                                                                    <p className="text-xs text-muted-foreground">Progress</p>
                                                                    <p className="text-xs font-medium">{schedule.paidInstallments} / {schedule.totalInstallments} paid</p>
                                                                </div>
                                                                <Progress value={schedule.progress} />
                                                            </div>
                                                            <Separator className="my-4" />
                                                            <h4 className="text-sm font-medium mb-2">Installment Schedule</h4>
                                                            <ScrollArea className="h-40">
                                                                <div className="space-y-2 pr-4">
                                                                {schedule.installments.map((inst: any) => {
                                                                    const isPaid = new Date(inst.date) <= new Date();
                                                                    return (
                                                                        <div key={inst.id} className={cn("flex justify-between text-xs p-1.5 rounded-md", isPaid && "bg-green-500/10 text-green-800 dark:text-green-300")}>
                                                                            <p>Installment #{inst.counterValue}</p>
                                                                            <div className="flex flex-col items-end">
                                                                                <p className="font-mono">₹{inst.amount.toLocaleString()}</p>
                                                                                <p className={cn("text-muted-foreground", isPaid && "text-green-800/70 dark:text-green-300/70")}>{format(new Date(inst.date), 'dd/MM/yy')}</p>
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                })}
                                                                </div>
                                                            </ScrollArea>
                                                        </CardContent>
                                                    </Card>
                                                )
                                            })}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}

export default EmiRecordsPage;
