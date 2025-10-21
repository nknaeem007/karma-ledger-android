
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
    const { template } = data;

    const templates: { [key: string]: React.FC<{ data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }> } = {
        modern: ModernTemplate,
        classic: ClassicTemplate,
        minimalist: MinimalistTemplate,
        corporate: CorporateTemplate,
        creative: CreativeTemplate,
        elegant: ElegantTemplate,
    };
    
    const TemplateComponent = templates[template || 'modern'] || ModernTemplate;

    return (
        <div className="p-10 bg-white text-black font-sans shadow-lg h-full flex flex-col">
           <TemplateComponent data={data} companyDetails={companyDetails} />
        </div>
    );
}

const ModernTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <>
            <header className="flex justify-between items-start mb-10">
                <div>
                    <CompanyHeader company={companyDetails} />
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                    <h2 className="text-4xl font-bold text-gray-800">Payslip</h2>
                    <p className="text-gray-500">For {formatDateSafe(data.wagesFrom, 'MMMM yyyy')}</p>
                </div>
            </header>
            <div className="p-4 bg-gray-50 rounded-lg mb-8">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Billed To</h3>
                <p className="text-lg font-bold text-gray-800">{clientName}</p>
                <p className="text-gray-600 mt-2">Pay Date: {formatDateSafe(data.payslipDate, 'dd MMMM yyyy')}</p>
            </div>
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
        </>
    );
};


const ClassicTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className="border-4 border-double border-gray-700 p-8 h-full flex flex-col font-serif">
            <header className="text-center mb-8">
                {companyDetails?.logo && <Image src={companyDetails.logo} alt="Company Logo" width={80} height={80} className="object-contain mx-auto mb-4" />}
                <h1 className="text-3xl font-bold tracking-widest text-gray-800">{companyDetails?.name || 'Company Name'}</h1>
                <p className="text-sm text-gray-600">{companyDetails?.address}</p>
            </header>
            <h2 className="text-2xl text-center font-bold font-serif tracking-wider text-gray-700 mb-6">PAYMENT ADVICE</h2>
            
            <section className="mb-6 border-y-2 border-gray-400 py-4 text-sm">
                 <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                    <p><strong className="w-28 inline-block">BILLED TO:</strong> {clientName}</p>
                    <p><strong className="w-28 inline-block">PAYSLIP NO:</strong> {data.payslipNo || 'N/A'}</p>
                    <p><strong className="w-28 inline-block">WAGES PERIOD:</strong> {formatDateSafe(data.wagesFrom, 'dd/MM/yy')} - {formatDateSafe(data.wagesTo, 'dd/MM/yy')}</p>
                    <p><strong className="w-28 inline-block">PAY DATE:</strong> {formatDateSafe(data.payslipDate, 'dd/MM/yyyy')}</p>
                </div>
            </section>
            
            <section className="flex-grow mb-8">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b-2 border-gray-400">
                            <th className="text-left font-bold p-2">DESCRIPTION</th>
                            <th className="text-right font-bold p-2">AMOUNT</th>
                        </tr>
                    </thead>
                    <tbody>
                         {earnings.map((earning, i) => (
                             <tr key={`e-${i}`} className="border-b border-dotted">
                                <td className="p-2">{earning.name} ({earning.hours}h @ {currencyFormatter(earning.rate)}/hr)</td>
                                <td className="p-2 text-right font-mono">{currencyFormatter(earning.total)}</td>
                            </tr>
                        ))}
                         <tr className="border-b border-dotted font-bold">
                            <td className="p-2 text-right">Gross Pay</td>
                            <td className="p-2 text-right font-mono">{currencyFormatter(grossPay)}</td>
                        </tr>
                        {deductions.map((d, i) => (
                            <tr key={`d-${i}`} className="border-b border-dotted">
                                <td className="p-2">{d.name}</td>
                                <td className="p-2 text-right font-mono">-{currencyFormatter(d.amount)}</td>
                            </tr>
                        ))}
                         <tr className="border-b-2 border-gray-400 font-bold">
                            <td className="p-2 text-right">Total Deductions</td>
                            <td className="p-2 text-right font-mono">-{currencyFormatter(totalDeductions)}</td>
                        </tr>
                    </tbody>
                </table>
            </section>
            
            <footer className="mt-auto">
                <div className="flex justify-end">
                    <div className={cn("w-1/2 p-4 text-white font-bold", isNegative ? "bg-red-800" : "bg-gray-800")}>
                        <div className="flex justify-between text-xl">
                            <span>{isNegative ? 'AMOUNT DUE' : 'NET PAY'}</span>
                            <span className="font-mono">{currencyFormatter(Math.abs(netPay))}</span>
                        </div>
                    </div>
                </div>
                 <div className="text-xs text-gray-500 mt-4 text-center">
                    Generated on: {formatDateSafe(createdAt, 'dd MMMM yyyy, hh:mm a')}
                </div>
            </footer>
        </div>
    );
};


const MinimalistTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className="p-12 bg-white space-y-10 font-sans h-full flex flex-col">
            <header>
                <h1 className="text-3xl font-light tracking-wider mb-2">{companyDetails?.name || 'Company Name'}</h1>
                <p className="text-sm text-gray-500">Payslip for {formatDateSafe(data.wagesFrom, 'MMMM yyyy')}</p>
            </header>
            
            <section className="text-sm border-t pt-4">
                <p className="font-semibold text-base">{clientName}</p>
                <p className="text-gray-600">Pay Date: {formatDateSafe(data.payslipDate, 'dd.MM.yyyy')}</p>
            </section>

            <section className="flex-grow space-y-6 text-sm">
                <div>
                    <h3 className="font-semibold tracking-widest text-gray-500 uppercase mb-2">EARNINGS</h3>
                    <div className="space-y-1">
                        {earnings.map((earning, i) => (
                             <div key={i} className="flex justify-between items-center py-1">
                                <p>{earning.name} <span className="text-gray-500">({earning.hours}h)</span></p>
                                <p className="font-mono">{currencyFormatter(earning.total)}</p>
                            </div>
                        ))}
                    </div>
                </div>
                {deductions.length > 0 && (
                    <div>
                        <h3 className="font-semibold tracking-widest text-gray-500 uppercase mb-2">DEDUCTIONS</h3>
                        <div className="space-y-1">
                            {deductions.map((d, i) => (
                                <div key={i} className="flex justify-between items-center py-1">
                                    <p>{d.name}</p>
                                    <p className="font-mono text-red-600">-{currencyFormatter(d.amount)}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            <footer className="mt-auto border-t-2 pt-6 space-y-3">
                <div className="flex justify-between items-center text-sm">
                    <p className="text-gray-600">Gross Pay</p>
                    <p className="font-mono font-medium">{currencyFormatter(grossPay)}</p>
                </div>
                 <div className="flex justify-between items-center text-sm">
                    <p className="text-gray-600">Total Deductions</p>
                    <p className="font-mono font-medium">{currencyFormatter(totalDeductions)}</p>
                </div>
                <div className={cn("flex justify-between items-center text-lg font-semibold", isNegative ? "text-red-700" : "text-black")}>
                    <p>{isNegative ? 'Amount Due' : 'Net Pay'}</p>
                    <p className="font-mono">{currencyFormatter(Math.abs(netPay))}</p>
                </div>
            </footer>
        </div>
    );
};


const CorporateTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className="p-8 bg-white h-full flex flex-col font-sans">
             <header className="flex justify-between items-center pb-4 border-b-4 border-blue-800">
                {companyDetails?.logo && <Image src={companyDetails.logo} alt="Company Logo" width={100} height={40} className="object-contain" />}
                <h1 className="text-3xl font-bold text-blue-800 tracking-tight">PAYSLIP</h1>
            </header>

            <section className="grid grid-cols-3 gap-4 my-6 text-sm">
                <div>
                    <h3 className="font-bold text-gray-500">BILLED TO</h3>
                    <p className="font-semibold">{clientName}</p>
                </div>
                <div>
                    <h3 className="font-bold text-gray-500">PAY PERIOD</h3>
                    <p>{formatDateSafe(data.wagesFrom, 'dd/MM/yy')} - {formatDateSafe(data.wagesTo, 'dd/MM/yy')}</p>
                </div>
                <div className="text-right">
                    <h3 className="font-bold text-gray-500">PAYSLIP #</h3>
                    <p>{data.payslipNo || 'N/A'}</p>
                    <h3 className="font-bold text-gray-500 mt-2">PAY DATE</h3>
                    <p>{formatDateSafe(data.payslipDate, 'dd/MM/yyyy')}</p>
                </div>
            </section>
            
            <section className="flex-grow">
                 <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="text-left font-semibold text-gray-600 p-2">DESCRIPTION</th>
                            <th className="text-right font-semibold text-gray-600 p-2">HOURS</th>
                            <th className="text-right font-semibold text-gray-600 p-2">RATE</th>
                            <th className="text-right font-semibold text-gray-600 p-2">AMOUNT</th>
                        </tr>
                    </thead>
                    <tbody>
                        {earnings.map((earning, i) => (
                            <tr key={`e-${i}`} className="border-b">
                                <td className="p-2">{earning.name}</td>
                                <td className="p-2 text-right font-mono">{earning.hours}</td>
                                <td className="p-2 text-right font-mono">{currencyFormatter(earning.rate)}</td>
                                <td className="p-2 text-right font-mono">{currencyFormatter(earning.total)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {deductions.length > 0 && (
                    <table className="w-full text-sm mt-4">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="text-left font-semibold text-gray-600 p-2">DEDUCTIONS</th>
                                <th className="text-right font-semibold text-gray-600 p-2">AMOUNT</th>
                            </tr>
                        </thead>
                        <tbody>
                             {deductions.map((d, i) => (
                                <tr key={`d-${i}`} className="border-b">
                                    <td className="p-2">{d.name}</td>
                                    <td className="p-2 text-right font-mono">-{currencyFormatter(d.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

             <footer className="mt-auto pt-6 flex justify-end">
                <div className="w-1/2 space-y-1 text-sm">
                    <div className="flex justify-between p-2 bg-gray-100">
                        <span className="font-semibold">Gross Pay</span>
                        <span className="font-mono">{currencyFormatter(grossPay)}</span>
                    </div>
                     <div className="flex justify-between p-2 bg-gray-100">
                        <span className="font-semibold">Total Deductions</span>
                        <span className="font-mono text-red-500">-{currencyFormatter(totalDeductions)}</span>
                    </div>
                     <div className={cn("flex justify-between p-3 font-bold text-lg text-white", isNegative ? "bg-red-700" : "bg-blue-800")}>
                        <span>{isNegative ? 'Amount Due' : 'Net Pay'}</span>
                        <span className="font-mono">{currencyFormatter(Math.abs(netPay))}</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

const CreativeTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className={cn("p-10 h-full flex flex-col font-sans", isNegative ? "bg-red-50" : "bg-green-50")}>
            <header className="flex justify-between items-center mb-8">
                <div>
                     {companyDetails?.logo && <Image src={companyDetails.logo} alt="Company Logo" width={50} height={50} className="object-contain mb-2" />}
                    <h1 className="text-2xl font-bold">{companyDetails?.name}</h1>
                </div>
                <div className="text-right">
                    <p className="text-3xl font-light tracking-wider text-gray-500">INVOICE</p>
                    <p className="text-xs"># {data.payslipNo || 'N/A'}</p>
                </div>
            </header>
            
            <section className="grid grid-cols-2 gap-8 text-sm mb-10">
                <div>
                    <h3 className="text-gray-500 uppercase text-xs tracking-widest mb-2">Billed To</h3>
                    <p className="font-semibold">{clientName}</p>
                </div>
                 <div className="text-right">
                    <h3 className="text-gray-500 uppercase text-xs tracking-widest mb-1">Pay Date</h3>
                    <p className="font-medium">{formatDateSafe(data.payslipDate, 'MMMM dd, yyyy')}</p>
                     <h3 className="text-gray-500 uppercase text-xs tracking-widest mt-2 mb-1">Period</h3>
                    <p className="font-medium">{formatDateSafe(data.wagesFrom, 'MMM dd')} - {formatDateSafe(data.wagesTo, 'MMM dd, yyyy')}</p>
                </div>
            </section>

            <section className="flex-grow mb-8">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b-2 border-gray-400">
                            <th className="text-left font-semibold p-2">Item</th>
                            <th className="text-right font-semibold p-2">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                         {earnings.map((earning, i) => (
                            <tr key={`e-${i}`} className="border-b border-gray-200">
                                <td className="p-3">
                                    <p>{earning.name}</p>
                                    <p className="text-xs text-gray-500">{earning.hours} hours at {currencyFormatter(earning.rate)}/hour</p>
                                </td>
                                <td className="p-3 text-right font-mono">{currencyFormatter(earning.total)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                 {deductions.length > 0 && (
                    <table className="w-full text-sm mt-4">
                        <thead>
                            <tr className="border-b-2 border-gray-400">
                                <th className="text-left font-semibold p-2">Deductions</th>
                                <th className="text-right font-semibold p-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {deductions.map((d, i) => (
                                <tr key={`d-${i}`} className="border-b border-gray-200">
                                    <td className="p-3">{d.name}</td>
                                    <td className="p-3 text-right font-mono text-red-500">({currencyFormatter(d.amount)})</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
            
            <footer className="mt-auto flex justify-end">
                <div className="w-2/3 md:w-1/2 space-y-2 text-sm">
                    <div className="flex justify-between">
                        <p className="text-gray-600">Subtotal:</p>
                        <p className="font-mono">{currencyFormatter(grossPay)}</p>
                    </div>
                     <div className="flex justify-between">
                        <p className="text-gray-600">Deductions:</p>
                        <p className="font-mono">{currencyFormatter(totalDeductions)}</p>
                    </div>
                     <div className={cn("flex justify-between text-2xl font-bold mt-4 pt-2 border-t-2", isNegative ? "border-red-400 text-red-600" : "border-green-400 text-green-600")}>
                        <p>{isNegative ? "Due" : "Total"}</p>
                        <p className="font-mono">{currencyFormatter(Math.abs(netPay))}</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

const ElegantTemplate = ({ data, companyDetails }: { data: StoredCompanyPayslip, companyDetails: CompanyDetails | null }) => {
    const { clientName, earnings, deductions, grossPay, totalDeductions, netPay, createdAt } = data;
    const isNegative = netPay < 0;

    return (
        <div className="p-12 bg-white h-full flex flex-col font-serif" style={{ color: '#3D4852' }}>
            <header className="text-center mb-12">
                 {companyDetails?.logo && <Image src={companyDetails.logo} alt="Company Logo" width={60} height={60} className="object-contain mx-auto mb-4 rounded-full" />}
                <h1 className="text-4xl font-thin tracking-widest uppercase">{companyDetails?.name || 'Company Name'}</h1>
                <p className="text-sm tracking-wider">{companyDetails?.address}</p>
            </header>
            
            <div className="flex justify-between items-start mb-10">
                <div>
                    <h2 className="text-lg font-semibold mb-2">Payslip</h2>
                    <p className="text-sm"><span className="text-gray-500">To:</span> {clientName}</p>
                </div>
                <div className="text-right text-sm">
                    <p><span className="text-gray-500">Date:</span> {formatDateSafe(data.payslipDate, 'MMMM d, yyyy')}</p>
                    <p><span className="text-gray-500">Period:</span> {formatDateSafe(data.wagesFrom, 'MMM d')} - {formatDateSafe(data.wagesTo, 'MMM d, yyyy')}</p>
                </div>
            </div>

            <section className="flex-grow mb-10">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-gray-300">
                            <th className="text-left font-semibold p-3 tracking-wider">SERVICE</th>
                            <th className="text-right font-semibold p-3 tracking-wider">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                         {earnings.map((earning, i) => (
                            <tr key={`e-${i}`} className="border-b border-gray-200">
                                <td className="p-3">
                                    <p className="font-medium">{earning.name}</p>
                                    <p className="text-xs text-gray-500">{earning.hours}h @ {currencyFormatter(earning.rate)}/hr</p>
                                </td>
                                <td className="p-3 text-right font-mono">{currencyFormatter(earning.total)}</td>
                            </tr>
                        ))}
                         {deductions.map((d, i) => (
                            <tr key={`d-${i}`} className="border-b border-gray-200">
                                <td className="p-3">{d.name}</td>
                                <td className="p-3 text-right font-mono text-red-500">-{currencyFormatter(d.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
            
            <footer className="mt-auto">
                <div className="flex justify-end">
                    <div className="w-2/5 space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Subtotal</span>
                            <span className="font-mono">{currencyFormatter(grossPay)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Deductions</span>
                            <span className="font-mono">-{currencyFormatter(totalDeductions)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-xl border-t-2 border-gray-300 mt-3 pt-3">
                            <span>{isNegative ? 'Balance Due' : 'Net Total'}</span>
                            <span className="font-mono">{currencyFormatter(Math.abs(netPay))}</span>
                        </div>
                    </div>
                </div>
                <p className="text-center text-xs text-gray-400 mt-10">Thank you for your business.</p>
            </footer>
        </div>
    );
};
