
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
import { IndianRupee, PlusCircle, Trash2, FileImage, Loader2, Search, ChevronDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';


type BulkSlipEntry = {
    payPeriod: string;
    totalHours: number | '';
    rate12hour: number | '';
    bonusAmount: number | '';
    bonusCaption: string;
    customDeductions: { name: string; amount: number | '' }[];
    specialDeductions: { categoryId: string; amount: number | '' }[];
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
    const [openCollapsible, setOpenCollapsible] = React.useState<string | null>(null);

    const specialDeductionCategories = React.useMemo(
        () => debitCategories.filter(c => c.isSpecial),
        [debitCategories]
    );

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
        customDeductions: [],
        specialDeductions: [],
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

    const handleCustomDeductionChange = (employeeId: string, index: number, field: 'name' | 'amount', value: string | number) => {
        const entry = getEntry(employeeId);
        const newDeductions = [...entry.customDeductions];
        if(field === 'name') newDeductions[index].name = String(value);
        if(field === 'amount') newDeductions[index].amount = value === '' ? '' : Number(value);
        handleFieldChange(employeeId, 'customDeductions', newDeductions);
    };

     const addCustomDeduction = (employeeId: string) => {
        const entry = getEntry(employeeId);
        const newDeductions = [...entry.customDeductions, { name: '', amount: '' }];
        handleFieldChange(employeeId, 'customDeductions', newDeductions);
    };

    const removeCustomDeduction = (employeeId: string, index: number) => {
        const entry = getEntry(employeeId);
        const newDeductions = entry.customDeductions.filter((_, i) => i !== index);
        handleFieldChange(employeeId, 'customDeductions', newDeductions);
    };

    const handleSpecialDeductionChange = (employeeId: string, index: number, field: 'categoryId' | 'amount', value: string | number) => {
        const entry = getEntry(employeeId);
        const newDeductions = [...entry.specialDeductions];
        if (field === 'categoryId') newDeductions[index].categoryId = String(value);
        if (field === 'amount') newDeductions[index].amount = value === '' ? '' : Number(value);
        handleFieldChange(employeeId, 'specialDeductions', newDeductions);
    };

    const addSpecialDeduction = (employeeId: string) => {
        const entry = getEntry(employeeId);
        if (specialDeductionCategories.length > 0) {
            const newDeductions = [...entry.specialDeductions, { categoryId: specialDeductionCategories[0].id, amount: '' }];
            handleFieldChange(employeeId, 'specialDeductions', newDeductions);
        }
    };

    const removeSpecialDeduction = (employeeId: string, index: number) => {
        const entry = getEntry(employeeId);
        const newDeductions = entry.specialDeductions.filter((_, i) => i !== index);
        handleFieldChange(employeeId, 'specialDeductions', newDeductions);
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

        entry.customDeductions.forEach(d => {
            if (d.name && d.amount > 0) {
                allDeductions.push({ name: d.name, amount: Number(d.amount), type: DEDUCTION_TYPE.CUSTOM });
            }
        });

        entry.specialDeductions.forEach(d => {
            if (d.categoryId && d.amount > 0) {
                 const category = specialDeductionCategories.find(c => c.id === d.categoryId);
                 if (category) {
                    allDeductions.push({ name: category.name, amount: Number(d.amount), type: DEDUCTION_TYPE.SPECIAL, categoryId: category.id });
                 }
            }
        });
        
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
        
        // Wait for the slip to render in the hidden div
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
            setOpenCollapsible(null);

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
                        <div className="space-y-2 pr-2">
                            {filteredEmployees.map(employee => {
                                const entry = getEntry(employee.id);
                                const isGenerating = generatingSlips[employee.id];
                                const isGenerated = generatedSlips.includes(employee.id);

                                return (
                                   <Collapsible 
                                        key={employee.id} 
                                        open={openCollapsible === employee.id}
                                        onOpenChange={(isOpen) => setOpenCollapsible(isOpen ? employee.id : null)}
                                        className={cn("border rounded-lg transition-colors", 
                                          isGenerated ? "bg-green-100 dark:bg-green-900/30 border-green-500/50" : "bg-card"
                                        )}
                                    >
                                        <CollapsibleTrigger className="w-full p-2 flex items-center gap-3 text-left">
                                            <Avatar className="h-8 w-8 border">
                                                <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} />
                                                <AvatarFallback>{employee.initials}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1">
                                                <p className="font-semibold text-sm">{employee.name}</p>
                                                <p className="text-xs text-muted-foreground">{employee.company}</p>
                                            </div>
                                            <Button size="icon" variant="ghost" className="h-8 w-8">
                                                <ChevronDown className={cn("h-4 w-4 transition-transform", openCollapsible === employee.id && "rotate-180")} />
                                            </Button>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent className="p-3 pt-0 space-y-3">
                                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                                                <div className="space-y-1">
                                                    <Label className="text-xs">Pay Period</Label>
                                                    <Input className="h-8 text-xs" type="month" value={entry.payPeriod} onChange={e => handleFieldChange(employee.id, 'payPeriod', e.target.value)} />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">Hours</Label>
                                                    <Input className="h-8 text-xs" type="number" placeholder="e.g. 208" value={entry.totalHours} onChange={e => handleFieldChange(employee.id, 'totalHours', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">12-Hr Rate</Label>
                                                    <div className="relative">
                                                        <IndianRupee className="absolute left-2 top-2.5 h-3 w-3 text-muted-foreground" />
                                                        <Input className="h-8 text-xs pl-6" type="number" placeholder="e.g. 600" value={entry.rate12hour} onChange={e => handleFieldChange(employee.id, 'rate12hour', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                    </div>
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">Bonus</Label>
                                                    <div className="relative">
                                                        <IndianRupee className="absolute left-2 top-2.5 h-3 w-3 text-muted-foreground" />
                                                        <Input className="h-8 text-xs pl-6" type="number" placeholder="e.g. 1000" value={entry.bonusAmount} onChange={e => handleFieldChange(employee.id, 'bonusAmount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-2">
                                                <Label className="text-xs">Deductions</Label>
                                                {entry.specialDeductions.map((ded, index) => (
                                                    <div key={`special-${index}`} className="flex items-center gap-2">
                                                        <Select value={ded.categoryId} onValueChange={v => handleSpecialDeductionChange(employee.id, index, 'categoryId', v)}>
                                                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                                            <SelectContent>
                                                                {specialDeductionCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                        <div className="relative">
                                                            <IndianRupee className="absolute left-2 top-2.5 h-3 w-3 text-muted-foreground" />
                                                            <Input type="number" className="h-8 text-xs pl-6" placeholder="Amount" value={ded.amount} onChange={e => handleSpecialDeductionChange(employee.id, index, 'amount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                        </div>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeSpecialDeduction(employee.id, index)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                                    </div>
                                                ))}
                                                {entry.customDeductions.map((ded, index) => (
                                                    <div key={`custom-${index}`} className="flex items-center gap-2">
                                                        <Input className="h-8 text-xs" placeholder="Deduction Name" value={ded.name} onChange={e => handleCustomDeductionChange(employee.id, index, 'name', e.target.value)} />
                                                        <div className="relative">
                                                            <IndianRupee className="absolute left-2 top-2.5 h-3 w-3 text-muted-foreground" />
                                                            <Input type="number" className="h-8 text-xs pl-6" placeholder="Amount" value={ded.amount} onChange={e => handleCustomDeductionChange(employee.id, index, 'amount', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                                                        </div>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeCustomDeduction(employee.id, index)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                                    </div>
                                                ))}
                                                <div className="flex gap-2">
                                                    <Button size="xs" variant="outline" onClick={() => addSpecialDeduction(employee.id)} disabled={specialDeductionCategories.length === 0}><PlusCircle className="mr-1 h-3 w-3"/>Special</Button>
                                                    <Button size="xs" variant="outline" onClick={() => addCustomDeduction(employee.id)}><PlusCircle className="mr-1 h-3 w-3"/>Custom</Button>
                                                </div>
                                            </div>
                                             <Button size="sm" className="w-full mt-2" onClick={() => generateSlip(employee.id)} disabled={isGenerating}>
                                                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin"/> : <FileImage className="h-4 w-4"/>}
                                                <span className="ml-2">Generate Slip</span>
                                            </Button>
                                        </CollapsibleContent>
                                    </Collapsible>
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
