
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
  GalleryVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Calendar } from "@/components/ui/calendar";
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';


export default function DashboardPage() {
  noStore();
  const { transactions, employees } = React.useContext(EmployeeContext);
  const [date, setDate] = React.useState<DateRange | undefined>({
    from: subDays(new Date(), 6),
    to: new Date(),
  });
  const [isCustomPopoverOpen, setIsCustomPopoverOpen] = React.useState(false);


  const getEmployeeInfo = (employeeId: string) => {
    return employees.find(e => e.id === employeeId);
  }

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
    <div className="flex flex-col gap-4 h-full">
       <div className="flex-shrink-0 space-y-4">
         <Card>
            <CardContent className="p-2 flex justify-around items-center">
                <div className="flex items-center gap-1">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div className="text-base font-bold">{employees.length}</div>
                </div>
                <Separator orientation="vertical" className="h-6"/>
                <div className="flex items-center gap-1">
                    <TrendingDown className="h-4 w-4 text-muted-foreground text-red-500" />
                    <div className="text-base font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN')}</div>
                </div>
            </CardContent>
        </Card>

        <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePreviousDay}>
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 gap-1 w-full max-w-xs justify-start">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                        {date?.from ? (
                            date.to && date.from !== date.to ? (
                                <>
                                {format(date.from, "d MMM yy")} - {format(date.to, "d MMM yy")}
                                </>
                            ) : (
                                format(date.from, "d MMM yy")
                            )
                            ) : (
                            <span>Pick a date</span>
                            )
                        }
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-[200px]">
                    <DropdownMenuItem onSelect={() => setDate({from: new Date(), to: new Date()})}>Daily</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDate({from: startOfWeek(new Date()), to: endOfWeek(new Date())})}>Weekly</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDate({from: startOfMonth(new Date()), to: endOfMonth(new Date())})}>Monthly</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <Popover open={isCustomPopoverOpen} onOpenChange={setIsCustomPopoverOpen}>
                        <PopoverTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Custom</DropdownMenuItem>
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
                </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNextDay}>
                <ChevronRight className="h-4 w-4" />
                </Button>
                <Link href="/gallery" passHref>
                    <Button variant="outline" size="icon" className="h-8 w-8">
                        <GalleryVertical className="h-4 w-4" />
                        <span className="sr-only">View Gallery</span>
                    </Button>
                </Link>
        </div>
      </div>


      <Card className="flex-grow flex flex-col overflow-hidden">
        <CardHeader className="flex-shrink-0">
            <CardTitle className="text-base font-semibold">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow p-0 overflow-y-auto">
            <ScrollArea className="h-full">
              <div className="space-y-2 p-4 pt-0">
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
                    <div className="text-center py-8 text-muted-foreground flex flex-col items-center justify-center h-full">
                        <p>No transactions found.</p>
                        <p className="text-xs">Try changing the date range.</p>
                    </div>
                )}
              </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
