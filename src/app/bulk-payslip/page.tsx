
"use client";

import * as React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { useSettingsContext } from '@/context/SettingsContext';
import type { PaymentSlipData, DeductionItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import html2canvas from 'html2canvas';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlusCircle, Trash2, FileImage, Loader2, Search } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type BulkSlipEntry = {
    payPeriod: string;
    totalHours: number | '';
    rate12hour: number | '';
    bonusAmount: number | '';
    bonusCaption: string;
    // Simplified to one special and one custom deduction
    specialDeduction: { categoryId: string; amount: number | '' };
    customDeduction: { name: string; amount: number | '' };
};

const DEDUCTION_TYPE = {
    DEBIT: 'Existing Debit',
    SPECIAL: 'Special Deduction',
    CUSTOM: 'Custom Deduction',
    DUES: 'Dues',
};

const BulkPaymentSlipPage = () => {
    const { employees } = useEmployeeContext();
    const { saveSlip } = usePaymentSlipContext();
    const { companyDetails, debitCategories } = useSettingsContext();
    const { toast } = useToast();
    
    const [entries, setEntries] = React.useState<Record<string, BulkSlipEntry>>({});
    const [generatingSlips, setGeneratingSlips] = React.useState<Record<string, boolean>>({});
    const [generatedSlips, setGeneratedSlips] = React.useState<string[]>([]);
    const [slipToRender, setSlipToRender] = React.useState<PaymentSlipData | null>(null);
    const slipTemplateRef = React.useRef<HTMLDivElement>(null);
    const [searchTerm, setSearchTerm] = React.useState('');

    const specialDeductionCategories = React.useMemo(
        () => debitCategories.filter(c => c.isSpecial),
        [debitCategories]
    );
    
    const defaultSpecialCategoryId = specialDeductionCategories.length > 0 ? specialDeductionCategories[0].id : '';

    const filteredEmployees = React.useMemo(() => {
        return employees.filter(employee => 
            employee.name.toLowerCase().includes(searchTerm.toLowerCase()) && !employee.isIgnored
        );
    }, [employees, searchTerm]);

    const getInitialEntry = (): BulkSlipEntry => ({
        payPeriod: format(new Date(), 'yyyy-MM'),
        totalHours: '',
        rate12hour: '',
        bonusAmount: '',
        bonusCaption: '',
        specialDeduction: { categoryId: defaultSpecialCategoryId, amount: '' },
        customDeduction: { name: '', amount: '' },
    });

    const getEntry = (employeeId: string) => {
        return entries[employeeId] || getInitialEntry();
    };

    const handleFieldChange = <K extends keyof BulkSlipEntry>(employeeId: string, field: K, value: BulkSlipEntry[K]) => {
        setEntries(prev => ({
            ...prev,
            [employeeId]: {
                ...getEntry(employeeId),
                [field]: value,
            },
        }));
    };
    
    const handleSpecialDeductionChange = (employeeId: string, field: 'categoryId' | 'amount', value: string | number) => {
        const entry = getEntry(employeeId);
        const newDeduction = { ...entry.specialDeduction, [field]: value };
        handleFieldChange(employeeId, 'specialDeduction', newDeduction);
    };
    
    const handleCustomDeductionChange = (employeeId: string, field: 'name' | 'amount', value: string | number) => {
        const entry = getEntry(employeeId);
        const newDeduction = { ...entry.customDeduction, [field]: value };
        handleFieldChange(employeeId, 'customDeduction', newDeduction);
    };

    const generateSlip = async (employeeId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        const entry = getEntry(employeeId);
        if (!employee) return;
        
        setGeneratingSlips(prev => ({...prev, [employeeId]: true}));

        const hourlyRate = (Number(entry.rate12hour) || 0) / 12;
        const totalEarnings = (Number(entry.totalHours) || 0) * hourlyRate;
        const existingDebit = employee.balance < 0 ? Math.abs(employee.balance) : 0;
        
        const allDeductions: DeductionItem[] = [];
        if(existingDebit > 0) {
            allDeductions.push({ name: 'Existing Debit', amount: existingDebit, type: DEDUCTION_TYPE.DEBIT });
        }

        if (entry.customDeduction.name && entry.customDeduction.amount > 0) {
            allDeductions.push({ name: entry.customDeduction.name, amount: Number(entry.customDeduction.amount), type: DEDUCTION_TYPE.CUSTOM });
        }
        
        if (entry.specialDeduction.categoryId && entry.specialDeduction.amount > 0) {
             const category = specialDeductionCategories.find(c => c.id === entry.specialDeduction.categoryId);
             if (category) {
                allDeductions.push({ name: category.name, amount: Number(entry.specialDeduction.amount), type: DEDUCTION_TYPE.SPECIAL, categoryId: category.id });
             }
        }
        
        const totalDeductions = allDeductions.reduce((sum, d) => sum + d.amount, 0);
        const netPay = totalEarnings + (Number(entry.bonusAmount) || 0) - totalDeductions;
        
        const slipData: PaymentSlipData = {
            company: companyDetails,
            employee,
            payPeriod: entry.payPeriod,
            earnings: { description: 'Total Work', hours: Number(entry.totalHours) || 0, rate: hourlyRate, total: totalEarnings },
            bonus: { amount: Number(entry.bonusAmount) || 0, caption: entry.bonusCaption },
            deductions: allDeductions,
            totals: { earnings: totalEarnings, bonus: Number(entry.bonusAmount) || 0, deductions: totalDeductions, net: netPay },
            generationDate: new Date().toISOString(),
        };

        setSlipToRender(slipData);
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        if (!slipTemplateRef.current) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not find slip template.' });
            setGeneratingSlips(prev => ({...prev, [employeeId]: false}));
            return;
        }

        try {
            const canvas = await html2canvas(slipTemplateRef.current, { scale: 2 });
            const imageData = canvas.toDataURL('image/jpeg', 0.9);
            const slipStatus = netPay < 0 ? 'Minus' : 'Pending';

            saveSlip({ imageData, data: slipData, timestamp: new Date().toISOString(), status: slipStatus });
            
            const link = document.createElement('a');
            link.download = `payment-slip-${employee.name.replace(/ /g, '-')}-${format(new Date(entry.payPeriod), 'MMM-yy')}.jpg`;
            link.href = imageData;
            link.click();

            toast({ title: 'Slip Generated', description: `Payslip for ${employee.name} has been saved and downloaded.` });
            setGeneratedSlips(prev => [...prev, employeeId]);

        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Failed to generate slip.' });
        } finally {
            setGeneratingSlips(prev => ({...prev, [employeeId]: false}));
            setSlipToRender(null);
        }
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle>Bulk Payment Slips</CardTitle>
                            <CardDescription>Generate payment slips for multiple employees at once.</CardDescription>
                        </div>
                        <div className="relative w-full sm:max-w-xs">
                          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search employees..."
                            className="pl-8"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[75vh]">
                        <div className="space-y-2">
                            {filteredEmployees.map(employee => {
                                const entry = getEntry(employee.id);
                                const isGenerating = generatingSlips[employee.id];
                                const isGenerated = generatedSlips.includes(employee.id);

                                return (
                                    <div 
                                        key={employee.id} 
                                        className={cn("p-2 border rounded-lg flex items-center gap-x-2 gap-y-2 flex-wrap", 
                                            isGenerated && "bg-green-100 dark:bg-green-900/30 border-green-500/50"
                                        )}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8 border">
                                                <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} />
                                                <AvatarFallback>{employee.initials}</AvatarFallback>
                                            </Avatar>
                                            <p className="text-sm font-semibold truncate w-28">{employee.name}</p>
                                        </div>
                                        
                                        <Input placeholder="Pay Period" className="h-8 text-xs w-28" type="month" value={entry.payPeriod} onChange={e => handleFieldChange(employee.id, 'payPeriod', e.target.value)} />
                                        <Input placeholder="Total Hours" className="h-8 text-xs w-24" type="number" value={entry.totalHours} onChange={e => handleFieldChange(employee.id, 'totalHours', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                        <Input placeholder="12-Hr Rate" className="h-8 text-xs w-24" type="number" value={entry.rate12hour} onChange={e => handleFieldChange(employee.id, 'rate12hour', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                        <Input placeholder="Bonus" className="h-8 text-xs w-20" type="number" value={entry.bonusAmount} onChange={e => handleFieldChange(employee.id, 'bonusAmount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                        
                                         <Popover>
                                            <PopoverTrigger asChild>
                                                <Button size="sm" variant="outline" className="h-8 text-xs"><PlusCircle className="mr-1 h-3 w-3"/>Deductions</Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-80">
                                                <div className="grid gap-4">
                                                    <div className="space-y-2">
                                                        <h4 className="font-medium leading-none">Deductions</h4>
                                                        <p className="text-sm text-muted-foreground">Add special or custom deductions.</p>
                                                    </div>
                                                    <div className="space-y-4">
                                                        <div>
                                                            <Label className="text-xs font-medium">Special Deduction</Label>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <Select value={entry.specialDeduction.categoryId} onValueChange={(v) => handleSpecialDeductionChange(employee.id, 'categoryId', v)}>
                                                                    <SelectTrigger className="h-8 text-xs">
                                                                        <SelectValue placeholder="Select Special" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {specialDeductionCategories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                                                                    </SelectContent>
                                                                </Select>
                                                                <Input type="number" className="h-8 text-xs" placeholder="Amount" value={entry.specialDeduction.amount} onChange={e => handleSpecialDeductionChange(employee.id, 'amount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <Label className="text-xs font-medium">Custom Deduction</Label>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <Input className="h-8 text-xs" placeholder="Custom Name" value={entry.customDeduction.name} onChange={e => handleCustomDeductionChange(employee.id, 'name', e.target.value)} />
                                                                <Input type="number" className="h-8 text-xs" placeholder="Amount" value={entry.customDeduction.amount} onChange={e => handleCustomDeductionChange(employee.id, 'amount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>

                                        <Button size="icon" onClick={() => generateSlip(employee.id)} disabled={isGenerating} className="h-8 w-8 ml-auto">
                                            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin"/> : <FileImage className="h-4 w-4"/>}
                                        </Button>
                                    </div>
                                )
                            })}
                            {filteredEmployees.length === 0 && (
                                <div className="text-center py-16 text-muted-foreground">
                                    <p>No employees found.</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
            {/* Hidden template for rendering */}
             <div className="absolute left-[-9999px] top-[-9999px] w-[210mm]">
                {slipToRender && (
                    <div ref={slipTemplateRef}>
                        <PaymentSlipTemplate data={slipToRender} templateId="template1" />
                    </div>
                )}
            </div>
        </>
    )
}

export default BulkPaymentSlipPage;
