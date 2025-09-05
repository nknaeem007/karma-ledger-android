
"use client";

import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import * as React from 'react';
import { addDays, format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Filter,
  Calendar as CalendarIcon,
  Users,
  TrendingDown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmployeeContext } from '@/context/EmployeeContext';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from '@/lib/utils';
import { ArrowDownLeft, ArrowUpRight, Scale } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function DashboardPage() {
  noStore();
  const { transactions, employees } = React.useContext(EmployeeContext);
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: new Date(),
    to: new Date(),
  });

  const getEmployeeInfo = (employeeId: string) => {
    return employees.find(e => e.id === employeeId);
  }

  const handleDateChange = (newDate: Date) => {
    setDate({ from: newDate, to: newDate });
  };
  
  const handlePrevDay = () => {
    if (date?.from) {
      handleDateChange(subDays(date.from, 1));
    }
  };

  const handleNextDay = () => {
    if (date?.from) {
      handleDateChange(addDays(date.from, 1));
    }
  };


  const filteredTransactions = React.useMemo(() => {
    if (!date?.from) return transactions;
    const fromDate = date.from;
    const toDate = date.to ? addDays(date.to, 1) : addDays(date.from, 1);
    
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      // If a single day is selected, compare year, month, and day
      if (date.from && date.to && date.from.getTime() === date.to.getTime()) {
          const startOfDay = new Date(date.from);
          startOfDay.setHours(0, 0, 0, 0);
          const endOfDay = new Date(date.from);
          endOfDay.setHours(23, 59, 59, 999);
          return transactionDate >= startOfDay && transactionDate <= endOfDay;
      }
      return transactionDate >= fromDate && transactionDate < toDate;
    })
  }, [date, transactions]);
  
  const totalDebit = React.useMemo(() => {
    return transactions
        .filter(t => t.type === 'Debit')
        .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  return (
    <div className="relative flex flex-col gap-6 pb-16">
       <Card>
          <CardContent className="p-4 flex justify-around items-center">
              <div className="flex items-center gap-4">
                  <Users className="h-6 w-6 text-muted-foreground" />
                  <div className="text-2xl font-bold">{employees.length}</div>
              </div>
              <Separator orientation="vertical" className="h-10"/>
              <div className="flex items-center gap-4">
                  <TrendingDown className="h-6 w-6 text-muted-foreground text-red-500" />
                  <div className="text-2xl font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN')}</div>
              </div>
          </CardContent>
       </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Recent Transactions</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePrevDay}>
                <ChevronLeft className="h-4 w-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 w-[240px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <span>
                    {date?.from ? (
                      date.to && date.to.getTime() !== date.from.getTime() ? (
                        <>
                          {format(date.from, "PP")} - {format(date.to, "PP")}
                        </>
                      ) : (
                        format(date.from, "PP")
                      )
                    ) : (
                      "Filter"
                    )}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setDate({from: new Date(), to: new Date()})}>Today</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDate({from: addDays(new Date(), -7), to: new Date()})}>Last 7 days</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDate({from: addDays(new Date(), -30), to: new Date()})}>Last 30 days</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDate({from: new Date(new Date().getFullYear(), 0, 1), to: new Date()})}>This Year</DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Custom</DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent>
                       <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="date"
                              variant={"outline"}
                              className={cn(
                                "w-[300px] justify-start text-left font-normal",
                                !date && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {date?.from ? (
                                date.to ? (
                                  <>
                                    {format(date.from, "LLL dd, y")} -{" "}
                                    {format(date.to, "LLL dd, y")}
                                  </>
                                ) : (
                                  format(date.from, "LLL dd, y")
                                )
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              initialFocus
                              mode="range"
                              defaultMonth={date?.from}
                              selected={date}
                              onSelect={setDate}
                              numberOfMonths={2}
                            />
                          </PopoverContent>
                        </Popover>
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>

             <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNextDay}>
                <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {filteredTransactions.slice(0, 15).map((transaction) => {
              const employee = getEmployeeInfo(transaction.employeeId);
              if (!employee) return null;
              return (
                 <Link href={`/employees/${employee.id}`} key={transaction.id} className="block">
                    <div className="flex items-center p-2 -mx-2 rounded-lg hover:bg-muted/50 transition-colors border-b border-border/50 last:border-b-0">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                        <AvatarFallback>{employee.initials}</AvatarFallback>
                      </Avatar>
                      <div className="ml-4 flex-grow">
                        <p className="font-medium">{employee.name}</p>
                        <p className="text-sm text-muted-foreground">{transaction.note}</p>
                      </div>
                      <div className="text-right">
                         <p className={`font-mono font-semibold ${transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}`}>
                           {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                         </p>
                         <p className="text-sm text-muted-foreground">{format(new Date(transaction.date), 'PP')}</p>
                      </div>
                    </div>
                 </Link>
              );
            })}
             {filteredTransactions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                    No transactions found for the selected date.
                </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
