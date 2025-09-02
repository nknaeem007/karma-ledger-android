
"use client";

import { useState, useContext, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, Plus, Minus, X } from 'lucide-react';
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

export default function EmployeeDetailPage() {
    const { id } = useParams();
    const { employees, transactions, addTransaction } = useContext(EmployeeContext);
    const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
    const [dialogType, setDialogType] = useState<'Credit' | 'Debit' | null>(null);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions.filter(t => t.employeeId === id);
    }, [id, transactions]);

    const handleAddTransaction = (transaction: NewTransactionData) => {
        if (!id) return;
        addTransaction({ ...transaction, employeeId: id });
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
                        <Avatar className="h-28 w-28 border-4 border-background shadow-lg">
                            <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{employee.initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-center sm:text-left">
                            <CardTitle className="text-3xl font-bold font-headline">{employee.name}</CardTitle>
                            <CardDescription className="text-lg">{employee.company} - {employee.group}</CardDescription>
                            <div className="mt-4 flex items-center justify-center sm:justify-start gap-2">
                                <IndianRupee className="h-6 w-6 text-muted-foreground" />
                                <span className={`text-3xl font-bold ${employee.balance >= 0 ? 'text-foreground' : 'text-destructive'}`}>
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
                    <CardTitle>Transaction History</CardTitle>
                    <CardDescription>A record of all payments and advances for {employee.name}.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="hidden md:table-cell text-center">Date</TableHead>
                            <TableHead className="hidden sm:table-cell">Note</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {employeeTransactions.length > 0 ? employeeTransactions.map((transaction) => (
                            <TableRow key={transaction.id}>
                                <TableCell>
                                    <Badge variant={transaction.type === 'Credit' ? 'secondary' : 'destructive'}>
                                    {transaction.type}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono">₹{transaction.amount.toLocaleString('en-IN')}</TableCell>
                                <TableCell className="hidden md:table-cell text-center">{format(new Date(transaction.date), 'PP')}</TableCell>
                                <TableCell className="hidden sm:table-cell">{transaction.note}</TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center">No transactions yet.</TableCell>
                            </TableRow>
                        )}
                        </TableBody>
                    </Table>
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
                    className="rounded-full w-14 h-14 shadow-lg"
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
