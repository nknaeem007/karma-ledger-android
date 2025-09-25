
"use client";

import React, { useState, useContext, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EmployeeContext, Transaction, Employee } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, icons, Edit, Trash2, GitMerge, Lock, Signature, MoreVertical, EyeOff, RotateCw, Eye, Paperclip, Download, FileText, Ban, Info } from 'lucide-react';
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
    employee,
    onEdit,
    onDelete,
    onSplit,
    onToggleDiscard
 }: { 
    transactions: Transaction[],
    employee: Employee | undefined,
    onEdit: (transaction: Transaction) => void;
    onDelete: (transaction: Transaction) => void;
    onSplit: (transaction: Transaction) => void;
    onToggleDiscard: (transaction: Transaction, remark?: string) => void;
}) => {

    if (transactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }
    
    return (
        <div className="space-y-2">
            {transactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? icons[transaction.categoryIcon] : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 const isBulkAdvance = transaction.note === 'Bulk Advance';
                 const isBulkDebitClear = transaction.note === 'Bulk Debit Cleared' || transaction.note === 'Debit Cleared';
                 const isSplit = transaction.note === 'Split Transaction';
                 const categoryWithCounter = transaction.categoryName && transaction.counter ? `${transaction.categoryName} (${transaction.counter})` : transaction.categoryName;

                 return(
                     <div key={transaction.id} className={cn("border rounded-lg overflow-hidden group", transaction.isDiscarded && "bg-destructive/10 border-destructive/20", isBulkDebitClear && "bg-blue-500/10 border-blue-500/20")}>
                        <div className="flex items-center p-2 bg-card">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2) / 0.2)' : 'hsl(var(--chart-5) / 0.2)') }}>
                                <CategoryIcon className="h-4 w-4" style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                            </div>
                            <div className="ml-3 flex-grow overflow-hidden">
                                <p className={cn("font-medium text-sm leading-tight truncate", transaction.isDiscarded && "line-through text-muted-foreground")}>{transaction.note}</p>
                                <span className="text-xs text-muted-foreground">{format(new Date(transaction.date), 'dd/MM/yy, h:mm a')}</span>
                            </div>
                            <div className={cn("text-right font-mono text-sm md:text-base pr-2", transaction.isDiscarded && "line-through text-muted-foreground")}>
                               <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                    {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                               </span>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8 -mr-2">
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
                                    
                                    {(transaction.signatureData || transaction.attachmentDataUrl || (transaction.isDiscarded && transaction.discardRemark)) && <DropdownMenuSeparator />}
                                    
                                    {!transaction.isDiscarded && (
                                        <>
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
                                    
                                     {transaction.isDiscarded ? (
                                        <DropdownMenuItem onSelect={() => onToggleDiscard(transaction)}>
                                            <RotateCw className="mr-2 h-4 w-4" />
                                            <span>Restore Transaction</span>
                                        </DropdownMenuItem>
                                    ) : (
                                        <DiscardTransactionDialog transaction={transaction} onConfirm={(remark) => onToggleDiscard(transaction, remark)}>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Ban className="mr-2 h-4 w-4" />
                                                <span>Discard</span>
                                            </DropdownMenuItem>
                                        </DiscardTransactionDialog>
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
                        {(categoryWithCounter || transaction.remark || transaction.signatureData || transaction.attachmentDataUrl || isSplit || transaction.isDiscarded) && (
                             <div className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2 bg-muted/50 border-t text-xs text-muted-foreground">
                                {categoryWithCounter && <Badge variant="outline" className="py-0 px-1.5 text-[10px] bg-yellow-500/20 text-yellow-800 border-yellow-500/50 whitespace-nowrap">{categoryWithCounter}</Badge>}
                                <div className="flex items-center gap-3">
                                    {transaction.signatureData && <div className="flex items-center gap-1"><Signature className="h-3 w-3" /><span>Signed</span></div>}
                                    {transaction.attachmentDataUrl && <div className="flex items-center gap-1"><Paperclip className="h-3 w-3" /><span>Attachment</span></div>}
                                    {transaction.remark && <div className="flex items-center gap-1"><FileText className="h-3 w-3" /><span>Remark</span></div>}
                                    {isSplit && <div className="flex items-center gap-1"><GitMerge className="h-3 w-3" /><span>Split</span></div>}
                                    {transaction.isDiscarded && <div className="flex items-center gap-1 text-destructive"><Ban className="h-3 w-3" /><span>Discarded</span></div>}
                                </div>
                            </div>
                        )}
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
    const { employees, transactions, deleteTransaction, toggleTransactionDiscard, deleteEmployee, toggleIgnoreEmployee } = useContext(EmployeeContext);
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
        const newIgnoredState = !employee.isIgnored;
        toggleIgnoreEmployee(employee.id);
        toast({
            title: `Profile ${newIgnoredState ? 'Ignored' : 'Restored'}`,
            description: `${employee.name}'s profile is now ${newIgnoredState ? 'hidden' : 'visible'}.`,
        });
    }, [employee, toggleIgnoreEmployee, toast]);


    const handleSplitRequest = useCallback((transaction: Transaction) => {
        router.push(`/employees/transactions/${transaction.id}`);
    }, [router]);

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
        <div className="flex flex-col gap-4 md:gap-6 pb-24">
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap gap-4 items-start justify-between">
                        <div className="flex items-center gap-4 flex-1">
                             <div className="relative group">
                                <Avatar className="h-16 w-16 border">
                                    <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait"/>
                                    <AvatarFallback>{employee.initials}</AvatarFallback>
                                </Avatar>
                                {employee.avatarDataUrl && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                            <Eye className="h-6 w-6 text-white" />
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
                                <CardTitle className="text-xl font-semibold">{employee.name}</CardTitle>
                                <CardDescription className="text-sm text-muted-foreground">{employee.company} - {employee.group}</CardDescription>
                            </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 w-full sm:w-auto">
                             <div className="flex items-center gap-2">
                                <IndianRupee className="h-5 w-5 text-muted-foreground" />
                                <span className={`text-2xl font-bold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                    {Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 w-full justify-end">
                                <Button onClick={() => openAddDialog('Credit')} size="sm" className="flex-1 sm:flex-none">Credit</Button>
                                <Button onClick={() => openAddDialog('Debit')} variant="destructive" size="sm" className="flex-1 sm:flex-none">Debit</Button>
                                
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                                            <MoreVertical className="h-5 w-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onSelect={() => setIsEditingEmployee(true)}>
                                            <Edit className="mr-2 h-4 w-4" />
                                            <span>Edit Profile</span>
                                        </DropdownMenuItem>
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
                    </div>
                </CardHeader>
            </Card>

            <div>
                <Card>
                    <CardHeader className="p-3 md:p-4">
                        <CardTitle className="text-base font-semibold">Transaction History</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 md:px-4 pb-2 md:pb-4">
                        <ClientOnly>
                            <EmployeeTransactionList 
                                transactions={employeeTransactions} 
                                employee={employee}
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
