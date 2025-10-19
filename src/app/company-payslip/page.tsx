

"use client";

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, IndianRupee, ArrowLeft, Download, Save, Copy, Pencil, LayoutTemplate } from 'lucide-react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DatePicker } from '@/components/client/DatePicker';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format, parseISO } from 'date-fns';
import { cn, downloadFile } from '@/lib/utils';
import { useSettingsContext } from '@/context/SettingsContext';
import { StoredCompanyPayslip } from '@/lib/types';
import { useCompanyPayslipContext } from '@/context/CompanyPayslipContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';

const earningItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required.'),
  hours: z.coerce.number().min(0, 'Hours must be non-negative.'),
  rate: z.coerce.number().min(0, 'Rate must be non-negative.'),
  total: z.coerce.number(),
});

const payslipSchema = z.object({
  clientName: z.string().min(1, 'Client name is required.'),
  payslipNo: z.string().optional(),
  payslipDate: z.date(),
  wagesFrom: z.date(),
  wagesTo: z.date(),
  earnings: z.array(earningItemSchema),
  deductions: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required.'),
    amount: z.coerce.number().min(0, 'Amount must be non-negative.'),
  })),
  template: z.string().optional(),
});

type EarningItem = z.infer<typeof earningItemSchema>;
type PayslipFormValues = z.infer<typeof payslipSchema>;

const EarningItemDialog: React.FC<{
  item: Partial<EarningItem>;
  onSave: (data: EarningItem) => void;
  onClose: () => void;
}> = ({ item, onSave, onClose }) => {
  const [name, setName] = React.useState(item.name || '');
  const [hours, setHours] = React.useState<number | ''>(item.hours || '');
  const [rate, setRate] = React.useState<number | ''>(item.rate || '');
  const total = (Number(hours) || 0) * (Number(rate) || 0);

  const handleSave = () => {
    if (name) {
      onSave({ id: item.id || `earning-${Date.now()}`, name, hours: Number(hours) || 0, rate: Number(rate) || 0, total });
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
              <Input id="earning-hours" type="number" value={hours} onChange={(e) => setHours(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="earning-rate">Per Hour Rate</Label>
              <Input id="earning-rate" type="number" value={rate} onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0.00" />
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
    const { companyDetails } = useSettingsContext();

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
            template: 'modern',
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
    const selectedTemplate = form.watch('template');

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
        const template = data.template || 'modern';
        
        const templateGenerators: Record<string, (doc: jsPDF, data: StoredCompanyPayslip) => void> = {
            modern: generateModernPDF,
            corporate: generateCorporatePDF,
            elegant: generateElegantPDF,
            creative: generateCreativePDF,
            minimalist: generateMinimalistPDF,
            classic: generateClassicPDF,
        };

        const generator = templateGenerators[template] || generateModernPDF;
        generator(doc, data);
        
        const pdfBlob = doc.output('blob');
        const fileName = `Company-Payslip-${data.clientName}-${format(parseISO(data.payslipDate), 'yyyy-MM-dd')}.pdf`;
        downloadFile(pdfBlob, fileName);
    };

    const addCompanyHeader = (doc: jsPDF, data: StoredCompanyPayslip) => {
        if(companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', 14, 15, 20, 20);
        }
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text(companyDetails.name || "Your Company", 40, 22);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(companyDetails.address || "Your address", 40, 28);
    };
    
    const generateModernPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        addCompanyHeader(doc, data);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('PAYSLIP', doc.internal.pageSize.width - 14, 28, { align: 'right' });
        doc.setLineWidth(0.5);
        doc.line(14, 40, doc.internal.pageSize.width - 14, 40);

        // Details section
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text("Bill To:", 14, 50);
        doc.setFont('helvetica', 'normal');
        doc.text(data.clientName, 14, 56);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Payslip No:", doc.internal.pageSize.width - 60, 50);
        doc.setFont('helvetica', 'normal');
        doc.text(data.payslipNo || 'N/A', doc.internal.pageSize.width - 14, 50, { align: 'right' });
        
        doc.setFont('helvetica', 'bold');
        doc.text("Payslip Date:", doc.internal.pageSize.width - 60, 56);
        doc.setFont('helvetica', 'normal');
        doc.text(format(parseISO(data.payslipDate), 'dd-MM-yyyy'), doc.internal.pageSize.width - 14, 56, { align: 'right' });

        doc.setFont('helvetica', 'bold');
        doc.text("Wages Period:", doc.internal.pageSize.width - 60, 62);
        doc.setFont('helvetica', 'normal');
        const wagesPeriod = `${format(parseISO(data.wagesFrom), 'dd MMM yyyy')} - ${format(parseISO(data.wagesTo), 'dd MMM yyyy')}`;
        doc.text(wagesPeriod, doc.internal.pageSize.width - 14, 62, { align: 'right' });

        // Tables
        (doc as any).autoTable({
            startY: 75,
            head: [['Earnings Description', 'Hours', 'Rate', 'Amount (INR)']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN')]),
            theme: 'striped',
            headStyles: { fillColor: [22, 163, 74] },
        });

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 5,
                head: [['Deductions Description', 'Amount (INR)']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]),
                theme: 'striped',
                headStyles: { fillColor: [220, 38, 38] },
            });
        }

        // Totals
        const finalY = (doc as any).lastAutoTable.finalY;
        const summaryX = doc.internal.pageSize.width / 2;
        doc.setFontSize(12);
        (doc as any).autoTable({
            startY: finalY + 10,
            body: [
                ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN')}`],
                ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN')}`],
            ],
            theme: 'plain',
            styles: { cellPadding: 2 },
            columnStyles: { 0: { fontStyle: 'bold', halign: 'right' }, 1: { halign: 'right' } },
            margin: { left: summaryX - 10 },
        });
        
        const finalTotalsY = (doc as any).lastAutoTable.finalY;
        doc.setDrawColor(0);
        doc.setFillColor(240, 240, 240);
        doc.rect(summaryX - 10, finalTotalsY + 2, doc.internal.pageSize.width - summaryX, 12, 'F');
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text("Net Pay", summaryX, finalTotalsY + 9);
        doc.text(`₹${data.netPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalTotalsY + 9, { align: 'right' });
    };
    
    const generateCorporatePDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFillColor(41, 128, 185); // Blue header
        doc.rect(0, 0, doc.internal.pageSize.width, 40, 'F');
        
        if (companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', 14, 8, 24, 24);
        }
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text(companyDetails.name || "Your Company", 45, 20);
        doc.setFontSize(10);
        doc.text('PAYSLIP', doc.internal.pageSize.width - 14, 20, { align: 'right' });

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text("Bill To:", 14, 55);
        doc.setFont('helvetica', 'normal');
        doc.text(data.clientName, 14, 62);
        
        (doc as any).autoTable({
            startY: 50,
            body: [
                ['Payslip #:', data.payslipNo || 'N/A'],
                ['Date:', format(parseISO(data.payslipDate), 'dd-MM-yyyy')],
                ['Period:', `${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`],
            ],
            theme: 'plain',
            styles: { fontSize: 10, cellPadding: 1 },
            columnStyles: { 0: { fontStyle: 'bold' } },
            margin: { left: doc.internal.pageSize.width - 70 },
        });

        (doc as any).autoTable({
            startY: 80,
            head: [['Earnings Description', 'Hours', 'Rate', 'Amount']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN')]),
            theme: 'grid',
            headStyles: { fillColor: [236, 240, 241], textColor: [44, 62, 80] },
        });
        
        const lastY = (doc as any).lastAutoTable.finalY;

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: lastY + 5,
                head: [['Deductions Description', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]),
                theme: 'grid',
                headStyles: { fillColor: [236, 240, 241], textColor: [44, 62, 80] },
            });
        }
        
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFontSize(12);
        doc.text('Gross Pay:', doc.internal.pageSize.width - 60, finalY);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY, { align: 'right' });
        doc.text('Total Deductions:', doc.internal.pageSize.width - 60, finalY + 7);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY + 7, { align: 'right' });
        doc.setLineWidth(0.5);
        doc.line(doc.internal.pageSize.width - 60, finalY + 10, doc.internal.pageSize.width - 14, finalY + 10);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', doc.internal.pageSize.width - 60, finalY + 17);
        doc.text(`₹${data.netPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY + 17, { align: 'right' });
    };

    const generateElegantPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFont('times', 'normal');
        addCompanyHeader(doc, data);
        doc.setFontSize(26);
        doc.setFont('times', 'bold');
        doc.text('Payment Advice', doc.internal.pageSize.width / 2, 50, { align: 'center' });

        doc.setLineWidth(0.2);
        doc.line(14, 60, doc.internal.pageSize.width - 14, 60);
        
        const infoY = 70;
        doc.setFontSize(11);
        doc.setFont('times', 'bold');
        doc.text('Billed To:', 14, infoY);
        doc.setFont('times', 'normal');
        doc.text(data.clientName, 40, infoY);

        doc.setFont('times', 'bold');
        doc.text('Payslip Date:', 14, infoY + 7);
        doc.setFont('times', 'normal');
        doc.text(format(parseISO(data.payslipDate), 'MMMM dd, yyyy'), 40, infoY + 7);

        doc.setFont('times', 'bold');
        doc.text('Payslip No:', doc.internal.pageSize.width - 60, infoY);
        doc.setFont('times', 'normal');
        doc.text(data.payslipNo || 'N/A', doc.internal.pageSize.width - 14, infoY, {align: 'right'});

        doc.setFont('times', 'bold');
        doc.text('Wages Period:', doc.internal.pageSize.width - 60, infoY + 7);
        doc.setFont('times', 'normal');
        doc.text(`${format(parseISO(data.wagesFrom), 'MMM dd')} - ${format(parseISO(data.wagesTo), 'MMM dd, yyyy')}`, doc.internal.pageSize.width - 14, infoY + 7, {align: 'right'});
        
        doc.line(14, 85, doc.internal.pageSize.width - 14, 85);

        (doc as any).autoTable({
            startY: 95,
            head: [['Earnings', 'Hours', 'Rate', 'Amount']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN')]),
            theme: 'plain',
            styles: { font: 'times', fontSize: 11 },
            headStyles: { fontStyle: 'bold', halign: 'center' },
            bodyStyles: { halign: 'center' },
            columnStyles: { 0: { halign: 'left' }, 3: { halign: 'right' } },
        });

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 2,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]),
                theme: 'plain',
                styles: { font: 'times', fontSize: 11 },
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' } },
            });
        }
        
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFontSize(12);
        doc.line(doc.internal.pageSize.width / 2, finalY - 5, doc.internal.pageSize.width - 14, finalY - 5);
        
        doc.text('Gross:', doc.internal.pageSize.width / 2, finalY);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY, { align: 'right' });
        doc.text('Deductions:', doc.internal.pageSize.width / 2, finalY + 7);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY + 7, { align: 'right' });
        
        doc.line(doc.internal.pageSize.width / 2, finalY + 10, doc.internal.pageSize.width - 14, finalY + 10);
        doc.setFont('times', 'bold');
        doc.setFontSize(14);
        doc.text('Net Pay:', doc.internal.pageSize.width / 2, finalY + 17);
        doc.text(`₹${data.netPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY + 17, { align: 'right' });
    };
    
    const generateCreativePDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFillColor(245, 245, 245);
        doc.rect(0, 0, 70, doc.internal.pageSize.height, 'F');
        doc.setFillColor(52, 73, 94);
        doc.rect(0, 0, doc.internal.pageSize.width, 30, 'F');
        doc.setFontSize(22);
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.text('PAYSLIP', 75, 20);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        if (companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', 14, 40, 42, 42);
        }
        doc.text(companyDetails.name || 'Company', 14, 90);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(doc.splitTextToSize(companyDetails.address || '', 45), 14, 97);
        
        doc.setFont('helvetica', 'bold');
        doc.text('Bill To:', 75, 50);
        doc.setFont('helvetica', 'normal');
        doc.text(data.clientName, 75, 57);

        doc.setFontSize(9);
        doc.text(`Payslip #: ${data.payslipNo || 'N/A'}`, 75, 67);
        doc.text(`Date: ${format(parseISO(data.payslipDate), 'dd-MM-yyyy')}`, 75, 72);
        doc.text(`Period: ${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`, 75, 77);

        (doc as any).autoTable({
            startY: 85,
            head: [['Description', 'Amount']],
            body: [
                ...data.earnings.map(e => [`${e.name} (${e.hours.toFixed(2)}h @ ${e.rate.toFixed(2)})`, e.total.toLocaleString('en-IN')]),
                ...(data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]))
            ],
            theme: 'grid',
            margin: { left: 75 },
            headStyles: { fillColor: [52, 73, 94] },
            columnStyles: { 1: { halign: 'right' } }
        });
        
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFillColor(245, 245, 245);
        doc.rect(75, finalY, doc.internal.pageSize.width - 89, 28, 'F');
        
        doc.setFontSize(11);
        doc.text('Gross Pay:', 80, finalY + 7);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 20, finalY + 7, {align: 'right'});
        doc.text('Deductions:', 80, finalY + 14);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 20, finalY + 14, {align: 'right'});
        
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', 80, finalY + 23);
        doc.text(`₹${data.netPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 20, finalY + 23, {align: 'right'});
    };

    const generateMinimalistPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        if (companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', 14, 15, 12, 12);
            doc.text('Payslip', 30, 20);
            doc.setFontSize(10);
            doc.text(companyDetails.name || 'Company', 30, 27);
        } else {
            doc.text('Payslip', 14, 20);
            doc.setFontSize(10);
            doc.text(companyDetails.name || 'Company', 14, 27);
        }

        doc.text('To:', doc.internal.pageSize.width / 2, 40);
        doc.text(data.clientName, doc.internal.pageSize.width / 2, 45);

        (doc as any).autoTable({
            startY: 55,
            body: [
                ['Payslip #', data.payslipNo || 'N/A'],
                ['Date', format(parseISO(data.payslipDate), 'dd-MM-yyyy')],
                ['Period', `${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`],
            ],
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 1 },
        });

        const earningsBody = data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN')]);
        if (data.earnings.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 10,
                head: [['Earnings', 'Hours', 'Rate', 'Amount']],
                body: earningsBody,
                theme: 'plain',
                styles: { fontSize: 10 },
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
            });
        }
        
        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 5,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]),
                theme: 'plain',
                styles: { fontSize: 10 },
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' } }
            });
        }
        
        const totalsBody = [
            ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN')}`],
            ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN')}`],
            ['Net Pay', `₹${data.netPay.toLocaleString('en-IN')}`]
        ];

        (doc as any).autoTable({
            startY: (doc as any).lastAutoTable.finalY + 10,
            body: totalsBody,
            theme: 'plain',
            styles: { fontSize: 11, cellPadding: 2 },
            columnStyles: { 0: { fontStyle: 'bold' } },
            didParseCell: (hookData: any) => {
                if(hookData.row.index === 2) {
                    hookData.cell.styles.fontStyle = 'bold';
                    hookData.cell.styles.fontSize = 13;
                }
            }
        });
    };

    const generateClassicPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        if (companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', doc.internal.pageSize.width / 2 - 10, 10, 20, 20);
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.text(companyDetails.name || 'Company Name', doc.internal.pageSize.width / 2, 40, { align: 'center' });
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(companyDetails.address || '', doc.internal.pageSize.width / 2, 47, { align: 'center' });
        doc.text(`Email: ${companyDetails.email} | Phone: ${companyDetails.mobile1}`, doc.internal.pageSize.width / 2, 52, { align: 'center' });
        doc.setLineWidth(0.5);
        doc.line(14, 60, doc.internal.pageSize.width - 14, 60);

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('PAYSLIP', doc.internal.pageSize.width / 2, 70, { align: 'center' });

        (doc as any).autoTable({
            startY: 80,
            body: [
                [{content: 'BILL TO:', styles: {fontStyle: 'bold'}}, data.clientName, {content: 'PAYSLIP #:', styles: {fontStyle: 'bold'}}, data.payslipNo || 'N/A'],
                [{content: 'DATE:', styles: {fontStyle: 'bold'}}, format(parseISO(data.payslipDate), 'dd-MM-yyyy'), {content: 'PERIOD:', styles: {fontStyle: 'bold'}}, `${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`],
            ],
            theme: 'grid'
        });

        (doc as any).autoTable({
            startY: (doc as any).lastAutoTable.finalY + 5,
            head: [['Earnings Description', 'Hours', 'Rate', 'Amount']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN')]),
            theme: 'striped',
            headStyles: { fontStyle: 'bold' },
            columnStyles: { 3: { halign: 'right' } }
        });

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 5,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN')}`]),
                theme: 'striped',
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' } }
            });
        }
        
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        const summary = [
            ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN')}`],
            ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN')}`],
        ];
        (doc as any).autoTable({
            startY: finalY,
            body: summary,
            theme: 'plain',
            margin: { left: doc.internal.pageSize.width / 1.8 },
            styles: {fontSize: 11},
            columnStyles: { 0: {fontStyle: 'bold'} }
        });

        const netPayY = (doc as any).lastAutoTable.finalY;
        doc.setLineWidth(0.3);
        doc.line(doc.internal.pageSize.width / 1.8, netPayY, doc.internal.pageSize.width - 14, netPayY);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('NET PAY', doc.internal.pageSize.width / 1.8, netPayY + 8);
        doc.text(`₹${data.netPay.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, netPayY + 8, {align: 'right'});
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
            template: selectedTemplate,
        };

        const isUpdating = editId && !duplicateId;
        const savedSlip = savePayslip(payslipData, isUpdating ? editId : undefined);
        
        toast({
            title: `Payslip ${isUpdating ? 'Updated' : 'Saved'}`,
            description: `The payslip for ${data.clientName} has been saved.`,
        });
        
        if (savedSlip) {
            generatePdf(savedSlip);
        }
        router.push('/company-payslips');
    });

    const handleDuplicate = form.handleSubmit((data) => {
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'> = {
            ...data,
            payslipDate: data.payslipDate.toISOString(),
            payslipNo: '',
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay,
            totalDeductions,
            netPay,
            template: selectedTemplate,
        };

        const savedSlip = savePayslip(payslipData, undefined);
        
        toast({
            title: 'Payslip Duplicated',
            description: `A new payslip for ${data.clientName} has been created.`,
        });
        
        if (savedSlip) {
            generatePdf(savedSlip);
        }
        router.push('/company-payslips');
    });
  
  return (
    <>
      <Card className="w-full max-w-4xl mx-auto">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => router.push('/company-payslips')}><ArrowLeft className="mr-2" /> Back</Button>
              <h2 className="text-lg font-semibold">{editId ? (duplicateId ? 'Duplicate Payslip' : 'Edit Company Payslip') : 'New Company Payslip'}</h2>
              <div className="flex items-center gap-2">
                  {(editId || duplicateId) && (
                      <Button type="button" variant="outline" size="sm" onClick={handleDuplicate}><Copy className="mr-2"/> Duplicate</Button>
                  )}
                  <Button type="button" size="sm" onClick={handleSave}><Save className="mr-2"/> Save & Download</Button>
                   <Controller
                      control={form.control}
                      name="template"
                      render={({ field }) => (
                           <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger className="w-auto h-9 text-xs">
                                <div className="flex items-center gap-2">
                                    <LayoutTemplate className="h-4 w-4" />
                                    <SelectValue placeholder="Template" />
                                </div>
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="modern">Modern</SelectItem>
                                  <SelectItem value="corporate">Corporate</SelectItem>
                                  <SelectItem value="elegant">Elegant</SelectItem>
                                  <SelectItem value="creative">Creative</SelectItem>
                                  <SelectItem value="minimalist">Minimalist</SelectItem>
                                  <SelectItem value="classic">Classic</SelectItem>
                              </SelectContent>
                          </Select>
                      )}
                  />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            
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

            <div>
              <h3 className="text-lg font-semibold mb-2 px-1">Deductions</h3>
              <div className="space-y-1">
                {deductions.map((item, index) => (
                  <div key={item.id} className="flex items-center p-2 group">
                    <Input {...form.register(`deductions.${index}.name`)} placeholder="Deduction name" className="border-0 shadow-none focus-visible:ring-0"/>
                    <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                        <Input type="number" {...form.register(`deductions.${index}.amount`)} placeholder="0.00" value={item.amount || ''} className="pl-8 text-right w-32 border-0 shadow-none focus-visible:ring-0" />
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
