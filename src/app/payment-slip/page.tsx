
"use client";

import * as React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, IndianRupee, FileImage, GalleryVertical, ChevronDown, Award } from 'lucide-react';
import Link from 'next/link';

const PaymentSlipPageComponent = () => {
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
                                <Label htmlFor="employee">Employee</Label>
                                {/* Employee Selector will be here */}
                                <Input id="employee" placeholder="Select an employee" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="payPeriod">Pay Period</Label>
                                <Input id="payPeriod" type="month" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Earnings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-3 gap-3">
                                 <div className="space-y-1.5">
                                    <Label htmlFor="hourlyRate">Hourly Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="hourlyRate" type="number" step="0.01" placeholder="0.00" className="pl-7"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="8-hour-rate">8-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="8-hour-rate" type="number" step="0.01" placeholder="0.00" className="pl-7"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="12-hour-rate">12-Hour Rate</Label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="12-hour-rate" type="number" step="0.01" placeholder="0.00" className="pl-7"/>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="hoursWorked">Total Hours Worked</Label>
                                <Input id="hoursWorked" type="number" step="0.01" placeholder="e.g. 208"/>
                            </div>
                             <div className="grid grid-cols-2 gap-4 items-end">
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusAmount">Bonus</Label>
                                    <div className="relative">
                                        <Award className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input id="bonusAmount" type="number" step="0.01" placeholder="0.00" className="pl-7"/>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="bonusCaption">Bonus Caption</Label>
                                    <Input id="bonusCaption" placeholder="e.g. Performance"/>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                 <CardTitle>Deductions</CardTitle>
                                 <div className="flex gap-2 self-end sm:self-center">
                                    <Button type="button" variant="outline" size="sm">
                                        <ChevronDown className="mr-2 h-4 w-4" /> Add Special
                                    </Button>
                                    <Button type="button" variant="outline" size="sm">
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Custom
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-center py-4 text-muted-foreground bg-muted/50 rounded-lg text-sm">No deductions to show.</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 space-y-2">
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Earnings:</span>
                                <span className="font-mono">₹0.00</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="font-medium">Total Deductions:</span>
                                <span className="font-mono text-red-500">- ₹0.00</span>
                            </div>
                            <Separator/>
                            <div className="flex justify-between items-center bg-primary/10 p-3 rounded-lg">
                                <h3 className="text-lg font-bold text-primary">Net Pay</h3>
                                <p className="text-xl font-bold text-primary font-mono">₹0.00</p>
                            </div>
                            <Button className="w-full">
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
