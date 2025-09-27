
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
import { Calendar as CalendarIcon, X, Award, FileDown, CalendarDays, FileText, ChevronDown } from 'lucide-react';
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

export default function BonusReportPage() {
    const { employees, paymentSlips } = React.useContext(EmployeeContext);
    const reportRef = React.useRef<HTMLDivElement>(null);

    const [filters, setFilters] = React.useState({
        dateRange: 'thismonth' as string,
        customDate: undefined as DateRange | undefined,
        employeeId: 'all' as string,
    });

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
    }, [paymentSlips, filters]);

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
        const input = reportRef.current;
        if (!input) return;

        html2canvas(input, { scale: 2 }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`bonus-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
        });
    };

    return (
        <div className="flex flex-col gap-4">
             <div>
                <h1 className="text-2xl md:text-3xl font-bold font-headline">Bonus Report</h1>
                <p className="text-sm md:text-base text-muted-foreground">Track and analyze all bonuses paid to employees.</p>
            </div>
            
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row flex-wrap items-start gap-2">
                         <div className="flex-1 flex flex-col sm:flex-row flex-wrap gap-2">
                             <Select value={filters.dateRange} onValueChange={(v) => setFilters(f => ({...f, dateRange: v, customDate: undefined}))}>
                                <SelectTrigger className="h-9 w-full sm:w-auto">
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
                             <div className="w-full sm:w-auto flex-grow [&>div]:h-9">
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
                                        <TableHead>Date Paid</TableHead>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Pay Period</TableHead>
                                        <TableHead className="text-right">Bonus Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredSlipsWithBonus.length > 0 ? (
                                        filteredSlipsWithBonus.map(slip => (
                                            <React.Fragment key={slip.id}>
                                                <Collapsible asChild>
                                                    <>
                                                        <TableRow>
                                                            <TableCell className="text-xs">{format(new Date(slip.timestamp), 'dd/MM/yy, p')}</TableCell>
                                                            <TableCell>
                                                                <CollapsibleTrigger className="w-full text-left" disabled={!slip.data.bonus?.caption}>
                                                                    <div className="flex items-center gap-2 group">
                                                                        <Avatar className="h-6 w-6">
                                                                            <AvatarImage src={slip.data.employee.avatarDataUrl || slip.data.employee.avatar} />
                                                                            <AvatarFallback>{slip.data.employee.initials}</AvatarFallback>
                                                                        </Avatar>
                                                                        <span className="text-sm font-medium">{slip.data.employee.name}</span>
                                                                        {slip.data.bonus?.caption && (
                                                                            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                                                                        )}
                                                                    </div>
                                                                </CollapsibleTrigger>
                                                            </TableCell>
                                                            <TableCell className="text-sm">{slip.data.payPeriod}</TableCell>
                                                            <TableCell className="text-right font-mono">₹{(slip.data.bonus?.amount || 0).toLocaleString('en-IN')}</TableCell>
                                                        </TableRow>
                                                        {slip.data.bonus?.caption && (
                                                            <CollapsibleContent asChild>
                                                                <TableRow>
                                                                    <TableCell colSpan={4} className="py-0">
                                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground p-2 bg-muted/50 rounded-md my-1">
                                                                            <FileText className="h-3 w-3 shrink-0" />
                                                                            <span className="whitespace-normal">{slip.data.bonus.caption}</span>
                                                                        </div>
                                                                    </TableCell>
                                                                </TableRow>
                                                            </CollapsibleContent>
                                                        )}
                                                    </>
                                                </Collapsible>
                                            </React.Fragment>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                No bonuses found for the selected filters.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </ScrollArea>
                </CardContent>
                 <CardFooter className="flex justify-end items-center gap-4 bg-muted/50 p-3">
                    <p className="font-semibold">Total Bonus:</p>
                    <p className="font-bold text-lg font-mono">₹{totalBonusAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </CardFooter>
            </Card>
        </div>
    );
}
