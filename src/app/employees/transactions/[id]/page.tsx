
"use client";

import { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTransactionContext } from '@/context/TransactionContext';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, GitMerge, IndianRupee, Loader2, Search, Building, Group } from 'lucide-react';
import { Transaction, TransactionSplit } from '@/lib/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

const formSchema = z.object({
    splits: z.array(z.object({
        employeeId: z.string(),
        amount: z.coerce.number().positive("Amount must be positive."),
    })).min(1, "At least one split is required.")
});

export default function SplitTransactionPage() {
    const { id } = useParams();
    const router = useRouter();
    const { transactions, splitTransaction } = useTransactionContext();
    const { employees } = useEmployeeContext();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('all');
    const [groupFilter, setGroupFilter] = useState('all');

    const originalTransaction = useMemo(() => {
        return transactions.find(t => t.id === id);
    }, [id, transactions]);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            splits: originalTransaction ? [{ employeeId: originalTransaction.employeeId, amount: originalTransaction.amount }] : []
        },
    });

    const { fields, append, remove, update } = useFieldArray({
        control: form.control,
        name: "splits",
        keyName: "key",
    });

    const watchedSplits = form.watch('splits');
    const selectedEmployeeIds = useMemo(() => watchedSplits.map(s => s.employeeId), [watchedSplits]);

    const uniqueCompanies = useMemo(() => Array.from(new Set(employees.map(e => e.company).filter(Boolean))), [employees]);
    const uniqueGroups = useMemo(() => Array.from(new Set(employees.map(e => e.group).filter(Boolean))), [employees]);

    const filteredEmployees = useMemo(() => {
        return employees.filter(employee => {
            const searchMatch = employee.name.toLowerCase().includes(searchTerm.toLowerCase());
            const companyMatch = companyFilter === 'all' || employee.company === companyFilter;
            const groupMatch = groupFilter === 'all' || employee.group === groupFilter;
            return searchMatch && companyMatch && groupMatch && !employee.isIgnored;
        });
    }, [employees, searchTerm, companyFilter, groupFilter]);

    const handleEmployeeSelection = (employeeId: string, isSelected: boolean) => {
        const index = selectedEmployeeIds.indexOf(employeeId);
        if (isSelected && index === -1) {
            append({ employeeId, amount: 0 }, { shouldFocus: false });
        } else if (!isSelected && index !== -1) {
            const fieldIndex = fields.findIndex(f => f.employeeId === employeeId);
            if (fieldIndex > -1) {
                remove(fieldIndex);
            }
        }
    };
    
    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            const currentIds = new Set(selectedEmployeeIds);
            const newSplits = filteredEmployees
                .filter(e => !currentIds.has(e.id))
                .map(e => ({ employeeId: e.id, amount: 0 }));
            append(newSplits, { shouldFocus: false });
        } else {
            const filteredIds = new Set(filteredEmployees.map(e => e.id));
            const indexesToRemove = fields
                .map((f, i) => (filteredIds.has(f.employeeId) ? i : -1))
                .filter(i => i !== -1)
                .reverse(); // remove from end to avoid index shifts
            indexesToRemove.forEach(i => remove(i));
        }
    };
    
    const isAllFilteredSelected = filteredEmployees.length > 0 && filteredEmployees.every(e => selectedEmployeeIds.includes(e.id));

     const totalSplitAmount = useMemo(() => {
        return watchedSplits.reduce((sum, split) => sum + (Number(split.amount) || 0), 0);
    }, [watchedSplits]);

    const remainingAmount = useMemo(() => {
        if (!originalTransaction) return 0;
        return originalTransaction.amount - totalSplitAmount;
    }, [originalTransaction, totalSplitAmount]);

    const handleDistributeEqually = useCallback(() => {
        if (!originalTransaction || selectedEmployeeIds.length === 0) return;
        
        const amountPerEmployee = originalTransaction.amount / selectedEmployeeIds.length;
        const roundedAmount = Math.floor(amountPerEmployee * 100) / 100;
        const remainder = originalTransaction.amount - (roundedAmount * selectedEmployeeIds.length);

        const newSplits = fields.map((field, index) => {
            if (selectedEmployeeIds.includes(field.employeeId)) {
                return {
                    ...field,
                    amount: index === 0 ? roundedAmount + remainder : roundedAmount,
                }
            }
            return field;
        });
        
        form.setValue('splits', newSplits, { shouldValidate: true });

    }, [originalTransaction, selectedEmployeeIds, fields, form]);
    
    const onSubmit = async (data: z.infer<typeof formSchema>) => {
        if (!originalTransaction) return;
        
        if (Math.abs(totalSplitAmount - originalTransaction.amount) > 0.01) {
            toast({
                variant: 'destructive',
                title: 'Amount Mismatch',
                description: 'The total split amount must equal the original transaction amount.',
            });
            return;
        }

        setIsLoading(true);
        try {
            await splitTransaction(originalTransaction, data.splits);
            toast({
                title: 'Transaction Split',
                description: 'The transaction has been successfully split.',
            });
            router.push(`/employees/${originalTransaction.employeeId}`);
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error Splitting Transaction',
                description: 'Could not split the transaction. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    };
    
     if (!originalTransaction) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Transaction Not Found</CardTitle>
                    <CardDescription>The transaction you are trying to split does not exist.</CardDescription>
                </CardHeader>
                <CardFooter>
                    <Button onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4"/> Go Back</Button>
                </CardFooter>
            </Card>
        );
    }

    return (
       <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                 <Card>
                    <CardHeader>
                        <CardTitle>Split Transaction</CardTitle>
                        <CardDescription>
                            Divide the transaction of <span className="font-bold text-foreground">₹{originalTransaction.amount.toLocaleString()}</span> from <span className="font-bold text-foreground">{format(new Date(originalTransaction.date), "PPP")}</span> among multiple employees.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                       <Card className="bg-muted/30">
                            <CardHeader className="p-3">
                                <div className="space-y-2">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Search employees..."
                                            className="pl-8"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                         <Select value={companyFilter} onValueChange={setCompanyFilter}>
                                            <SelectTrigger><div className="flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" /><SelectValue /></div></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Companies</SelectItem>
                                                {uniqueCompanies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                         <Select value={groupFilter} onValueChange={setGroupFilter}>
                                            <SelectTrigger><div className="flex items-center gap-2"><Group className="h-4 w-4 text-muted-foreground" /><SelectValue /></div></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Groups</SelectItem>
                                                {uniqueGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="flex items-center p-2 border-y">
                                    <Checkbox
                                        id="select-all"
                                        checked={isAllFilteredSelected}
                                        onCheckedChange={handleSelectAll}
                                        className="mr-3"
                                    />
                                    <Label htmlFor="select-all" className="flex-1 font-medium">
                                        {isAllFilteredSelected ? 'Deselect All' : `Select All (${filteredEmployees.length})`}
                                    </Label>
                                </div>
                                <ScrollArea className="h-60">
                                    <div className="space-y-1 p-2">
                                        {filteredEmployees.map((employee) => (
                                            <Label key={employee.id} className={cn("flex items-center gap-3 p-2 border rounded-lg transition-colors cursor-pointer", selectedEmployeeIds.includes(employee.id) && "bg-primary/10 border-primary/50")}>
                                                <Checkbox
                                                    checked={selectedEmployeeIds.includes(employee.id)}
                                                    onCheckedChange={(checked) => handleEmployeeSelection(employee.id, !!checked)}
                                                />
                                                <span className="font-medium text-sm flex-1">{employee.name}</span>
                                            </Label>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </CardContent>
                       </Card>

                       <Card className="bg-muted/30">
                            <CardHeader className="p-3 flex-row justify-between items-center">
                                <CardTitle className="text-base">Enter Amounts ({selectedEmployeeIds.length} Selected)</CardTitle>
                                <Button type="button" variant="outline" size="sm" onClick={handleDistributeEqually} disabled={selectedEmployeeIds.length === 0}>Distribute Equally</Button>
                            </CardHeader>
                             <CardContent className="p-3">
                                <FormField
                                    control={form.control}
                                    name="splits"
                                    render={() => (
                                        <FormItem>
                                            <ScrollArea className="h-72">
                                                <div className="space-y-2 pr-2">
                                                {fields.map((field, index) => {
                                                    const employee = employees.find(e => e.id === field.employeeId);
                                                    if (!employee) return null;
                                                    return (
                                                        <div key={field.key} className="flex items-center gap-2 p-2 bg-card border rounded-md">
                                                            <span className="flex-1 text-sm font-medium">{employee?.name}</span>
                                                            <div className="relative w-32">
                                                                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                                <Input
                                                                    type="number"
                                                                    step="0.01"
                                                                    className="pl-8 text-right"
                                                                    {...form.register(`splits.${index}.amount` as const)}
                                                                />
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                 {selectedEmployeeIds.length === 0 && (
                                                    <div className="text-center py-16 text-muted-foreground">Select employees to set amounts.</div>
                                                 )}
                                                </div>
                                            </ScrollArea>
                                            <FormMessage className="pt-2">{form.formState.errors.splits?.root?.message}</FormMessage>
                                        </FormItem>
                                    )}
                                />
                             </CardContent>
                       </Card>

                    </CardContent>
                    <CardFooter className="flex flex-col items-stretch gap-4 bg-muted/50 p-4">
                        <div className="flex justify-between text-sm">
                            <span>Total Split Amount:</span>
                            <span className="font-mono font-medium">₹{totalSplitAmount.toFixed(2)}</span>
                        </div>
                         <div className="flex justify-between text-sm font-bold">
                            <span>Remaining to Split:</span>
                             <span className={cn("font-mono", remainingAmount !== 0 && "text-destructive")}>₹{remainingAmount.toFixed(2)}</span>
                        </div>
                        <Button type="submit" disabled={isLoading || selectedEmployeeIds.length === 0}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <GitMerge className="mr-2 h-4 w-4"/>}
                            Save Split
                        </Button>
                    </CardFooter>
                </Card>
            </form>
       </Form>
    );
}
