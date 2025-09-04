
"use client";

import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import * as React from 'react';
import { addDays, format } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Filter,
  Calendar as CalendarIcon,
  ArrowUpRight,
  ArrowDownLeft,
  Scale
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

export default function DashboardPage() {
  noStore();
  const { transactions, employees } = React.useContext(EmployeeContext);
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: new Date(2023, 0, 1),
    to: new Date(),
  });

  const getEmployeeInfo = (employeeId: string) => {
    return employees.find(e => e.id === employeeId);
  }

  const filteredTransactions = React.useMemo(() => {
    if (!date?.from) return transactions;
    const toDate = date.to ? addDays(date.to, 1) : addDays(date.from, 1);
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= date.from! && transactionDate < toDate;
    })
  }, [date, transactions]);

  const totalCredit = React.useMemo(() => filteredTransactions.filter(t => t.type === 'Credit').reduce((sum, t) => sum + t.amount, 0), [filteredTransactions]);
  const totalDebit = React.useMemo(() => filteredTransactions.filter(t => t.type === 'Debit').reduce((sum, t) => sum + t.amount, 0), [filteredTransactions]);
  const netBalance = totalCredit - totalDebit;

  return (
    <div className="relative flex flex-col gap-6 pb-16">
        <div className="flex flex-wrap items-center justify-around gap-4 md:gap-8 text-center">
            <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground">Total Credit</span>
                <span className="text-base font-bold text-green-500 flex items-center gap-1">
                    <ArrowUpRight className="h-4 w-4" />
                    ₹{totalCredit.toLocaleString('en-IN')}
                </span>
            </div>
             <Separator orientation="vertical" className="h-8 hidden md:block" />
            <div className="flex flex-col items-center">
                 <span className="text-xs text-muted-foreground">Total Debit</span>
                 <span className="text-base font-bold text-red-500 flex items-center gap-1">
                    <ArrowDownLeft className="h-4 w-4" />
                    ₹{totalDebit.toLocaleString('en-IN')}
                </span>
            </div>
             <Separator orientation="vertical" className="h-8 hidden md:block"/>
            <div className="flex flex-col items-center">
                 <span className="text-xs text-muted-foreground">Net Balance</span>
                 <span className={`text-base font-bold flex items-center gap-1 ${netBalance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    <Scale className="h-4 w-4" />
                     ₹{netBalance.toLocaleString('en-IN')}
                </span>
            </div>
        </div>


      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>A list of recent financial transactions.</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setDate({from: new Date(), to: new Date()})}>Daily</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDate({from: addDays(new Date(), -7), to: new Date()})}>Weekly</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDate({from: addDays(new Date(), -30), to: new Date()})}>Monthly</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDate({from: addDays(new Date(), -365), to: new Date()})}>Yearly</DropdownMenuItem>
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
