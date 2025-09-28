

"use client";

import * as React from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import html2canvas from 'html2canvas';
import { jsPDF } from "jspdf";
import dynamic from 'next/dynamic';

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
import type { Employee, DeductionItem, Transaction } from '@/lib/types';
import { PlusCircle, Trash2, IndianRupee, FileImage, Loader2, GalleryVertical, FileText, ChevronDown, icons, Award } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as UiTableFooter } from '@/components/ui/table';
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

type CalculatedTotals = {
    earnings: number;
    bonus: number;
    deductions: number;
    net: number;
};


const PaymentSlipPageComponent = () => {
    const { employees, clearMultipleEmployeeDebits, toggleMultipleEmployeeDebitLock } = useEmployeeContext();
    const { addTransaction, addTransactions } = useTransactionContext();
    const { paymentSlips, saveSlip, paymentSlipTemplate } = usePaymentSlipContext();
    const { companyDetails, debitCategories } = useSettingsContext();

    const { toast } = useToast();
    const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
    const [calculatedTotals, setCalculatedTotals] = React.useState<CalculatedTotals>({
    earnings: 0,
    bonus: 0,
    deductions: 0,
    net: 0,
  });
  const [slipDataForCapture, setSlipDataForCapture] = React.useState<PaymentSlipData | null>(null);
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

  const watchedEmployeeId = watch('employeeId');

  React.useEffect(() => {
    const employee = employees.find(e => e.id === watchedEmployeeId);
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
  }, [watchedEmployeeId, employees, replace, getValues]);


  React.useEffect(() => {
    const subscription = watch((values, { name, type }) => {
      const currentVals = getValues();
      const hours = parseFloat(String(currentVals.hoursWorked || 0));
      const rate = parseFloat(String(currentVals.hourlyRate || 0));
      const bonus = parseFloat(String(currentVals.bonusAmount || 0));
      const earnings = hours * rate;
      
      const deductionsTotal = (currentVals.deductions || []).reduce((sum, d) => sum + parseFloat(String(d.amount || 0)), 0);
      const net = earnings + bonus - deductionsTotal;

      setCalculatedTotals({ earnings, bonus, deductions: deductionsTotal, net });
    });

    return () => subscription.unsubscribe();
  }, [form, watch, getValues]);

  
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

  const formatDate = (dateString: string) => {
    const [year, month] = dateString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
  }

  const prepareAndCheckDuplicate = (data: PaymentSlipFormValues) => {
      const employee = employees.find(e => e.id === data.employeeId);
      if (!employee) {
          toast({ variant: 'destructive', title: 'Error', description: 'Selected employee not found.' });
          return null;
      }
      const earnings = data.hoursWorked * data.hourlyRate;
      const bonusAmount = data.bonusAmount || 0;
      const filteredDeductions = data.deductions.filter(d => d.amount > 0);
      const deductionsTotal = filteredDeductions.reduce((sum, d) => sum + d.amount, 0);
      const net = earnings + bonusAmount - deductionsTotal;
      const finalData: PaymentSlipData = {
          company: companyDetails,
          employee: employee,
          payPeriod: data.payPeriod,
          earnings: { description: 'Hours Worked', hours: data.hoursWorked, rate: data.hourlyRate, total: earnings },
          bonus: bonusAmount > 0 ? { amount: bonusAmount, caption: data.bonusCaption || 'Bonus' } : undefined,
          deductions: filteredDeductions,
          totals: { earnings, bonus: bonusAmount, deductions: deductionsTotal, net },
          generationDate: new Date().toISOString(),
      };

      // Logic to create transactions for special deductions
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
                  note: `Deduction from ${formatDate(finalData.payPeriod)} payslip`,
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
                note: `Due from ${formatDate(finalData.payPeriod)} payslip`,
                categoryId: 'other',
            });
             toast({
                title: 'Negative Balance Recorded',
                description: `A debit of ₹${Math.abs(finalData.totals.net).toLocaleString()} has been added for ${finalData.employee.name}.`,
            });
        }, 100);
      }


      const duplicate = paymentSlips.find(slip => slip.data.employee.id === finalData.employee.id && slip.data.payPeriod === finalData.payPeriod);
      if (duplicate) {
          setPendingSlipData(finalData);
          setExistingSlipId(duplicate.id);
          setOverwriteAlertOpen(true);
      } else {
          setSlipDataForCapture(finalData);
      }
      return finalData;
  }

  const handleGenerateJpg = (data: PaymentSlipFormValues) => {
      prepareAndCheckDuplicate(data);
  };
  
  const handleOverwrite = () => {
    if (pendingSlipData) {
        setSlipDataForCapture(pendingSlipData);
    }
    setOverwriteAlertOpen(false);
    setPendingSlipData(null);
  };

  const handleSaveAsNew = () => {
    if (pendingSlipData) {
        setExistingSlipId(null);
        setSlipDataForCapture(pendingSlipData);
    }
    setOverwriteAlertOpen(false);
    setPendingSlipData(null);
  };

  const saveSlipToGallery = React.useCallback((imageData: string, data: PaymentSlipData) => {
      const newSlip: StoredSlip = {
          id: existingSlipId || `slip_${new Date().getTime()}`,
          imageData,
          data,
          timestamp: new Date().toISOString(),
          status: data.totals.net < 0 ? 'Minus' : 'Pending',
      };
      
      saveSlip(newSlip, existingSlipId || undefined);
      
      toast({
          title: "Saved to Gallery",
          description: `The payment slip for ${data.employee.name} has been saved.`,
      });
  }, [existingSlipId, saveSlip, toast]);

  React.useEffect(() => {
    const generateImage = async () => {
        if (slipDataForCapture && slipRef.current) {
            setIsGenerating(true);
            try {
                const canvas = await html2canvas(slipRef.current, {
                    scale: 2,
                    allowTaint: true,
                    useCORS: true,
                    backgroundColor: 'white',
                });
                const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                
                const link = document.createElement('a');
                const generationDate = slipDataForCapture.generationDate ? new Date(slipDataForCapture.generationDate) : new Date();
                const formattedDate = format(generationDate, 'dd,MMM,yy');
                const employeeName = slipDataForCapture.employee.name.replace(/ /g, '-');
                link.download = `payment-slip-${employeeName}-${formattedDate}.jpg`;
                link.href = imageDataUrl;
                link.click();
                
                saveSlipToGallery(imageDataUrl, slipDataForCapture);

            } catch (error) {
                console.error("Error generating JPG:", error);
                 toast({
                    variant: 'destructive',
                    title: 'Generation Failed',
                    description: 'Could not generate the payment slip image.',
                });
            } finally {
                setIsGenerating(false);
                setSlipDataForCapture(null);
                setExistingSlipId(null);
            }
        }
    }
    
    if (slipDataForCapture) {
        const timer = setTimeout(generateImage, 100);
        return () => clearTimeout(timer);
    }
  }, [slipDataForCapture, toast, saveSlipToGallery]);


  return (
    <>
      <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="text-2xl font-bold font-headline">Generate Payment Slip</CardTitle>
                    <CardDescription className="text-sm text-muted-foreground">Create and calculate employee payment slips.</CardDescription>
                </div>
                <Link href="/gallery" passHref>
                    <Button variant="outline" size="sm">
                        <GalleryVertical className="mr-2 h-4 w-4" />
                        Gallery
                    </Button>
                </Link>
            </div>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSubmit(handleGenerateJpg)} className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Payment Slip Details</CardTitle>
                    <CardDescription className="text-sm">Fill in the details to create a payment slip.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                        <Label htmlFor={employeeSelectorId}>Employee</Label>
                            <Controller
                                control={control}
                                name="employeeId"
                                render={({ field }) => (
                                    <DynamicEmployeeSelector
                                        instanceId={employeeSelectorId}
                                        employees={employees}
                                        value={field.value || ''}
                                        onChange={(value) => {
                                            field.onChange(value);
                                            if(!value) { // Reset deductions if employee is cleared
                                                replace([]);
                                            }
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
                    </div>

                    <Separator />

                    <div className="space-y-4">
                        <h3 className="font-medium text-sm">Earnings</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                        <div className="relative flex items-center">
                                            <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input id="hourlyRate" type="number" step="0.01" value={watchedHourlyRate > 0 ? watchedHourlyRate : ''} onChange={(e) => handleRateChange('hourly', parseFloat(e.target.value))} placeholder="" className="pl-8"/>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="8-hour-rate">8-Hour Rate</Label>
                                        <div className="relative flex items-center">
                                            <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input id="8-hour-rate" type="number" step="0.01" value={watchedHourlyRate > 0 ? (watchedHourlyRate * 8) : ''} onChange={(e) => handleRateChange('8-hour', parseFloat(e.target.value))} placeholder="" className="pl-8"/>
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="12-hour-rate">12-Hour Rate</Label>
                                        <div className="relative flex items-center">
                                            <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input id="12-hour-rate" type="number" step="0.01" value={watchedHourlyRate > 0 ? (watchedHourlyRate * 12) : ''} onChange={(e) => handleRateChange('12-hour', parseFloat(e.target.value))} placeholder="" className="pl-8"/>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="hoursWorked">Total Hours</Label>
                                        <Input id="hoursWorked" type="number" step="0.01" {...register('hoursWorked')} placeholder="e.g. 208" />
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus Amount</Label>
                                    <div className="relative flex items-center">
                                        <Award className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" {...register('bonusAmount')} placeholder="0.00" className="pl-8"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption">Bonus Caption</Label>
                                    <Input id="bonusCaption" {...register('bonusCaption')} placeholder="e.g. Performance Bonus" />
                                </div>
                            </div>
                    </div>

                    <Separator />

                        <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <h3 className="font-medium text-sm">Deductions</h3>
                            <div className="flex gap-2">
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
                                <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => append({ name: '', amount: 0 })}
                                >
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Custom
                                </Button>
                            </div>
                        </div>
                        {fields.length > 0 ? (
                            <div className="border rounded-lg">
                            <Table>
                                <TableHeader>
                                <TableRow>
                                    <TableHead className="p-2">Description</TableHead>
                                    <TableHead className="text-right p-2 w-[120px]">Amount</TableHead>
                                    <TableHead className="p-1 w-[40px]"></TableHead>
                                </TableRow>
                                </TableHeader>
                                <TableBody>
                                {fields.map((field, index) => (
                                    <TableRow key={field.id}>
                                    <TableCell className="p-2">
                                        <Input
                                            {...register(`deductions.${index}.name`)}
                                            placeholder="Deduction Name"
                                            className="h-9"
                                        />
                                    </TableCell>
                                    <TableCell className="p-2">
                                        <div className="relative flex items-center justify-end">
                                        <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                        <Controller
                                            control={control}
                                            name={`deductions.${index}.amount`}
                                            render={({ field: controllerField }) => (
                                            <Input
                                                type="number"
                                                step="0.01"
                                                {...controllerField}
                                                value={controllerField.value || ''}
                                                placeholder="Amount"
                                                className="pl-8 text-right font-mono h-9"
                                                onChange={(e) => controllerField.onChange(parseFloat(e.target.value) || 0)}
                                            />
                                            )}
                                        />
                                        </div>
                                    </TableCell>
                                    <TableCell className="p-1 text-right">
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-8 w-8" 
                                            onClick={() => remove(index)}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                    </TableRow>
                                ))}
                                </TableBody>
                                <UiTableFooter>
                                    <TableRow>
                                        <TableCell className="font-bold text-right p-2">Total Deductions</TableCell>
                                        <TableCell className="text-right font-mono p-2 font-bold">₹{calculatedTotals.deductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                                        <TableCell className="p-1"></TableCell>
                                    </TableRow>
                                </UiTableFooter>
                            </Table>
                            </div>
                        ) : (
                            <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions to show.</div>
                        )}
                        </div>

                    <Separator/>
                    
                    <div className="flex justify-end pt-2">
                        <div className="w-full max-w-sm space-y-2">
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
                        </div>
                    </div>
                </CardContent>
            </Card>
            <div className="grid grid-cols-1 gap-4">
                <Button type="submit" className="w-full" disabled={isGenerating}>
                {isGenerating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <FileImage className="mr-2 h-4 w-4" />
                )}
                {isGenerating ? 'Generating...' : 'Generate & Save JPG'}
                </Button>
            </div>
            </form>
        </CardContent>
      </Card>

      {slipDataForCapture && (
        <div className="absolute left-[-9999px] top-[-9999px] w-[210mm] h-[297mm]">
            <div ref={slipRef} className="h-full w-full">
                 <PaymentSlipTemplate data={slipDataForCapture} templateId={paymentSlipTemplate} />
            </div>
        </div>
      )}

       <AlertDialog open={overwriteAlertOpen} onOpenChange={setOverwriteAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Duplicate Payment Slip</AlertDialogTitle>
                <AlertDialogDescription>
                    A payment slip for {pendingSlipData?.employee.name} for the period {pendingSlipData ? formatDate(pendingSlipData.payPeriod) : ''} already exists. Do you want to overwrite it or save this as a new one?
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <div className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
                        <AlertDialogCancel onClick={() => setPendingSlipData(null)}>Cancel</AlertDialogCancel>
                        <Button variant="outline" onClick={handleSaveAsNew}>Save as New</Button>
                        <AlertDialogAction onClick={handleOverwrite}>Overwrite</AlertDialogAction>
                    </div>
                </AlertDialogFooter>
            </AlertDialogContent>
       </AlertDialog>
    </>
  );
}
export default React.memo(PaymentSlipPageComponent);
