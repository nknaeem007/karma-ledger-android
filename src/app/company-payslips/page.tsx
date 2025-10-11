
"use client";

import * as React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, MoreVertical, Edit, Copy, Trash2, Download } from 'lucide-react';
import { useCompanyPayslipContext } from '@/context/CompanyPayslipContext';
import { StoredCompanyPayslip } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { useRouter } from 'next/navigation';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { useSettingsContext } from '@/context/SettingsContext';

export default function CompanyPayslipsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { companyPayslips, deletePayslip } = useCompanyPayslipContext();
    const { companyDetails } = useSettingsContext();

    const sortedPayslips = React.useMemo(() => {
        return [...companyPayslips].sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime());
    }, [companyPayslips]);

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
        const wagesPeriod = `${format(parseISO(data.wagesFrom), 'd MMM')} - ${format(parseISO(data.wagesTo), 'd MMM yyyy')}`;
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

    // Placeholder for other templates
    const generateCorporatePDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFontSize(12);
        doc.text("Corporate PDF Template - Not implemented", 14, 20);
        generateModernPDF(doc, data);
    };
    const generateElegantPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
         doc.setFontSize(12);
        doc.text("Elegant PDF Template - Not implemented", 14, 20);
        generateModernPDF(doc, data);
    };
    const generateCreativePDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
         doc.setFontSize(12);
        doc.text("Creative PDF Template - Not implemented", 14, 20);
        generateModernPDF(doc, data);
    };
    const generateMinimalistPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
         doc.setFontSize(12);
        doc.text("Minimalist PDF Template - Not implemented", 14, 20);
        generateModernPDF(doc, data);
    };
    const generateClassicPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
         doc.setFontSize(12);
        doc.text("Classic PDF Template - Not implemented", 14, 20);
        generateModernPDF(doc, data);
    };

    const handleDownload = (slip: StoredCompanyPayslip) => {
        const doc = new jsPDF();
        const template = slip.template || 'modern';
        
        const templateGenerators: Record<string, (doc: jsPDF, data: StoredCompanyPayslip) => void> = {
            modern: generateModernPDF,
            corporate: generateCorporatePDF,
            elegant: generateElegantPDF,
            creative: generateCreativePDF,
            minimalist: generateMinimalistPDF,
            classic: generateClassicPDF,
        };

        const generator = templateGenerators[template] || generateModernPDF;
        generator(doc, slip);

        doc.save(`Company-Payslip-${slip.clientName}-${format(parseISO(slip.payslipDate), 'yyyy-MM-dd')}.pdf`);
    };

    const handleDelete = (id: string) => {
        deletePayslip(id);
        toast({
            title: 'Payslip Deleted',
            description: 'The company payslip has been successfully deleted.',
        });
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Company Payslips</CardTitle>
                        <CardDescription>View, edit, or create new company payslips.</CardDescription>
                    </div>
                    <Button onClick={() => router.push('/company-payslip')}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create New
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Client</TableHead>
                            <TableHead>Payslip Date</TableHead>
                            <TableHead>Wages Period</TableHead>
                            <TableHead className="text-right">Net Pay</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedPayslips.length > 0 ? (
                            sortedPayslips.map((slip) => (
                                <TableRow key={slip.id}>
                                    <TableCell className="font-medium">{slip.clientName}</TableCell>
                                    <TableCell>{format(parseISO(slip.payslipDate), 'dd MMM, yyyy')}</TableCell>
                                    <TableCell>
                                        {format(parseISO(slip.wagesFrom), 'dd MMM')} - {format(parseISO(slip.wagesTo), 'dd MMM')}
                                    </TableCell>
                                    <TableCell className="text-right font-mono">
                                        ₹{slip.netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon">
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onSelect={() => handleDownload(slip)}>
                                                    <Download className="mr-2 h-4 w-4" /> Download PDF
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onSelect={() => router.push(`/company-payslip?id=${slip.id}`)}>
                                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onSelect={() => router.push(`/company-payslip?duplicate=${slip.id}`)}>
                                                    <Copy className="mr-2 h-4 w-4" /> Duplicate
                                                </DropdownMenuItem>
                                                <PasswordPromptDialog
                                                    title="Delete Payslip?"
                                                    description="Are you sure you want to delete this payslip? This action cannot be undone."
                                                    onConfirm={() => handleDelete(slip.id)}
                                                    action={null} // Or create a specific action if needed
                                                >
                                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                    </DropdownMenuItem>
                                                </PasswordPromptDialog>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    No company payslips found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
