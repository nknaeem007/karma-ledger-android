
"use client";

import * as React from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import html2canvas from 'html2canvas';
import { useTheme } from 'next-themes';
import Select from 'react-select';
import makeAnimated from 'react-select/animated';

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
import { EmployeeContext } from '@/context/EmployeeContext';
import type { Employee } from '@/lib/types';
import { PlusCircle, Trash2, IndianRupee, FileImage, Loader2, GalleryVertical } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as UiTableFooter } from '@/components/ui/table';
import { PaymentSlipTemplate, type PaymentSlipData, type CompanyDetails } from '@/components/PaymentSlipTemplate';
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
import { format, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { Select as ShadSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const deductionSchema = z.object({
    name: z.string().min(1, 'Deduction name is required.'),
    amount: z.coerce.number().min(0, 'Amount must be positive.'),
    categoryId: z.string().optional(),
    counterValue: z.number().optional(),
    totalInstallments: z.number().optional(),
});

const paymentSlipSchema = z.object({
  employeeId: z.string({ required_error: 'Employee is required.'}).min(1, 'Employee is required.'),
  payPeriod: z.string().min(1, 'Pay period is required.'),
  hoursWorked: z.coerce.number().min(0, 'Hours must be positive.'),
  hourlyRate: z.coerce.number().min(0, 'Rate must be positive.'),
  deductions: z.array(deductionSchema),
});

type PaymentSlipFormValues = z.infer<typeof paymentSlipSchema>;

type CalculatedTotals = {
    earnings: number;
    deductions: number;
    net: number;
};

const animatedComponents = makeAnimated();

const EmployeeSelector: React.FC<{
  employees: Employee[];
  value: string;
  onChange: (value: string) => void;
}> = ({ employees, value, onChange }) => {
    const { theme } = useTheme();
    const options = employees.map(e => ({ value: e.id, label: e.name }));
    const selectedOption = options.find(o => o.value === value) || null;

    const selectStyles = {
        control: (base: any, state: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--background))',
            borderColor: state.isFocused ? 'hsl(var(--ring))' : 'hsl(var(--input))',
            boxShadow: state.isFocused ? '0 0 0 1px hsl(var(--ring))' : 'none',
            '&:hover': {
                borderColor: 'hsl(var(--ring))'
            }
        }),
        menu: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--background))',
            zIndex: 50,
        }),
        option: (base: any, state: any) => ({
            ...base,
            backgroundColor: state.isSelected ? 'hsl(var(--primary))' : state.isFocused ? 'hsl(var(--accent))' : 'hsl(var(--background))',
            color: state.isSelected ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))',
             '&:hover': {
                backgroundColor: 'hsl(var(--accent))'
            }
        }),
        singleValue: (base: any) => ({ ...base, color: 'hsl(var(--foreground))' }),
        input: (base: any) => ({ ...base, color: 'hsl(var(--foreground))' }),
    };

    return (
        <Select
            options={options}
            value={selectedOption}
            onChange={(option) => onChange(option ? option.value : '')}
            components={animatedComponents}
            styles={selectStyles}
            placeholder="Select employee"
            isClearable
        />
    )
};


const PaymentSlipPageComponent = () => {
  const { employees, debitCategories, transactions } = React.useContext(EmployeeContext);
  const { toast } = useToast();
  const [calculatedTotals, setCalculatedTotals] = React.useState<CalculatedTotals>({
    earnings: 0,
    deductions: 0,
    net: 0,
  });
  const [slipDataForCapture, setSlipDataForCapture] = React.useState<PaymentSlipData | null>(null);
  const [template, setTemplate] = React.useState('template1');
  const [companyDetails, setCompanyDetails] = React.useState<CompanyDetails | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const [overwriteAlertOpen, setOverwriteAlertOpen] = React.useState(false);
  const [pendingSlipData, setPendingSlipData] = React.useState<PaymentSlipData | null>(null);
  const [existingSlipId, setExistingSlipId] = React.useState<string | null>(null);

  const slipRef = React.useRef<HTMLDivElement>(null);

  const form = useForm<PaymentSlipFormValues>({
    resolver: zodResolver(paymentSlipSchema),
    defaultValues: {
      employeeId: '',
      payPeriod: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
      hoursWorked: 0,
      hourlyRate: 0,
      deductions: [],
    },
  });

  const { register, control, handleSubmit, watch, formState: { errors }, reset, getValues, setValue } = form;
  

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'deductions',
  });
  
  const watchedEmployeeId = watch('employeeId');
  const watchedPayPeriod = watch('payPeriod');
  const watchedHourlyRate = watch('hourlyRate');

  React.useEffect(() => {
    const subscription = watch((values, { name, type }) => {
      const currentVals = getValues();
      const hours = parseFloat(String(currentVals.hoursWorked || 0));
      const rate = parseFloat(String(currentVals.hourlyRate || 0));
      const earnings = hours * rate;
      
      const deductionsTotal = (currentVals.deductions || []).reduce((sum, d) => sum + parseFloat(String(d.amount || 0)), 0);
      const net = earnings - deductionsTotal;

      setCalculatedTotals({ earnings, deductions: deductionsTotal, net });
    });

    return () => subscription.unsubscribe();
  }, [watch, getValues]);

   React.useEffect(() => {
    if (!watchedEmployeeId || !watchedPayPeriod) {
        if(fields.length > 0) replace([]);
        return;
    };

    const [year, month] = watchedPayPeriod.split('-').map(Number);
    const periodStart = startOfMonth(new Date(year, month - 1));
    const periodEnd = endOfMonth(new Date(year, month - 1));

    const employeeDebits = transactions.filter(t => {
        const transactionDate = typeof t.date === 'string' ? parseISO(t.date) : t.date;
        return t.employeeId === watchedEmployeeId && 
        t.type === 'Debit' &&
        t.amount > 0 &&
        transactionDate >= periodStart &&
        transactionDate <= periodEnd;
    });

    const newDeductions: z.infer<typeof deductionSchema>[] = [];

    const advances = employeeDebits.filter(t => t.categoryName?.toLowerCase().includes('advance'));
    const otherDebits = employeeDebits.filter(t => !t.categoryName?.toLowerCase().includes('advance'));

    if (advances.length > 0) {
        const advanceTotal = advances.reduce((sum, t) => sum + t.amount, 0);
        newDeductions.push({
            name: 'Advance',
            amount: advanceTotal,
            categoryId: debitCategories.find(c => c.name.toLowerCase().includes('advance'))?.id
        });
    }

    otherDebits.forEach(debit => {
        newDeductions.push({
            name: debit.categoryName || 'Deduction',
            amount: debit.amount,
            categoryId: debit.categoryId,
            counterValue: debit.counterValue,
            totalInstallments: debit.totalInstallments,
        });
    });

    replace(newDeductions);

   }, [watchedEmployeeId, watchedPayPeriod, transactions, debitCategories, replace, fields.length]);
  
  const loadSettings = React.useCallback(() => {
    const savedTemplate = localStorage.getItem('paymentSlipTemplate') || 'template1';
    setTemplate(savedTemplate);

    const savedCompanyDetails = localStorage.getItem('companyDetails');
    if(savedCompanyDetails) {
        setCompanyDetails(JSON.parse(savedCompanyDetails));
    }
  }, []);

  React.useEffect(() => {
    loadSettings();
    window.addEventListener('storage', loadSettings);
    return () => {
        window.removeEventListener('storage', loadSettings);
    }
  }, [loadSettings]);

    const handleRateChange = React.useCallback((source: 'hourly' | '8-hour' | '12-hour', value: number) => {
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
    }, [setValue]);

  const onSubmit = React.useCallback((data: PaymentSlipFormValues) => {
    const employee = employees.find(e => e.id === data.employeeId);
    if (!employee) {
        toast({ variant: 'destructive', title: 'Error', description: 'Selected employee not found.' });
        return;
    }

    const earnings = data.hoursWorked * data.hourlyRate;
    const filteredDeductions = data.deductions.filter(d => d.amount > 0);
    const deductionsTotal = filteredDeductions.reduce((sum, d) => sum + d.amount, 0);
    const net = earnings - deductionsTotal;

    const finalData: PaymentSlipData = {
        company: companyDetails,
        employee: employee,
        payPeriod: data.payPeriod,
        earnings: {
            description: 'Hours Worked',
            hours: data.hoursWorked,
            rate: data.hourlyRate,
            total: earnings,
        },
        deductions: filteredDeductions.map(d => ({
            name: d.name,
            amount: d.amount,
            counterValue: d.counterValue,
            totalInstallments: d.totalInstallments,
        })),
        totals: {
          earnings,
          deductions: deductionsTotal,
          net,
        },
        generationDate: new Date().toISOString(),
    };
    
    const existingSlips: StoredSlip[] = JSON.parse(localStorage.getItem('paymentSlips') || '[]');
    const duplicate = existingSlips.find(slip => 
        slip.data.employee.id === finalData.employee.id && 
        slip.data.payPeriod === finalData.payPeriod
    );

    if (duplicate) {
        setPendingSlipData(finalData);
        setExistingSlipId(duplicate.id);
        setOverwriteAlertOpen(true);
    } else {
        setSlipDataForCapture(finalData);
    }
  }, [employees, companyDetails, toast]);
  
  const handleOverwrite = React.useCallback(() => {
    if (pendingSlipData) {
        setSlipDataForCapture(pendingSlipData);
    }
    setOverwriteAlertOpen(false);
    setPendingSlipData(null);
  }, [pendingSlipData]);

  const handleSaveAsNew = React.useCallback(() => {
    if (pendingSlipData) {
        setExistingSlipId(null);
        setSlipDataForCapture(pendingSlipData);
    }
    setOverwriteAlertOpen(false);
    setPendingSlipData(null);
  }, [pendingSlipData]);

  const saveSlipToGallery = React.useCallback((imageData: string, data: PaymentSlipData) => {
      let existingSlips: StoredSlip[] = JSON.parse(localStorage.getItem('paymentSlips') || '[]');
      
      const newSlip: StoredSlip = {
          id: existingSlipId || `slip_${new Date().getTime()}`,
          imageData,
          data,
          timestamp: new Date().toISOString(),
          status: 'Pending',
      };
      
      if (existingSlipId) {
          const index = existingSlips.findIndex(slip => slip.id === existingSlipId);
          if (index !== -1) {
              existingSlips[index] = { ...newSlip, status: existingSlips[index].status };
          } else {
             existingSlips.push(newSlip);
          }
      } else {
          existingSlips.push(newSlip);
      }
      
      localStorage.setItem('paymentSlips', JSON.stringify(existingSlips));
      
      toast({
          title: "Saved to Gallery",
          description: `The payment slip for ${data.employee.name} has been saved.`,
      });
  }, [existingSlipId, toast]);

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
      <div className="flex flex-col gap-4 print:hidden">
        <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold font-headline">Generate Payment Slip</h1>
              <p className="text-sm text-muted-foreground">Create and calculate employee payment slips.</p>
            </div>
             <Link href="/gallery" passHref>
                <Button variant="outline" size="sm">
                    <GalleryVertical className="mr-2 h-4 w-4" />
                    Gallery
                </Button>
            </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="w-full">
            <CardHeader className="p-4">
              <CardTitle className="text-lg">New Payment Slip</CardTitle>
              <CardDescription className="text-sm">Fill in the details to create a payment slip.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="employeeId">Employee</Label>
                    <Controller
                        control={control}
                        name="employeeId"
                        render={({ field }) => (
                           <EmployeeSelector
                                employees={employees}
                                value={field.value}
                                onChange={field.onChange}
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
              </div>


              <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium text-sm">Deductions</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => append({ name: '', amount: 0, categoryId: '' })}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add 
                    </Button>
                  </div>
                  {fields.length > 0 ? (
                    <div className="border rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="p-2">Description</TableHead>
                            <TableHead className="text-right p-2">Amount</TableHead>
                            <TableHead className="p-1"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {fields.map((field, index) => (
                            <TableRow key={field.id}>
                              <TableCell className="p-2">
                                <Controller
                                  control={control}
                                  name={`deductions.${index}.categoryId`}
                                  render={({ field: controllerField }) => (
                                    <ShadSelect
                                      onValueChange={(value) => {
                                        controllerField.onChange(value);
                                        const selectedCategory = debitCategories.find(c => c.id === value);
                                        if (selectedCategory) {
                                            setValue(`deductions.${index}.name`, selectedCategory.name);
                                        } else if (value === 'Other') {
                                            setValue(`deductions.${index}.name`, '');
                                        }
                                      }}
                                      defaultValue={controllerField.value}
                                    >
                                      <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Select..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {debitCategories.map((cat) => (
                                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                        <SelectItem value="Other">Other (Custom)</SelectItem>
                                      </SelectContent>
                                    </ShadSelect>
                                  )}
                                />
                                {watch(`deductions.${index}.categoryId`) === 'Other' && (
                                  <Controller
                                    control={control}
                                    name={`deductions.${index}.name`}
                                    render={({ field }) => (
                                      <Input
                                        {...field}
                                        placeholder="Deduction Name"
                                        className="mt-2 h-9"
                                      />
                                    )}
                                  />
                                )}
                              </TableCell>
                              <TableCell className="p-2">
                                <div className="relative flex items-center justify-end">
                                  <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                  <Controller
                                    control={control}
                                    name={`deductions.${index}.amount`}
                                    render={({ field }) => (
                                      <Input
                                        type="number"
                                        step="0.01"
                                        {...field}
                                        placeholder="Amount"
                                        className="pl-8 text-right min-w-[100px] font-mono h-9"
                                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                      />
                                    )}
                                  />
                                </div>
                              </TableCell>
                              <TableCell className="p-1">
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(index)}>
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
                      <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions added.</div>
                  )}
                </div>

              <Separator/>
              
              <div className="flex justify-end pt-2">
                  <div className="w-full max-w-sm space-y-2">
                      <div className="flex justify-between items-center text-sm">
                          <span className="font-medium">Total Earnings:</span>
                          <span className="font-mono">₹{calculatedTotals.earnings.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                          <span className="font-medium">Total Deductions:</span>
                          <span className="font-mono text-red-500">- ₹{calculatedTotals.deductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <Separator/>
                      <div className="flex justify-between items-center bg-primary/10 p-3 rounded-lg">
                          <h3 className="text-lg font-bold text-primary">Net Pay</h3>
                          <p className="text-xl font-bold text-primary font-mono">₹{calculatedTotals.net.toLocaleString('en-in', { minimumfractiondigits: 2, maximumfractiondigits: 2 })}</p>
                      </div>
                  </div>
              </div>
            </CardContent>
            <CardFooter className="p-4">
              <Button type="submit" className="w-full" disabled={isGenerating}>
                {isGenerating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FileImage className="mr-2 h-4 w-4" />
                )}
                {isGenerating ? 'Generating...' : 'Generate & Save JPG'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>

      {slipDataForCapture && (
        <div className="absolute left-[-9999px] top-[-9999px] w-[210mm] h-[297mm]">
            <div ref={slipRef} className="h-full w-full">
                 <PaymentSlipTemplate data={slipDataForCapture} templateId={template} />
            </div>
        </div>
      )}

       <AlertDialog open={overwriteAlertOpen} onOpenChange={setOverwriteAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Duplicate Payment Slip</AlertDialogTitle>
                <AlertDialogDescription>
                    A payment slip for {pendingSlipData?.employee.name} for the period {pendingSlipData?.payPeriod} already exists. Do you want to overwrite it or save this as a new one?
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setPendingSlipData(null)}>Cancel</AlertDialogCancel>
                <Button variant="outline" onClick={handleSaveAsNew}>Save as New</Button>
                <AlertDialogAction onClick={handleOverwrite}>Overwrite</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
       </AlertDialog>

    </>
  );
}
export default React.memo(PaymentSlipPageComponent);
