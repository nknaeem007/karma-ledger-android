

"use client";

import React, { useState, useContext, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EmployeeContext, Transaction, Employee } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, icons, Edit, Trash2, GitMerge, Lock, ShieldX, Signature, MoreVertical, EyeOff, RotateCw, Eye, Paperclip, Download, FileText, Ban, Info, ListCollapse } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { ClientOnly } from '@/components/client/ClientOnly';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

const AddTransactionDialog = dynamic(() => import('@/components/client/AddTransactionDialog'), { ssr: false });
const EditTransactionDialog = dynamic(() => import('@/components/EditTransactionDialog'), { ssr: false });
const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });


const DiscardTransactionDialog: React.FC<{
    transaction: Transaction;
    onConfirm: (remark: string) => void;
    children: React.ReactNode;
}> = ({ transaction, onConfirm, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [remark, setRemark] = useState('');

    const handleConfirm = () => {
        onConfirm(remark);
        setIsOpen(false);
        setRemark('');
    };

    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Discard Transaction?</DialogTitle>
                    <DialogDescription>
                        This will ignore the transaction from all calculations. Add a remark for why it's being discarded.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <Label htmlFor="discard-remark">Remark</Label>
                    <Textarea
                        id="discard-remark"
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        placeholder="e.g., Entry mistake, duplicate transaction..."
                        className="mt-2"
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button variant="destructive" onClick={handleConfirm} disabled={!remark}>Confirm Discard</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const EmployeeTransactionList = React.memo(({ 
    transactions,
    onEdit,
    onDelete,
    onSplit,
    onToggleDiscard
 }: { 
    transactions: Transaction[],
    onEdit: (transaction: Transaction) => void;
    onDelete: (transaction: Transaction) => void;
    onSplit: (transaction: Transaction) => void;
    onToggleDiscard: (transaction: Transaction, remark?: string) => void;
}) => {
    if (transactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }
    
    return (
        <div className="space-y-0.5">
            {transactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? icons[transaction.categoryIcon] : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 const isBulkAdvance = transaction.note === 'Bulk Advance';
                 const isBulkDebitClear = transaction.note === 'Bulk Debit Cleared' || transaction.note === 'Debit Cleared';
                 const categoryDisplayName = transaction.categoryName 
                    ? (transaction.counterValue ? `${transaction.categoryName} #${transaction.counterValue}` : transaction.categoryName)
                    : null;

                 return(
                     <div key={transaction.id} className={cn("flex items-center p-1 -mx-1 rounded-lg border-b border-border/50 last:border-b-0 group", transaction.isDiscarded && "bg-destructive/10", isBulkDebitClear && "bg-blue-500/10")}>
                        <div className="flex items-center justify-center w-7 h-7 rounded-full" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2) / 0.2)' : 'hsl(var(--chart-5) / 0.2)') }}>
                            <CategoryIcon className={cn("h-4 w-4", transaction.isDiscarded && "opacity-50")} style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                        </div>
                        <div className="ml-2 flex-grow">
                          <p className={cn("font-medium text-xs leading-tight", transaction.isDiscarded && "line-through text-muted-foreground")}>{transaction.note}</p>
                          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            {categoryDisplayName && <Badge variant="outline" className="py-0 px-1 text-[10px] bg-yellow-500/20 text-yellow-800 border-yellow-500/50">{categoryDisplayName}</Badge>}
                            <span>{format(new Date(transaction.date), 'dd/MM/yyyy, h:mm a')}</span>
                            {transaction.signatureData && <Signature className="h-3 w-3" />}
                            {transaction.attachmentDataUrl && <Paperclip className="h-3 w-3" />}
                            {transaction.remark && <FileText className="h-3 w-3" />}
                            {transaction.isDiscarded && <Ban className="h-3 w-3 text-destructive" />}
                          </div>
                        </div>
                        <div className={cn("text-right font-mono text-xs pr-2", transaction.isDiscarded && "line-through text-muted-foreground")}>
                           <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                           </span>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-50 group-hover:opacity-100">
                                    <MoreVertical className="h-4 w-4"/>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                {transaction.isDiscarded && transaction.discardRemark && (
                                     <Dialog>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Info className="mr-2 h-4 w-4" />
                                                <span>View Discard Remark</span>
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-sm">
                                            <DialogHeader>
                                                <DialogTitle>Discard Remark</DialogTitle>
                                            </DialogHeader>
                                            <div className="p-4 bg-muted rounded-lg space-y-2">
                                                <p className="text-sm">{transaction.discardRemark}</p>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )}
                                {transaction.signatureData && (
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Signature className="mr-2 h-4 w-4" />
                                                <span>View Signature</span>
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Transaction Signature</DialogTitle>
                                            </DialogHeader>
                                            <div className="p-4 bg-muted rounded-lg space-y-2">
                                                <Image src={transaction.signatureData} alt="Signature" width={400} height={200} className="w-full h-auto rounded-md bg-white" />
                                                {transaction.remark && (
                                                    <div className="pt-2">
                                                        <p className="text-xs font-semibold text-muted-foreground">REMARK</p>
                                                        <p className="text-sm bg-background/50 p-2 rounded-md">{transaction.remark}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )}
                                {transaction.attachmentDataUrl && (
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Paperclip className="mr-2 h-4 w-4" />
                                                <span>View Attachment</span>
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>{transaction.attachmentName || "Attachment"}</DialogTitle>
                                            </DialogHeader>
                                            <div className="p-4 bg-muted rounded-lg">
                                                <Image src={transaction.attachmentDataUrl} alt="Attachment" width={500} height={700} className="w-full h-auto max-h-[70vh] object-contain" />
                                            </div>
                                             <DialogFooter>
                                                <Button asChild variant="outline">
                                                    <a href={transaction.attachmentDataUrl} download={transaction.attachmentName || 'attachment'}>
                                                        <Download className="mr-2 h-4 w-4" />
                                                        Download
                                                    </a>
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                )}
                                {!isBulkAdvance && !transaction.isDiscarded && (
                                    <>
                                       {(transaction.signatureData || transaction.attachmentDataUrl) && <DropdownMenuSeparator />}
                                        <DropdownMenuItem onSelect={() => onEdit(transaction)}>
                                            <Edit className="mr-2 h-4 w-4"/>
                                            <span>Edit</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => onSplit(transaction)}>
                                            <GitMerge className="mr-2 h-4 w-4"/>
                                            <span>Split</span>
                                        </DropdownMenuItem>
                                    </>
                                )}

                                {(transaction.isDiscarded || !isBulkAdvance) && <DropdownMenuSeparator />}

                                 {transaction.isDiscarded ? (
                                    <DropdownMenuItem onSelect={() => onToggleDiscard(transaction)}>
                                        <RotateCw className="mr-2 h-4 w-4" />
                                        <span>Restore Transaction</span>
                                    </DropdownMenuItem>
                                ) : (
                                    !isBulkAdvance && (
                                        <DiscardTransactionDialog transaction={transaction} onConfirm={(remark) => onToggleDiscard(transaction, remark)}>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Ban className="mr-2 h-4 w-4" />
                                                <span>Discard</span>
                                            </DropdownMenuItem>
                                        </DiscardTransactionDialog>
                                    )
                                )}
                                <PasswordPromptDialog
                                    title="Delete Transaction?"
                                    description="This action will permanently delete this transaction. This cannot be undone."
                                    onConfirm={() => onDelete(transaction)}
                                    action="deleteTransaction"
                                >
                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                            {isBulkAdvance && <Lock className="mr-2 h-4 w-4" />}
                                        <Trash2 className="mr-2 h-4 w-4"/>
                                        <span>Delete</span>
                                    </DropdownMenuItem>
                                </PasswordPromptDialog>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )
            })}
        </div>
    );
});
EmployeeTransactionList.displayName = 'EmployeeTransactionList';


const EmployeeDetailPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const { employees, transactions, deleteTransaction, toggleTransactionDiscard, clearEmployeeDebit, toggleIgnoreEmployee, deleteEmployee, adminPassword, setEmiRecordSearch } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [addDialogType, setAddDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [isEditingEmployee, setIsEditingEmployee] = useState(false);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        const now = new Date();
        return transactions
            .filter(t => t.employeeId === id && new Date(t.date) <= now)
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
        
        toggleIgnoreEmployee(employee.id);
        toast({
            title: `Profile ${employee.isIgnored ? 'Restored' : 'Ignored'}`,
            description: `${employee.name}'s profile is now ${employee.isIgnored ? 'visible' : 'hidden'}.`,
        });
    }, [employee, toggleIgnoreEmployee, toast]);


    const handleClearDebit = useCallback(() => {
        if (employee) {
            const success = clearEmployeeDebit(employee.id);
            if (success) {
                toast({
                    title: 'Debit Cleared',
                    description: `The debit balance for ${employee.name} has been settled.`,
                });
            } else {
                 toast({
                    variant: 'destructive',
                    title: 'No Debit to Clear',
                    description: `${employee?.name} does not have an outstanding debit balance.`,
                });
            }
        }
    }, [employee, clearEmployeeDebit, toast]);
    
    const handleSplitRequest = useCallback((transaction: Transaction) => {
        router.push(`/employees/transactions/${transaction.id}`);
    }, [router]);
    
     const handleEmiRecordClick = () => {
        if (employee) {
            setEmiRecordSearch(employee.name);
            router.push('/emi-records');
        }
    };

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-24">
            <div className="md:col-span-1 flex flex-col gap-4">
                <Card>
                    <CardHeader className="p-3">
                        <div className="flex flex-row items-center gap-3">
                            <div className="relative group">
                                <Avatar className="h-9 w-9 border">
                                    <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                                    <AvatarFallback>{employee.initials}</AvatarFallback>
                                </Avatar>
                                {employee.avatarDataUrl && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                            <Eye className="h-4 w-4 text-white" />
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-md">
                                        <DialogHeader>
                                            <DialogTitle>Profile Photo</DialogTitle>
                                        </DialogHeader>
                                        <div className="p-4 bg-muted rounded-lg">
                                            <Image src={employee.avatarDataUrl} alt="Employee Avatar" width={400} height={400} className="w-full h-auto rounded-lg" />
                                        </div>
                                    </DialogContent>
                                </Dialog>
                                )}
                            </div>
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
                            <div className="flex items-center gap-1">
                                <Button onClick={() => openAddDialog('Credit')} size="sm" className="h-8 px-2 text-xs">Credit</Button>
                                <Button onClick={() => openAddDialog('Debit')} variant="destructive" size="sm" className="h-8 px-2 text-xs">Debit</Button>
                                
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onSelect={() => setIsEditingEmployee(true)}>
                                            <Edit className="mr-2 h-4 w-4" />
                                            <span>Edit Profile</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={handleEmiRecordClick}>
                                            <ListCollapse className="mr-2 h-4 w-4" />
                                            <span>EMI Records</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {employee.balance < 0 && (
                                            <PasswordPromptDialog
                                                title="Clear Debit Balance?"
                                                description={`This will create a credit transaction of ₹${Math.abs(employee.balance).toLocaleString('en-IN')} for ${employee.name} to settle their outstanding debit. This action cannot be undone.`}
                                                onConfirm={handleClearDebit}
                                                action="clearDebit"
                                            >
                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                    <ShieldX className="mr-2 h-4 w-4" />
                                                    Clear Debit
                                                </DropdownMenuItem>
                                            </PasswordPromptDialog>
                                        )}
                                        <DropdownMenuItem onSelect={handleToggleIgnore}>
                                        {employee.isIgnored ? <RotateCw className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                                        <span>{employee.isIgnored ? 'Restore Profile' : 'Ignore Profile'}</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <PasswordPromptDialog
                                            title="Delete Employee?"
                                            description={`This will permanently delete ${employee.name} and all their transaction history. This action cannot be undone.`}
                                            onConfirm={handleEmployeeDelete}
                                            action="deleteEmployee"
                                        >
                                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                <span>Delete Permanently</span>
                                            </DropdownMenuItem>
                                        </PasswordPromptDialog>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    </CardHeader>
                </Card>
            </div>

            <div className="md:col-span-2">
                <Card>
                    <CardHeader className="p-3">
                        <CardTitle className="text-sm font-semibold">Transaction History</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-2">
                        <ClientOnly>
                            <EmployeeTransactionList 
                                transactions={employeeTransactions} 
                                onEdit={(transaction) => setEditingTransaction(transaction)}
                                onDelete={handleDeleteRequest}
                                onSplit={handleSplitRequest}
                                onToggleDiscard={handleToggleDiscard}
                            />
                        </ClientOnly>
                    </CardContent>
                </Card>
            </div>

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

    

