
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
import { Calendar as CalendarIcon, X, Award, FileDown, Filter, User, CalendarDays } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';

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
                if (from && slipDate < from) return false;
                if (to && slipDate > to) return false;
                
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
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div className="flex flex-wrap items-center gap-2 w-full">
                           <div className="flex items-center gap-2 border rounded-lg p-1.5 w-full sm:w-auto flex-grow sm:flex-grow-0">
                                <div className="w-full sm:w-36">
                                     <Select value={filters.dateRange} onValueChange={(v) => setFilters(f => ({...f, dateRange: v, customDate: undefined}))}>
                                        <SelectTrigger className="w-full h-8 border-none bg-transparent shadow-none">
                                            <div className="flex items-center gap-2">
                                                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                                                <SelectValue placeholder="Date" />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {dateRanges.map(dr => <SelectItem key={dr.value} value={dr.value}>{dr.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                
                                {filters.dateRange === 'custom' && (
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="ghost" className={cn("w-full sm:w-auto h-8 justify-start text-left font-normal", !filters.customDate && "text-muted-foreground")}>
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {filters.customDate?.from ? (
                                                    filters.customDate.to ? (
                                                        `${format(filters.customDate.from, "LLL dd")} - ${format(filters.customDate.to, "LLL dd")}`
                                                    ) : (
                                                        format(filters.customDate.from, "LLL dd, y")
                                                    )
                                                ) : (
                                                    <span className="hidden sm:inline">Pick range</span>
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

                             <div className="flex items-center gap-2 border rounded-lg p-1.5 w-full sm:w-auto flex-grow">
                                <div className="w-full sm:w-48 [&>div]:h-8 [&>div]:border-none [&>div]:bg-transparent [&>div]:shadow-none">
                                    <DynamicEmployeeSelector
                                        instanceId={employeeSelectorId}
                                        employees={employees}
                                        value={filters.employeeId}
                                        onChange={(v) => setFilters(f => ({...f, employeeId: v || 'all'}))}
                                    />
                                </div>
                            </div>
                        </div>

                         <div className="flex gap-2 self-end sm:self-center">
                            <Button variant="ghost" size="icon" onClick={resetFilters} className="h-9 w-9">
                                <X className="h-4 w-4" />
                                <span className="sr-only">Reset Filters</span>
                            </Button>
                            
                            <Button variant="outline" size="sm" onClick={handleDownloadPdf} className="h-9">
                                <FileDown className="mr-2 h-4 w-4" />
                                <span className="hidden sm:inline">Download</span>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent ref={reportRef}>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date Paid</TableHead>
                                <TableHead>Employee</TableHead>
                                <TableHead>Pay Period</TableHead>
                                <TableHead>Bonus Caption</TableHead>
                                <TableHead className="text-right">Bonus Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSlipsWithBonus.length > 0 ? (
                                filteredSlipsWithBonus.map(slip => (
                                    <TableRow key={slip.id}>
                                        <TableCell className="text-xs">{format(new Date(slip.timestamp), 'dd/MM/yy, p')}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-6 w-6">
                                                    <AvatarImage src={slip.data.employee.avatarDataUrl || slip.data.employee.avatar} />
                                                    <AvatarFallback>{slip.data.employee.initials}</AvatarFallback>
                                                </Avatar>
                                                <span className="text-sm font-medium">{slip.data.employee.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm">{slip.data.payPeriod}</TableCell>
                                        <TableCell className="text-sm text-muted-foreground">{slip.data.bonus?.caption || 'Bonus'}</TableCell>
                                        <TableCell className="text-right font-mono">₹{(slip.data.bonus?.amount || 0).toLocaleString('en-IN')}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No bonuses found for the selected filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardFooter className="flex justify-end items-center gap-4 bg-muted/50 p-3">
                    <p className="font-semibold">Total Bonus:</p>
                    <p className="font-bold text-lg font-mono">₹{totalBonusAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </CardFooter>
            </Card>
        </div>
    );
}
