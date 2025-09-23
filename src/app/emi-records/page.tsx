
"use client";

import React, { useContext, useMemo } from 'react';
import { EmployeeContext } from '@/context/EmployeeContext';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ListCollapse, icons, IndianRupee } from 'lucide-react';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const EmiRecordsPage = () => {
    const { transactions, employees } = useContext(EmployeeContext);

    const emiSchedules = useMemo(() => {
        const schedules: { [key: string]: any[] } = {};
        transactions.forEach(t => {
            if (t.recurringId) {
                if (!schedules[t.recurringId]) {
                    schedules[t.recurringId] = [];
                }
                schedules[t.recurringId].push(t);
            }
        });

        return Object.values(schedules).map(scheduleTransactions => {
            const firstTransaction = scheduleTransactions[0];
            const employee = employees.find(e => e.id === firstTransaction.employeeId);
            const now = new Date();

            const paidInstallments = scheduleTransactions.filter(t => new Date(t.date) <= now).length;
            const totalInstallments = firstTransaction.totalInstallments || scheduleTransactions.length;
            
            return {
                recurringId: firstTransaction.recurringId,
                employee,
                categoryName: firstTransaction.categoryName,
                categoryIcon: firstTransaction.categoryIcon,
                categoryColor: firstTransaction.categoryColor,
                paidInstallments,
                totalInstallments,
                progress: (paidInstallments / totalInstallments) * 100,
                installments: scheduleTransactions.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            };
        }).filter(s => s.paidInstallments < s.totalInstallments);
    }, [transactions, employees]);

    return (
        <div className="flex flex-col gap-4">
             <div>
                <h1 className="text-xl font-bold font-headline flex items-center gap-2">
                    <ListCollapse /> EMI Records
                </h1>
                <p className="text-sm text-muted-foreground">Track all active recurring payment schedules.</p>
            </div>
            
            {emiSchedules.length === 0 ? (
                 <Card>
                    <CardContent className="py-20 text-center text-muted-foreground">
                        <p>No active EMI schedules found.</p>
                        <p className="text-xs">Create a new EMI from the EMI page.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {emiSchedules.map(schedule => {
                         const CategoryIcon = schedule.categoryIcon ? icons[schedule.categoryIcon] : IndianRupee;

                        return (
                        <Card key={schedule.recurringId} className="flex flex-col">
                            <CardHeader className="p-4">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={schedule.employee?.avatarDataUrl || schedule.employee?.avatar} />
                                        <AvatarFallback>{schedule.employee?.initials}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                         <Link href={`/employees/${schedule.employee?.id}`}>
                                            <CardTitle className="text-base hover:underline">{schedule.employee?.name}</CardTitle>
                                         </Link>
                                        <CardDescription className="flex items-center gap-1.5 text-xs">
                                            <CategoryIcon className="h-3 w-3" style={{color: schedule.categoryColor}}/>
                                            {schedule.categoryName}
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
                                    {schedule.installments.map(inst => {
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
                    )})}
                </div>
            )}
        </div>
    )
}

export default EmiRecordsPage;
