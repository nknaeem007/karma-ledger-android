
"use client";

import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import * as React from 'react';
import { addDays, format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Calendar as CalendarIcon,
  Users,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  History,
  Plus,
  X,
  GalleryVertical,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Calendar } from "@/components/ui/calendar";
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { PendingInstallment } from '@/lib/types';
import dynamic from 'next/dynamic';
import { Progress } from '@/components/ui/progress';

const AddTransactionDialog = dynamic(() => import('@/components/client/AddTransactionDialog').then(mod => mod.AddTransactionDialog), { ssr: false });


export default function DashboardPage() {
  noStore();
  const { transactions, employees, getPendingInstallments } = React.useContext(EmployeeContext);
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: subDays(new Date(), 6),
    to: new Date(),
  });
  const [isCustomPopoverOpen, setIsCustomPopoverOpen] = React.useState(false);
  const [pendingInstallments, setPendingInstallments] = React.useState<PendingInstallment[]>([]);
  const [transactionToAdd, setTransactionToAdd] = React.useState<PendingInstallment | null>(null);
  const [showReminders, setShowReminders] = React.useState(false);
  const [dismissedReminders, setDismissedReminders] = React.useState<string[]>([]);


  const getEmployeeInfo = (employeeId: string) => {
    return employees.find(e => e.id === employeeId);
  }

  React.useEffect(() => {
    setPendingInstallments(getPendingInstallments());
  }, [getPendingInstallments]);
  
   const visibleReminders = React.useMemo(() => {
    return pendingInstallments.filter(p => !dismissedReminders.includes(`${p.employee.id}-${p.category.id}`));
  }, [pendingInstallments, dismissedReminders]);

  const handleDismissReminder = (reminderId: string) => {
    setDismissedReminders(prev => [...prev, reminderId]);
  };

  const handleClearAllReminders = () => {
    const allReminderIds = pendingInstallments.map(p => `${p.employee.id}-${p.category.id}`);
    setDismissedReminders(allReminderIds);
  };


  const filteredTransactions = React.useMemo(() => {
    if (!date?.from) return [];
    // If 'to' is not provided, it's a single day selection.
    const fromDate = date.from;
    const toDate = date.to ? addDays(date.to, 1) : addDays(date.from, 1);
    
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= fromDate && transactionDate < toDate;
    })
  }, [date, transactions]);
  
  const totalDebit = React.useMemo(() => {
    return transactions
        .filter(t => t.type === 'Debit')
        .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);
  
    const totalCredit = React.useMemo(() => {
    return transactions
        .filter(t => t.type === 'Credit')
        .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);


  const handlePreviousDay = () => {
    setDate(prev => {
        const from = prev?.from ? subDays(prev.from, 1) : new Date();
        const to = prev?.to && prev.from === prev.to ? subDays(prev.to, 1) : from;
        return { from, to };
    });
  };

  const handleNextDay = () => {
    setDate(prev => {
        const from = prev?.from ? addDays(prev.from, 1) : new Date();
        const to = prev?.to && prev.from === prev.to ? addDays(prev.to, 1) : from;
        return { from, to };
    });
  };

  const handleDateSelect = (newDate: DateRange | undefined) => {
    setDate(newDate);
    setIsCustomPopoverOpen(false);
  }
  

  return (
    <div className="flex flex-col gap-4">
       <Card>
          <CardHeader className="p-3">
             <div className="grid grid-cols-3 gap-2 text-center">
                 <Link href="/employees">
                    <div className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-muted">
                        <Users className="h-5 w-5 text-muted-foreground" />
                        <p className="text-sm font-bold">{employees.length}</p>
                        <p className="text-xs text-muted-foreground">Employees</p>
                    </div>
                 </Link>
                 <div className="flex flex-col items-center gap-1 p-2 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    <p className="text-sm font-bold text-green-500">₹{totalCredit.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                    <p className="text-xs text-muted-foreground">Credit</p>
                 </div>
                 <div className="flex flex-col items-center gap-1 p-2 rounded-lg">
                    <TrendingDown className="h-5 w-5 text-red-500" />
                    <p className="text-sm font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN', {maximumFractionDigits: 0})}</p>
                    <p className="text-xs text-muted-foreground">Debit</p>
                 </div>
             </div>
           </CardHeader>
      </Card>

      <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePreviousDay}>
              <ChevronLeft className="h-4 w-4" />
          </Button>
          <Popover open={isCustomPopoverOpen} onOpenChange={setIsCustomPopoverOpen}>
              <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 gap-1 w-full max-w-xs justify-center">
                  <CalendarIcon className="h-4 w-4 mr-1 hidden sm:inline-block" />
                      {date?.from ? (
                          date.to && date.from !== date.to ? (
                              <>
                              {format(date.from, "d MMM")} - {format(date.to, "d MMM yy")}
                              </>
                          ) : (
                              format(date.from, "d MMM yy")
                          )
                          ) : (
                          <span>Pick a date</span>
                          )
                      }
                  </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="center" side="bottom">
                  <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={handleDateSelect}
                  numberOfMonths={2}
                  />
              </PopoverContent>
          </Popover>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNextDay}>
              <ChevronRight className="h-4 w-4" />
              </Button>
      </div>

       <div className="grid grid-cols-1 md:grid-cols-2 md:gap-4">
        {showReminders && (
            <Card>
                <CardHeader className="p-3 pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                          <CardTitle className="text-base flex items-center gap-2">
                              <History className="h-4 w-4 text-primary" />
                              Pending Installments
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">
                              Reminders for recurring transactions with counters.
                          </CardDescription>
                      </div>
                      {visibleReminders.length > 0 && (
                          <Button variant="ghost" size="sm" onClick={handleClearAllReminders}>
                              Clear All
                          </Button>
                      )}
                    </div>
                </CardHeader>
                <CardContent className="p-2">
                    {visibleReminders.length > 0 ? (
                      <div className="space-y-1">
                          {visibleReminders.map((p) => {
                              const reminderId = `${p.employee.id}-${p.category.id}`;
                              const progress = p.totalInstallments ? (p.lastCounterValue / p.totalInstallments) * 100 : 0;
                              return (
                                  <div key={reminderId} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm">
                                      <div className="flex items-center gap-2 flex-grow">
                                          <Avatar className="h-6 w-6 border">
                                              <AvatarImage src={p.employee.avatar} alt={p.employee.name} data-ai-hint="person portrait" />
                                              <AvatarFallback className="text-[10px]">{p.employee.initials}</AvatarFallback>
                                          </Avatar>
                                          <div className="flex-grow">
                                              <p className="font-medium text-xs leading-tight">{p.employee.name}</p>
                                              <p className="text-[10px] text-muted-foreground">{p.category.name}</p>
                                              {p.totalInstallments ? (
                                                  <>
                                                      <Progress value={progress} className="h-1 mt-1" />
                                                      <p className="text-[10px] text-muted-foreground text-right">{p.lastCounterValue}/{p.totalInstallments}</p>
                                                  </>
                                              ) : (
                                                  <p className="text-[10px] text-muted-foreground">Next: #{p.nextCounterValue}</p>
                                              )}
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-1 ml-2">
                                          <Button size="sm" className="h-7 px-2 text-xs" onClick={() => setTransactionToAdd(p)}>
                                              <Plus className="h-3 w-3" />
                                          </Button>
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => handleDismissReminder(reminderId)}>
                                              <X className="h-4 w-4" />
                                          </Button>
                                      </div>
                                  </div>
                              )
                          })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No pending installments.</p>
                      </div>
                    )}
                </CardContent>
            </Card>
        )}


        <Card className={cn(showReminders && "md:col-start-2")}>
          <CardHeader className="flex flex-row justify-between items-center p-3">
              <CardTitle className="text-base">Recent Transactions</CardTitle>
               <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowReminders(s => !s)}>
                   <History className={cn("h-4 w-4", showReminders && "text-primary")} />
               </Button>
          </CardHeader>
          <CardContent className="p-1 sm:p-2">
              <div className="space-y-1">
                {filteredTransactions.slice(0, 15).map((transaction) => {
                  const employee = getEmployeeInfo(transaction.employeeId);
                  if (!employee) return null;
                  return (
                    <Link href={`/employees/${employee.id}`} key={transaction.id} className="block">
                        <div className="flex items-center p-2 -mx-2 rounded-lg hover:bg-muted/50 transition-colors">
                          <Avatar className="h-8 w-8 sm:h-10 sm:w-10">
                            <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                            <AvatarFallback>{employee.initials}</AvatarFallback>
                          </Avatar>
                          <div className="ml-3 flex-grow">
                            <p className="font-medium text-sm sm:text-base">{employee.name}</p>
                            <p className="text-xs text-muted-foreground">{transaction.note}</p>
                          </div>
                          <div className="text-right">
                            <p className={`font-mono text-sm sm:text-base font-semibold ${transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}`}>
                              {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                            </p>
                            <p className="text-xs text-muted-foreground">{format(new Date(transaction.date), 'd MMM')}</p>
                          </div>
                        </div>
                    </Link>
                  );
                })}
                {filteredTransactions.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>No transactions found.</p>
                        <p className="text-xs">Try changing the date range.</p>
                    </div>
                )}
              </div>
          </CardContent>
        </Card>
      </div>
      
      {transactionToAdd && (
        <AddTransactionDialog
            type="Debit"
            open={!!transactionToAdd}
            onOpenChange={(isOpen) => !isOpen && setTransactionToAdd(null)}
            employeeId={transactionToAdd.employee.id}
            prefill={{
                categoryId: transactionToAdd.category.id,
                totalInstallments: transactionToAdd.totalInstallments,
            }}
        />
      )}
    </div>
  );
}
