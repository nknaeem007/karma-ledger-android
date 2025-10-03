

"use client";

import React, { useState, useContext, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Transaction, Employee } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, Edit, Trash2, GitMerge, Lock, Signature, MoreVertical, EyeOff, RotateCw, Eye, Paperclip, Download, FileText, Ban, Info, Plus, Minus, Tag } from 'lucide-react';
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import * as icons from '@/components/ui/lucide-react';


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
         <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Discard Transaction?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will ignore the transaction from all calculations. Add a remark for why it's being discarded.
                    </AlertDialogDescription>
                </AlertDialogHeader>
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
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirm} disabled={!remark}>Confirm Discard</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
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
        <div className="space-y-1">
             <TooltipProvider>
            {transactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? ((icons as any)[transaction.categoryIcon] || Tag) : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 const isBulkAdvance = transaction.note === 'Bulk Advance';
                 const isBulkDebitClear = transaction.note === 'Bulk Debit Cleared' || transaction.note === 'Debit Cleared';
                 const isSplit = transaction.note === 'Split Transaction';
                 const isDueFromPayslip = transaction.note?.startsWith('Due from');

                 const categoryWithCounter = transaction.categoryInstanceCount 
                    ? `${transaction.categoryName} #${transaction.categoryInstanceCount}` 
                    : transaction.categoryName;
                
                 const transactionTitle = transaction.note || categoryWithCounter;

                 return(
                     <div key={transaction.id} className={cn(
                         "border rounded-md group p-2", 
                         transaction.isDiscarded && "bg-destructive/10 border-destructive/20", 
                         isBulkDebitClear && "bg-blue-500/10 border-blue-500/20",
                         isDueFromPayslip && "bg-red-500/10 border-red-500/20"
                         )}>
                        <div className="flex items-center gap-2">
                           <div className="flex-1 grid grid-cols-[auto_1fr] gap-x-2">
                                <div className="flex items-center justify-center w-5 h-5 rounded-md shrink-0 mt-0.5" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2) / 0.2)' : 'hsl(var(--chart-5) / 0.2)') }}>
                                    <CategoryIcon className="h-3 w-3" style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                                </div>
                                <div className="min-w-0">
                                   <div className="flex items-center gap-1.5">
                                       <Tooltip>
                                            <TooltipTrigger asChild>
                                                <p className={cn("font-medium text-xs truncate", transaction.isDiscarded && "line-through text-muted-foreground")}>{transactionTitle}</p>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{transactionTitle}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                      {transaction.note && categoryWithCounter && (
                                         <Badge variant="outline" className="py-0 px-1 text-[8px] leading-tight whitespace-nowrap bg-yellow-100 text-yellow-800 border-yellow-200">{categoryWithCounter}</Badge>
                                      )}
                                   </div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                        <span>{format(new Date(transaction.date), 'dd/MM, h:mma')}</span>
                                        {isSplit && <GitMerge className="h-2 w-2" />}
                                        {transaction.isDiscarded && <Ban className="h-2 w-2 text-destructive" />}
                                        {transaction.signatureData && <Signature className="h-2 w-2" />}
                                        {transaction.attachmentDataUrl && <Paperclip className="h-2 w-2" />}
                                        {transaction.remark && <FileText className="h-2 w-2" />}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <div className={cn("text-right font-mono text-xs", transaction.isDiscarded && "line-through text-muted-foreground")}>
                                   <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                        {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                                   </span>
                                </div>
                                <div className="flex items-center">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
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
                                            
                                            {!transaction.isDiscarded && !isBulkAdvance && (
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
                            </div>
                        </div>
                    </div>
                )
            })}
             </TooltipProvider>
        </div>
    );
});
EmployeeTransactionList.displayName = 'EmployeeTransactionList';


const EmployeeDetailPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const { employees, deleteEmployee, toggleIgnoreEmployee } = useEmployeeContext();
    const { transactions, deleteTransaction, toggleTransactionDiscard } = useTransactionContext();
    const { toast } = useToast();
    const [addDialogType, setAddDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [isEditingEmployee, setIsEditingEmployee] = useState(false);
    const isMobile = useIsMobile();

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
        <div className="space-y-4">
            <Card>
                <CardHeader className="p-3">
                    <div className="flex items-start gap-3">
                        <div className="relative group shrink-0">
                            <Avatar className="h-10 w-10 border">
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
                                    <DialogHeader><DialogTitle>Profile Photo</DialogTitle></DialogHeader>
                                    <div className="p-4 bg-muted rounded-lg">
                                        <Image src={employee.avatarDataUrl} alt="Employee Avatar" width={400} height={400} className="w-full h-auto rounded-lg" />
                                    </div>
                                </DialogContent>
                            </Dialog>
                            )}
                        </div>
                        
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
                                        <span>{employee.isIgnored ? 'Restore Profile' : 'Restore Profile'}</span>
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
                                        <Plus className="h-4 w-4 sm:mr-1" />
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
