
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
import { format } from 'date-fns';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const DEDUCTION_TYPE = {
    DEBIT: 'Existing Debit',
    SPECIAL: 'Special Deduction',
    CUSTOM: 'Custom Deduction',
};

const PaymentSlipPageComponent = () => {
    const { employees } = useEmployeeContext();
    const { saveSlip } = usePaymentSlipContext();
    const { companyDetails } = useSettingsContext();
    const { toast } = useToast();
    
    const [selectedEmployeeId, setSelectedEmployeeId] = React.useState<string | null>(null);
    const [payPeriod, setPayPeriod] = React.useState(format(new Date(), 'yyyy-MM'));
    const [hourlyRate, setHourlyRate] = React.useState(0);
    const [totalHours, setTotalHours] = React.useState(0);
    const [bonusAmount, setBonusAmount] = React.useState(0);
    const [bonusCaption, setBonusCaption] = React.useState('');
    const [deductions, setDeductions] = React.useState<DeductionItem[]>([]);
    
    const [isGenerating, setIsGenerating] = React.useState(false);

    const slipTemplateRef = React.useRef<HTMLDivElement>(null);
    
    const employeeOptions = React.useMemo(() => 
        employees.map(e => ({ value: e.id, label: e.name }))
    , [employees]);

    const selectedEmployee = React.useMemo(() => 
        employees.find(e => e.id === selectedEmployeeId)
    , [employees, selectedEmployeeId]);

    // Auto-fetch debit when employee changes
    React.useEffect(() => {
        if (selectedEmployee) {
            const existingDebit = selectedEmployee.balance < 0 ? Math.abs(selectedEmployee.balance) : 0;
            const newDeductions = deductions.filter(d => d.type !== DEDUCTION_TYPE.DEBIT);
            if (existingDebit > 0) {
                newDeductions.unshift({ name: DEDUCTION_TYPE.DEBIT, amount: existingDebit, type: DEDUCTION_TYPE.DEBIT });
            }
            setDeductions(newDeductions);
        } else {
            setDeductions([]);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedEmployee]);

    const handleEmployeeChange = (employeeId: string | null) => {
        setSelectedEmployeeId(employeeId);
    };
    
    const handleEarningChange = (field: 'hourly' | '8-hour' | '12-hour', value: number) => {
        let newHourlyRate = 0;
        if (field === 'hourly') {
            newHourlyRate = value;
        } else if (field === '8-hour') {
            newHourlyRate = value / 8;
        } else if (field === '12-hour') {
            newHourlyRate = value / 12;
        }
        setHourlyRate(newHourlyRate);
    };

    const rate8Hour = hourlyRate * 8;
    const rate12Hour = hourlyRate * 12;

    const { totalEarnings, totalDeductions, netPay } = React.useMemo(() => {
        const earnings = totalHours * hourlyRate;
        const deductionsTotal = deductions.reduce((sum, d) => sum + d.amount, 0);
        return {
            totalEarnings: earnings,
            totalDeductions: deductionsTotal,
            netPay: earnings + bonusAmount - deductionsTotal,
        };
    }, [totalHours, hourlyRate, deductions, bonusAmount]);

    
    const generateAndSaveSlip = async () => {
        if (!selectedEmployee || !slipTemplateRef.current) {
            toast({ variant: 'destructive', title: 'Please select an employee.'});
            return;
        }
        
        setIsGenerating(true);

        const slipData: PaymentSlipData = {
            company: companyDetails,
            employee: selectedEmployee,
            payPeriod: payPeriod,
            earnings: {
                description: 'Total Work',
                hours: totalHours,
                rate: hourlyRate,
                total: totalEarnings,
            },
            bonus: { amount: bonusAmount, caption: bonusCaption },
            deductions: deductions,
            totals: {
                earnings: totalEarnings,
                bonus: bonusAmount,
                deductions: totalDeductions,
                net: netPay,
            },
            generationDate: new Date().toISOString(),
        };
        
        try {
            const canvas = await html2canvas(slipTemplateRef.current, { scale: 2 });
            const imageData = canvas.toDataURL('image/jpeg', 0.9);

            saveSlip({
                id: '', // ID will be generated by the context
                imageData,
                data: slipData,
                timestamp: new Date().toISOString(),
                status: netPay < 0 ? 'Minus' : 'Pending',
            });

            // Trigger download
            const link = document.createElement('a');
            const formattedDate = format(new Date(), 'dd-MMM-yy');
            link.download = `payment-slip-${selectedEmployee.name.replace(/ /g, '-')}-${formattedDate}.jpg`;
            link.href = imageData;
            link.click();
            
            toast({ title: 'Slip Generated', description: 'Payment slip has been saved to the gallery and downloaded.' });
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Failed to generate slip.' });
        } finally {
            setIsGenerating(false);
        }
    };
    
    const slipDataForPreview: PaymentSlipData | null = selectedEmployee ? {
        company: companyDetails,
        employee: selectedEmployee,
        payPeriod: payPeriod,
        earnings: { description: 'Total Work', hours: totalHours, rate: hourlyRate, total: totalEarnings },
        bonus: { amount: bonusAmount, caption: bonusCaption },
        deductions,
        totals: { earnings: totalEarnings, bonus: bonusAmount, deductions: totalDeductions, net: netPay },
        generationDate: new Date().toISOString(),
    } : null;

    const employeeSelectorId = React.useId();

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
                        <CardHeader>
                            <CardTitle>Earnings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" placeholder="0.00" className="pl-7" value={hourlyRate || ''} onChange={e => handleEarningChange('hourly', parseFloat(e.target.value) || 0)} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8-hour-rate">8-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="8-hour-rate" type="number" value={rate8Hour ? rate8Hour.toFixed(2) : ''} onChange={e => handleEarningChange('8-hour', parseFloat(e.target.value) || 0)} className="pl-7" placeholder="0.00"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12-hour-rate">12-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="12-hour-rate" type="number" value={rate12Hour ? rate12Hour.toFixed(2) : ''} onChange={e => handleEarningChange('12-hour', parseFloat(e.target.value) || 0)} className="pl-7" placeholder="0.00"/>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="hoursWorked">Total Hours Worked</Label>
                                <Input id="hoursWorked" type="number" step="0.01" placeholder="e.g. 208" value={totalHours || ''} onChange={e => setTotalHours(parseFloat(e.target.value) || 0)} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 items-end">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" placeholder="0.00" className="pl-7" value={bonusAmount || ''} onChange={e => setBonusAmount(parseFloat(e.target.value) || 0)} />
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
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                           {deductions.length > 0 ? deductions.map((deduction, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <Input value={deduction.name} readOnly className="bg-muted" />
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input type="number" value={deduction.amount} readOnly className="pl-7 bg-muted" />
                                    </div>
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
                                <span className="font-mono">₹{ (totalEarnings).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                             <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Bonus:</span>
                                <span className="font-mono">₹{ (bonusAmount).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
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
                            <Button className="w-full" disabled={!selectedEmployee || isGenerating} onClick={generateAndSaveSlip}>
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
        </div>
    );
}

export default React.memo(PaymentSlipPageComponent);

    