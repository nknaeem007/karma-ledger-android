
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
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { EmployeeContext, Employee } from '@/context/EmployeeContext';
import { PlusCircle, Trash2, IndianRupee, FileImage, Loader2, GalleryVertical, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import type { StoredSlip } from '@/app/gallery/page';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';


const paymentSlipSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required.'),
  payPeriod: z.string().min(1, 'Pay period is required.'),
  hoursWorked: z.coerce.number().min(0, 'Hours must be positive.'),
  hourlyRate: z.coerce.number().min(0, 'Rate must be positive.'),
  deductions: z.array(z.object({
    name: z.string().min(1, 'Deduction name is required.'),
    amount: z.coerce.number().min(0, 'Amount must be positive.'),
  })),
});

type PaymentSlipFormValues = z.infer<typeof paymentSlipSchema>;

type CalculatedTotals = {
    earnings: number;
    deductions: number;
    net: number;
};


export default function PaymentSlipPage() {
  const { employees } = React.useContext(EmployeeContext);
  const { toast } = useToast();
  const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
  const [calculatedTotals, setCalculatedTotals] = React.useState<CalculatedTotals>({
    earnings: 0,
    deductions: 0,
    net: 0,
  });
  const [slipDataForCapture, setSlipDataForCapture] = React.useState<PaymentSlipData | null>(null);
  const [template, setTemplate] = React.useState('template1');
  const [companyDetails, setCompanyDetails] = React.useState<CompanyDetails | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = React.useState(false);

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
  

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'deductions',
  });
  
  React.useEffect(() => {
    const subscription = watch((values, { name, type }) => {
      // Employee selection logic
      if (name === 'employeeId' && type === 'change') {
        const employee = employees.find(e => e.id === values.employeeId);
        setSelectedEmployee(employee || null);
        
        if (employee) {
            // Reset form fields but keep employeeId and payPeriod
            reset({
                employeeId: values.employeeId,
                payPeriod: values.payPeriod,
                hoursWorked: 0,
                hourlyRate: 0,
                deductions: [] // Start with empty deductions
            });
            
            // Add advance deduction if employee has a debit balance
            if(employee.balance < 0) {
                append({ name: 'Advance', amount: Math.abs(employee.balance) });
            }
        }
      }

      // Real-time calculation logic for display
      const currentVals = getValues();
      const hours = parseFloat(String(currentVals.hoursWorked || 0));
      const rate = parseFloat(String(currentVals.hourlyRate || 0));
      const earnings = hours * rate;
      
      const deductionsTotal = (currentVals.deductions || []).reduce((sum, d) => sum + parseFloat(String(d.amount || 0)), 0);
      const net = earnings - deductionsTotal;

      setCalculatedTotals({ earnings, deductions: deductionsTotal, net });
    });

    return () => subscription.unsubscribe();
  }, [watch, employees, reset, append, getValues]);
  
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

  const onSubmit = (data: PaymentSlipFormValues) => {
    if (!selectedEmployee) return;

    // Recalculate totals directly from form data to ensure accuracy
    const earnings = data.hoursWorked * data.hourlyRate;
    const deductionsTotal = data.deductions.reduce((sum, d) => sum + d.amount, 0);
    const net = earnings - deductionsTotal;

    const finalData: PaymentSlipData = {
        company: companyDetails,
        employee: selectedEmployee,
        payPeriod: data.payPeriod,
        earnings: {
            description: 'Hours Worked',
            hours: data.hoursWorked,
            rate: data.hourlyRate,
            total: earnings,
        },
        deductions: data.deductions,
        totals: {
          earnings,
          deductions: deductionsTotal,
          net,
        },
        generationDate: new Date().toISOString(),
    };
    
    // Check for existing slip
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
        setExistingSlipId(null); // Ensure it's treated as a new slip
        setSlipDataForCapture(pendingSlipData);
    }
    setOverwriteAlertOpen(false);
    setPendingSlipData(null);
  };

  const saveSlipToGallery = (imageData: string, data: PaymentSlipData) => {
      let existingSlips: StoredSlip[] = JSON.parse(localStorage.getItem('paymentSlips') || '[]');
      
      const newSlip = {
          id: existingSlipId || `slip_${new Date().getTime()}`,
          imageData,
          data,
          timestamp: new Date().toISOString(),
      };
      
      if (existingSlipId) { // Overwrite existing
          const index = existingSlips.findIndex(slip => slip.id === existingSlipId);
          if (index !== -1) {
              existingSlips[index] = newSlip;
          } else {
             existingSlips.push(newSlip); // If not found, add as new
          }
      } else { // Save as new
          existingSlips.push(newSlip);
      }
      
      localStorage.setItem('paymentSlips', JSON.stringify(existingSlips));
      
      toast({
          title: "Saved to Gallery",
          description: `The payment slip for ${data.employee.name} has been saved.`,
      });
  }

  React.useEffect(() => {
    const generateImage = async () => {
        if (slipDataForCapture && slipRef.current) {
            setIsGenerating(true);
            try {
                const canvas = await html2canvas(slipRef.current, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: null, // Transparent background for the canvas
                });
                const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                
                // Offer download
                const link = document.createElement('a');
                const generationDate = slipDataForCapture.generationDate ? new Date(slipDataForCapture.generationDate) : new Date();
                const formattedDate = format(generationDate, 'dd,MMM,yy');
                const employeeName = slipDataForCapture.employee.name.replace(/ /g, '-');
                link.download = `payment-slip-${employeeName}-${formattedDate}.jpg`;
                link.href = imageDataUrl;
                link.click();
                
                // Save to gallery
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
        // Use a timeout to ensure the DOM is updated before capturing
        const timer = setTimeout(generateImage, 100);
        return () => clearTimeout(timer);
    }
  }, [slipDataForCapture, toast, existingSlipId]);

  return (
    <>
      <div className="flex flex-col gap-6 print:hidden">
        <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold font-headline">Generate Payment Slip</h1>
              <p className="text-muted-foreground">Create and calculate employee payment slips.</p>
            </div>
             <Link href="/gallery" passHref>
                <Button variant="outline">
                    <GalleryVertical className="mr-2 h-4 w-4" />
                    View Gallery
                </Button>
            </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>New Payment Slip</CardTitle>
              <CardDescription>Fill in the details to create a payment slip.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="employeeId">Employee</Label>
                    <EmployeeSelector
                      employees={employees}
                      selectedEmployee={selectedEmployee}
                      onSelect={(employee) => setValue('employeeId', employee.id, { shouldValidate: true, shouldDirty: true, shouldTouch: true })}
                      open={isEmployeeDialogOpen}
                      onOpenChange={setIsEmployeeDialogOpen}
                    />
                  {errors.employeeId && !selectedEmployee && <p className="text-sm font-medium text-destructive">{errors.employeeId.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="payPeriod">Pay Period</Label>
                  <Input id="payPeriod" type="month" {...register('payPeriod')} />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Earnings</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="hoursWorked">Hours Worked</Label>
                      <Input id="hoursWorked" type="number" step="0.01" {...register('hoursWorked')} placeholder="e.g. 40" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="hourlyRate">Hourly Rate</Label>
                      <div className="relative flex items-center">
                          <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                          <Input id="hourlyRate" type="number" step="0.01" {...register('hourlyRate')} placeholder="e.g. 150.50" className="pl-8"/>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">Deductions</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => append({ name: '', amount: 0 })}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Deduction
                    </Button>
                  </div>
                  {fields.length > 0 && (
                    <div className="border rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {fields.map((field, index) => (
                            <TableRow key={field.id}>
                              <TableCell>
                                <Input
                                  {...register(`deductions.${index}.name`)}
                                  placeholder="Deduction Name"
                                />
                              </TableCell>
                              <TableCell>
                                <div className="relative flex items-center justify-end">
                                      <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                      <Input
                                          type="number"
                                          step="0.01"
                                          {...register(`deductions.${index}.amount`)}
                                          placeholder="Amount"
                                          className="pl-8 text-right min-w-[100px] font-mono"
                                      />
                                  </div>
                              </TableCell>
                              <TableCell>
                                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  {fields.length === 0 && (
                      <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg">No deductions added.</div>
                  )}
                </div>
              </div>

              <Separator/>
              
              <div className="flex flex-col items-center gap-4">
                  <div className="w-full max-w-sm space-y-2 self-end pt-4">
                      <div className="flex justify-between items-center text-lg">
                          <span className="font-medium">Total Earnings:</span>
                          <span className="font-mono">₹{calculatedTotals.earnings.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between items-center text-lg">
                          <span className="font-medium">Total Deductions:</span>
                          <span className="font-mono text-red-500">- ₹{calculatedTotals.deductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <Separator/>
                      <div className="flex justify-between items-center bg-primary/10 p-4 rounded-lg">
                          <h3 className="text-xl font-bold text-primary">Net Pay</h3>
                          <p className="text-2xl font-bold text-primary font-mono">₹{calculatedTotals.net.toLocaleString('en-in', { minimumfractiondigits: 2, maximumfractiondigits: 2 })}</p>
                      </div>
                  </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" size="lg" disabled={isGenerating}>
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

      {/* This element is rendered off-screen for html2canvas to capture */}
      {slipDataForCapture && (
        <div className="absolute left-[-9999px] top-[-9999px] w-[210mm] h-[297mm]">
            <div ref={slipRef} className="h-full w-full">
                 <PaymentSlipTemplate data={slipDataForCapture} templateId={template} />
            </div>
        </div>
      )}

      {/* Overwrite Confirmation Dialog */}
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


// Employee Selector Component
interface EmployeeSelectorProps {
  employees: Employee[];
  selectedEmployee: Employee | null;
  onSelect: (employee: Employee) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function EmployeeSelector({ employees, selectedEmployee, onSelect, open, onOpenChange }: EmployeeSelectorProps) {
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredEmployees = React.useMemo(() => 
    employees.filter(employee =>
      employee.name.toLowerCase().includes(searchTerm.toLowerCase())
    ), [employees, searchTerm]);

  const handleSelect = (employee: Employee) => {
    onSelect(employee);
    onOpenChange(false);
  }
  
  React.useEffect(() => {
    if (!open) {
      setSearchTerm('');
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-left font-normal">
          {selectedEmployee ? (
            <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                    <AvatarImage src={selectedEmployee.avatar} alt={selectedEmployee.name}/>
                    <AvatarFallback>{selectedEmployee.initials}</AvatarFallback>
                </Avatar>
                <span>{selectedEmployee.name}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">Select an employee...</span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Select Employee</DialogTitle>
        </DialogHeader>
        <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Search by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
            />
        </div>
        <ScrollArea className="h-72">
            <div className="p-1">
            {filteredEmployees.length > 0 ? (
                filteredEmployees.map(employee => (
                <button
                    key={employee.id}
                    onClick={() => handleSelect(employee)}
                    className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors",
                        selectedEmployee?.id === employee.id 
                            ? "bg-primary text-primary-foreground" 
                            : "hover:bg-muted"
                    )}
                >
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={employee.avatar} alt={employee.name} />
                        <AvatarFallback>{employee.initials}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-medium">{employee.name}</p>
                        <p className={cn("text-xs", selectedEmployee?.id === employee.id ? "text-primary-foreground/80" : "text-muted-foreground")}>
                           {employee.company} - {employee.group}
                        </p>
                    </div>
                </button>
                ))
            ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">No employees found.</p>
            )}
            </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

    