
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
import { PlusCircle, Trash2, IndianRupee, FileImage, GalleryVertical, Award, ShieldCheck, Tag, Loader2, Download } from 'lucide-react';
import Link from 'next/link';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import type { Employee, DeductionItem, PaymentSlipData, SlipStatus } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format } from 'date-fns';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const DEDUCTION_TYPE = {
    DEBIT: 'Existing Debit',
    SPECIAL: 'Special Deduction'
};

const PaymentSlipPageComponent = () => {
    const { employees, toggleMultipleEmployeeDebitLock } = useEmployeeContext();
    const { addTransaction, clearEmployeeDebit } = useTransactionContext();
    const { debitCategories, companyDetails } = useSettingsContext();
    const { saveSlip } = usePaymentSlipContext();
    const { toast } = useToast();

    const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
    const [payPeriod, setPayPeriod] = React.useState(format(new Date(), 'yyyy-MM'));
    
    const [hourlyRate, setHourlyRate] = React.useState(0);
    const [hoursWorked, setHoursWorked] = React.useState(0);
    
    const [bonus, setBonus] = React.useState({ amount: 0, caption: '' });
    
    const [customDeductions, setCustomDeductions] = React.useState<DeductionItem[]>([]);
    
    const [isLoading, setIsLoading] = React.useState(false);
    const [slipForGeneration, setSlipForGeneration] = React.useState<PaymentSlipData | null>(null);
    const payslipTemplateRef = React.useRef<HTMLDivElement>(null);
    const employeeSelectorId = React.useId();

    const specialDeductionOptions = React.useMemo(() => 
        debitCategories.filter(c => c.isSpecial), 
    [debitCategories]);

    const handleEmployeeChange = (employeeId: string | null) => {
        const employee = employees.find(e => e.id === employeeId) || null;
        setSelectedEmployee(employee);
        
        // Auto-fetch debit amount
        setCustomDeductions(prev => {
            const otherDeductions = prev.filter(d => d.name !== DEDUCTION_TYPE.DEBIT);
            if (employee && employee.balance < 0) {
                return [...otherDeductions, { name: DEDUCTION_TYPE.DEBIT, amount: Math.abs(employee.balance) }];
            }
            return otherDeductions;
        });
    };

    const addCustomDeduction = (name = 'Custom Deduction', amount = 0) => {
        setCustomDeductions(prev => [...prev, { name, amount }]);
    };

    const addSpecialDeduction = (category: {id: string, name: string}) => {
        setCustomDeductions(prev => [...prev, { name: category.name, amount: 0, categoryId: category.id }]);
    };

    const updateDeduction = (index: number, field: 'name' | 'amount', value: string | number) => {
        const newDeductions = [...customDeductions];
        newDeductions[index] = { ...newDeductions[index], [field]: value };
        setCustomDeductions(newDeductions);
    };

    const removeDeduction = (index: number) => {
        setCustomDeductions(prev => prev.filter((_, i) => i !== index));
    };

    const derivedRates = React.useMemo(() => ({
        '8-hour': hourlyRate * 8,
        '12-hour': hourlyRate * 12,
    }), [hourlyRate]);

    const totals = React.useMemo(() => {
        const totalEarnings = hourlyRate * hoursWorked;
        const totalDeductions = customDeductions.reduce((sum, d) => sum + Number(d.amount || 0), 0);
        const netPay = totalEarnings + bonus.amount - totalDeductions;
        return {
            earnings: totalEarnings,
            bonus: bonus.amount,
            deductions: totalDeductions,
            net: netPay
        };
    }, [hourlyRate, hoursWorked, customDeductions, bonus]);

    const employeeOptions = React.useMemo(() => employees.map(e => ({ value: e.id, label: e.name })), [employees]);

    const resetForm = () => {
        setSelectedEmployee(null);
        setPayPeriod(format(new Date(), 'yyyy-MM'));
        setHourlyRate(0);
        setHoursWorked(0);
        setBonus({ amount: 0, caption: '' });
        setCustomDeductions([]);
    };

    const handleGenerateSlip = async () => {
        if (!selectedEmployee) {
            toast({ variant: 'destructive', title: 'No employee selected' });
            return;
        }

        setIsLoading(true);

        const slipData: PaymentSlipData = {
            company: companyDetails,
            employee: selectedEmployee,
            payPeriod: payPeriod,
            earnings: {
                description: "Salary",
                hours: hoursWorked,
                rate: hourlyRate,
                total: totals.earnings,
            },
            bonus: bonus.amount > 0 ? bonus : undefined,
            deductions: customDeductions,
            totals: totals,
            generationDate: new Date().toISOString(),
        };
        
        setSlipForGeneration(slipData);
    };
    
    // Effect to handle image generation and subsequent logic
    React.useEffect(() => {
        if (slipForGeneration && payslipTemplateRef.current) {
            const processSlip = async () => {
                // 1. Generate and save slip
                const canvas = await html2canvas(payslipTemplateRef.current, { scale: 2, useCORS: true });
                const imageData = canvas.toDataURL('image/jpeg', 0.9);
                const slipStatus: SlipStatus = totals.net < 0 ? 'Minus' : 'Pending';

                saveSlip({
                    id: '', // ID will be generated by context
                    imageData: imageData,
                    data: slipForGeneration,
                    timestamp: new Date().toISOString(),
                    status: slipStatus
                });
                
                // Trigger download
                const pdf = new jsPDF('p', 'mm', 'a4');
                const imgProps = pdf.getImageProperties(imageData);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                pdf.addImage(imageData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
                pdf.save(`payslip-${selectedEmployee?.name}-${payPeriod}.pdf`);

                toast({ title: 'Payment Slip Generated', description: 'Slip saved to gallery and download started.' });

                // 2. Clear existing debit
                if (selectedEmployee && selectedEmployee.balance < 0) {
                   const settlementTransaction = clearEmployeeDebit(selectedEmployee.id);
                   if (settlementTransaction) {
                       addTransaction(settlementTransaction);
                   }
                }
                
                // 3. Add new due amount if net pay is negative
                if (totals.net < 0) {
                    const dueCategory = debitCategories.find(c => c.name.toLowerCase().includes('advance'));
                    addTransaction({
                        employeeIds: [selectedEmployee!.id],
                        type: 'Debit',
                        amount: Math.abs(totals.net),
                        date: new Date(),
                        note: `Due from ${format(new Date(payPeriod), 'MMM yyyy')} payslip`,
                        categoryId: dueCategory?.id
                    });

                    // 4. Lock debit clear for this employee
                    toggleMultipleEmployeeDebitLock([selectedEmployee!.id]);
                }
                
                resetForm();
                setIsLoading(false);
                setSlipForGeneration(null);
            };

            // Use a short timeout to ensure the DOM is updated before canvas capture
            const timer = setTimeout(processSlip, 100);
            return () => clearTimeout(timer);
        }
    }, [slipForGeneration, totals, selectedEmployee, payPeriod, companyDetails]);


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
                                    value={selectedEmployee?.id || ''}
                                    onChange={handleEmployeeChange}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="payPeriod">Pay Period</Label>
                                <Input id="payPeriod" type="month" value={payPeriod} onChange={(e) => setPayPeriod(e.target.value)} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Earnings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" placeholder="0.00" className="pl-7" value={hourlyRate || ''} onChange={(e) => setHourlyRate(parseFloat(e.target.value) || 0)} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8-hour-rate">8-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="8-hour-rate" type="number" readOnly value={derivedRates['8-hour'].toFixed(2)} className="pl-7 bg-muted" />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12-hour-rate">12-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="12-hour-rate" type="number" readOnly value={derivedRates['12-hour'].toFixed(2)} className="pl-7 bg-muted" />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="hoursWorked">Total Hours Worked</Label>
                                <Input id="hoursWorked" type="number" step="0.01" placeholder="e.g. 208" value={hoursWorked || ''} onChange={(e) => setHoursWorked(parseFloat(e.target.value) || 0)} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 items-end">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" placeholder="0.00" className="pl-7" value={bonus.amount || ''} onChange={(e) => setBonus(b => ({ ...b, amount: parseFloat(e.target.value) || 0 }))} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption">Bonus Caption</Label>
                                    <Input id="bonusCaption" placeholder="e.g. Performance" value={bonus.caption} onChange={(e) => setBonus(b => ({ ...b, caption: e.target.value }))} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <CardTitle>Deductions</CardTitle>
                                <div className="flex gap-2 self-end sm:self-center">
                                    <Button type="button" variant="outline" size="sm" onClick={() => addSpecialDeduction({id: 'special', name: 'Special Deduction'})}>
                                        <Tag className="mr-2 h-4 w-4" /> Add Special
                                    </Button>
                                    <Button type="button" variant="outline" size="sm" onClick={() => addCustomDeduction()}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Custom
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {customDeductions.length > 0 ? customDeductions.map((deduction, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <Input 
                                        value={deduction.name}
                                        onChange={(e) => updateDeduction(index, 'name', e.target.value)}
                                        className="flex-1"
                                        readOnly={deduction.name === DEDUCTION_TYPE.DEBIT}
                                    />
                                    <div className="relative w-32">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            type="number"
                                            value={deduction.amount || ''}
                                            onChange={(e) => updateDeduction(index, 'amount', parseFloat(e.target.value) || 0)}
                                            className="pl-7"
                                        />
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => removeDeduction(index)} disabled={deduction.name === DEDUCTION_TYPE.DEBIT}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                            )) : (
                                <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions to show.</div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 space-y-2">
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Earnings:</span>
                                <span className="font-mono">₹{totals.earnings.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                             <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Bonus:</span>
                                <span className="font-mono">₹{totals.bonus.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Deductions:</span>
                                <span className="font-mono text-red-500">- ₹{totals.deductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                            <Separator/>
                            <div className={cn("flex justify-between items-center p-3 rounded-lg", totals.net < 0 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-primary/10')}>
                                <h3 className={cn("text-lg font-bold", totals.net < 0 ? 'text-red-600' : 'text-primary')}>Net Pay</h3>
                                <p className={cn("text-xl font-bold font-mono", totals.net < 0 ? 'text-red-600' : 'text-primary')}>₹{totals.net.toLocaleString('en-IN', {minimumFractionDigits: 2})}</p>
                            </div>
                            <Button className="w-full" onClick={handleGenerateSlip} disabled={!selectedEmployee || isLoading}>
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <FileImage className="mr-2 h-4 w-4" />
                                )}
                                {isLoading ? 'Processing...' : 'Generate & Save JPG'}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
            
            {/* Hidden template for generation */}
            {slipForGeneration && (
                <div className="absolute left-[-9999px] top-[-9999px] w-[210mm]">
                    <div ref={payslipTemplateRef}>
                        <PaymentSlipTemplate data={slipForGeneration} templateId="template1" />
                    </div>
                </div>
            )}
        </div>
    );
}

export default React.memo(PaymentSlipPageComponent);

