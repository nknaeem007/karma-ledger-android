
"use client";

import * as React from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, X, Award, FileDown, CalendarDays, FileText } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { DateRange } from 'react-day-picker';
import { cn, downloadFile } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { useSettingsContext } from '@/context/SettingsContext';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const dateRanges = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'Last 7 Days', value: 'last7' },
    { label: 'Last 30 Days', value: 'last30' },
    { label: 'This Month', value: 'thismonth' },
    { label: 'Last Month', value: 'lastmonth' },
    { label: 'Custom Range', value: 'custom' },
];

export default function BonusReportPage() {
    const { employees } = useEmployeeContext();
    const { paymentSlips } = usePaymentSlipContext();
    const { companyDetails } = useSettingsContext();
    
    const [filters, setFilters] = React.useState({
        dateRange: 'thismonth' as string,
        customDate: undefined as DateRange | undefined,
        employeeId: 'all' as string,
    });

    const getDateRange = React.useCallback(() => {
        const now = new Date();
        switch (filters.dateRange) {
            case 'today':
                return { from: now, to: now };
            case 'yesterday':
                const yesterday = subDays(now, 1);
                return { from: yesterday, to: yesterday };
            case 'last7':
                return { from: subDays(now, 6), to: now };
            case 'last30':
                return { from: subDays(now, 29), to: now };
            case 'thismonth':
                return { from: startOfMonth(now), to: endOfMonth(now) };
            case 'lastmonth':
                const lastMonth = subDays(startOfMonth(now), 1);
                return { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
            case 'custom':
                return filters.customDate || { from: undefined, to: undefined };
            default:
                return { from: undefined, to: undefined };
        }
    }, [filters.dateRange, filters.customDate]);
    
    const filteredSlipsWithBonus = React.useMemo(() => {
        if (!paymentSlips) return [];
        const { from, to } = getDateRange();
        
        return paymentSlips
            .filter(slip => {
                if (!slip.data.bonus || slip.data.bonus.amount <= 0) return false;
                if (filters.employeeId !== 'all' && slip.data.employee.id !== filters.employeeId) return false;
                
                const slipDate = new Date(slip.timestamp);
                const toDate = to ? new Date(to.getTime() + 24 * 60 * 60 * 1000 -1) : null;
                if (from && slipDate < from) return false;
                if (toDate && slipDate > toDate) return false;
                
                return true;
            })
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [paymentSlips, filters, getDateRange]);

    const totalBonusAmount = React.useMemo(() => 
        filteredSlipsWithBonus.reduce((sum, slip) => sum + (slip.data.bonus?.amount || 0), 0)
    , [filteredSlipsWithBonus]);

    const employeeSelectorId = React.useId();
    
    const resetFilters = () => {
        setFilters({
            dateRange: 'thismonth',
            customDate: undefined,
            employeeId: 'all',
        });
    };
    
    const handleDownloadPdf = () => {
        const doc = new jsPDF();
        const { from, to } = getDateRange();
        
        // Header
        doc.setFontSize(18);
        doc.text("Bonus Report", 14, 22);
        doc.setFontSize(11);
        doc.text(companyDetails?.name || "Karma Ledger", 14, 30);
        
        const dateRangeLabel = dateRanges.find(dr => dr.value === filters.dateRange)?.label || 'Custom Range';
        const dateRangeStr = from ? `${format(from, 'dd/MM/yyyy')} to ${to ? format(to, 'dd/MM/yyyy') : format(from, 'dd/MM/yyyy')}` : 'All Time';
        doc.text(`Date Range: ${dateRangeLabel} (${dateRangeStr})`, 14, 36);

        doc.text(`Generated by: Admin User`, doc.internal.pageSize.width - 14, 22, { align: 'right' });
        doc.text(`Generated on: ${format(new Date(), 'dd/MM/yyyy, p')}`, doc.internal.pageSize.width - 14, 28, { align: 'right' });

        // Table
        (doc as any).autoTable({
            startY: 42,
            head: [['Date & Time Paid', 'Employee', 'Pay Period', 'Bonus Caption', 'Amount (INR)']],
            body: filteredSlipsWithBonus.map(slip => [
                format(new Date(slip.timestamp), 'dd/MM/yy, p'),
                slip.data.employee.name,
                slip.data.payPeriod,
                slip.data.bonus?.caption || '-',
                (slip.data.bonus?.amount || 0).toLocaleString('en-IN')
            ]),
            foot: [['Total', '', '', '', totalBonusAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })]],
            footStyles: { fontStyle: 'bold' },
            theme: 'striped',
            headStyles: { fillColor: [34, 48, 62] },
            didDrawPage: (data: any) => {
                // Footer
                const str = `Page ${doc.internal.pages.length - 1}`;
                doc.setFontSize(10);
                const pageSize = doc.internal.pageSize;
                const pageHeight = pageSize.height ? pageSize.getHeight() : pageSize.height;
                doc.text(str, data.settings.margin.left, pageHeight - 10);
            }
        });

        const pdfBlob = doc.output('blob');
        const filename = `kl-${format(new Date(), 'yyMMdd-HHmm')}-bonus-report.pdf`;
        downloadFile(pdfBlob, filename);
    };
    
    const employeeOptions = React.useMemo(() => [
        { value: 'all', label: 'All Employees' },
        ...employees.map(e => ({ value: e.id, label: e.name }))
    ], [employees]);

    return (
        <Card>
             <CardHeader>
                <CardTitle>Bonus Report</CardTitle>
                <CardDescription>Track and analyze all bonuses paid to employees.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="p-1 border rounded-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr,1fr,auto] gap-2 items-end">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                       <Select value={filters.dateRange} onValueChange={(v) => setFilters(f => ({...f, dateRange: v, customDate: undefined}))}>
                            <SelectTrigger>
                                <div className="flex items-center gap-2">
                                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Date" />
                                </div>
                            </SelectTrigger>
                            <SelectContent>
                                {dateRanges.map(dr => <SelectItem key={dr.value} value={dr.value}>{dr.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        {filters.dateRange === 'custom' && (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !filters.customDate && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {filters.customDate?.from ? (
                                            filters.customDate.to ? (
                                                `${format(filters.customDate.from, "LLL dd")} - ${format(filters.customDate.to, "LLL dd, yy")}`
                                            ) : (
                                                format(filters.customDate.from, "LLL dd, y")
                                            )
                                        ) : (
                                            <span>Pick a range</span>
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={filters.customDate?.from}
                                        selected={filters.customDate}
                                        onSelect={(range) => setFilters(f => ({...f, customDate: range}))}
                                        numberOfMonths={2}
                                    />
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                    <div className="w-full">
                       <DynamicEmployeeSelector
                           instanceId={employeeSelectorId}
                           options={employeeOptions}
                           value={filters.employeeId}
                           onChange={(v) => setFilters(f => ({...f, employeeId: v || 'all'}))}
                       />
                   </div>
                   <div className="flex items-center gap-2 justify-end">
                        <Button variant="ghost" onClick={resetFilters} size="sm">
                            <X className="mr-1 h-4 w-4" />
                            Reset
                        </Button>
                        <Button variant="outline" onClick={handleDownloadPdf} size="sm">
                            <FileDown className="mr-1 h-4 w-4" />
                            <span>Download</span>
                        </Button>
                    </div>
                </div>

                 <ScrollArea className="w-full h-[60vh]">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="p-1 text-xs">Date Paid</TableHead>
                                <TableHead className="p-1 text-xs">Employee</TableHead>
                                <TableHead className="p-1 text-xs">Pay Period</TableHead>
                                <TableHead className="p-1 text-xs">Bonus Caption</TableHead>
                                <TableHead className="p-1 text-xs text-right">Bonus Amount</TableHead>
                                <TableHead className="p-1 text-xs w-10"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSlipsWithBonus.length > 0 ? (
                                filteredSlipsWithBonus.map(slip => (
                                    <TableRow key={slip.id}>
                                        <TableCell className="p-1 text-xs">{format(new Date(slip.timestamp), 'dd/MM/yy, p')}</TableCell>
                                        <TableCell className="p-1">
                                            <div className="flex items-center gap-2 group">
                                                <Avatar className="h-5 w-5">
                                                    <AvatarImage src={slip.data.employee.avatarDataUrl || slip.data.employee.avatar} />
                                                    <AvatarFallback>{slip.data.employee.initials}</AvatarFallback>
                                                </Avatar>
                                                <span className="text-[11px] font-medium">{slip.data.employee.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="p-1 text-xs">{slip.data.payPeriod}</TableCell>
                                        <TableCell className="p-1 text-xs truncate max-w-24">{slip.data.bonus?.caption || '-'}</TableCell>
                                        <TableCell className="p-1 text-right font-mono text-xs">₹{(slip.data.bonus?.amount || 0).toLocaleString('en-IN')}</TableCell>
                                        <TableCell className="p-1">
                                            {slip.data.bonus?.caption && (
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6">
                                                            <FileText className="h-3 w-3" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent className="sm:max-w-md">
                                                        <DialogHeader>
                                                            <DialogTitle>Bonus Caption</DialogTitle>
                                                        </DialogHeader>
                                                        <div className="py-4 text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                                                            {slip.data.bonus.caption}
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No bonuses found for the selected filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
             <CardFooter className="flex justify-end items-center gap-2 bg-muted/50 p-1">
                <p className="font-semibold text-xs">Total Bonus:</p>
                <p className="font-bold text-sm font-mono">₹{totalBonusAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            </CardFooter>
        </Card>
    );
}
