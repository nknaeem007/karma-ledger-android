
"use client";

import * as React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, IndianRupee, FileImage, GalleryVertical, Award, ShieldCheck, Tag, Loader2, Download } from 'lucide-react';
import Link from 'next/link';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import type { Employee, DeductionItem, PaymentSlipData, SlipStatus } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format } from 'date-fns';

const DynamicEmployeeSelector = dynamic(() => import('@/components/client/EmployeeSelector'), { ssr: false });

const DEDUCTION_TYPE = {
    DEBIT: 'Existing Debit',
    SPECIAL: 'Special Deduction'
};

const PaymentSlipPageComponent = () => {
    
    const employeeSelectorId = React.useId();

    return (
        <div>
             <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-4">
                <div>
                    <h1 className="text-2xl font-bold font-headline">Generate Payment Slip</h1>
                    <p className="text-sm text-muted-foreground">Create and calculate employee payment slips.</p>
                </div>
                <Link href="/gallery" passHref>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                        <GalleryVertical className="mr-2 h-4 w-4" />
                        Gallery
                    </Button>
                </Link>
            </div>
            
             <div className="max-w-2xl mx-auto">
                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Employee & Period</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor={employeeSelectorId}>Employee</Label>
                                <DynamicEmployeeSelector
                                    instanceId={employeeSelectorId}
                                    options={[]}
                                    value={''}
                                    onChange={() => {}}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="payPeriod">Pay Period</Label>
                                <Input id="payPeriod" type="month" value={format(new Date(), 'yyyy-MM')} onChange={() => {}} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Earnings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" placeholder="0.00" className="pl-7" value={0} onChange={() => {}} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8-hour-rate">8-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="8-hour-rate" type="number" readOnly value={(0).toFixed(2)} className="pl-7 bg-muted" />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12-hour-rate">12-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="12-hour-rate" type="number" readOnly value={(0).toFixed(2)} className="pl-7 bg-muted" />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="hoursWorked">Total Hours Worked</Label>
                                <Input id="hoursWorked" type="number" step="0.01" placeholder="e.g. 208" value={0} onChange={() => {}} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 items-end">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" placeholder="0.00" className="pl-7" value={0} onChange={() => {}} />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption">Bonus Caption</Label>
                                    <Input id="bonusCaption" placeholder="e.g. Performance" value={""} onChange={() => {}} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <CardTitle>Deductions</CardTitle>
                                <div className="flex gap-2 self-end sm:self-center">
                                    <Button type="button" variant="outline" size="sm" onClick={() => {}}>
                                        <Tag className="mr-2 h-4 w-4" /> Add Special
                                    </Button>
                                    <Button type="button" variant="outline" size="sm" onClick={() => {}}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Custom
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {/* Deductions list would be mapped here */}
                            <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions to show.</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 space-y-2">
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Earnings:</span>
                                <span className="font-mono">₹{ (0).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                             <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Bonus:</span>
                                <span className="font-mono">₹{ (0).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Deductions:</span>
                                <span className="font-mono text-red-500">- ₹{ (0).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</span>
                            </div>
                            <Separator/>
                            <div className={cn("flex justify-between items-center p-3 rounded-lg", (0) < 0 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-primary/10')}>
                                <h3 className={cn("text-lg font-bold", (0) < 0 ? 'text-red-600' : 'text-primary')}>Net Pay</h3>
                                <p className={cn("text-xl font-bold font-mono", (0) < 0 ? 'text-red-600' : 'text-primary')}>₹{ (0).toLocaleString('en-IN', {minimumFractionDigits: 2}) }</p>
                            </div>
                            <Button className="w-full" disabled>
                                <FileImage className="mr-2 h-4 w-4" />
                                Generate & Save JPG
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export default React.memo(PaymentSlipPageComponent);
