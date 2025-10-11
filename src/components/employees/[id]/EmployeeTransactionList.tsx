
"use client";

import React, { useState } from 'react';
import { Transaction, Employee } from '@/lib/types';
import {
  ArrowUpRight, ArrowDownLeft, Edit, Trash2, Signature, MoreVertical,
  Eye, Paperclip, Download, FileText, Ban, Info, Tag, AlertTriangle, RotateCw, GitMerge
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import Image from 'next/image';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
  DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import Link from 'next/link';

const DiscardTransactionDialog: React.FC<{
    transaction: Transaction;
    onConfirm: (remark: string) => void;
    children: React.ReactNode;
}> = ({ transaction, onConfirm, children }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [remark, setRemark] = React.useState('');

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
    onToggleDiscard
 }: { 
    transactions: Transaction[],
    employee: Employee | undefined,
    onEdit: (transaction: Transaction) => void;
    onDelete: (transaction: Transaction) => void;
    onToggleDiscard: (transaction: Transaction, remark?: string) => void;
}) => {

    const validTransactions = transactions.filter(t => t && t.id);

    if (validTransactions.length === 0) {
        return <div className="text-center py-8 text-muted-foreground">No transactions yet.</div>;
    }
    
    return (
        <div className="space-y-1">
             <TooltipProvider>
            {validTransactions.map((transaction) => {
                 const CategoryIcon = transaction.categoryIcon ? Tag : (transaction.type === 'Credit' ? ArrowUpRight : ArrowDownLeft);
                 const isBulkAdvance = transaction.note === 'Bulk Advance';
                 const isBulkDebitClear = transaction.note === 'Bulk Debit Cleared' || transaction.note === 'Debit Cleared';
                 const isDueFromPayslip = transaction.note?.startsWith('Due from');
                 const isSplit = transaction.isSplit;

                 const categoryWithCounter = transaction.categoryInstanceCount 
                    ? `${transaction.categoryName} #${transaction.categoryInstanceCount}` 
                    : transaction.categoryName;
                
                 const transactionTitle = transaction.note || categoryWithCounter;

                 return(
                     <div key={transaction.id} className={cn(
                         "border rounded-md group relative", 
                         transaction.isDiscarded && "bg-destructive/10 border-destructive/20", 
                         isBulkDebitClear && "bg-blue-500/10 border-blue-500/20",
                         isDueFromPayslip && "bg-red-500/10 border-red-500/20"
                         )}>
                        <div className="block p-2 hover:bg-muted/30 rounded-md">
                           <div className="flex items-center gap-2">
                               <div className="flex-1 grid grid-cols-[auto_1fr] gap-x-2">
                                    <div className="flex items-center justify-center w-6 h-6 rounded-md shrink-0 mt-0.5" style={{ backgroundColor: transaction.categoryColor ? `${transaction.categoryColor}20` : (transaction.type === 'Credit' ? 'hsl(var(--chart-2)) / 0.2)' : 'hsl(var(--chart-5)) / 0.2)') }}>
                                        <CategoryIcon className="h-4 w-4" style={{ color: transaction.categoryColor || (transaction.type === 'Credit' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-5))') }} />
                                    </div>
                                    <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <p className={cn("font-medium text-sm truncate", transaction.isDiscarded && "line-through text-muted-foreground")}>{transactionTitle}</p>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{transactionTitle}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        {transaction.note && categoryWithCounter && (
                                            <Badge variant="outline" className="py-0 px-1.5 text-[10px] leading-tight whitespace-nowrap bg-yellow-100 text-yellow-800 border-yellow-200">{categoryWithCounter}</Badge>
                                        )}
                                    </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <span>{format(new Date(transaction.date), 'dd/MM, h:mma')}</span>
                                            <div className="flex items-center gap-1.5">
                                                {isSplit && <GitMerge className="h-3 w-3" />}
                                                {transaction.isDiscarded && <Ban className="h-3 w-3 text-destructive" />}
                                                {transaction.signatureData && <Signature className="h-3 w-3" />}
                                                {transaction.attachmentDataUrl && <Paperclip className="h-3 w-3" />}
                                                {transaction.remark && <FileText className="h-3 w-3" />}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className={cn("text-right font-mono text-sm pr-8", transaction.isDiscarded && "line-through text-muted-foreground")}>
                                <span className={transaction.type === 'Credit' ? 'text-green-500' : 'text-red-500'}>
                                        {transaction.type === 'Credit' ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                                </span>
                                </div>
                           </div>
                        </div>
                        <div className="absolute right-0 top-0 h-full flex items-center" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-full w-9 rounded-l-none">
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
                                        <DropdownMenuItem onSelect={() => onEdit(transaction)}>
                                            <Edit className="mr-2 h-4 w-4"/>
                                            <span>Edit</span>
                                        </DropdownMenuItem>
                                    )}

                                    <Link href={`/employees/transactions/${transaction.id}`}>
                                        <DropdownMenuItem>
                                            <GitMerge className="mr-2 h-4 w-4"/>
                                            <span>Split</span>
                                        </DropdownMenuItem>
                                    </Link>
                                    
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
                                            <Trash2 className="mr-2 h-4 w-4"/>
                                            <span>Delete</span>
                                        </DropdownMenuItem>
                                    </PasswordPromptDialog>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                )
            })}
             </TooltipProvider>
        </div>
    );
});
EmployeeTransactionList.displayName = 'EmployeeTransactionList';

export default EmployeeTransactionList;
