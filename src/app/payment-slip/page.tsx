
"use client";

import * as React from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlusCircle, Trash2, IndianRupee, Printer, Calculator } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
  const [selectedEmployee, setSelectedEmployee] = React.useState<any>(null);
  const [calculatedTotals, setCalculatedTotals] = React.useState<CalculatedTotals>({
    earnings: 0,
    deductions: 0,
    net: 0,
  });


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

  const { register, control, handleSubmit, watch, setValue, getValues, formState: { errors } } = form;
  
  const watchedForm = watch();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'deductions',
  });

  const employeeId = watch('employeeId');

  React.useEffect(() => {
    const employee = employees.find(e => e.id === employeeId);
    setSelectedEmployee(employee || null);
    if (employee) {
      const advanceDeduction = {
        name: 'Advance',
        amount: employee.balance < 0 ? Math.abs(employee.balance) : 0
      };
      // Check if 'Advance' already exists
      const advanceIndex = fields.findIndex(field => field.name === 'Advance');
      if (advanceIndex !== -1) {
        if (fields[advanceIndex].amount !== advanceDeduction.amount) {
           setValue(`deductions.${advanceIndex}.amount`, advanceDeduction.amount, { shouldValidate: true });
        }
      } else {
        append(advanceDeduction);
      }
    } else {
        // If no employee is selected, remove advance deduction if it exists
        const advanceIndex = fields.findIndex(field => field.name === 'Advance');
        if (advanceIndex !== -1) {
            remove(advanceIndex);
        }
    }
  }, [employeeId, employees, setValue, append, remove, fields]);

  const handleCalculate = () => {
    const formValues = getValues();
    const earnings = formValues.hoursWorked * formValues.hourlyRate;
    const deductionsTotal = formValues.deductions.reduce((sum, deduction) => sum + (deduction.amount || 0), 0);
    const net = earnings - deductionsTotal;
    setCalculatedTotals({ earnings, deductions: deductionsTotal, net });
  };
  
  const onSubmit = (data: PaymentSlipFormValues) => {
    console.log(data);
    // Here you would typically handle the form submission,
    // e.g., save the slip, generate a PDF, etc.
    handleCalculate(); // ensure totals are up-to-date before printing
    alert('Payment slip generated! Check the console for data.');
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 @container">
      <div className="print:hidden">
        <h1 className="text-3xl font-bold font-headline">Generate Payment Slip</h1>
        <p className="text-muted-foreground">Create and calculate employee payment slips.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
         <Card className="w-full max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>New Payment Slip</CardTitle>
            <CardDescription>Fill in the details to create a payment slip.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Employee and Pay Period */}
            <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee</Label>
                <Controller
                  name="employeeId"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger className="print:hidden">
                        <SelectValue placeholder="Select an employee" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map(employee => (
                          <SelectItem key={employee.id} value={employee.id}>
                            {employee.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.employeeId && <p className="text-sm font-medium text-destructive">{errors.employeeId.message}</p>}
                {selectedEmployee && <p className="text-sm text-muted-foreground print:hidden">{selectedEmployee.company} - {selectedEmployee.group}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="payPeriod">Pay Period</Label>
                <Input id="payPeriod" type="month" {...register('payPeriod')} />
              </div>
            </div>

            <Separator />

            {/* Earnings and Deductions Table */}
            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-8">
               {/* Earnings */}
               <div className="space-y-2">
                    <h3 className="font-medium">Earnings</h3>
                     <div className="border rounded-lg overflow-hidden">
                        <Table>
                           <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                           </TableHeader>
                           <TableBody>
                                <TableRow>
                                    <TableCell>Hours Worked</TableCell>
                                    <TableCell><Input type="number" step="0.01" {...register('hoursWorked')} placeholder="e.g. 40" className="text-right min-w-[100px]" /></TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>Hourly Rate</TableCell>
                                    <TableCell>
                                        <div className="relative flex items-center justify-end">
                                            <IndianRupee className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input type="number" step="0.01" {...register('hourlyRate')} placeholder="e.g. 150" className="pl-8 text-right min-w-[100px]"/>
                                        </div>
                                    </TableCell>
                                </TableRow>
                                <TableRow className="bg-muted/50">
                                    <TableCell className="font-bold">Total Earnings</TableCell>
                                    <TableCell className="text-right font-bold">₹{calculatedTotals.earnings.toLocaleString('en-IN')}</TableCell>
                                </TableRow>
                           </TableBody>
                        </Table>
                    </div>
               </div>

                {/* Deductions */}
               <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium">Deductions</h3>
                       <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="print:hidden"
                          onClick={() => append({ name: '', amount: 0 })}
                          >
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Deduction
                      </Button>
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                        <Table>
                           <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="print:hidden"></TableHead>
                                </TableRow>
                           </TableHeader>
                           <TableBody>
                                {fields.length === 0 && (
                                   <TableRow>
                                     <TableCell colSpan={3} className="text-center text-muted-foreground py-4">
                                       No deductions added.
                                     </TableCell>
                                   </TableRow>
                                )}
                                {fields.map((field, index) => (
                                <TableRow key={field.id}>
                                    <TableCell>
                                        <Input
                                        {...register(`deductions.${index}.name`)}
                                        placeholder="Deduction Name"
                                        readOnly={field.name === 'Advance'}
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
                                                className="pl-8 text-right min-w-[100px]"
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="print:hidden">
                                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={field.name === 'Advance'}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                                ))}
                                <TableRow className="bg-muted/50">
                                    <TableCell colSpan={2} className="font-bold">Total Deductions</TableCell>
                                    <TableCell className="text-right font-bold print:hidden">₹{calculatedTotals.deductions.toLocaleString('en-IN')}</TableCell>
                                     <TableCell className="text-right font-bold hidden print:table-cell">₹{calculatedTotals.deductions.toLocaleString('en-IN')}</TableCell>
                                </TableRow>
                           </TableBody>
                        </Table>
                    </div>
               </div>
            </div>
            
            <Separator/>
            
            <div className="flex flex-col items-center gap-4">
                <Button type="button" size="lg" variant="secondary" onClick={handleCalculate} className="print:hidden">
                    <Calculator className="mr-2 h-4 w-4" />
                    Calculate Net Pay
                </Button>
            
                {/* Summary */}
                <div className="w-full space-y-2">
                    <div className="flex justify-between items-center bg-primary/10 p-4 rounded-lg">
                        <h3 className="text-xl font-bold text-primary">Net Pay</h3>
                        <p className="text-2xl font-bold text-primary">₹{calculatedTotals.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                </div>
            </div>
          </CardContent>
          <CardFooter className="print:hidden">
            <Button type="submit" className="w-full" size="lg">
              <Printer className="mr-2 h-4 w-4" />
              Generate & Print Slip
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
