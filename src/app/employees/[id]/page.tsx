
"use client";

import { useState, useContext, useMemo, memo } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddTransactionDialog } from '@/components/AddTransactionDialog';
import { format } from 'date-fns';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';

const EmployeeTransactionList = memo(function EmployeeTransactionList({ transactions }: { transactions: Transaction[] }) {
    if (transactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }

    return (
        <div className="space-y-1">
            {transactions.map((transaction) => (
                 <div key={transaction.id} className="flex items-center p-1.5 -mx-1.5 rounded-lg border-b border-border/50 last:border-b-0">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${transaction.type === 'Credit' ? 'bg-green-100 dark:bg-green-900/50 text-green-500 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/50 text-red-500 dark:text-red-400'}`}>
                        {transaction.type === 'Credit' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                    </div>
                    <div className="ml-3 flex-grow">
                      <p className="font-medium text-sm">{transaction.note}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(transaction.date), 'dd MMM, yy hh:mma')}</p>
                    </div>
                    <div className="text-right font-mono text-base">
                       <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                            {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                       </span>
                    </div>
                </div>
            ))}
        </div>
    );
});


export default function EmployeeDetailPage() {
    const { id } = useParams();
    const { employees, transactions } = useContext(EmployeeContext);
    const [dialogType, setDialogType] = useState<'Credit' | 'Debit' | null>(null);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions.filter(t => t.employeeId === id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [id, transactions]);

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
                    <CardTitle className="text-lg">Transaction History</CardTitle>
                    <CardDescription className="text-sm">A record of all payments and advances for {employee.name}.</CardDescription>
                </CardHeader>
                <CardContent>
                     <EmployeeTransactionList transactions={employeeTransactions} />
                </CardContent>
            </Card>

            {dialogType && (
              <AddTransactionDialog
                type={dialogType}
                open={!!dialogType}
                onOpenChange={(isOpen) => !isOpen && setDialogType(null)}
                employeeId={id as string}
              />
            )}
        </div>
    )
}
