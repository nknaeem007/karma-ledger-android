
"use client";

import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import * as React from 'react';
import { addDays, format, subDays, endOfDay } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';


const DashboardPage = () => {
  noStore();
  const { transactions, employees } = React.useContext(EmployeeContext);
  const [date, setDate] = React.useState<DateRange | undefined>(undefined);
  const [isCustomPopoverOpen, setIsCustomPopoverOpen] = React.useState(false);

  const getEmployeeInfo = React.useCallback((employeeId: string) => {
    return employees.find(e => e.id === employeeId);
  }, [employees]);

  React.useEffect(() => {
    setDate({
        from: subDays(new Date(), 6),
        to: new Date(),
    });
  }, []);

  const filteredTransactions = React.useMemo(() => {
    if (!date?.from) return [];
    
    const fromDate = date.from;
    const toDate = date.to ? endOfDay(date.to) : endOfDay(date.from);
    
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= fromDate && transactionDate <= toDate;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [date, transactions]);


  const handlePreviousDay = React.useCallback(() => {
    setDate(prev => {
        if (!prev) return prev;
        const from = prev?.from ? subDays(prev.from, 1) : new Date();
        const to = prev?.to && prev.from === prev.to ? subDays(prev.to, 1) : from;
        return { from, to };
    });
  }, []);

  const handleNextDay = React.useCallback(() => {
    setDate(prev => {
        if (!prev) return prev;
        const from = prev?.from ? addDays(prev.from, 1) : new Date();
        const to = prev?.to && prev.from === prev.to ? addDays(prev.to, 1) : from;
        return { from, to };
    });
  }, []);

  const handleDateSelect = React.useCallback((newDate: DateRange | undefined) => {
    setDate(newDate);
    setIsCustomPopoverOpen(false);
  }, []);
  

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 md:h-9 md:w-9" onClick={handlePreviousDay}>
              <ChevronLeft className="h-4 w-4" />
          </Button>
          <Popover open={isCustomPopoverOpen} onOpenChange={setIsCustomPopoverOpen}>
              <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 md:h-9 gap-1 w-full max-w-sm justify-center">
                  <CalendarIcon className="h-4 w-4 mr-1 hidden sm:inline-block" />
                      {!date ? 'Loading...' : date.from ? (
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
              <Button variant="outline" size="icon" className="h-8 w-8 md:h-9 md:w-9" onClick={handleNextDay}>
              <ChevronRight className="h-4 w-4" />
              </Button>
      </div>
      
       <div className="grid grid-cols-1 md:gap-6">
        <Card>
          <CardHeader className="p-3 pb-2 md:p-4">
            <CardTitle className="text-base md:text-lg">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="p-2 md:p-4">
              <div className="space-y-1">
                {filteredTransactions.length > 0 ? filteredTransactions.slice(0, 15).map((transaction) => {
                  const employee = getEmployeeInfo(transaction.employeeId);
                  if (!employee) return null;
                  return (
                    <div key={transaction.id} className="flex items-center p-2 -mx-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <Link href={`/employees/${employee.id}`} className="flex-1 flex items-center min-w-0">
                            <Avatar className="h-9 w-9 sm:h-10 sm:w-10">
                                <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                                <AvatarFallback>{employee.initials}</AvatarFallback>
                            </Avatar>
                            <div className="ml-3 flex-grow overflow-hidden">
                                <p className="font-medium text-sm sm:text-base truncate">{employee.name}</p>
                                <p className="text-xs text-muted-foreground">{format(new Date(transaction.date), 'd MMM yyyy, h:mm a')}</p>
                            </div>
                        </Link>
                        <div className="text-right shrink-0">
                           <div className="flex items-center gap-2">
                               {(transaction.note || transaction.remark) && (
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                                <FileText className="h-4 w-4" />
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-md">
                                            <DialogHeader>
                                                <DialogTitle>Transaction Details</DialogTitle>
                                            </DialogHeader>
                                            <div className="py-4 text-sm text-muted-foreground bg-muted/50 p-3 rounded-md whitespace-pre-wrap space-y-2">
                                                {transaction.note && <div><p className="font-semibold text-foreground">Note:</p><p>{transaction.note}</p></div>}
                                                {transaction.remark && <div><p className="font-semibold text-foreground">Remark:</p><p>{transaction.remark}</p></div>}
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )}
                               <div>
                                    <p className={`font-mono text-sm sm:text-base font-semibold ${transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}`}>
                                    {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate max-w-40">{transaction.note || transaction.categoryName}</p>
                               </div>
                           </div>
                        </div>
                    </div>
                  );
                }) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>No transactions found.</p>
                        <p className="text-xs">Try changing the date range.</p>
                    </div>
                )}
              </div>
          </CardContent>
        </Card>
      </div>
      
    </div>
  );
};
export default React.memo(DashboardPage);
