
"use client";

import * as React from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, X, FileDown, Tag, CalendarDays, FileText, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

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
    const { employees, transactions, creditCategories, debitCategories } = React.useContext(EmployeeContext);
    const reportRef = React.useRef<HTMLDivElement>(null);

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
    
    const getDateRange = () => {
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
    };
    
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
    }, [transactions, filters, specialCategories]);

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
        const input = reportRef.current;
        if (!input) return;

        html2canvas(input, { scale: 2 }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`special-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
        });
    };

    return (
        <div className="flex flex-col gap-4">
             <div>
                <h1 className="text-2xl md:text-3xl font-bold font-headline">Special Category Report</h1>
                <p className="text-sm md:text-base text-muted-foreground">Track and analyze transactions from your special categories.</p>
            </div>
            
            <Card>
                <CardHeader>
                     <div className="flex flex-col sm:flex-row flex-wrap items-start gap-2">
                        <div className="flex-1 flex flex-wrap gap-2">
                            <Select value={filters.dateRange} onValueChange={(v) => setFilters(f => ({...f, dateRange: v, customDate: undefined}))}>
                                <SelectTrigger className="h-9 w-full min-w-[150px] sm:w-auto">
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
                                        <Button variant="outline" className={cn("w-full sm:w-auto justify-start text-left font-normal h-9", !filters.customDate && "text-muted-foreground")}>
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
                            <Select value={filters.categoryId} onValueChange={(v) => setFilters(f => ({...f, categoryId: v}))}>
                                <SelectTrigger className="h-9 w-full min-w-[150px] sm:w-auto">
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
                             <div className="w-full sm:w-auto flex-grow min-w-[200px] [&>div]:h-9">
                                <DynamicEmployeeSelector
                                    instanceId={employeeSelectorId}
                                    employees={employees}
                                    value={filters.employeeId}
                                    onChange={(v) => setFilters(f => ({...f, employeeId: v || 'all'}))}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 self-start">
                            <Button variant="ghost" size="icon" onClick={resetFilters} className="h-9 w-9 shrink-0">
                                <X className="h-4 w-4" />
                                <span className="sr-only">Reset Filters</span>
                            </Button>
                            <Button variant="outline" size="sm" onClick={handleDownloadPdf} className="h-9">
                                <FileDown className="mr-2 h-4 w-4" />
                                <span>Download</span>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                     <ScrollArea className="w-full">
                        <div ref={reportRef} className="p-4">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredTransactions.length > 0 ? (
                                        filteredTransactions.map(t => {
                                            const employee = employees.find(e => e.id === t.employeeId);
                                            return (
                                                <React.Fragment key={t.id}>
                                                    <Collapsible asChild>
                                                        <>
                                                            <TableRow>
                                                                <TableCell className="text-xs">{format(new Date(t.date), 'dd/MM/yy, p')}</TableCell>
                                                                <TableCell>
                                                                    {employee && (
                                                                        <CollapsibleTrigger className="w-full text-left">
                                                                            <div className="flex items-center gap-2 group">
                                                                                <Avatar className="h-6 w-6">
                                                                                    <AvatarImage src={employee.avatarDataUrl || employee.avatar} />
                                                                                    <AvatarFallback>{employee.initials}</AvatarFallback>
                                                                                </Avatar>
                                                                                <span className="text-sm font-medium">{employee.name}</span>
                                                                                {t.note && <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />}
                                                                            </div>
                                                                        </CollapsibleTrigger>
                                                                    )}
                                                                </TableCell>
                                                                <TableCell className="text-sm">{t.categoryName}</TableCell>
                                                                <TableCell className={cn("text-right font-mono", t.type === 'Credit' ? 'text-green-500' : 'text-red-500')}>
                                                                    {t.type === 'Credit' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                                                                </TableCell>
                                                            </TableRow>
                                                            {t.note && (
                                                                <CollapsibleContent asChild>
                                                                    <TableRow>
                                                                        <TableCell colSpan={4} className="py-0">
                                                                            <div className="flex items-center gap-2 text-xs text-muted-foreground p-2 bg-muted/50 rounded-md my-1">
                                                                                <FileText className="h-3 w-3 shrink-0" />
                                                                                <span className="whitespace-normal">{t.note}</span>
                                                                            </div>
                                                                        </TableCell>
                                                                    </TableRow>
                                                                </CollapsibleContent>
                                                            )}
                                                        </>
                                                    </Collapsible>
                                                </React.Fragment>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                No transactions found for the selected filters.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </ScrollArea>
                </CardContent>
                 <CardFooter className="flex justify-end items-center gap-4 bg-muted/50 p-3">
                    <p className="font-semibold">Total:</p>
                    <p className="font-bold text-lg font-mono">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </CardFooter>
            </Card>
        </div>
    );
}

    