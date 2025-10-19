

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
    
    const formatCurrency = (amount: number) => {
        return amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const handleDownload = async (slip: StoredCompanyPayslip) => {
        if (!slip.imageData) {
            toast({
                variant: 'destructive',
                title: 'Download Failed',
                description: 'No image data found for this payslip.',
            });
            return;
        }

        try {
            const response = await fetch(slip.imageData);
            const blob = await response.blob();
            const filename = `kl-${format(new Date(), 'yyMMdd-HHmm')}-company-slip-${slip.clientName}.jpg`;
            downloadFile(blob, filename);
        } catch (error) {
            console.error('Error downloading image:', error);
            toast({
                variant: 'destructive',
                title: 'Download Failed',
                description: 'Could not download the payslip image.',
            });
        }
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
                                        ₹{formatCurrency(slip.netPay)}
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
                                                    <Download className="mr-2 h-4 w-4" /> Download JPG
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
