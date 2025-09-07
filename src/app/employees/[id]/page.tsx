
"use client";

import { useState, useContext, useMemo, memo } from 'react';
import { useParams } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, icons, Edit } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddTransactionDialog } from '@/components/AddTransactionDialog';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';

const EmployeeTransactionList = memo(function EmployeeTransactionList({ transactions, onEdit }: { transactions: Transaction[], onEdit: (transaction: Transaction) => void }) {
    if (transactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }

    return (
        <div className="space-y-0.5">
            {transactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? icons[transaction.categoryIcon] : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 return(
                     <div key={transaction.id} className="flex items-center p-1 -mx-1 rounded-lg border-b border-border/50 last:border-b-0 group">
                        <div className="flex items-center justify-center w-7 h-7 rounded-full" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2) / 0.2)' : 'hsl(var(--chart-5) / 0.2)') }}>
                            <CategoryIcon className="h-4 w-4" style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                        </div>
                        <div className="ml-2 flex-grow">
                          <p className="font-medium text-xs leading-tight">{transaction.note}</p>
                          <div className="text-xs text-muted-foreground">
                            {transaction.categoryName && <Badge variant="outline" className="mr-1 py-0 px-1 text-[10px]">{transaction.categoryName}</Badge>}
                            {format(new Date(transaction.date), 'dd/MM, h:mma')}
                          </div>
                        </div>
                        <div className="text-right font-mono text-xs">
                           <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                           </span>
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                             <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(transaction)}>
                                <Edit className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    </div>
                )
            })}
        </div>
    );
});


export default function EmployeeDetailPage() {
    const { id } = useParams();
    const { employees, transactions } = useContext(EmployeeContext);
    const [dialogType, setDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions.filter(t => t.employeeId === id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [id, transactions]);

    const openAddDialog = (type: 'Credit' | 'Debit') => {
        setTransactionToEdit(null);
        setDialogType(type);
    }
    
    const openEditDialog = (transaction: Transaction) => {
        setDialogType(transaction.type);
        setTransactionToEdit(transaction);
    }

    const closeDialog = () => {
        setDialogType(null);
        setTransactionToEdit(null);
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
        <div className="flex flex-col gap-3 pb-24">
            <Card>
                <CardHeader className="p-3">
                     <div className="flex flex-row items-center gap-3">
                        <Avatar className="h-9 w-9 border">
                            <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{employee.initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                            <CardTitle className="text-sm font-semibold leading-none">{employee.name}</CardTitle>
                            <CardDescription className="text-xs text-muted-foreground">{employee.company} - {employee.group}</CardDescription>
                            <div className="mt-1 flex items-center gap-1">
                                <IndianRupee className="h-3 w-3 text-muted-foreground" />
                                <span className={`text-sm font-bold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                    {Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>
                         <div className="flex flex-col gap-1">
                            <Button onClick={() => openAddDialog('Credit')} size="sm" className="h-6 px-2 text-xs">Credit</Button>
                            <Button onClick={() => openAddDialog('Debit')} variant="destructive" size="sm" className="h-6 px-2 text-xs">Debit</Button>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Card>
                <CardHeader className="p-3">
                    <CardTitle className="text-sm font-semibold">Transaction History</CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-2">
                     <EmployeeTransactionList transactions={employeeTransactions} onEdit={openEditDialog} />
                </CardContent>
            </Card>

            {dialogType && (
              <AddTransactionDialog
                type={dialogType}
                open={!!dialogType}
                onOpenChange={(isOpen) => !isOpen && closeDialog()}
                employeeId={id as string}
                transactionToEdit={transactionToEdit}
              />
            )}
        </div>
    )
}
