

import * as React from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CompanyDetails, StoredCompanyPayslip } from '@/lib/types';
import Image from 'next/image';

type CompanyPayslipTemplateProps = {
    data: StoredCompanyPayslip;
    companyDetails: CompanyDetails | null;
}

const currencyFormatter = (amount: number) => {
    const formattedAmount = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
    return `₹${formattedAmount}`;
};

const formatDateSafe = (dateString: string | undefined, formatStr: string) => {
    if (!dateString) return 'N/A';
    try {
        const date = parseISO(dateString);
        if (isValid(date)) {
            return format(date, formatStr);
        }
    } catch (e) {
        // Fallback for non-ISO strings if necessary, or just return N/A
    }
    return 'N/A';
};


// --- Company Header ---
const CompanyHeader = ({ company }: { company: CompanyDetails | null }) => {
    if (!company) return null;
    return (
        <div className="flex items-center gap-4">
            {company.logo && <Image src={company.logo} alt="Company Logo" width={60} height={60} className="object-contain" />}
            <div>
                <h1 className="text-2xl font-bold">{company.name || 'Your Company'}</h1>
                <p className="text-xs">{company.address}</p>
                <div className="text-xs">
                    <span>{company.email}</span>
                    {(company.email && (company.mobile1 || company.mobile2)) && <span className="mx-1">|</span>}
                    <span>{company.mobile1}</span>
                    {(company.mobile1 && company.mobile2) && <span className="mx-1">|</span>}
                    <span>{company.mobile2}</span>
                </div>
            </div>
        </div>
    )
}

export function CompanyPayslipTemplate({ data, companyDetails }: CompanyPayslipTemplateProps) {
    const { clientName, payPeriod, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className="p-10 bg-white text-black font-sans shadow-lg h-full flex flex-col">
             <header className="flex justify-between items-start mb-10">
                <div>
                    <CompanyHeader company={companyDetails} />
                    <h2 className="text-4xl font-bold text-gray-800 mt-4">Payslip</h2>
                    <p className="text-gray-500">For {formatDateSafe(data.wagesFrom, 'MMMM yyyy')}</p>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Billed To</h3>
                    <p className="text-lg font-bold text-gray-800">{clientName}</p>
                    <p className="text-gray-600 mt-2">Pay Date: {formatDateSafe(data.payslipDate, 'dd MMMM yyyy')}</p>
                </div>
            </header>
            <section className="mb-10 flex-grow">
                <table className="w-full">
                    <thead className="border-b-2 border-gray-200">
                        <tr>
                            <th className="text-left font-semibold text-gray-500 uppercase p-3">Description</th>
                            <th className="text-right font-semibold text-gray-500 uppercase p-3">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {earnings.map((earning, i) => (
                             <tr key={i} className="border-b border-gray-100">
                                <td className="p-3">{earning.name} ({earning.hours}h @ {currencyFormatter(earning.rate)})</td>
                                <td className="text-right p-3 font-mono">{currencyFormatter(earning.total)}</td>
                            </tr>
                        ))}
                        {deductions.map((d, i) => (
                            <tr key={i} className="border-b border-gray-100">
                                <td className="p-3">{d.name}</td>
                                <td className="text-right p-3 font-mono text-red-600">-{currencyFormatter(d.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
             <footer className="mt-auto">
                <div className="flex justify-end">
                    <div className="w-1/2 space-y-2">
                        <div className="flex justify-between p-3 bg-gray-100 rounded-t-lg">
                            <span className="font-semibold">Gross Pay</span>
                            <span className="font-mono">{currencyFormatter(grossPay)}</span>
                        </div>
                        <div className="flex justify-between p-3 bg-gray-100">
                            <span className="font-semibold">Total Deductions</span>
                            <span className="font-mono text-red-600">-{currencyFormatter(totalDeductions)}</span>
                        </div>
                        <div className={cn("flex justify-between p-4 rounded-b-lg text-white", isNegative ? "bg-red-600" : "bg-blue-600")}>
                            <span className="text-lg font-bold">{isNegative ? 'Amount Due' : 'Net Pay'}</span>
                            <span className="text-lg font-bold font-mono">{currencyFormatter(Math.abs(netPay))}</span>
                        </div>
                    </div>
                </div>
                <div className="text-xs text-gray-400 mt-4 text-center">
                    Generated on: {formatDateSafe(createdAt, 'dd MMM yyyy, hh:mm a')}
                </div>
            </footer>
        </div>
    );
}
