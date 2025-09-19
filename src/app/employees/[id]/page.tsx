

"use client";

import { useState, useContext, useMemo, memo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EmployeeContext, Transaction, Employee } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, icons, Edit, Trash2, GitMerge, Lock, ShieldX, Signature, MoreVertical, EyeOff, RotateCw, Eye, Paperclip, Download, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';

const AddTransactionDialog = dynamic(() => import('@/components/client/AddTransactionDialog'), { ssr: false });
const EditTransactionDialog = dynamic(() => import('@/components/EditTransactionDialog'), { ssr: false });
const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });


const EmployeeTransactionList = memo(function EmployeeTransactionList({ 
    transactions,
    onEdit,
    onDelete,
    onSplit,
 }: { 
    transactions: Transaction[],
    onEdit: (transaction: Transaction) => void;
    onDelete: (transaction: Transaction) => void;
    onSplit: (transaction: Transaction) => void;
}) {
    if (transactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }
    
    return (
        <div className="space-y-0.5">
            {transactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? icons[transaction.categoryIcon] : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 const isBulkAdvance = transaction.note === 'Bulk Advance';

                 return(
                     <div key={transaction.id} className="flex items-center p-1 -mx-1 rounded-lg border-b border-border/50 last:border-b-0 group">
                        <div className="flex items-center justify-center w-7 h-7 rounded-full" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2) / 0.2)' : 'hsl(var(--chart-5) / 0.2)') }}>
                            <CategoryIcon className="h-4 w-4" style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                        </div>
                        <div className="ml-2 flex-grow">
                          <p className="font-medium text-xs leading-tight">{transaction.note}</p>
                          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            {transaction.categoryName && <Badge variant="outline" className="py-0 px-1 text-[10px] bg-yellow-500/20 text-yellow-800 border-yellow-500/50">{transaction.categoryName}</Badge>}
                            <span>{format(new Date(transaction.date), 'dd/MM, h:mma')}</span>
                            {transaction.signatureData && <Signature className="h-3 w-3" />}
                            {transaction.attachmentDataUrl && <Paperclip className="h-3 w-3" />}
                            {transaction.remark && <FileText className="h-3 w-3" />}
                          </div>
                        </div>
                        <div className="text-right font-mono text-xs pr-2">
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
                                {!isBulkAdvance && (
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
                                        <DropdownMenuSeparator />
                                    </>
                                )}
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                             {isBulkAdvance && <Lock className="mr-2 h-4 w-4" />}
                                            <Trash2 className="mr-2 h-4 w-4"/>
                                            <span>Delete</span>
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action will permanently delete this transaction. This cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => onDelete(transaction)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )
            })}
        </div>
    );
});


export default function EmployeeDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const { employees, transactions, deleteTransaction, clearEmployeeDebit, toggleIgnoreEmployee, deleteEmployee } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [addDialogType, setAddDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [isEditingEmployee, setIsEditingEmployee] = useState(false);

    const employee = useMemo(() => employees.find(e => e.id === id), [employees, id]);

    const employeeTransactions = useMemo(() => {
        if (!id) return [];
        return transactions.filter(t => t.employeeId === id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [id, transactions]);

    const openAddDialog = (type: 'Credit' | 'Debit') => {
        setAddDialogType(type);
    }
    
    const closeDialogs = () => {
        setAddDialogType(null);
        setEditingTransaction(null);
        setIsEditingEmployee(false);
    }

    const handleDeleteRequest = (transaction: Transaction) => {
        deleteTransaction(transaction.id);
        toast({
            title: 'Transaction Deleted',
            description: `The transaction has been successfully deleted.`,
        });
    };
    
    const handleEmployeeDelete = () => {
         if (employee) {
            deleteEmployee(employee.id);
            toast({
                title: 'Employee Deleted',
                description: `${employee.name} has been permanently deleted.`,
            });
            router.push('/employees');
        }
    };

    const handleToggleIgnore = () => {
        if (!employee) return;
        
        toggleIgnoreEmployee(employee.id);
        toast({
            title: `Profile ${employee.isIgnored ? 'Restored' : 'Ignored'}`,
            description: `${employee.name}'s profile is now ${employee.isIgnored ? 'visible' : 'hidden'}.`,
        });
    };


    const handleClearDebit = () => {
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
    }
    
    const handleSplitRequest = (transaction: Transaction) => {
        router.push(`/employees/transactions/${transaction.id}`);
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
                                        <DropdownMenuSeparator />
                                        {employee.balance < 0 && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                        <ShieldX className="mr-2 h-4 w-4" />
                                                        Clear Debit
                                                    </DropdownMenuItem>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Clear Debit Balance?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will create a credit transaction of <strong className="font-mono">₹{Math.abs(employee.balance).toLocaleString('en-IN')}</strong> for {employee.name} to settle their outstanding debit. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={handleClearDebit}>Proceed</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        <DropdownMenuItem onSelect={handleToggleIgnore}>
                                        {employee.isIgnored ? <RotateCw className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                                        <span>{employee.isIgnored ? 'Restore Profile' : 'Ignore Profile'}</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    <span>Delete Permanently</span>
                                                </DropdownMenuItem>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Delete Employee?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will permanently delete {employee.name} and all their transaction history. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={handleEmployeeDelete}>Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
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
                        <EmployeeTransactionList 
                            transactions={employeeTransactions} 
                            onEdit={(transaction) => setEditingTransaction(transaction)}
                            onDelete={handleDeleteRequest}
                            onSplit={handleSplitRequest}
                        />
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
}

    

    
