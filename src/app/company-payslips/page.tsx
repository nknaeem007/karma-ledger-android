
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

export default function CompanyPayslipsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { companyPayslips, deletePayslip } = useCompanyPayslipContext();

    const sortedPayslips = React.useMemo(() => {
        return [...companyPayslips].sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime());
    }, [companyPayslips]);

    const handleDownload = (slip: StoredCompanyPayslip) => {
        const doc = new jsPDF();
    
        doc.setFontSize(18);
        doc.text('Company Payslip', 14, 22);
    
        doc.setFontSize(12);
        doc.text(slip.clientName, 14, 32);

        (doc as any).autoTable({
            startY: 40,
            showHead: 'firstPage',
            body: [
                ['Payslip No', slip.payslipNo || 'N/A'],
                ['Payslip Date', format(parseISO(slip.payslipDate), 'dd-MM-yyyy')],
                ['Wages Period', `${format(parseISO(slip.wagesFrom), 'd MMM')} - ${format(parseISO(slip.wagesTo), 'd MMM yyyy')}`]
            ],
            theme: 'plain'
        });
    
        const tableStartY = (doc as any).lastAutoTable.finalY + 10;

        doc.setFontSize(14);
        doc.text('Earnings', 14, tableStartY);
        (doc as any).autoTable({
            startY: tableStartY + 2,
            head: [['Employee', 'Hours', 'Rate', 'Total']],
            body: slip.earnings.map(e => [
                e.name, 
                e.hours.toString(), 
                `₹${e.rate.toLocaleString('en-IN')}`, 
                `₹${e.total.toLocaleString('en-IN')}`
            ]),
            foot: [['Gross Pay', '', '', `₹${slip.grossPay.toLocaleString('en-IN')}`]],
            footStyles: { fontStyle: 'bold' },
            headStyles: { fillColor: [22, 163, 74] },
        });

        const deductionsTableStartY = (doc as any).lastAutoTable.finalY + 10;
    
        if (slip.deductions.length > 0) {
            doc.setFontSize(14);
            doc.text('Deductions', 14, deductionsTableStartY);
            (doc as any).autoTable({
                startY: deductionsTableStartY + 2,
                head: [['Description', 'Amount']],
                body: slip.deductions.map(d => [d.name, `₹${d.amount.toLocaleString('en-IN')}`]),
                foot: [['Total Deductions', `₹${slip.totalDeductions.toLocaleString('en-IN')}`]],
                footStyles: { fontStyle: 'bold' },
                headStyles: { fillColor: [220, 38, 38] },
            });
        }

        const finalY = (doc as any).lastAutoTable.finalY + 15;
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', 14, finalY);
        doc.text(`₹${slip.netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, doc.internal.pageSize.getWidth() - 14, finalY, { align: 'right' });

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
