
"use client";

import React, { useState, useContext, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Transaction, Employee } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { IndianRupee, Edit, Trash2, MoreVertical, EyeOff, RotateCw, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useIsMobile } from '@/hooks/use-mobile';
import EmployeeTransactionList from '@/components/employees/[id]/EmployeeTransactionList';
import { useSettingsContext } from '@/context/SettingsContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Image from 'next/image';


const AddTransactionDialog = dynamic(() => import('@/components/client/AddTransactionDialog'), { ssr: false });
const EditTransactionDialog = dynamic(() => import('@/components/EditTransactionDialog'), { ssr: false });
const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });

const EmployeeDetailPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const { employees, deleteEmployee, toggleIgnoreEmployee } = useEmployeeContext();
    const { transactions, deleteTransaction, toggleTransactionDiscard, addTransaction } = useTransactionContext();
    const { creditCategories } = useSettingsContext();
    const { toast } = useToast();
    const [addDialogType, setAddDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [isEditingEmployee, setIsEditingEmployee] = useState(false);
    const isMobile = useIsMobile();

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions
            .filter(t => t && t.id && t.employeeId === id)
            .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [id, transactions]);

    const openAddDialog = useCallback((type: 'Credit' | 'Debit') => {
        setAddDialogType(type);
    }, []);
    
    const closeDialogs = useCallback(() => {
        setAddDialogType(null);
        setEditingTransaction(null);
        setIsEditingEmployee(false);
    }, []);

    const handleDeleteRequest = useCallback((transaction: Transaction) => {
        deleteTransaction(transaction.id);
        toast({
            title: 'Transaction Deleted',
            description: `The transaction has been successfully deleted.`,
        });
    }, [deleteTransaction, toast]);
    
    const handleToggleDiscard = useCallback((transaction: Transaction, remark?: string) => {
        toggleTransactionDiscard(transaction.id, remark);
        toast({
            title: `Transaction ${transaction.isDiscarded ? 'Restored' : 'Discarded'}`,
            description: `The transaction has been ${transaction.isDiscarded ? 'restored' : 'discarded'}.`,
        });
    }, [toggleTransactionDiscard, toast]);
    
    const handleEmployeeDelete = useCallback(() => {
         if (employee) {
            deleteEmployee(employee.id);
            toast({
                title: 'Employee Deleted',
                description: `${employee.name} has been permanently deleted.`,
            });
            router.push('/employees');
        }
    }, [employee, deleteEmployee, toast, router]);

    const handleToggleIgnore = useCallback(() => {
        if (!employee) return;
        const newIgnoredState = !employee.isIgnored;
        toggleIgnoreEmployee(employee.id);
        toast({
            title: `Profile ${newIgnoredState ? 'Ignored' : 'Restored'}`,
            description: `${employee.name}'s profile is now ${newIgnoredState ? 'hidden' : 'visible'}.`,
        });
    }, [employee, toggleIgnoreEmployee, toast]);

    const handleResetCounters = useCallback(() => {
        if (!employee) return;
        const resetCategory = creditCategories.find(c => c.id === 'counter_reset');
        if (!resetCategory) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Counter Reset category not found.'
            });
            return;
        }

        addTransaction({
            employeeIds: [employee.id],
            type: 'Credit',
            amount: 0,
            date: new Date().toISOString(),
            note: 'Manual counter reset',
            categoryId: resetCategory.id,
        });

        toast({
            title: 'Counters Reset',
            description: `All category counters for ${employee.name} have been reset.`,
        });
    }, [employee, addTransaction, creditCategories, toast]);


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
        <div className="space-y-4">
            <Card>
                <CardHeader className="p-3">
                    <div className="flex items-start gap-3">
                        <Dialog>
                            <DialogTrigger asChild>
                                <Avatar className="h-12 w-12 border cursor-pointer">
                                    <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} />
                                    <AvatarFallback>{employee.initials}</AvatarFallback>
                                </Avatar>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>{employee.name}'s Profile Photo</DialogTitle>
                                </DialogHeader>
                                <div className="p-4 bg-muted rounded-lg">
                                    <Image 
                                        src={employee.avatarDataUrl || employee.avatar} 
                                        alt={employee.name}
                                        width={400}
                                        height={400}
                                        className="w-full h-auto rounded-md"
                                    />
                                </div>
                            </DialogContent>
                        </Dialog>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                                <div>
                                    <CardTitle className="text-base font-semibold truncate">{employee.name}</CardTitle>
                                    <CardDescription className="text-xs text-muted-foreground truncate">{employee.company} - {employee.group}</CardDescription>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 -mr-2 -mt-1">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onSelect={() => setIsEditingEmployee(true)}><Edit className="mr-2 h-4 w-4" /><span>Edit Profile</span></DropdownMenuItem>
                                        <DropdownMenuItem onSelect={handleToggleIgnore}>
                                        {employee.isIgnored ? <RotateCw className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                                        <span>{employee.isIgnored ? 'Restore Profile' : 'Ignore Profile'}</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={handleResetCounters}>
                                            <RotateCw className="mr-2 h-4 w-4" />
                                            <span>Reset Counters</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <PasswordPromptDialog
                                            title="Delete Employee?"
                                            description={`This will permanently delete ${employee.name} and all their transaction history. This action cannot be undone.`}
                                            onConfirm={handleEmployeeDelete}
                                            action="deleteEmployee"
                                        >
                                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Delete Permanently</span></DropdownMenuItem>
                                        </PasswordPromptDialog>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-2">
                                <div className="flex items-center gap-1.5">
                                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                                    <span className={`text-lg font-bold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                        {Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button size={isMobile ? 'icon' : 'sm'} variant="outline" className="h-8 text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700" onClick={() => openAddDialog('Credit')}>
                                        <Plus className="mr-2 h-4 w-4 sm:mr-1" />
                                        <span className="hidden sm:inline">Credit</span>
                                    </Button>
                                    <Button size={isMobile ? 'icon' : 'sm'} variant="outline" className="h-8 text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700" onClick={() => openAddDialog('Debit')}>
                                        <Minus className="h-4 w-4 sm:mr-1" />
                                        <span className="hidden sm:inline">Debit</span>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Card>
                <CardHeader className="p-3">
                    <CardTitle className="text-base font-semibold">Transaction History</CardTitle>
                </CardHeader>
                <CardContent className="p-2">
                    <EmployeeTransactionList 
                        transactions={employeeTransactions} 
                        employee={employee}
                        onEdit={(transaction) => setEditingTransaction(transaction)}
                        onDelete={handleDeleteRequest}
                        onToggleDiscard={handleToggleDiscard}
                    />
                </CardContent>
            </Card>

            {addDialogType && (
              <AddTransactionDialog
                type={addDialogType}
                open={!!addDialogType}
                onOpenChange={(isOpen) => !isOpen && closeDialogs()}
                employeeId={id as string}
              />
            )}
            
            {editingTransaction && (
              <EditTransactionDialog
                transaction={editingTransaction}
                open={!!editingTransaction}
                onOpenChange={(isOpen) => !isOpen && closeDialogs()}
              />
            )}
            
            {isEditingEmployee && (
              <AddEmployeeDialog
                employee={employee}
                open={isEditingEmployee}
                onOpenChange={(isOpen) => !isOpen && closeDialogs()}
              />
            )}

        </div>
    )
};
export default React.memo(EmployeeDetailPage);

    