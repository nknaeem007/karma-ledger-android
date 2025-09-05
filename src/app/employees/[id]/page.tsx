
"use client";

import { useState, useContext, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddTransactionDialog, NewTransactionData } from '@/components/AddTransactionDialog';
import { format } from 'date-fns';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';

export default function EmployeeDetailPage() {
    const { id } = useParams();
    const { employees, transactions, addTransaction } = useContext(EmployeeContext);
    const [dialogType, setDialogType] = useState<'Credit' | 'Debit' | null>(null);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions.filter(t => t.employeeId === id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [id, transactions]);

    const chartData = useMemo(() => {
        return employeeTransactions.slice(0, 10).reverse().map(t => ({
            date: format(new Date(t.date), 'MMM d'),
            Credit: t.type === 'Credit' ? t.amount : 0,
            Debit: t.type === 'Debit' ? t.amount : 0,
        }));
    }, [employeeTransactions]);

    const chartConfig: ChartConfig = {
        Credit: {
            label: 'Credit',
            color: 'hsl(var(--chart-2))',
        },
        Debit: {
            label: 'Debit',
            color: 'hsl(var(--chart-5))',
        }
    } satisfies ChartConfig;


    const handleAddTransaction = (transaction: NewTransactionData) => {
        if (!id) return;
        addTransaction({ ...transaction, employeeId: id as string });
        setDialogType(null);
    };

    const openDialog = (type: 'Credit' | 'Debit') => {
        setDialogType(type);
    }

    if (!employee) {
        return (
            <div className="flex flex-col gap-6 items-center justify-center h-full">
                <Card>
                    <CardHeader>
                        <CardTitle>Employee Not Found</CardTitle>
                        <CardDescription>Could not find an employee with ID: {id}</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6 pb-24">
            <Card>
                <CardHeader className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <Avatar className="h-20 w-20 sm:h-24 sm:w-24 border-4 border-primary/50 shadow-lg">
                            <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{employee.initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-center sm:text-left">
                            <CardTitle className="text-2xl sm:text-4xl font-bold font-headline">{employee.name}</CardTitle>
                            <CardDescription className="text-base sm:text-lg text-muted-foreground">{employee.company} - {employee.group}</CardDescription>
                            <div className="mt-2 sm:mt-4 flex items-center justify-center sm:justify-start gap-2">
                                <IndianRupee className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                                <span className={`text-3xl sm:text-4xl font-bold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                    {Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                <span className="text-xs sm:text-sm text-muted-foreground self-end mb-1">Balance</span>
                            </div>
                        </div>
                         <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                            <Button onClick={() => openDialog('Credit')} size="sm" className="flex-1">Add Credit</Button>
                            <Button onClick={() => openDialog('Debit')} variant="destructive" size="sm" className="flex-1">Add Debit</Button>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Transaction Overview</CardTitle>
                    <CardDescription>A visual summary of the last 10 transactions.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="w-full h-[250px]">
                        <BarChart accessibilityLayer data={chartData}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => value}
                            />
                            <YAxis tickLine={false} axisLine={false} />
                             <Tooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="dot" />}
                                />
                            <Bar dataKey="Credit" fill="var(--color-Credit)" radius={4} />
                            <Bar dataKey="Debit" fill="var(--color-Debit)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Transaction History</CardTitle>
                    <CardDescription>A record of all payments and advances for {employee.name}.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="space-y-2">
                        {employeeTransactions.length > 0 ? employeeTransactions.map((transaction) => (
                             <div key={transaction.id} className="flex items-center p-2 -mx-2 rounded-lg border-b border-border/50 last:border-b-0">
                                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${transaction.type === 'Credit' ? 'bg-green-100 dark:bg-green-900/50 text-green-500 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/50 text-red-500 dark:text-red-400'}`}>
                                    {transaction.type === 'Credit' ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
                                </div>
                                <div className="ml-4 flex-grow">
                                  <p className="font-medium">{transaction.note}</p>
                                  <p className="text-sm text-muted-foreground">{format(new Date(transaction.date), 'PPp')}</p>
                                </div>
                                <div className="text-right font-mono text-lg">
                                   <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                        {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                                   </span>
                                </div>
                            </div>
                        )) : (
                            <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>
                        )}
                        </div>
                </CardContent>
            </Card>

            {dialogType && (
              <AddTransactionDialog
                type={dialogType}
                onAddTransaction={handleAddTransaction}
                open={!!dialogType}
                onOpenChange={(isOpen) => !isOpen && setDialogType(null)}
                employeeId={id as string}
              />
            )}
        </div>
    )
}
