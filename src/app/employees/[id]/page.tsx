
"use client";

import { useState, useContext } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';
import { Plus, Minus, Paperclip, IndianRupee, X } from 'lucide-react';
import { AddTransactionDialog } from '@/components/AddTransactionDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const mockTransactions = [
    { id: 't1', type: 'Credit', amount: 2500, date: '2024-05-20', note: 'Weekly Salary' },
    { id: 't2', type: 'Debit', amount: 500, date: '2024-05-22', note: 'Advance for tools' },
    { id: 't3', type: 'Credit', amount: 2500, date: '2024-05-13', note: 'Weekly Salary' },
    { id: 't4', type: 'Debit', amount: 150, date: '2024-05-15', note: 'Lunch expense' },
];

export default function EmployeeDetailPage() {
    const { id } = useParams();
    const { employees } = useContext(EmployeeContext);
    const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
    
    const employee = employees.find(e => e.id === id);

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

    const handleAddTransaction = (transaction: any) => {
        // In a real app, you would update the state or call an API
        console.log("New Transaction:", transaction);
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
                                    {Math.abs(employee.balance).toLocaleString('en-IN')}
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
                        {mockTransactions.map((transaction) => (
                            <TableRow key={transaction.id}>
                                <TableCell>
                                    <Badge variant={transaction.type === 'Credit' ? 'secondary' : 'destructive'}>
                                    {transaction.type}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono">₹{transaction.amount.toLocaleString('en-IN')}</TableCell>
                                <TableCell className="hidden md:table-cell text-center">{transaction.date}</TableCell>
                                <TableCell className="hidden sm:table-cell">{transaction.note}</TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

             <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-2">
                {isFabMenuOpen && (
                    <div className="flex flex-col items-center gap-2">
                        <AddTransactionDialog employee={employee} type="Credit" onAddTransaction={handleAddTransaction} useFab />
                        <AddTransactionDialog employee={employee} type="Debit" onAddTransaction={handleAddTransaction} useFab />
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
        </div>
    )
}
