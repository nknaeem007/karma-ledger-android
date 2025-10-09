
"use client";

import * as React from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { IndianRupee, Loader2, Download, Users, CalendarDays } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';

type EmployeePayEntry = {
    id: string;
    name: string;
    hours: number | '';
    rate: number | '';
};

export default function CompanyPayslipPage() {
    const { employees } = useEmployeeContext();
    const { companyDetails } = useSettingsContext();
    const { toast } = useToast();

    const [selectedCompany, setSelectedCompany] = React.useState<string>('');
    const [payPeriod, setPayPeriod] = React.useState(format(new Date(), 'yyyy-MM'));
    const [wagesFrom, setWagesFrom] = React.useState('');
    const [wagesTo, setWagesTo] = React.useState('');
    const [payslipNo, setPayslipNo] = React.useState('');
    const [employeeEntries, setEmployeeEntries] = React.useState<EmployeePayEntry[]>([]);
    const [isGenerating, setIsGenerating] = React.useState(false);

    const uniqueCompanies = React.useMemo(() => Array.from(new Set(employees.map(e => e.company).filter(Boolean))), [employees]);

    React.useEffect(() => {
        if (selectedCompany) {
            const companyEmployees = employees
                .filter(e => e.company === selectedCompany && !e.isIgnored)
                .map(e => ({ id: e.id, name: e.name, hours: '', rate: '' }));
            setEmployeeEntries(companyEmployees);
        } else {
            setEmployeeEntries([]);
        }
    }, [selectedCompany, employees]);

    const handleEntryChange = (employeeId: string, field: 'hours' | 'rate', value: string) => {
        setEmployeeEntries(prev => prev.map(entry =>
            entry.id === employeeId ? { ...entry, [field]: value === '' ? '' : parseFloat(value) } : entry
        ));
    };

    const grossPay = React.useMemo(() => {
        return employeeEntries.reduce((total, entry) => {
            const hours = Number(entry.hours) || 0;
            const rate = Number(entry.rate) || 0;
            return total + (hours * rate);
        }, 0);
    }, [employeeEntries]);

    const handleDownloadPdf = () => {
        if (!selectedCompany || employeeEntries.some(e => e.hours === '' || e.rate === '')) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please select a company and fill in all hours and rates.',
            });
            return;
        }

        setIsGenerating(true);
        const doc = new jsPDF();
        const formattedPayPeriod = payPeriod ? format(new Date(payPeriod), 'MMMM yyyy') : '';
        const payslipDate = format(new Date(), 'dd-MM-yyyy');

        // Header
        doc.setFontSize(14);
        if (companyDetails.logo) {
            doc.addImage(companyDetails.logo, 'PNG', 14, 15, 20, 20);
        }
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text(companyDetails.name || 'ATMANIRBHAR', 40, 22);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(companyDetails.address || 'Rahemat Nagar, Ambetkar Chowk, shiroli malwadi', 40, 28);
        doc.text(`Email: ${companyDetails.email || 'nknaeem007@gmail.com'}`, 40, 33);
        doc.text(`Mob: ${companyDetails.mobile1 || '8055151851, 8380034717'}`, 40, 38);

        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('Payslip', 190, 22, { align: 'right' });
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Payslip No: ${payslipNo || 'N/A'}`, 190, 28, { align: 'right' });
        doc.text(`Payslip date: ${payslipDate}`, 190, 33, { align: 'right' });
        doc.text(`Pay Period: ${formattedPayPeriod}`, 190, 38, { align: 'right' });
        doc.text(`Wages: ${wagesFrom ? format(new Date(wagesFrom), 'dd MMM') : ''} to ${wagesTo ? format(new Date(wagesTo), 'dd MMM') : ''}`, 190, 43, { align: 'right' });
        
        doc.setFillColor(230, 230, 230);
        doc.rect(14, 48, 182, 7, 'F');
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Employee Info', 16, 53);
        doc.setFont('helvetica', 'normal');
        doc.text(selectedCompany, 16, 60);

        // Table
        (doc as any).autoTable({
            startY: 65,
            head: [['Employee', 'Hours', 'Rate (INR)', 'Current (INR)']],
            body: employeeEntries.map(e => [
                e.name,
                (Number(e.hours) || 0).toFixed(2),
                (Number(e.rate) || 0).toFixed(2),
                ((Number(e.hours) || 0) * (Number(e.rate) || 0)).toFixed(2)
            ]),
            foot: [['Gross Pay', '', '', grossPay.toFixed(2)]],
            theme: 'striped',
            headStyles: { fillColor: [240, 240, 240], textColor: [0,0,0] },
            footStyles: { fontStyle: 'bold', fillColor: [240, 240, 240] },
            didDrawPage: (data: any) => {
                doc.setFontSize(10);
                const pageHeight = doc.internal.pageSize.height;
                doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, pageHeight - 10);
            }
        });

        const finalY = (doc as any).lastAutoTable.finalY;

        doc.autoTable({
            startY: finalY + 5,
            body: [
                ['Total Deduction', 'INR 0.00'],
                ['Net Pay', `INR ${grossPay.toFixed(2)}`],
            ],
            theme: 'plain',
             bodyStyles: { fontStyle: 'bold' },
        });

        doc.save(`Company-Payslip-${selectedCompany}-${payslipDate}.pdf`);
        setIsGenerating(false);
        toast({ title: "PDF Generated", description: "Company payslip has been downloaded." });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Company Payslip</CardTitle>
                <CardDescription>Generate a payment slip for an entire company's workforce.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Card className="bg-muted/30">
                    <CardHeader>
                        <CardTitle className="text-base">Payslip Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <Label>Company</Label>
                            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                                <SelectTrigger>
                                    <div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" /><SelectValue placeholder="Select a company" /></div>
                                </SelectTrigger>
                                <SelectContent>
                                    {uniqueCompanies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="payPeriod">Pay Period</Label>
                            <Input id="payPeriod" type="month" value={payPeriod} onChange={e => setPayPeriod(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="payslipNo">Payslip No.</Label>
                            <Input id="payslipNo" placeholder="e.g. ATM8172" value={payslipNo} onChange={e => setPayslipNo(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                             <Label htmlFor="wagesFrom">Wages From</Label>
                             <div className="relative">
                                 <CalendarDays className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                 <Input id="wagesFrom" type="date" className="pl-8" value={wagesFrom} onChange={e => setWagesFrom(e.target.value)} />
                             </div>
                         </div>
                         <div className="space-y-1.5">
                             <Label htmlFor="wagesTo">Wages To</Label>
                             <div className="relative">
                                 <CalendarDays className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input id="wagesTo" type="date" className="pl-8" value={wagesTo} onChange={e => setWagesTo(e.target.value)} />
                            </div>
                         </div>
                    </CardContent>
                </Card>
                <Card className="bg-muted/30 mt-4">
                    <CardHeader>
                        <CardTitle className="text-base">Employee Hours & Rates</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-72">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Hours</TableHead>
                                        <TableHead>Rate (INR)</TableHead>
                                        <TableHead className="text-right">Current (INR)</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {employeeEntries.length > 0 ? employeeEntries.map(entry => {
                                        const currentAmount = (Number(entry.hours) || 0) * (Number(entry.rate) || 0);
                                        return (
                                            <TableRow key={entry.id}>
                                                <TableCell className="font-medium">{entry.name}</TableCell>
                                                <TableCell>
                                                    <Input type="number" placeholder="0" value={entry.hours} onChange={e => handleEntryChange(entry.id, 'hours', e.target.value)} className="h-8" />
                                                </TableCell>
                                                <TableCell>
                                                    <Input type="number" placeholder="0.00" value={entry.rate} onChange={e => handleEntryChange(entry.id, 'rate', e.target.value)} className="h-8" />
                                                </TableCell>
                                                <TableCell className="text-right font-mono">
                                                    {currentAmount.toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        )
                                    }) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                {selectedCompany ? 'No employees found for this company.' : 'Please select a company.'}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </CardContent>
                     <CardFooter className="flex-col items-stretch bg-background/50 p-4 space-y-4">
                        <div className="flex justify-between font-bold text-lg p-2 rounded-md bg-muted">
                            <span>Gross Pay</span>
                            <span className="font-mono">₹{grossPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg p-2 rounded-md bg-muted">
                            <span>Net Pay</span>
                            <span className="font-mono">₹{grossPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                    </CardFooter>
                </Card>
            </CardContent>
            <CardFooter>
                <Button onClick={handleDownloadPdf} disabled={isGenerating || !selectedCompany || employeeEntries.length === 0} className="w-full">
                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                    Generate & Download PDF
                </Button>
            </CardFooter>
        </Card>
    );
}

