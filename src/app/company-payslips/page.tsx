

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
import { downloadFile } from '@/lib/utils';

export default function CompanyPayslipsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { companyPayslips, deletePayslip } = useCompanyPayslipContext();
    const { companyDetails } = useSettingsContext();

    const sortedPayslips = React.useMemo(() => {
        return [...companyPayslips].sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime());
    }, [companyPayslips]);

    const addCompanyHeader = (doc: jsPDF) => {
        if(companyDetails.logo) {
            try {
                doc.addImage(companyDetails.logo, 'PNG', 14, 15, 20, 20);
            } catch(e) {
                console.error("Error adding logo to PDF:", e);
            }
        }
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text(companyDetails.name || "Your Company", 40, 22);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(companyDetails.address || "Your address", 40, 28);
    };
    
    const generateModernPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        addCompanyHeader(doc);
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
        
        const detailsX = doc.internal.pageSize.width - 70;
        const valueX = doc.internal.pageSize.width - 14;

        (doc as any).autoTable({
            startY: 45,
            theme: 'plain',
            styles: { fontSize: 10, cellPadding: 1 },
            margin: { left: detailsX },
            body: [
                [{content: 'Payslip #:', styles: {halign: 'left', fontStyle: 'bold'}}, {content: data.payslipNo || 'N/A', styles: {halign: 'right'}}],
                [{content: 'Payslip Date:', styles: {halign: 'left', fontStyle: 'bold'}}, {content: format(parseISO(data.payslipDate), 'dd-MM-yyyy'), styles: {halign: 'right'}}],
                [{content: 'Wages Period:', styles: {halign: 'left', fontStyle: 'bold'}}, {content: `${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`, styles: {halign: 'right'}}],
            ]
        });

        // Tables
        (doc as any).autoTable({
            startY: (doc as any).lastAutoTable.finalY + 10,
            head: [['Earnings Description', 'Hours', 'Rate', 'Amount (INR)']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]),
            theme: 'striped',
            headStyles: { fillColor: [22, 163, 74] },
            columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
        });

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 5,
                head: [['Deductions Description', 'Amount (INR)']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]),
                theme: 'striped',
                headStyles: { fillColor: [220, 38, 38] },
                columnStyles: { 1: { halign: 'right' } }
            });
        }

        // Totals
        const finalY = (doc as any).lastAutoTable.finalY;
        const summaryX = doc.internal.pageSize.width / 2;
        doc.setFontSize(12);
        (doc as any).autoTable({
            startY: finalY + 10,
            body: [
                ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
                ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
            ],
            theme: 'plain',
            styles: { cellPadding: 2, fontSize: 11 },
            columnStyles: { 0: { fontStyle: 'bold', halign: 'right' }, 1: { halign: 'right' } },
            margin: { left: summaryX - 10 },
        });
        
        const finalTotalsY = (doc as any).lastAutoTable.finalY;
        doc.setDrawColor(22, 163, 74);
        doc.setFillColor(240, 255, 240);
        doc.setLineWidth(0.5);
        doc.rect(summaryX - 10, finalTotalsY + 2, doc.internal.pageSize.width - summaryX, 12, 'FD');
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text("Net Pay", summaryX, finalTotalsY + 9);
        doc.text(`₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, doc.internal.pageSize.width - 14, finalTotalsY + 9, { align: 'right' });
    };

    const generateCorporatePDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFillColor(41, 128, 185); // Blue header
        doc.rect(0, 0, doc.internal.pageSize.width, 40, 'F');
        
        if (companyDetails.logo) {
             try { doc.addImage(companyDetails.logo, 'PNG', 14, 8, 24, 24); } catch(e) { console.error(e)}
        }
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text(companyDetails.name || "Your Company", 45, 25);
        doc.setFontSize(12);
        doc.text('PAYSLIP', doc.internal.pageSize.width - 14, 25, { align: 'right' });

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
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
            columnStyles: { 0: { fontStyle: 'bold', halign: 'right' }, 1: { halign: 'left' } },
            margin: { left: doc.internal.pageSize.width - 60 },
        });

        (doc as any).autoTable({
            startY: 80,
            head: [['Earnings Description', 'Hours', 'Rate', 'Amount']],
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]),
            theme: 'grid',
            headStyles: { fillColor: [236, 240, 241], textColor: [44, 62, 80], fontStyle: 'bold' },
            columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
        });
        
        let lastY = (doc as any).lastAutoTable.finalY;

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: lastY + 5,
                head: [['Deductions Description', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]),
                theme: 'grid',
                headStyles: { fillColor: [236, 240, 241], textColor: [44, 62, 80], fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' } }
            });
            lastY = (doc as any).lastAutoTable.finalY;
        }
        
        const finalY = lastY + 10;
        doc.setFontSize(11);
        const totalsX = doc.internal.pageSize.width - 60;
        const totalsValueX = doc.internal.pageSize.width - 14;

        doc.text('Gross Pay:', totalsX, finalY);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY, { align: 'right' });
        doc.text('Total Deductions:', totalsX, finalY + 7);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY + 7, { align: 'right' });
        doc.setLineWidth(0.5);
        doc.line(totalsX, finalY + 10, totalsValueX, finalY + 10);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', totalsX, finalY + 17);
        doc.text(`₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY + 17, { align: 'right' });
    };

    const generateElegantPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFont('times', 'normal');
        addCompanyHeader(doc);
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
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]),
            theme: 'plain',
            styles: { font: 'times', fontSize: 11 },
            headStyles: { fontStyle: 'bold', halign: 'center' },
            bodyStyles: { halign: 'center' },
            columnStyles: { 0: { halign: 'left' }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
        });

        let lastY = (doc as any).lastAutoTable.finalY;
        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: lastY + 2,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]),
                theme: 'plain',
                styles: { font: 'times', fontSize: 11 },
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 0: { halign: 'left' }, 1: { halign: 'right' } },
            });
            lastY = (doc as any).lastAutoTable.finalY;
        }
        
        const finalY = lastY + 10;
        doc.setFontSize(12);
        const totalsX = doc.internal.pageSize.width - 80;
        const totalsValueX = doc.internal.pageSize.width - 14;

        doc.line(totalsX, finalY - 5, totalsValueX, finalY - 5);
        
        doc.text('Gross:', totalsX, finalY);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY, { align: 'right' });
        doc.text('Deductions:', totalsX, finalY + 7);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY + 7, { align: 'right' });
        
        doc.line(totalsX, finalY + 10, totalsValueX, finalY + 10);
        doc.setFont('times', 'bold');
        doc.setFontSize(14);
        doc.text('Net Pay:', totalsX, finalY + 17);
        doc.text(`₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, totalsValueX, finalY + 17, { align: 'right' });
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
            try { doc.addImage(companyDetails.logo, 'PNG', 14, 40, 42, 42); } catch(e) { console.error(e) }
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
                ...data.earnings.map(e => [`${e.name} (${e.hours.toFixed(2)}h @ ${e.rate.toFixed(2)})`, e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]),
                ...(data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]))
            ],
            theme: 'grid',
            margin: { left: 75 },
            headStyles: { fillColor: [52, 73, 94], fontStyle: 'bold' },
            columnStyles: { 1: { halign: 'right' } }
        });
        
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFillColor(236, 240, 241);
        doc.rect(75, finalY, doc.internal.pageSize.width - 90, 28, 'F');
        
        doc.setFontSize(11);
        const textX = 80;
        const valueX = doc.internal.pageSize.width - 20;
        
        doc.text('Gross Pay:', textX, finalY + 7);
        doc.text(`₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, valueX, finalY + 7, {align: 'right'});
        doc.text('Deductions:', textX, finalY + 14);
        doc.text(`-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, valueX, finalY + 14, {align: 'right'});
        
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Net Pay:', textX, finalY + 23);
        doc.text(`₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, valueX, finalY + 23, {align: 'right'});
    };

    const generateMinimalistPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        if (companyDetails.logo) {
            try { doc.addImage(companyDetails.logo, 'PNG', 14, 15, 12, 12); } catch(e) { console.error(e) }
            doc.text('Payslip', 30, 23);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(companyDetails.name || 'Company', 14, 32);
        } else {
            doc.text('Payslip', 14, 23);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(companyDetails.name || 'Company', 14, 32);
        }

        doc.setFontSize(10);
        doc.text('To:', doc.internal.pageSize.width - 60, 23, {align: 'left'});
        doc.text(data.clientName, doc.internal.pageSize.width - 60, 28, {align: 'left'});

        (doc as any).autoTable({
            startY: 40,
            body: [
                [{content: 'Payslip #', styles: {fontStyle: 'bold'}}, data.payslipNo || 'N/A'],
                [{content: 'Date', styles: {fontStyle: 'bold'}}, format(parseISO(data.payslipDate), 'dd-MM-yyyy')],
                [{content: 'Period', styles: {fontStyle: 'bold'}}, `${format(parseISO(data.wagesFrom), 'dd/MM/yy')} - ${format(parseISO(data.wagesTo), 'dd/MM/yy')}`],
            ],
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 1 },
        });

        const earningsBody = data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]);
        if (data.earnings.length > 0) {
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 10,
                head: [['Earnings', 'Hours', 'Rate', 'Amount']],
                body: earningsBody,
                theme: 'plain',
                styles: { fontSize: 10 },
                headStyles: { fontStyle: 'bold', lineWidth: {bottom: 0.2} },
                columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
            });
        }
        
        let lastY = (doc as any).lastAutoTable.finalY;

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: lastY + 5,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]),
                theme: 'plain',
                styles: { fontSize: 10 },
                headStyles: { fontStyle: 'bold', lineWidth: {bottom: 0.2} },
                columnStyles: { 1: { halign: 'right' } }
            });
            lastY = (doc as any).lastAutoTable.finalY;
        }
        
        const totalsBody = [
            ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
            ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
        ];

        (doc as any).autoTable({
            startY: lastY + 10,
            body: totalsBody,
            theme: 'plain',
            styles: { fontSize: 11, cellPadding: 2 },
            columnStyles: { 0: { fontStyle: 'bold' } },
        });

        const netPayY = (doc as any).lastAutoTable.finalY;
        doc.setLineWidth(0.3);
        doc.line(14, netPayY + 2, doc.internal.pageSize.width - 14, netPayY + 2);
        
        (doc as any).autoTable({
            startY: netPayY + 4,
            body: [['Net Pay', `₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]],
            theme: 'plain',
            styles: { fontSize: 13, cellPadding: 2 },
            didParseCell: (hookData: any) => {
                hookData.cell.styles.fontStyle = 'bold';
            }
        });
    };

    const generateClassicPDF = (doc: jsPDF, data: StoredCompanyPayslip) => {
        if (companyDetails.logo) {
            try { doc.addImage(companyDetails.logo, 'PNG', doc.internal.pageSize.width / 2 - 10, 10, 20, 20); } catch(e) { console.error(e) }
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
            body: data.earnings.map(e => [e.name, e.hours.toFixed(2), e.rate.toFixed(2), e.total.toLocaleString('en-IN', {minimumFractionDigits: 2})]),
            theme: 'striped',
            headStyles: { fontStyle: 'bold' },
            columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
        });

        let lastY = (doc as any).lastAutoTable.finalY;

        if (data.deductions.length > 0) {
            (doc as any).autoTable({
                startY: lastY + 5,
                head: [['Deductions', 'Amount']],
                body: data.deductions.map(d => [d.name, `-${d.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`]),
                theme: 'striped',
                headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { halign: 'right' } }
            });
            lastY = (doc as any).lastAutoTable.finalY;
        }
        
        const finalY = lastY + 10;
        const summary = [
            ['Gross Pay', `₹${data.grossPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
            ['Total Deductions', `-₹${data.totalDeductions.toLocaleString('en-IN', {minimumFractionDigits: 2})}`],
        ];
        (doc as any).autoTable({
            startY: finalY,
            body: summary,
            theme: 'plain',
            margin: { left: doc.internal.pageSize.width / 1.8 },
            styles: {fontSize: 11},
            columnStyles: { 0: {fontStyle: 'bold'}, 1: {halign: 'right'} }
        });

        const netPayY = (doc as any).lastAutoTable.finalY;
        doc.setLineWidth(0.3);
        doc.line(doc.internal.pageSize.width / 1.8, netPayY + 2, doc.internal.pageSize.width - 14, netPayY + 2);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('NET PAY', doc.internal.pageSize.width / 1.8, netPayY + 8);
        doc.text(`₹${data.netPay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, doc.internal.pageSize.width - 14, netPayY + 8, {align: 'right'});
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

        const pdfBlob = doc.output('blob');
        const fileName = `kl-${format(new Date(), 'yyMMdd-HHmm')}-company-payslip-${slip.clientName}.pdf`;
        downloadFile(pdfBlob, fileName, 'application/pdf');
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
                                        {`${format(parseISO(slip.wagesFrom), 'dd MMM yyyy')} - ${format(parseISO(slip.wagesTo), 'dd MMM yyyy')}`}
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
                                                    action="deleteSlip"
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
