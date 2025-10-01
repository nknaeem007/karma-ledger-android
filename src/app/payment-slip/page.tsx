
"use client";

import * as React from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import html2canvas from 'html2canvas';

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
import { Separator } from '@/components/ui/separator';
import type { Employee, DeductionItem } from '@/lib/types';
import { PlusCircle, Trash2, IndianRupee, FileImage, Loader2, GalleryVertical, ChevronDown, icons, Award } from 'lucide-react';
import { PaymentSlipTemplate, type PaymentSlipData } from '@/components/PaymentSlipTemplate';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { StoredSlip } from '@/lib/types';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '@/components/ui/scroll-area';
import dynamic from 'next/dynamic';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const deductionSchema = z.object({
    name: z.string().min(1, 'Deduction name is required.'),
    amount: z.coerce.number().min(0, 'Amount must be positive.'),
});

const paymentSlipSchema = z.object({
  employeeId: z.string({ required_error: 'Employee is required.'}).min(1, 'Employee is required.'),
  payPeriod: z.string().min(1, 'Pay period is required.'),
  hoursWorked: z.coerce.number().min(0, 'Hours must be positive.'),
  hourlyRate: z.coerce.number().min(0, 'Rate must be positive.'),
  bonusAmount: z.coerce.number().min(0, 'Bonus must be positive.').optional(),
  bonusCaption: z.string().optional(),
  deductions: z.array(deductionSchema),
});

type PaymentSlipFormValues = z.infer<typeof paymentSlipSchema>;

const PaymentSlipPageComponent = () => {
    const { employees, clearMultipleEmployeeDebits, toggleMultipleEmployeeDebitLock } = useEmployeeContext();
    const { addTransaction, addTransactions } = useTransactionContext();
    const { paymentSlips, saveSlip, paymentSlipTemplate } = usePaymentSlipContext();
    const { companyDetails, debitCategories } = useSettingsContext();
    const { toast } = useToast();
    const isMobile = useIsMobile();
    
    const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
    const [slipDataForPreview, setSlipDataForPreview] = React.useState<PaymentSlipData | null>(null);
    const [isGenerating, setIsGenerating] = React.useState(false);

    const [overwriteAlertOpen, setOverwriteAlertOpen] = React.useState(false);
    const [pendingSlipData, setPendingSlipData] = React.useState<PaymentSlipData | null>(null);
    const [existingSlipId, setExistingSlipId] = React.useState<string | null>(null);

    const slipRef = React.useRef<HTMLDivElement>(null);
    const employeeSelectorId = React.useId();

    const specialDebitCategories = React.useMemo(() =>
        debitCategories.filter(c => c.isSpecial)
    , [debitCategories]);

    const form = useForm<PaymentSlipFormValues>({
        resolver: zodResolver(paymentSlipSchema),
        defaultValues: {
            employeeId: '',
            payPeriod: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
            hoursWorked: 0,
            hourlyRate: 0,
            bonusAmount: 0,
            bonusCaption: '',
            deductions: [],
        },
    });

    const { register, control, handleSubmit, watch, formState: { errors }, setValue, getValues } = form;


    const { fields, append, remove, replace } = useFieldArray({
        control,
        name: 'deductions',
    });

    const watchedFormValues = watch();

    React.useEffect(() => {
        const employee = employees.find(e => e.id === watchedFormValues.employeeId);
        setSelectedEmployee(employee || null);
        if (employee) {
            const outstandingBalance = employee.balance < 0 ? Math.abs(employee.balance) : 0;
            const existingDeductions = getValues('deductions');
            const otherDeductions = existingDeductions.filter(d => d.name !== 'Outstanding Dues');

            if (outstandingBalance > 0) {
                replace([...otherDeductions, { name: 'Outstanding Dues', amount: outstandingBalance }]);
            } else {
                replace(otherDeductions);
            }
        } else {
            replace([]);
        }
    }, [watchedFormValues.employeeId, employees, replace, getValues]);


    const calculatedTotals = React.useMemo(() => {
        const currentVals = getValues();
        const hours = parseFloat(String(currentVals.hoursWorked || 0));
        const rate = parseFloat(String(currentVals.hourlyRate || 0));
        const bonus = parseFloat(String(currentVals.bonusAmount || 0));
        const earnings = hours * rate;
        
        const deductionsTotal = (currentVals.deductions || []).reduce((sum, d) => sum + parseFloat(String(d.amount || 0)), 0);
        const net = earnings + bonus - deductionsTotal;

        return { earnings, bonus, deductions: deductionsTotal, net };
    }, [watchedFormValues, getValues]);
    
    React.useEffect(() => {
        const data = getValues();
        const employee = employees.find(e => e.id === data.employeeId);
        if (!employee) {
             setSlipDataForPreview(null);
             return;
        };

        const earnings = data.hoursWorked * data.hourlyRate;
        const bonusAmount = data.bonusAmount || 0;
        const filteredDeductions = data.deductions.filter(d => d.amount > 0);
        const deductionsTotal = filteredDeductions.reduce((sum, d) => sum + d.amount, 0);
        const net = earnings + bonusAmount - deductionsTotal;
        const previewData: PaymentSlipData = {
            company: companyDetails,
            employee: employee,
            payPeriod: data.payPeriod,
            earnings: { description: 'Hours Worked', hours: data.hoursWorked, rate: data.hourlyRate, total: earnings },
            bonus: bonusAmount > 0 ? { amount: bonusAmount, caption: data.bonusCaption || 'Bonus' } : undefined,
            deductions: filteredDeductions,
            totals: { earnings, bonus: bonusAmount, deductions: deductionsTotal, net },
            generationDate: new Date().toISOString(),
        };
        setSlipDataForPreview(previewData);
    }, [watchedFormValues, employees, companyDetails, getValues]);


    const handleRateChange = (source: 'hourly' | '8-hour' | '12-hour', value: number) => {
        if (isNaN(value) || value < 0) value = 0;
        let newHourlyRate = 0;
        if (source === 'hourly') {
            newHourlyRate = value;
        } else if (source === '8-hour') {
            newHourlyRate = value / 8;
        } else if (source === '12-hour') {
            newHourlyRate = value / 12;
        }
        setValue('hourlyRate', newHourlyRate);
    };

    const watchedHourlyRate = watch('hourlyRate');

    const formatDateForPayPeriod = (dateString: string) => {
        const [year, month] = dateString.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return format(date, 'MMMM yyyy');
    }

    const prepareAndProcessSlip = (data: PaymentSlipFormValues, isOverwrite: boolean = false) => {
        const employee = employees.find(e => e.id === data.employeeId);
        if (!employee) {
            toast({ variant: 'destructive', title: 'Error', description: 'Selected employee not found.' });
            return;
        }

        const finalData = slipDataForPreview;
        if(!finalData) return;

        // Process transactions for special deductions and negative balances
        const newTransactions: Transaction[] = [];
        finalData.deductions.forEach(deduction => {
            const specialCategory = specialDebitCategories.find(sc => sc.name === deduction.name);
            if (specialCategory && deduction.amount > 0) {
                newTransactions.push({
                    id: `t_${new Date().getTime()}_${Math.random()}`,
                    employeeId: finalData.employee.id,
                    type: 'Debit',
                    amount: deduction.amount,
                    date: new Date().toISOString(),
                    note: `Deduction from ${formatDateForPayPeriod(finalData.payPeriod)} payslip`,
                    categoryId: specialCategory.id,
                    categoryName: specialCategory.name,
                    categoryIcon: specialCategory.icon,
                    categoryColor: specialCategory.color
                });
            }
        });
        
        if (newTransactions.length > 0) {
            addTransactions(newTransactions);
            toast({
                title: 'Special Deductions Recorded',
                description: `${newTransactions.length} transaction(s) for special categories have been added.`
            });
        }

        if (finalData.totals.net < 0) {
            if (employee.balance < 0) {
                const clearedTransactions = clearMultipleEmployeeDebits([employee.id]);
                if (clearedTransactions.length > 0) {
                    addTransactions(clearedTransactions);
                    toast({
                        title: 'Existing Debit Cleared',
                        description: `Cleared old balance for ${employee.name} before adding new slip debit.`
                    });
                }
                if (!employee.isDebitLocked) {
                    toggleMultipleEmployeeDebitLock([employee.id]);
                    toast({
                        title: 'Debit Locked',
                        description: `Debit clearing has been locked for ${employee.name}. Manage from the Employees page.`
                    });
                }
            }
            
            setTimeout(() => {
                addTransaction({
                    employeeIds: [finalData.employee.id],
                    type: 'Debit',
                    amount: Math.abs(finalData.totals.net),
                    date: new Date(),
                    time: format(new Date(), 'HH:mm'),
                    note: `Due from ${formatDateForPayPeriod(finalData.pay_period)} payslip`,
                    categoryId: 'other',
                });
                toast({
                    title: 'Negative Balance Recorded',
                    description: `A debit of ₹${Math.abs(finalData.totals.net).toLocaleString()} has been added for ${finalData.employee.name}.`,
                });
            }, 100);
        }

        // Generate and save the JPG
        generateJpg(finalData, isOverwrite);
    }
    
    const handleFormSubmit = (data: PaymentSlipFormValues) => {
        const duplicate = paymentSlips.find(slip => slip.data.employee.id === data.employeeId && slip.data.payPeriod === data.payPeriod);
        if (duplicate) {
            setPendingSlipData(data);
            setExistingSlipId(duplicate.id);
            setOverwriteAlertOpen(true);
        } else {
            prepareAndProcessSlip(data, false);
        }
    }
    
    const handleOverwriteConfirm = () => {
        if (pendingSlipData) {
            prepareAndProcessSlip(pendingSlipData, true);
        }
        setOverwriteAlertOpen(false);
        setPendingSlipData(null);
    };

    const handleSaveAsNew = () => {
        if (pendingSlipData) {
            setExistingSlipId(null); // Clear existing ID to force new creation
            prepareAndProcessSlip(pendingSlipData, false);
        }
        setOverwriteAlertOpen(false);
        setPendingSlipData(null);
    };

    const generateJpg = React.useCallback(async (data: PaymentSlipData, isOverwrite: boolean) => {
        if (!slipRef.current) return;
        setIsGenerating(true);
        try {
            const canvas = await html2canvas(slipRef.current, {
                scale: 2, allowTaint: true, useCORS: true, backgroundColor: 'white',
            });
            const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
            
            const link = document.createElement('a');
            const generationDate = data.generationDate ? new Date(data.generationDate) : new Date();
            const formattedDate = format(generationDate, 'dd,MMM,yy');
            const employeeName = data.employee.name.replace(/ /g, '-');
            link.download = `payment-slip-${employeeName}-${formattedDate}.jpg`;
            link.href = imageDataUrl;
            link.click();
            
            const newSlip: StoredSlip = {
                id: (isOverwrite && existingSlipId) ? existingSlipId : `slip_${new Date().getTime()}`,
                imageData: imageDataUrl,
                data,
                timestamp: new Date().toISOString(),
                status: data.totals.net < 0 ? 'Minus' : 'Pending',
            };
            
            saveSlip(newSlip, isOverwrite ? existingSlipId! : undefined);
            
            toast({
                title: "Saved to Gallery",
                description: `The payment slip for ${data.employee.name} has been saved.`,
            });
        } catch (error) {
            console.error("Error generating JPG:", error);
            toast({
                variant: 'destructive',
                title: 'Generation Failed',
                description: 'Could not generate the payment slip image.',
            });
        } finally {
            setIsGenerating(false);
            setExistingSlipId(null);
        }
    }, [existingSlipId, saveSlip, toast]);

    return (
        <div className="space-y-4">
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
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Form Column */}
                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Employee & Period</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor={employeeSelectorId}>Employee</Label>
                                <Controller
                                    control={control}
                                    name="employeeId"
                                    render={({ field }) => (
                                        <DynamicEmployeeSelector
                                            instanceId={employeeSelectorId}
                                            options={employees.map(e => ({ value: e.id, label: e.name }))}
                                            value={field.value || ''}
                                            onChange={(value) => {
                                                field.onChange(value);
                                                if(!value) replace([]);
                                            }}
                                        />
                                    )}
                                />
                                {errors.employeeId && <p className="text-sm font-medium text-destructive">{errors.employeeId.message}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="payPeriod">Pay Period</Label>
                                <Input id="payPeriod" type="month" {...register('payPeriod')} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Earnings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-3 gap-2">
                                 <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate" className="text-xs">Hourly</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-1.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" value={watchedHourlyRate > 0 ? watchedHourlyRate : ''} onChange={(e) => handleRateChange('hourly', parseFloat(e.target.value))} placeholder="0.00" className="pl-6 h-9 text-xs"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8-hour-rate" className="text-xs">8-Hour</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-1.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                        <Input id="8-hour-rate" type="number" step="0.01" value={watchedHourlyRate > 0 ? (watchedHourlyRate * 8) : ''} onChange={(e) => handleRateChange('8-hour', parseFloat(e.target.value))} placeholder="0.00" className="pl-6 h-9 text-xs"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12-hour-rate" className="text-xs">12-Hour</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-1.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                        <Input id="12-hour-rate" type="number" step="0.01" value={watchedHourlyRate > 0 ? (watchedHourlyRate * 12) : ''} onChange={(e) => handleRateChange('12-hour', parseFloat(e.target.value))} placeholder="0.00" className="pl-6 h-9 text-xs"/>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                <div className="space-y-1.5">
                                    <Label htmlFor="hoursWorked" className="text-xs">Total Hours</Label>
                                    <Input id="hoursWorked" type="number" step="0.01" {...register('hoursWorked')} placeholder="e.g. 208" className="h-9 text-xs"/>
                                </div>
                                 <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount" className="text-xs">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-1.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" {...register('bonusAmount')} placeholder="0.00" className="pl-6 h-9 text-xs"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption" className="text-xs">Bonus Caption</Label>
                                    <Input id="bonusCaption" {...register('bonusCaption')} placeholder="e.g. Performance" className="h-9 text-xs" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                 <CardTitle className="text-base">Deductions</CardTitle>
                                 <div className="flex gap-2 self-end sm:self-center">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button type="button" variant="outline" size="sm">
                                                <ChevronDown className="mr-2 h-4 w-4" /> Add Special
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            {specialDebitCategories.map(cat => {
                                                const Icon = icons[cat.icon];
                                                return (
                                                    <DropdownMenuItem key={cat.id} onSelect={() => append({ name: cat.name, amount: 0 })}>
                                                        {Icon && <Icon className="mr-2 h-4 w-4" />}
                                                        <span>{cat.name}</span>
                                                    </DropdownMenuItem>
                                                );
                                            })}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button type="button" variant="outline" size="sm" onClick={() => append({ name: '', amount: 0 })}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Custom
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {fields.length > 0 ? (
                               <div className="space-y-2">
                                    {fields.map((field, index) => (
                                        <div key={field.id} className="grid grid-cols-[1fr,auto,auto] sm:grid-cols-[1fr,150px,auto] items-center gap-2 p-2 border rounded-lg">
                                            <Input {...register(`deductions.${index}.name`)} placeholder="Deduction Name" className="h-9 text-xs" />
                                            <div className="relative">
                                                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                <Controller
                                                    control={control}
                                                    name={`deductions.${index}.amount`}
                                                    render={({ field: controllerField }) => (
                                                        <Input type="number" step="0.01" {...controllerField} value={controllerField.value || ''} placeholder="0.00" className="pl-8 text-right font-mono h-9 text-xs" onChange={(e) => controllerField.onChange(parseFloat(e.target.value) || 0)} />
                                                    )}
                                                />
                                            </div>
                                            <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => remove(index)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                               </div>
                            ) : (
                                <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions to show.</div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                
                {/* Preview and actions column */}
                <div className="lg:sticky lg:top-4 space-y-4">
                     <Card className="overflow-hidden">
                        <CardHeader>
                            <CardTitle className="text-base">Live Preview</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2">
                            <div className="aspect-[210/297] bg-white rounded-md shadow-md overflow-hidden">
                                 <div ref={slipRef} className="h-full w-full transform scale-[0.25] sm:scale-[0.35] origin-top-left">
                                     {slipDataForPreview ? (
                                        <PaymentSlipTemplate data={slipDataForPreview} templateId={paymentSlipTemplate} />
                                     ) : (
                                        <div className="flex items-center justify-center h-full bg-gray-100 text-gray-400">
                                            <p>Select an employee to see preview</p>
                                        </div>
                                     )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {!isMobile && (
                        <Card>
                            <CardContent className="p-4 space-y-2">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="font-medium">Total Earnings:</span>
                                    <span className="font-mono">₹{(calculatedTotals.earnings + calculatedTotals.bonus).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="font-medium">Total Deductions:</span>
                                    <span className="font-mono text-red-500">- ₹{calculatedTotals.deductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                </div>
                                <Separator/>
                                <div className="flex justify-between items-center bg-primary/10 p-3 rounded-lg">
                                    <h3 className="text-lg font-bold text-primary">Net Pay</h3>
                                    <p className="text-xl font-bold text-primary font-mono">₹{calculatedTotals.net.toLocaleString('en-in', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                </div>
                                 <Button onClick={handleSubmit(handleFormSubmit)} disabled={isGenerating} className="w-full">
                                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileImage className="mr-2 h-4 w-4" />}
                                    {isGenerating ? 'Generating...' : 'Generate & Save JPG'}
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            {isMobile && (
              <div className="fixed bottom-16 left-0 right-0 bg-background/90 backdrop-blur-sm border-t p-2 space-y-2 z-30">
                  <div className="flex justify-between items-center bg-primary/10 p-2 rounded-lg">
                      <h3 className="text-base font-bold text-primary">Net Pay</h3>
                      <p className="text-lg font-bold text-primary font-mono">₹{calculatedTotals.net.toLocaleString('en-in', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                   <Button onClick={handleSubmit(handleFormSubmit)} disabled={isGenerating} className="w-full">
                      {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileImage className="mr-2 h-4 w-4" />}
                      {isGenerating ? 'Generating...' : 'Generate & Save JPG'}
                  </Button>
              </div>
            )}

            <AlertDialog open={overwriteAlertOpen} onOpenChange={setOverwriteAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Duplicate Payment Slip</AlertDialogTitle>
                    <AlertDialogDescription>
                        A payment slip for {pendingSlipData ? employees.find(e => e.id === pendingSlipData.employeeId)?.name : ''} for the period {pendingSlipData ? formatDateForPayPeriod(pendingSlipData.payPeriod) : ''} already exists. Do you want to overwrite it or save this as a new one?
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
                        <AlertDialogCancel onClick={() => setPendingSlipData(null)}>Cancel</AlertDialogCancel>
                        <Button variant="outline" onClick={handleSaveAsNew}>Save as New</Button>
                        <AlertDialogAction onClick={handleOverwriteConfirm}>Overwrite</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
export default React.memo(PaymentSlipPageComponent);

    