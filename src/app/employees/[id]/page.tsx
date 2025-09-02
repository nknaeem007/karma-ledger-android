
"use client";

import { useState, useContext, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, Plus, Minus, X, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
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
    const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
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
        setIsFabMenuOpen(false);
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
        <div className="flex flex-col gap-8 pb-24">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                        <Avatar className="h-32 w-32 border-4 border-primary/50 shadow-lg">
                            <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{employee.initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-center sm:text-left">
                            <CardTitle className="text-4xl font-bold font-headline">{employee.name}</CardTitle>
                            <CardDescription className="text-lg text-muted-foreground">{employee.company} - {employee.group}</CardDescription>
                            <div className="mt-4 flex items-center justify-center sm:justify-start gap-2">
                                <IndianRupee className="h-8 w-8 text-muted-foreground" />
                                <span className={`text-4xl font-bold ${employee.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                <span className="text-sm text-muted-foreground mt-2">Current Balance</span>
                            </div>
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
                     <div className="space-y-4">
                        {employeeTransactions.length > 0 ? employeeTransactions.map((transaction) => (
                             <div key={transaction.id} className="flex items-center p-2 -mx-2 rounded-lg">
                                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${transaction.type === 'Credit' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                                    {transaction.type === 'Credit' ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
                                </div>
                                <div className="ml-4 flex-grow">
                                  <p className="font-medium">{transaction.note}</p>
                                  <p className="text-sm text-muted-foreground">{format(new Date(transaction.date), 'PPpp')}</p>
                                </div>
                                <div className="text-right font-mono text-lg">
                                   <span className={transaction.type === 'Credit' ? 'text-green-400' : 'text-red-400'}>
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

            <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-2 md:hidden">
                {isFabMenuOpen && (
                    <div className="flex flex-col-reverse items-center gap-2">
                       <Button
                            variant="default"
                            className="rounded-full w-12 h-12 shadow-md"
                            size="icon"
                            onClick={() => openDialog('Credit')}
                        >
                            <Plus className="h-5 w-5" />
                        </Button>
                         <Button
                            variant="destructive"
                            className="rounded-full w-12 h-12 shadow-md"
                            size="icon"
                            onClick={() => openDialog('Debit')}
                        >
                            <Minus className="h-5 w-5" />
                        </Button>
                    </div>
                )}
                <Button
                    className="rounded-full w-14 h-14 shadow-lg bg-primary text-primary-foreground hover:bg-primary/90"
                    size="icon"
                    onClick={() => setIsFabMenuOpen(!isFabMenuOpen)}
                >
                    {isFabMenuOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
                </Button>
            </div>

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
