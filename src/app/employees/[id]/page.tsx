

"use client";

import { useState, useContext, useMemo, memo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EmployeeContext, Transaction } from '@/context/EmployeeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IndianRupee, ArrowUpRight, ArrowDownLeft, icons, Edit, Trash2, GitMerge, Signature, Lock, Eye, ShieldX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';
import Link from 'next/link';
import { AdminPinDialog } from '@/components/AdminPinDialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import type { DropdownMenuItemProps } from '@radix-ui/react-dropdown-menu';
import dynamic from 'next/dynamic';

const AddTransactionDialog = dynamic(() => import('@/components/client/AddTransactionDialog').then(mod => mod.AddTransactionDialog), { ssr: false });
const EditTransactionDialog = dynamic(() => import('@/components/EditTransactionDialog'), { ssr: false });


const ProtectedDropdownMenuItem: React.FC<DropdownMenuItemProps & { isProtected: boolean, onProtectedClick: () => void }> = ({ isProtected, onProtectedClick, children, ...props }) => {
    if (isProtected) {
        return (
            <DropdownMenuItem {...props} onSelect={(e) => { e.preventDefault(); onProtectedClick(); }}>
                {children}
            </DropdownMenuItem>
        );
    }
    return <DropdownMenuItem {...props}>{children}</DropdownMenuItem>;
}


const EmployeeTransactionList = memo(function EmployeeTransactionList({ 
    transactions,
    onEdit,
    onDelete,
    onSplit,
    onViewSignature,
 }: { 
    transactions: Transaction[],
    onEdit: (transaction: Transaction) => void;
    onDelete: (transaction: Transaction) => void;
    onSplit: (transaction: Transaction) => void;
    onViewSignature: (transaction: Transaction) => void;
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
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            {transaction.categoryName && <Badge variant="outline" className="py-0 px-1 text-[10px]">{transaction.categoryName}</Badge>}
                             {transaction.signatureData && <Badge variant="secondary" className="py-0 px-1 text-[10px]"><Signature className="h-3 w-3 mr-1"/>Signed</Badge>}
                            <span>{format(new Date(transaction.date), 'dd/MM, h:mma')}</span>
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
                                    <>
                                        <DropdownMenuItem onSelect={() => onViewSignature(transaction)}>
                                            <Eye className="mr-2 h-4 w-4"/>
                                            <span>View Signature</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                    </>
                                )}
                                {!isBulkAdvance && (
                                    <>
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
                                <ProtectedDropdownMenuItem
                                    isProtected={isBulkAdvance}
                                    onProtectedClick={() => onDelete(transaction)}
                                    className="text-destructive" 
                                    onSelect={() => !isBulkAdvance && onDelete(transaction)}
                                >
                                    {isBulkAdvance && <Lock className="mr-2 h-4 w-4" />}
                                    <Trash2 className="mr-2 h-4 w-4"/>
                                    <span>Delete</span>
                                </ProtectedDropdownMenuItem>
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
    const { employees, transactions, deleteTransaction, clearEmployeeDebit } = useContext(EmployeeContext);
    const { toast } = useToast();
    const [addDialogType, setAddDialogType] = useState<'Credit' | 'Debit' | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
    const [viewingSignature, setViewingSignature] = useState<Transaction | null>(null);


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
        setTransactionToDelete(null);
        setViewingSignature(null);
    }

    const handleDeleteRequest = (transaction: Transaction) => {
        setTransactionToDelete(transaction);
    };

    const handlePinConfirmedDelete = () => {
        if (transactionToDelete) {
            deleteTransaction(transactionToDelete.id);
            toast({
                title: 'Transaction Deleted',
                description: `The transaction has been successfully deleted.`,
            });
        }
        closeDialogs();
    }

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
                            {employee.balance < 0 && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="outline" size="sm" className="h-6 px-2 text-xs border-amber-500/50 text-amber-600 hover:bg-amber-50 hover:text-amber-700">
                                            <ShieldX className="h-3 w-3 mr-1" />
                                            Clear Debit
                                        </Button>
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
                        </div>
                    </div>
                </CardHeader>
            </Card>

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
                        onViewSignature={(transaction) => setViewingSignature(transaction)}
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
            
            {transactionToDelete && (
                <AdminPinDialog
                    open={!!transactionToDelete}
                    onOpenChange={(isOpen) => !isOpen && closeDialogs()}
                    onConfirm={handlePinConfirmedDelete}
                />
            )}

            {viewingSignature && (
                <Dialog open={!!viewingSignature} onOpenChange={(isOpen) => !isOpen && closeDialogs()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Signature for {employee.name}</DialogTitle>
                            <DialogDescription>
                                Signature captured on {format(new Date(viewingSignature.date), 'dd MMM, yyyy, hh:mm a')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col gap-4 justify-center items-center p-4 bg-white rounded-lg">
                            <Image
                                src={viewingSignature.signatureData!}
                                alt={`Signature for ${employee.name}`}
                                width={400}
                                height={200}
                                className="h-auto rounded-lg"
                            />
                             {viewingSignature.note && (
                              <div className="w-full p-3 bg-gray-100 rounded-md">
                                <p className="text-sm font-medium text-gray-800">Remark:</p>
                                <p className="text-sm text-gray-700 whitespace-pre-wrap">{viewingSignature.note}</p>
                              </div>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}

    
