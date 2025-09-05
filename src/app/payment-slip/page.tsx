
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
import { PlusCircle, Trash2, IndianRupee, Printer } from 'lucide-react';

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

export default function PaymentSlipPage() {
  const { employees } = React.useContext(EmployeeContext);
  const [selectedEmployee, setSelectedEmployee] = React.useState<any>(null);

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

  const { register, control, handleSubmit, watch, setValue } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'deductions',
  });

  const watchEmployeeId = watch('employeeId');
  const watchHoursWorked = watch('hoursWorked');
  const watchHourlyRate = watch('hourlyRate');
  const watchDeductions = watch('deductions');

  React.useEffect(() => {
    const employee = employees.find(e => e.id === watchEmployeeId);
    setSelectedEmployee(employee || null);
    if (employee) {
      const advanceDeduction = {
        name: 'Advance',
        amount: employee.balance < 0 ? Math.abs(employee.balance) : 0
      };
      // Check if 'Advance' already exists
      const advanceIndex = fields.findIndex(field => field.name === 'Advance');
      if (advanceIndex !== -1) {
        setValue(`deductions.${advanceIndex}.amount`, advanceDeduction.amount, { shouldValidate: true });
      } else {
        append(advanceDeduction);
      }
    }
  }, [watchEmployeeId, employees, setValue, append, fields]);
  
  const totalEarnings = React.useMemo(() => {
    return watchHoursWorked * watchHourlyRate;
  }, [watchHoursWorked, watchHourlyRate]);

  const totalDeductions = React.useMemo(() => {
    return watchDeductions.reduce((sum, deduction) => sum + (deduction.amount || 0), 0);
  }, [watchDeductions]);

  const netPay = React.useMemo(() => {
    return totalEarnings - totalDeductions;
  }, [totalEarnings, totalDeductions]);

  const onSubmit = (data: PaymentSlipFormValues) => {
    console.log(data);
    // Here you would typically handle the form submission,
    // e.g., save the slip, generate a PDF, etc.
    alert('Payment slip generated! Check the console for data.');
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Generate Payment Slip</h1>
        <p className="text-muted-foreground">Create and calculate employee payment slips.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Employee & Period</CardTitle>
            <CardDescription>Select the employee and pay period.</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="employeeId">Employee</Label>
              <Controller
                name="employeeId"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <SelectTrigger>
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
               {form.formState.errors.employeeId && <p className="text-sm font-medium text-destructive">{form.formState.errors.employeeId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="payPeriod">Pay Period</Label>
              <Input id="payPeriod" type="month" {...register('payPeriod')} />
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Earnings</CardTitle>
            <CardDescription>Enter the details for hours and rate.</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hoursWorked">Hours Worked</Label>
              <Input id="hoursWorked" type="number" {...register('hoursWorked')} placeholder="e.g. 40" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hourlyRate">Hourly Rate (₹)</Label>
              <div className="relative">
                <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input id="hourlyRate" type="number" {...register('hourlyRate')} placeholder="e.g. 150" className="pl-8"/>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Deductions</CardTitle>
            <CardDescription>Add any deductions from the pay.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-center gap-2">
                <Input
                  {...register(`deductions.${index}.name`)}
                  placeholder="Deduction Name"
                  className="w-1/2"
                  readOnly={field.name === 'Advance'}
                />
                <div className="relative w-1/2">
                   <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                   <Input
                    type="number"
                    {...register(`deductions.${index}.amount`)}
                    placeholder="Amount"
                    className="pl-8"
                  />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={field.name === 'Advance'}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => append({ name: '', amount: 0 })}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Deduction
            </Button>
          </CardContent>
        </Card>
        
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
             <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Employee:</span>
                <span className="font-medium">{selectedEmployee?.name || 'N/A'}</span>
             </div>
             <Separator />
             <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Earnings:</span>
                <span className="font-medium text-green-500">₹{totalEarnings.toLocaleString('en-IN')}</span>
             </div>
             <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Deductions:</span>
                <span className="font-medium text-red-500">₹{totalDeductions.toLocaleString('en-IN')}</span>
             </div>
             <Separator/>
             <div className="flex justify-between items-center font-bold text-lg">
                <span>Net Pay:</span>
                <span className="text-primary">₹{netPay.toLocaleString('en-IN')}</span>
             </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full">
              <Printer className="mr-2 h-4 w-4" />
              Generate & Print Slip
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
