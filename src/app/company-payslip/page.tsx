
"use client";

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, IndianRupee, ArrowLeft, Download, Save, Copy, Pencil } from 'lucide-react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DatePicker } from '@/components/client/DatePicker';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useSettingsContext } from '@/context/SettingsContext';
import { StoredCompanyPayslip } from '@/lib/types';
import { useCompanyPayslipContext } from '@/context/CompanyPayslipContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

const earningItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required.'),
  hours: z.coerce.number().min(0, 'Hours must be non-negative.'),
  rate: z.coerce.number().min(0, 'Rate must be non-negative.'),
  total: z.coerce.number(),
});

const deductionItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required.'),
  amount: z.coerce.number().min(0, 'Amount must be non-negative.'),
});

const payslipSchema = z.object({
  clientName: z.string().min(1, 'Client name is required.'),
  payslipNo: z.string().optional(),
  payslipDate: z.date(),
  wagesFrom: z.date(),
  wagesTo: z.date(),
  earnings: z.array(earningItemSchema),
  deductions: z.array(deductionItemSchema),
});

type EarningItem = z.infer<typeof earningItemSchema>;
type DeductionItem = z.infer<typeof deductionItemSchema>;
type PayslipFormValues = z.infer<typeof payslipSchema>;

const EarningItemDialog: React.FC<{
  item: Partial<EarningItem>;
  onSave: (data: EarningItem) => void;
  onClose: () => void;
}> = ({ item, onSave, onClose }) => {
  const [name, setName] = React.useState(item.name || '');
  const [hours, setHours] = React.useState(item.hours || 0);
  const [rate, setRate] = React.useState(item.rate || 0);
  const total = hours * rate;

  const handleSave = () => {
    if (name) {
      onSave({ id: item.id || `earning-${Date.now()}`, name, hours, rate, total });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item.id ? 'Edit Earning' : 'Add Earning'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="earning-name">Name / Description</Label>
            <Input id="earning-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rizwan Welder" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="earning-hours">Total Hours</Label>
              <Input id="earning-hours" type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="earning-rate">Per Hour Rate</Label>
              <Input id="earning-rate" type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} placeholder="0.00" />
            </div>
          </div>
          <Separator />
          <div className="flex justify-between items-center text-lg font-bold">
            <span>Total</span>
            <span>₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave}><Save className="mr-2 h-4 w-4" /> Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default function CompanyPayslipPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { getPayslip, savePayslip } = useCompanyPayslipContext();

    const [editingEarning, setEditingEarning] = React.useState<Partial<EarningItem> | null>(null);

    const editId = searchParams.get('id');
    const duplicateId = searchParams.get('duplicate');
    const payslipToEdit = React.useMemo(() => {
        const id = editId || duplicateId;
        return id ? getPayslip(id) : null;
    }, [editId, duplicateId, getPayslip]);

    const form = useForm<PayslipFormValues>({
        resolver: zodResolver(payslipSchema),
        defaultValues: {
            clientName: '',
            payslipNo: '',
            payslipDate: new Date(),
            wagesFrom: new Date(),
            wagesTo: new Date(),
            earnings: [],
            deductions: [],
        },
    });

    React.useEffect(() => {
        if (payslipToEdit) {
            form.reset({
                ...payslipToEdit,
                payslipNo: duplicateId ? '' : (payslipToEdit.payslipNo || ''),
                payslipDate: parseISO(payslipToEdit.payslipDate),
                wagesFrom: parseISO(payslipToEdit.wagesFrom),
                wagesTo: parseISO(payslipToEdit.wagesTo),
            });
        }
    }, [payslipToEdit, form, duplicateId]);

    const { fields: earnings, append: appendEarning, update: updateEarning, remove: removeEarning } = useFieldArray({
        control: form.control,
        name: 'earnings',
    });

    const { fields: deductions, append: appendDeduction, remove: removeDeduction } = useFieldArray({
        control: form.control,
        name: 'deductions',
    });
  
    const watchedEarnings = form.watch('earnings');
    const watchedDeductions = form.watch('deductions');

    const grossPay = React.useMemo(() => watchedEarnings.reduce((sum, item) => sum + (item.total || 0), 0), [watchedEarnings]);
    const totalDeductions = React.useMemo(() => watchedDeductions.reduce((sum, item) => sum + (item.amount || 0), 0), [watchedDeductions]);
    const netPay = grossPay - totalDeductions;

    const handleSaveEarning = (data: EarningItem) => {
        const index = earnings.findIndex(item => item.id === data.id);
        if (index > -1) {
            updateEarning(index, data);
        } else {
            appendEarning(data);
        }
        setEditingEarning(null);
    };

    const generatePdf = (data: StoredCompanyPayslip) => {
        const doc = new jsPDF();
    
        doc.setFontSize(18);
        doc.text('Company Payslip', 14, 22);
    
        doc.setFontSize(12);
        doc.text(data.clientName, 14, 32);

        (doc as any).autoTable({
            startY: 40,
            showHead: 'firstPage',
            body: [
                ['Payslip No', data.payslipNo || 'N/A'],
                ['Payslip Date', format(parseISO(data.payslipDate), 'dd-MM-yyyy')],
                ['Wages Period', `${format(parseISO(data.wagesFrom), 'd MMM')} - ${format(parseISO(data.wagesTo), 'd MMM yyyy')}`]
            ],
            theme: 'plain'
        });
    
        const tableStartY = (doc as any).lastAutoTable.finalY + 10;

        doc.setFontSize(14);
        doc.text('Earnings', 14, tableStartY);
        (doc as any).autoTable({
            startY: tableStartY + 2,
            head: [['Employee', 'Hours', 'Rate', 'Total']],
            body: data.earnings.map(e => [
                e.name, 
                e.hours.toString(), 
                `₹${e.rate.toLocaleString('en-IN')}`, 
                `₹${e.total.toLocaleString('en-IN')}`
            ]),
            foot: [['Gross Pay', '', '', `₹${grossPay.toLocaleString('en-IN')}`]],
            footStyles: { fontStyle: 'bold' },
            headStyles: { fillColor: [22, 163, 74] },
        });

        const deductionsTableStartY = (doc as any).lastAutoTable.finalY + 10;
    
        if (data.deductions.length > 0) {
            doc.setFontSize(14);
            doc.text('Deductions', 14, deductionsTableStartY);
            (doc as any).autoTable({
                startY: deductionsTableStartY + 2,
                head: [['Description', 'Amount']],
                body: data.deductions.map(d => [d.name, `₹${d.amount.toLocaleString('en-IN')}`]),
                foot: [['Total Deductions', `₹${totalDeductions.toLocaleString('en-IN')}`]],
                footStyles: { fontStyle: 'bold' },
                headStyles: { fillColor: [220, 38, 38] },
            });
        }

        const finalY = (doc as any).lastAutoTable.finalY + 15;
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', 14, finalY);
        doc.text(`₹${netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, doc.internal.pageSize.getWidth() - 14, finalY, { align: 'right' });


        doc.save(`Company-Payslip-${data.clientName}-${format(parseISO(data.payslipDate), 'yyyy-MM-dd')}.pdf`);
    };

    const onSubmit = (data: PayslipFormValues) => {
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'> = {
            ...data,
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay,
            totalDeductions,
            netPay,
        };
        
        const isDuplicating = !!(editId || duplicateId);
        const savedSlip = savePayslip(payslipData, isDuplicating ? undefined : editId);
        
        toast({
            title: `Payslip ${isDuplicating ? 'Duplicated' : (editId ? 'Updated' : 'Saved')}`,
            description: `The payslip for ${data.clientName} has been saved.`,
        });
        
        generatePdf(savedSlip);
        router.push('/company-payslips');
    };

    const handleSave = form.handleSubmit((data) => {
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'> = {
            ...data,
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay,
            totalDeductions,
            netPay,
        };

        const isUpdating = editId && !duplicateId;
        const savedSlip = savePayslip(payslipData, isUpdating ? editId : undefined);
        
        toast({
            title: `Payslip ${isUpdating ? 'Updated' : 'Saved'}`,
            description: `The payslip for ${data.clientName} has been saved.`,
        });
        
        generatePdf(savedSlip);
        router.push('/company-payslips');
    });

    const handleDuplicate = form.handleSubmit((data) => {
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'> = {
            ...data,
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay,
            totalDeductions,
            netPay,
        };

        const savedSlip = savePayslip(payslipData, undefined);
        
        toast({
            title: 'Payslip Duplicated',
            description: `A new payslip for ${data.clientName} has been created.`,
        });
        
        generatePdf(savedSlip);
        router.push('/company-payslips');
    });
  
  return (
    <>
      <Card className="w-full max-w-4xl mx-auto">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => router.push('/company-payslips')}><ArrowLeft className="mr-2" /> Back</Button>
              <h2 className="text-lg font-semibold">{editId ? (duplicateId ? 'Duplicate Payslip' : 'Edit Company Payslip') : 'New Company Payslip'}</h2>
              <div className="flex gap-2">
                  {(editId || duplicateId) && (
                      <Button type="button" variant="outline" size="sm" onClick={handleDuplicate}><Copy className="mr-2"/> Duplicate</Button>
                  )}
                  <Button type="button" size="sm" onClick={handleSave}><Save className="mr-2"/> Save & Download</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Main Details */}
            <div className="space-y-4">
                 <Controller
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                         <div className="space-y-1.5">
                             <Label>Client Company Name</Label>
                            <Input 
                                {...field}
                                placeholder="Client Company Name" 
                                className="text-lg h-auto p-2" 
                            />
                         </div>
                    )}
                />

              <Card className="p-4 bg-muted/50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Controller
                      control={form.control}
                      name="payslipNo"
                      render={({ field }) => (
                          <div className="flex items-center">
                              <Label className="w-28 text-muted-foreground">Payslip No</Label>
                              <Input {...field} value={field.value || ''} className="text-right border-0 bg-transparent shadow-none focus-visible:ring-0 p-0 h-auto" />
                          </div>
                      )}
                  />
                  <div className="flex items-center">
                      <Label className="w-28 text-muted-foreground">Payslip Date</Label>
                      <Controller
                          control={form.control}
                          name="payslipDate"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="text-right border-0 bg-transparent shadow-none focus-visible:ring-0 p-0 h-auto justify-end" />}
                      />
                  </div>
                  <div className="flex items-center">
                      <Label className="w-28 text-muted-foreground">Wages From</Label>
                       <Controller
                          control={form.control}
                          name="wagesFrom"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="text-right border-0 bg-transparent shadow-none focus-visible:ring-0 p-0 h-auto justify-end" />}
                      />
                  </div>
                  <div className="flex items-center">
                      <Label className="w-28 text-muted-foreground">Wages To</Label>
                      <Controller
                          control={form.control}
                          name="wagesTo"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="text-right border-0 bg-transparent shadow-none focus-visible:ring-0 p-0 h-auto justify-end" />}
                      />
                  </div>
                </div>
              </Card>
            </div>

            {/* Earnings */}
            <div>
              <h3 className="text-lg font-semibold mb-2 px-1">Earnings</h3>
              <div className="space-y-1">
                {earnings.map((item, index) => (
                    <div key={item.id} className="flex items-center p-2 rounded-md hover:bg-muted/50">
                        <Button type="button" variant="ghost" className="flex-1 justify-between" onClick={() => setEditingEarning(item)}>
                            <span>{item.name}</span>
                            <span>₹{item.total.toLocaleString('en-IN')}</span>
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeEarning(index)}><Trash2 className="h-4 w-4"/></Button>
                    </div>
                ))}
                <Button type="button" variant="ghost" className="w-full justify-start text-primary" onClick={() => setEditingEarning({})}>
                    <Plus className="mr-2 h-4 w-4"/> Add Item
                </Button>
                <Separator />
                <div className="flex justify-between items-center p-2 font-bold">
                    <span>Gross Pay</span>
                    <span>₹{grossPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

             {/* Deductions */}
            <div>
              <h3 className="text-lg font-semibold mb-2 px-1">Deductions</h3>
              <div className="space-y-1">
                {deductions.map((item, index) => (
                  <div key={item.id} className="flex items-center p-2 group">
                    <Input {...form.register(`deductions.${index}.name`)} placeholder="Deduction name" className="border-0 shadow-none focus-visible:ring-0"/>
                    <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                        <Input type="number" {...form.register(`deductions.${index}.amount`, { valueAsNumber: true })} placeholder="0.00" value={item.amount || ''} className="pl-8 text-right w-32 border-0 shadow-none focus-visible:ring-0" />
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive invisible group-hover:visible" onClick={() => removeDeduction(index)}><Trash2 className="h-4 w-4"/></Button>
                  </div>
                ))}
                <Button type="button" variant="ghost" className="w-full justify-start text-primary" onClick={() => appendDeduction({ id: `deduction-${Date.now()}`, name: '', amount: 0 })}>
                  <Plus className="mr-2 h-4 w-4" /> Add Item
                </Button>
                <Separator />
                <div className="flex justify-between items-center p-2 font-bold">
                  <span>Total Deductions</span>
                  <span className="text-red-600">-₹{totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

          </CardContent>
          <CardFooter className="p-4 bg-muted/80">
            <div className="flex justify-between items-center w-full text-xl font-bold">
                <span>Net Pay</span>
                <span>₹{netPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </CardFooter>
        </Card>
      {editingEarning && (
        <EarningItemDialog
          item={editingEarning}
          onSave={handleSaveEarning}
          onClose={() => setEditingEarning(null)}
        />
      )}
    </>
  );
}
