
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
import { Calendar as CalendarIcon, X, FileDown, Tag, CalendarDays, FileText } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { Badge } from '@/components/ui/badge';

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

export default function SpecialReportPage() {
    const { employees } = useEmployeeContext();
    const { transactions } = useTransactionContext();
    const { creditCategories, debitCategories, companyDetails } = useSettingsContext();

    const [filters, setFilters] = React.useState({
        dateRange: 'thismonth' as string,
        customDate: undefined as DateRange | undefined,
        categoryId: 'all' as string,
        employeeId: 'all' as string,
    });

    const specialCategories = React.useMemo(() => {
        if (!creditCategories || !debitCategories) return [];
        return [...creditCategories, ...debitCategories].filter(c => c.isSpecial);
    }, [creditCategories, debitCategories]);
    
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
    
    const filteredTransactions = React.useMemo(() => {
        if (!transactions || !specialCategories) return [];
        const { from, to } = getDateRange();
        
        return transactions
            .filter(t => {
                const isSpecial = specialCategories.some(sc => sc.id === t.categoryId);
                if (!isSpecial || t.isDiscarded) return false;
                
                if (filters.categoryId !== 'all' && t.categoryId !== filters.categoryId) return false;
                if (filters.employeeId !== 'all' && t.employeeId !== filters.employeeId) return false;
                
                const transactionDate = new Date(t.date);
                const toDate = to ? new Date(to.getTime() + 24 * 60 * 60 * 1000 - 1) : null;
                if (from && transactionDate < from) return false;
                if (toDate && transactionDate > toDate) return false;
                
                return true;
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, filters, specialCategories, getDateRange]);

    const totalAmount = React.useMemo(() => 
        filteredTransactions.reduce((sum, t) => sum + t.amount, 0)
    , [filteredTransactions]);

    const employeeSelectorId = React.useId();
    
    const resetFilters = () => {
        setFilters({
            dateRange: 'thismonth',
            customDate: undefined,
            categoryId: 'all',
            employeeId: 'all',
        });
    };
    
    const handleDownloadPdf = () => {
        const doc = new jsPDF();
        const { from, to } = getDateRange();

        // Header
        doc.setFontSize(18);
        doc.text("Special Category Report", 14, 22);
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
            head: [['Date & Time', 'Employee', 'Category', 'Note', 'Amount (INR)']],
            body: filteredTransactions.map(t => {
                const employee = employees.find(e => e.id === t.employeeId);
                const categoryWithCounter = t.categoryInstanceCount ? `${t.categoryName} #${t.categoryInstanceCount}` : t.categoryName;
                return [
                    format(new Date(t.date), 'dd/MM/yy, p'),
                    employee?.name || 'N/A',
                    categoryWithCounter || 'N/A',
                    t.note || '-',
                    `${t.type === 'Credit' ? '+' : '-'} ${t.amount.toLocaleString('en-IN')}`
                ];
            }),
            foot: [['Total', '', '', '', totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })]],
            footStyles: { fontStyle: 'bold' },
            theme: 'striped',
            headStyles: { fillColor: [34, 48, 62] },
            didDrawPage: (data: any) => {
                // Footer
                const str = `Page ${doc.internal.pages.length - 1}`;
                doc.setFontSize(10);
                const pageSize = doc.internal.pageSize;
                const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
                doc.text(str, data.settings.margin.left, pageHeight - 10);
            }
        });

        doc.save(`special-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    };

    const employeeOptions = React.useMemo(() => [
        { value: 'all', label: 'All Employees' },
        ...employees.map(e => ({ value: e.id, label: e.name }))
    ], [employees]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Special Category Report</CardTitle>
                <CardDescription>Track and analyze transactions from your special categories.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="p-4 border rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr,1fr,1fr,auto] gap-4 items-end">
                    <div className="flex flex-col sm:flex-row gap-2">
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
                                    <Button variant="outline" className={cn("w-full sm:w-auto justify-start text-left font-normal", !filters.customDate && "text-muted-foreground")}>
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
                    <Select value={filters.categoryId} onValueChange={(v) => setFilters(f => ({...f, categoryId: v}))}>
                        <SelectTrigger>
                            <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <SelectValue placeholder="Category" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Special</SelectItem>
                            {specialCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <div className="w-full">
                        <DynamicEmployeeSelector
                            instanceId={employeeSelectorId}
                            options={employeeOptions}
                            value={filters.employeeId}
                            onChange={(v) => setFilters(f => ({...f, employeeId: v || 'all'}))}
                        />
                    </div>
                    <div className="flex items-center gap-2 justify-end">
                        <Button variant="ghost" onClick={resetFilters}>
                            <X className="mr-2 h-4 w-4" /> Reset
                        </Button>
                        <Button variant="outline" onClick={handleDownloadPdf}>
                            <FileDown className="mr-2 h-4 w-4" />
                            <span>Download</span>
                        </Button>
                    </div>
                </div>
                
                 <ScrollArea className="w-full h-96">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Note</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead className="w-12"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredTransactions.length > 0 ? (
                                filteredTransactions.map(t => {
                                    const employee = employees.find(e => e.id === t.employeeId);
                                    return (
                                        <TableRow key={t.id}>
                                            <TableCell className="text-xs">{format(new Date(t.date), 'dd/MM/yy, p')}</TableCell>
                                            <TableCell>
                                                {employee && (
                                                    <div className="flex items-center gap-2 group">
                                                        <Avatar className="h-6 w-6">
                                                            <AvatarImage src={employee.avatarDataUrl || employee.avatar} />
                                                            <AvatarFallback>{employee.initials}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm font-medium">{employee.name}</span>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span>{t.categoryName}</span>
                                                    {t.categoryInstanceCount && (
                                                        <Badge variant="outline" className="py-0.5 px-1.5 text-[10px] whitespace-nowrap bg-yellow-200 text-yellow-800 border-yellow-300">
                                                            #{t.categoryInstanceCount}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm">{t.note}</TableCell>
                                            <TableCell className={cn("text-right font-mono", t.type === 'Credit' ? 'text-green-500' : 'text-red-500')}>
                                                {t.type === 'Credit' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                                            </TableCell>
                                            <TableCell>
                                                {t.note && (
                                                    <Dialog>
                                                        <DialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                                <FileText className="h-4 w-4" />
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent className="sm:max-w-md">
                                                            <DialogHeader>
                                                                <DialogTitle>Transaction Note</DialogTitle>
                                                            </DialogHeader>
                                                            <div className="py-4 text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                                                                {t.note}
                                                            </div>
                                                        </DialogContent>
                                                    </Dialog>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No transactions found for the selected filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
             <CardFooter className="flex justify-end items-center gap-4 bg-muted/50 p-3">
                <p className="font-semibold">Total:</p>
                <p className="font-bold text-lg font-mono">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            </CardFooter>
        </Card>
    );
}
