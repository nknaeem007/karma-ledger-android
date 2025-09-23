

"use client";

import React, { useContext, useMemo, useState, useEffect } from 'react';
import { EmployeeContext } from '@/context/EmployeeContext';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { ListCollapse, icons, IndianRupee, Search, MoreVertical, ShieldX, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

const EmiRecordsPage = () => {
    const { transactions, employees, forceCloseEmi, emiRecordSearch, setEmiRecordSearch } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState(emiRecordSearch || '');
    const [openAccordion, setOpenAccordion] = useState<string[]>([]);
    
    useEffect(() => {
        // Clear the global search term when the component unmounts
        return () => {
            setEmiRecordSearch('');
        };
    }, [setEmiRecordSearch]);
    
    useEffect(() => {
        // If a global search term is provided, open that employee's accordion
        if (emiRecordSearch) {
            const employee = employees.find(e => e.name.toLowerCase().includes(emiRecordSearch.toLowerCase()));
            if (employee) {
                setOpenAccordion([employee.id]);
            }
        }
    }, [emiRecordSearch, employees]);

    const handleCancelEmi = (recurringId: string, employeeName: string, categoryName: string) => {
        forceCloseEmi(recurringId);
        toast({
            title: "EMI Schedule Cancelled",
            description: `All future installments for ${categoryName} for ${employeeName} have been cancelled.`
        });
    }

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
            // All transactions for this recurringId, including future ones
            const allInstallments = scheduleTransactions;
            const paidInstallments = allInstallments.filter(t => new Date(t.date) <= now && new Date(t.date).getFullYear() !== 2100).length;
            const totalInstallments = firstTransaction.totalInstallments || 0;
            
            const hasPendingInstallments = allInstallments.some(t => new Date(t.date).getFullYear() === 2100) || allInstallments.some(t => new Date(t.date) > now);

            // Only show schedules that are not fully paid
            if (paidInstallments >= totalInstallments && totalInstallments > 0) return;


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
                hasPendingInstallments,
                progress: totalInstallments > 0 ? (paidInstallments / totalInstallments) * 100 : 0,
                installments: allInstallments
                    .filter(t => new Date(t.date).getFullYear() !== 2100) // Don't show placeholders in list
                    .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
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
                        <Accordion type="multiple" value={openAccordion} onValueChange={setOpenAccordion} className="w-full">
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
                                                        <CardHeader className="p-4 flex flex-row items-start justify-between">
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
                                                            {schedule.hasPendingInstallments && (
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-7 w-7 -mt-2 -mr-2">
                                                                            <MoreVertical className="h-4 w-4" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent>
                                                                         <PasswordPromptDialog
                                                                            title="Cancel EMI Schedule?"
                                                                            description={`This will cancel all remaining unpaid installments for this EMI. This action cannot be undone.`}
                                                                            onConfirm={() => handleCancelEmi(schedule.recurringId, employee.name, schedule.categoryName)}
                                                                            action="forceCloseEmi"
                                                                        >
                                                                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                                <span>Cancel Schedule</span>
                                                                            </DropdownMenuItem>
                                                                        </PasswordPromptDialog>
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            )}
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
                                                                 {schedule.installments.length === 0 && (
                                                                    <div className="text-center text-muted-foreground text-xs py-4">
                                                                        No active installments. Future payments will appear here once scheduled.
                                                                    </div>
                                                                )}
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

    