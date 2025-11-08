

"use client";

import { useState, useContext, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, IndianRupee, Users, Plus, Minus, Building, Group, Paperclip, Search } from 'lucide-react';
import { CreateTransactionPayload } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';

const BulkTransactionsPage = () => {
    const { toast } = useToast();
    const { employees } = useEmployeeContext();
    const { addTransaction } = useTransactionContext();
    const { creditCategories, debitCategories } = useSettingsContext();

    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('all');
    const [groupFilter, setGroupFilter] = useState('all');
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
    
    const [transactionType, setTransactionType] = useState<'Credit' | 'Debit'>('Debit');
    const [amount, setAmount] = useState(0);
    const [categoryId, setCategoryId] = useState('uncategorized');
    const [note, setNote] = useState('');
    const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const uniqueCompanies = useMemo(() => Array.from(new Set(employees.map(e => e.company).filter(Boolean))), [employees]);
    const uniqueGroups = useMemo(() => Array.from(new Set(employees.map(e => e.group).filter(Boolean))), [employees]);
    const categoryOptions = transactionType === 'Credit' ? creditCategories : debitCategories;


    const filteredEmployees = useMemo(() => {
        return employees.filter(employee => {
            const searchMatch = searchTerm === '' || employee.name.toLowerCase().includes(searchTerm.toLowerCase());
            const companyMatch = companyFilter === 'all' || employee.company === companyFilter;
            const groupMatch = groupFilter === 'all' || employee.group === groupFilter;
            return searchMatch && companyMatch && groupMatch && !employee.isIgnored;
        });
    }, [employees, searchTerm, companyFilter, groupFilter]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedEmployeeIds(filteredEmployees.map(e => e.id));
        } else {
            setSelectedEmployeeIds([]);
        }
    };

    const handleSelectEmployee = (id: string, checked: boolean) => {
        setSelectedEmployeeIds(prev =>
            checked ? [...prev, id] : prev.filter(empId => empId !== id)
        );
    };
    
    const isAllSelected = filteredEmployees.length > 0 && selectedEmployeeIds.length === filteredEmployees.length;

    const handleSubmit = async () => {
        if (selectedEmployeeIds.length === 0) {
            toast({ variant: 'destructive', title: 'No employees selected.' });
            return;
        }
        if (amount <= 0) {
            toast({ variant: 'destructive', title: 'Amount must be positive.' });
            return;
        }
        
        setIsSubmitting(true);

        const transactionData: CreateTransactionPayload = {
            employeeIds: selectedEmployeeIds,
            type: transactionType,
            amount: amount,
            note,
            date: new Date().toISOString(),
            categoryId: categoryId === 'uncategorized' ? undefined : categoryId,
            attachmentFile: attachmentFile || undefined,
        };

        try {
            await addTransaction(transactionData);
            toast({
                title: 'Transactions Recorded',
                description: `${transactionType} of ₹${amount} recorded for ${selectedEmployeeIds.length} employee(s).`,
            });
            setSelectedEmployeeIds([]);
            setAmount(0);
            setNote('');
            setAttachmentFile(null);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Submission Failed' });
        } finally {
            setIsSubmitting(false);
        }
    };


    return (
        <Card>
             <CardHeader>
                <CardTitle>Bulk Transactions</CardTitle>
                <CardDescription>Add credit or debit for multiple employees based on company or group.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                    <CardHeader>
                        <CardTitle className="text-base">1. Filter Employees</CardTitle>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                            <div className="space-y-1.5">
                                <Label>Search</Label>
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search by name..."
                                        className="pl-8"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Company</Label>
                                <Select value={companyFilter} onValueChange={setCompanyFilter}>
                                    <SelectTrigger>
                                        <div className="flex items-center gap-2">
                                            <Building className="h-4 w-4 text-muted-foreground" />
                                            <SelectValue placeholder="Filter by company..." />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Companies</SelectItem>
                                        {uniqueCompanies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label>Group</Label>
                                <Select value={groupFilter} onValueChange={setGroupFilter}>
                                    <SelectTrigger>
                                        <div className="flex items-center gap-2">
                                            <Group className="h-4 w-4 text-muted-foreground" />
                                            <SelectValue placeholder="Filter by group..." />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Groups</SelectItem>
                                        {uniqueGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex items-center p-2 border-b">
                            <Checkbox
                                id="select-all"
                                checked={isAllSelected}
                                onCheckedChange={handleSelectAll}
                                className="mr-3"
                            />
                            <Label htmlFor="select-all" className="flex-1 font-medium">
                                {isAllSelected ? 'Deselect All' : `Select All (${filteredEmployees.length})`}
                            </Label>
                            <span className="text-sm font-medium">{selectedEmployeeIds.length} selected</span>
                        </div>
                        <div className="max-h-64 overflow-y-auto space-y-1 pr-2">
                            {filteredEmployees.map((employee) => (
                                <div 
                                    key={employee.id} 
                                    className={cn("flex items-center gap-2 p-2 border rounded-lg transition-colors bg-card")}
                                >
                                    <Checkbox
                                        checked={selectedEmployeeIds.includes(employee.id)}
                                        onCheckedChange={(checked) => handleSelectEmployee(employee.id, !!checked)}
                                    />
                                <Avatar className="h-8 w-8 border">
                                        <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                                        <AvatarFallback>{employee.initials}</AvatarFallback>
                                    </Avatar>
                                <div className="flex-1">
                                        <p className="font-medium text-sm">{employee.name}</p>
                                        <p className="text-xs text-muted-foreground">{employee.company} - {employee.group}</p>
                                </div>
                                </div>
                            ))}
                        </div>
                        {filteredEmployees.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No employees match the current filters.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="bg-muted/30">
                    <CardHeader>
                        <CardTitle className="text-base">2. Enter Transaction Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label>Type</Label>
                                <Select value={transactionType} onValueChange={(v) => setTransactionType(v as 'Credit' | 'Debit')}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Debit">Debit</SelectItem>
                                        <SelectItem value="Credit">Credit</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="amount">Amount</Label>
                                <div className="relative">
                                    <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                        id="amount"
                                        type="number" 
                                        placeholder="0.00"
                                        className="pl-8"
                                        value={amount || ''}
                                        onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Category (Optional)</Label>
                            <Select value={categoryId} onValueChange={setCategoryId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select category..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="uncategorized">Uncategorized</SelectItem>
                                    {categoryOptions.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="note">Note (Optional)</Label>
                            <Textarea id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note for this transaction..."/>
                        </div>
                         <div className="space-y-1.5">
                            <Label htmlFor="attachment">Attachment (Optional)</Label>
                             <div className="relative">
                                <Paperclip className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    id="attachment"
                                    type="file" 
                                    className="pl-8 file:text-foreground" 
                                    accept="image/jpeg,image/png,application/pdf"
                                    onChange={(e) => setAttachmentFile(e.target.files ? e.target.files[0] : null)}
                                />
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full" onClick={handleSubmit} disabled={isSubmitting || selectedEmployeeIds.length === 0 || amount <= 0}>
                            {isSubmitting ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                            ) : (
                            transactionType === 'Credit' ? <Plus className="mr-2 h-4 w-4" /> : <Minus className="mr-2 h-4 w-4" />
                            )}
                            Apply {transactionType} to {selectedEmployeeIds.length} Employee(s)
                        </Button>
                    </CardFooter>
                </Card>
            </CardContent>
        </Card>
    );
}

export default React.memo(BulkTransactionsPage);


