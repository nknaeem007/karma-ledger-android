
"use client";

import * as React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, IndianRupee, FileImage, GalleryVertical, Award, ShieldCheck, Tag, Loader2, Download, GitMerge, Ban } from 'lucide-react';
import Link from 'next/link';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import type { Employee, DeductionItem, PaymentSlipData, SlipStatus, Transaction } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import html2canvas from 'html2canvas';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';


const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const DEDUCTION_TYPE = {
    DEBIT: 'Existing Debit',
    SPECIAL: 'Special Deduction',
    CUSTOM: 'Custom Deduction',
};

const PaymentSlipPageComponent = () => {
    const { employees, toggleMultipleEmployeeDebitLock } = useEmployeeContext();
    const { addTransactions, generateUniqueId, commitIdCounter, _setTransactions } = useTransactionContext();
    const { paymentSlips, saveSlip } = usePaymentSlipContext();
    const { companyDetails, creditCategories, debitCategories } = useSettingsContext();
    const { toast } = useToast();
    
    const [selectedEmployeeId, setSelectedEmployeeId] = React.useState<string | null>(null);
    const [payPeriod, setPayPeriod] = React.useState(format(new Date(), 'yyyy-MM'));
    const [hourlyRate, setHourlyRate] = React.useState<number | ''>('');
    const [totalHours, setTotalHours] = React.useState<number | ''>('');
    const [bonusAmount, setBonusAmount] = React.useState<number | ''>('');
    const [bonusCaption, setBonusCaption] = React.useState('');
    const [deductions, setDeductions] = React.useState<DeductionItem[]>([]);
    
    const [isGenerating, setIsGenerating] = React.useState(false);
    const slipTemplateRef = React.useRef<HTMLDivElement>(null);
    const [overwriteConfirmation, setOverwriteConfirmation] = React.useState<{ slipId: string } | null>(null);


    
    const employeeOptions = React.useMemo(() => 
        employees.map(e => ({ value: e.id, label: e.name }))
    , [employees]);

    const selectedEmployee = React.useMemo(() => 
        employees.find(e => e.id === selectedEmployeeId)
    , [employees, selectedEmployeeId]);

    const specialDeductionCategories = React.useMemo(() => 
        debitCategories.filter(c => c.isSpecial)
    , [debitCategories]);

    const handleEmployeeChange = (employeeId: string | null) => {
        setSelectedEmployeeId(employeeId);
        if (employeeId) {
            const employee = employees.find(e => e.id === employeeId);
            if (employee) {
                 const existingDebit = employee.balance < 0 ? Math.abs(employee.balance) : 0;
                 setDeductions(prev => {
                     const otherDeductions = prev.filter(d => d.type !== DEDUCTION_TYPE.DEBIT);
                     return existingDebit > 0 ? [{ name: 'Existing Debit', amount: existingDebit, type: DEDUCTION_TYPE.DEBIT }, ...otherDeductions] : otherDeductions;
                 });
            }
        } else {
            setDeductions([]);
        }
    };
    
    const handleEarningChange = (field: 'hourly' | '8-hour' | '12-hour', value: number | '') => {
        if (value === '') {
            setHourlyRate('');
            return;
        }

        let newHourlyRate: number;
        if (field === 'hourly') newHourlyRate = value;
        else if (field === '8-hour') newHourlyRate = value / 8;
        else if (field === '12-hour') newHourlyRate = value / 12;
        else newHourlyRate = 0;

        setHourlyRate(newHourlyRate);
    };


    const handleDeductionChange = (index: number, field: 'name' | 'amount', value: string | number) => {
        const newDeductions = [...deductions];
        if (field === 'name') newDeductions[index].name = String(value);
        if (field === 'amount') newDeductions[index].amount = Number(value) || '';
        setDeductions(newDeductions);
    };

    const addDeductionField = (type: 'Special Deduction' | 'Custom Deduction', categoryId?: string, name?: string) => {
        setDeductions([...deductions, { name: name || '', amount: 0, type, categoryId }]);
    };


    const removeDeductionField = (index: number) => {
        setDeductions(deductions.filter((_, i) => i !== index));
    };

    const { totalEarnings, totalDeductions, netPay } = React.useMemo(() => {
        const earnings = (Number(totalHours) || 0) * (Number(hourlyRate) || 0);
        const deductionsTotal = deductions.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
        return { totalEarnings: earnings, totalDeductions: deductionsTotal, netPay: earnings + (Number(bonusAmount) || 0) - deductionsTotal };
    }, [totalHours, hourlyRate, deductions, bonusAmount]);

    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    const generateAndSaveSlip = async (overwriteId?: string) => {
        if (!selectedEmployee || !slipTemplateRef.current) return;
        setIsGenerating(true);

        const slipData: PaymentSlipData = {
            company: companyDetails,
            employee: selectedEmployee,
            payPeriod,
            earnings: { description: 'Total Work', hours: Number(totalHours) || 0, rate: Number(hourlyRate) || 0, total: totalEarnings },
            bonus: { amount: Number(bonusAmount) || 0, caption: bonusCaption },
            deductions,
            totals: { earnings: totalEarnings, bonus: Number(bonusAmount) || 0, deductions: totalDeductions, net: netPay },
            generationDate: new Date().toISOString(),
        };

        try {
            await sleep(50); // Ensure state is updated for preview
            const canvas = await html2canvas(slipTemplateRef.current, { scale: 2 });
            const imageData = canvas.toDataURL('image/jpeg', 0.9);
            
            const slipStatus = netPay < 0 ? 'Minus' : deductions.some(d => d.type === DEDUCTION_TYPE.DEBIT && d.amount > 0 && d.amount < Math.abs(selectedEmployee.balance)) ? 'Partially Paid' : 'Pending';
            
            saveSlip({ id: '', imageData, data: slipData, timestamp: new Date().toISOString(), status: slipStatus }, overwriteId);

            const link = document.createElement('a');
            const formattedDate = format(new Date(), 'dd-MMM-yy');
            link.download = `payment-slip-${selectedEmployee.name.replace(/ /g, '-')}-${formattedDate}.jpg`;
            link.href = imageData;
            link.click();
            
            toast({ title: 'Slip Generated', description: 'Payment slip saved and downloaded.' });
            
            const transactionsToCreate: Transaction[] = [];
            
            if (netPay < 0) {
                // If net pay is negative, the employee owes money.
                // 1. Clear any existing debit balance.
                const existingDebit = selectedEmployee.balance < 0 ? Math.abs(selectedEmployee.balance) : 0;
                if (existingDebit > 0) {
                    const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
                    const debitClearTransaction: Transaction = {
                        id: generateUniqueId('t'),
                        employeeId: selectedEmployee.id,
                        type: 'Credit',
                        amount: existingDebit,
                        date: new Date().toISOString(),
                        note: 'Debit Cleared',
                        categoryId: settlementCategory?.id,
                        categoryName: settlementCategory?.name || 'Settlement',
                        categoryIcon: settlementCategory?.icon || 'ShieldCheck',
                        categoryColor: settlementCategory?.color || '#3b82f6',
                    };
                    transactionsToCreate.push(debitClearTransaction);
                }

                // 2. Add a new debit for the amount due from this payslip.
                await sleep(1); // Ensure timestamp difference for ordering
                const dueAmount = Math.abs(netPay);
                const dueCategory = debitCategories.find(c => c.name.toLowerCase().includes('due'));
                const newDebitTransaction: Transaction = {
                    id: generateUniqueId('t'),
                    employeeId: selectedEmployee.id,
                    type: 'Debit',
                    amount: dueAmount,
                    date: new Date().toISOString(),
                    note: `Due from ${formatDate(payPeriod)} payslip`,
                    categoryId: dueCategory?.id,
                    categoryName: dueCategory?.name || "Payslip Due",
                    isJournalEntry: true,
                };
                transactionsToCreate.push(newDebitTransaction);
                
                // 3. Lock the employee's debit to prevent further auto-deductions until resolved.
                toggleMultipleEmployeeDebitLock([selectedEmployee.id]);

            } else {
                // If net pay is positive, only clear the debit amount that was explicitly deducted.
                const existingDebitDeduction = deductions.find(d => d.type === DEDUCTION_TYPE.DEBIT);
                if (existingDebitDeduction && existingDebitDeduction.amount > 0) {
                    const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
                    const debitClearTransaction: Transaction = {
                        id: generateUniqueId('t'),
                        employeeId: selectedEmployee.id,
                        type: 'Credit',
                        amount: existingDebitDeduction.amount,
                        date: new Date().toISOString(),
                        note: `Debit Cleared from ${formatDate(payPeriod)} payslip`,
                        categoryId: settlementCategory?.id,
                        categoryName: settlementCategory?.name || 'Settlement',
                        categoryIcon: settlementCategory?.icon || 'ShieldCheck',
                        categoryColor: settlementCategory?.color || '#3b82f6',
                    };
                    transactionsToCreate.push(debitClearTransaction);
                }
            }
            
            // Handle special deductions as journal entries
            const specialDeductions = deductions.filter(d => d.type === DEDUCTION_TYPE.SPECIAL && d.amount > 0);
            if (specialDeductions.length > 0) {
                await sleep(1);
                const specialDeductionTransactions = specialDeductions.map(deduction => {
                    const category = debitCategories.find(c => c.id === deduction.categoryId);
                    return {
                        id: generateUniqueId('t'),
                        employeeId: selectedEmployee.id,
                        type: 'Debit' as 'Debit',
                        amount: deduction.amount,
                        date: new Date().toISOString(),
                        note: deduction.name,
                        categoryId: category?.id,
                        categoryName: category?.name,
                        categoryIcon: category?.icon,
                        categoryColor: category?.color,
                        isJournalEntry: true,
                    };
                });
                transactionsToCreate.push(...specialDeductionTransactions);
            }

            if (transactionsToCreate.length > 0) {
                _setTransactions(prev => [...(prev || []), ...transactionsToCreate]);
                commitIdCounter();
                toast({ title: 'Ledger Updated', description: 'Account balances have been adjusted.'});
            }

        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Failed to process slip.' });
        } finally {
            setIsGenerating(false);
            setOverwriteConfirmation(null);
        }
    };

    const handlePrepareSlip = () => {
        if (!selectedEmployeeId || !payPeriod) {
            toast({ variant: 'destructive', title: 'Missing Information', description: 'Please select an employee and a pay period.'});
            return;
        }

        const existingSlip = paymentSlips.find(slip => 
            slip.data.employee.id === selectedEmployeeId && slip.data.payPeriod === payPeriod
        );

        if (existingSlip) {
            setOverwriteConfirmation({ slipId: existingSlip.id });
        } else {
            generateAndSaveSlip();
        }
    };
    
    const slipDataForPreview: PaymentSlipData | null = selectedEmployee ? {
        company: companyDetails,
        employee: selectedEmployee, payPeriod,
        earnings: { description: 'Total Work', hours: Number(totalHours) || 0, rate: Number(hourlyRate) || 0, total: totalEarnings },
        bonus: { amount: Number(bonusAmount) || 0, caption: bonusCaption },
        deductions,
        totals: { earnings: totalEarnings, bonus: Number(bonusAmount) || 0, deductions: totalDeductions, net: netPay },
        generationDate: new Date().toISOString(),
    } : null;

    const employeeSelectorId = React.useId();
    
    const rate8Hour = hourlyRate !== '' ? hourlyRate * 8 : '';
    const rate12Hour = hourlyRate !== '' ? hourlyRate * 12 : '';


    return (
        <div>
             <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-4">
                <div>
                    <h1 className="text-2xl font-bold font-headline">Generate Payment Slip</h1>
                    <p className="text-sm text-muted-foreground">Create and calculate employee payment slips.</p>
                </div>
                <Link href="/gallery" passHref>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                        <GalleryVertical className="mr-2 h-4 w-4" />
                        Gallery
                    </Button>
                </Link>
            </div>
            
             <div className="max-w-2xl mx-auto">
                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Employee & Period</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor={employeeSelectorId}>Employee</Label>
                                <DynamicEmployeeSelector
                                    instanceId={employeeSelectorId}
                                    options={employeeOptions}
                                    value={selectedEmployeeId || ''}
                                    onChange={handleEmployeeChange}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="payPeriod">Pay Period</Label>
                                <Input id="payPeriod" type="month" value={payPeriod} onChange={e => setPayPeriod(e.target.value)} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle>Earnings</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                             <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" className="pl-7" value={hourlyRate} onChange={e => handleEarningChange('hourly', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8hourRate">8-Hour Rate</Label>
                                     <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="8hourRate" type="number" step="0.01" className="pl-7" value={rate8Hour} onChange={e => handleEarningChange('8-hour', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12hourRate">12-Hour Rate</Label>
                                     <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="12hourRate" type="number" step="0.01" className="pl-7" value={rate12Hour} onChange={e => handleEarningChange('12-hour', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="hoursWorked">Total Hours Worked</Label>
                                <Input id="hoursWorked" type="number" step="0.01" value={totalHours} onChange={e => setTotalHours(e.target.value === '' ? '' : parseFloat(e.target.value))} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" className="pl-7" value={bonusAmount} onChange={e => setBonusAmount(e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption">Bonus Caption</Label>
                                    <Input id="bonusCaption" placeholder="e.g. Performance" value={bonusCaption} onChange={e => setBonusCaption(e.target.value)} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <CardTitle>Deductions</CardTitle>
                                <div className="flex gap-2">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                             <Button size="sm" variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Add Special Deduction</Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            {specialDeductionCategories.map(cat => (
                                                <DropdownMenuItem key={cat.id} onSelect={() => addDeductionField('Special Deduction', cat.id, cat.name)}>
                                                    {cat.name}
                                                </DropdownMenuItem>
                                            ))}
                                            {specialDeductionCategories.length === 0 && <DropdownMenuItem disabled>No special categories</DropdownMenuItem>}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button size="sm" variant="outline" onClick={() => addDeductionField('Custom Deduction')}><PlusCircle className="mr-2 h-4 w-4" /> Add Custom</Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                           {deductions.map((deduction, index) => {
                               const isDebit = deduction.type === DEDUCTION_TYPE.DEBIT;
                               const isSpecial = deduction.type === DEDUCTION_TYPE.SPECIAL;
                               return (
                                <div key={index} className="flex items-center gap-2">
                                    <Input 
                                        value={deduction.name}
                                        onChange={e => handleDeductionChange(index, 'name', e.target.value)}
                                        readOnly={isDebit || isSpecial}
                                        className={cn((isDebit || isSpecial) && "bg-muted font-medium")}
                                        placeholder={`Custom Deduction ${index + 1}`}
                                    />
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            type="number" 
                                            value={deduction.amount || ''}
                                            onChange={e => handleDeductionChange(index, 'amount', parseFloat(e.target.value))}
                                            readOnly={isDebit}
                                            className={cn("pl-7", isDebit && "bg-muted font-medium")}
                                        />
                                    </div>
                                    <Button variant="ghost" size="icon" disabled={isDebit} onClick={() => removeDeductionField(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive"/>
                                    </Button>
                                </div>
                           )})}
                           {deductions.length === 0 && <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions added.</div>}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 space-y-2">
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Gross Earnings (Hours + Bonus):</span>
                                <span className="font-mono">₹{ (totalEarnings + (Number(bonusAmount) || 0)).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Deductions:</span>
                                <span className="font-mono text-red-500">- ₹{ (totalDeductions).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                            <Separator/>
                            <div className={cn("flex justify-between items-center p-3 rounded-lg", (netPay) < 0 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-primary/10')}>
                                <h3 className={cn("text-lg font-bold", (netPay) < 0 ? 'text-red-600' : 'text-primary')}>Net Pay</h3>
                                <p className={cn("text-xl font-bold font-mono", (netPay) < 0 ? 'text-red-600' : 'text-primary')}>₹{ (netPay).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</p>
                            </div>
                            <Button className="w-full" disabled={!selectedEmployee || isGenerating} onClick={handlePrepareSlip}>
                                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileImage className="mr-2 h-4 w-4" />}
                                Generate & Save JPG
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
             {/* Hidden template for rendering */}
             <div className="absolute left-[-9999px] top-[-9999px] w-[210mm]">
                {slipDataForPreview && (
                    <div ref={slipTemplateRef}>
                        <PaymentSlipTemplate data={slipDataForPreview} templateId="template1" />
                    </div>
                )}
            </div>
             {overwriteConfirmation && (
                <AlertDialog open={!!overwriteConfirmation} onOpenChange={() => setOverwriteConfirmation(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Duplicate Payment Slip</AlertDialogTitle>
                            <AlertDialogDescription>
                                A payment slip for this employee and pay period already exists. What would you like to do?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => generateAndSaveSlip(overwriteConfirmation.slipId)}>
                                Overwrite Existing
                            </AlertDialogAction>
                            <AlertDialogAction onClick={() => generateAndSaveSlip()}>
                                Save as New
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}

const formatDate = (dateString: string) => {
    // Input format is "YYYY-MM"
    const [year, month] = dateString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
}

export default React.memo(PaymentSlipPageComponent);
