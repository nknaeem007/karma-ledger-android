
import * as React from 'react';
import { format } from 'date-fns';
import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Employee } from '@/lib/types';
import Image from 'next/image';


export type CompanyDetails = {
    name: string;
    email: string;
    mobile1: string;
    mobile2: string;
    address: string;
    logo?: string;
}

export type DeductionItem = {
    name: string;
    amount: number;
    type: 'Existing Debit' | 'Special Deduction' | 'Custom Deduction' | 'Dues';
    categoryId?: string;
};

export type PaymentSlipData = {
    company: CompanyDetails | null;
    employee: Employee;
    payPeriod: string;
    earnings: {
        description: string;
        hours: number;
        rate: number;
        total: number;
    };
    bonus?: {
        amount: number;
        caption?: string;
    };
    deductions: DeductionItem[];
    totals: {
          earnings: number;
          bonus: number;
          deductions: number;
          net: number;
    };
    generationDate?: string;
    signatureData?: string;
    signatureTimestamp?: string;
    remark?: string;
}

type PaymentSlipTemplateProps = {
    data: PaymentSlipData;
    templateId: string;
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
});

const formatDate = (dateString: string) => {
    // Input format is "YYYY-MM"
    const [year, month] = dateString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return format(date, 'MMMM yyyy');
}

const DeductionName = ({ deduction }: { deduction: DeductionItem }) => {
    return deduction.name;
};

const MinusStamp = () => (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="border-8 border-red-500 text-red-500 rounded-lg p-8 transform -rotate-12 opacity-20">
            <h1 className="text-9xl font-black tracking-widest">MINUS</h1>
        </div>
    </div>
);

export function PaymentSlipTemplate({ data, templateId }: PaymentSlipTemplateProps) {

    const printStyles = `
        @media print {
            @page { 
                size: A4;
                margin: 0;
            }
            body { 
                -webkit-print-color-adjust: exact; 
                print-color-adjust: exact;
                margin: 0;
                padding: 0;
            }
            .thermal-70mm {
                width: 70mm;
                font-size: 10px;
                padding: 5mm;
            }
            .a4-page {
                width: 210mm;
                height: 297mm;
                padding: 15mm;
                box-sizing: border-box;
                border: none !important;
                box-shadow: none !important;
            }
        }
        .thermal-70mm {
            font-family: 'Courier New', Courier, monospace;
        }
    `;

    const templates: { [key: string]: React.ReactNode } = {
        modern: <ModernTemplate data={data} />,
        classic: <ClassicTemplate data={data} />,
        minimalist: <MinimalistTemplate data={data} />,
        corporate: <CorporateTemplate data={data} />,
        creative: <CreativeTemplate data={data} />,
        elegant: <ElegantTemplate data={data} />,
        thermal: <ThermalTemplate data={data} />,
    };

    const isThermal = templateId === 'thermal';
    const isNegative = data.totals.net < 0;

    return (
        <>
            <style>{printStyles}</style>
            <div className={cn(
                "bg-white text-black font-sans relative",
                isThermal ? 'thermal-70mm' : 'a4-page border shadow-lg'
            )}>
                {isNegative && !isThermal && <MinusStamp />}
                {templates[templateId] || <ModernTemplate data={data} />}
            </div>
        </>
    )
}

// --- Company Header ---
const CompanyHeader = ({ company, className }: { company: CompanyDetails | null, className?: string }) => {
    if (!company) return null;
    return (
        <div className={cn("flex items-center gap-4", className)}>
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

const EarningDetails = ({ earnings, simple = false }: { earnings: PaymentSlipData['earnings'], simple?: boolean}) => {
    const formattedRate = currencyFormatter.format(earnings.rate);

    if (simple) {
         return <span>Salary ({earnings.hours} hrs @ {formattedRate}/hr)</span>
    }
    
    const rate8hr = earnings.rate * 8;
    const rate12hr = earnings.rate * 12;
    const formattedRate8hr = currencyFormatter.format(rate8hr);
    const formattedRate12hr = currencyFormatter.format(rate12hr);
    
    return (
      <div className="flex flex-col">
        <span>Salary ({earnings.hours} hrs @ {formattedRate}/hr)</span>
        <span className="text-gray-500 text-[10px] ml-1">
          (8hr: {formattedRate8hr}, 12hr: {formattedRate12hr})
        </span>
      </div>
    );
}

// --- Signature Footer ---
const SignatureFooter = ({ data }: { data: PaymentSlipData }) => {
    if (!data.signatureData) return null;

    return (
        <div className="pt-10 mt-auto text-xs">
            <div className="inline-block">
                <Image src={data.signatureData} alt="Signature" width={120} height={60} />
                <div className="border-t border-gray-400 mt-1 pt-1">
                    <p>Employee Signature</p>
                    {data.signatureTimestamp && <p>{format(new Date(data.signatureTimestamp), 'dd/MM/yyyy, hh:mm a')}</p>}
                    {data.remark && <p>Remark: {data.remark}</p>}
                </div>
            </div>
        </div>
    );
};

// --- A4 Templates ---

const ModernTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    return (
        <div className="border-l-8 border-primary p-10 shadow-lg bg-gray-50 rounded-lg h-full flex flex-col">
            <header className="flex justify-between items-start mb-10">
                <div>
                    {company ? <CompanyHeader company={company} /> : <div className="p-2 bg-primary text-white rounded-full"><Wallet size={32} /></div>}
                    <h2 className="text-4xl font-bold text-gray-800 mt-4">Payslip</h2>
                    <p className="text-gray-500">For {formatDate(payPeriod)}</p>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Employee Details</h3>
                    <p className="text-lg font-bold text-gray-800">{employee.name}</p>
                    <p className="text-gray-600">{employee.company} - {employee.group}</p>
                    <p className="text-gray-600 mt-2">Pay Date: {format(new Date(), 'dd MMMM yyyy')}</p>
                </div>
            </header>
            <section className="mb-10 flex-grow">
                <table className="w-full">
                    <thead className="border-b-2 border-gray-200">
                        <tr>
                            <th className="text-left font-semibold text-gray-500 uppercase p-3">Description</th>
                            <th className="text-right font-semibold text-gray-500 uppercase p-3">Earnings</th>
                            <th className="text-right font-semibold text-gray-500 uppercase p-3">Deductions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b border-gray-100">
                            <td className="p-3"><EarningDetails earnings={earnings} /></td>
                            <td className="text-right p-3 font-mono">{currencyFormatter.format(earnings.total)}</td>
                            <td className="text-right p-3 font-mono"></td>
                        </tr>
                         {bonus && bonus.amount > 0 && (
                            <tr className="border-b border-gray-100">
                                <td className="p-3">{bonus.caption || 'Bonus'}</td>
                                <td className="text-right p-3 font-mono">{currencyFormatter.format(bonus.amount)}</td>
                                <td className="text-right p-3 font-mono"></td>
                            </tr>
                        )}
                        {deductions.map((d, i) => (
                            <tr key={i} className="border-b border-gray-100">
                                <td className="p-3"><DeductionName deduction={d} /></td>
                                <td className="text-right p-3 font-mono"></td>
                                <td className="text-right p-3 font-mono">-{currencyFormatter.format(d.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
            <footer className="flex justify-between items-end">
                <div>
                    <div className="text-xs text-gray-400">
                        {generationDate && <p>Generated on: {format(new Date(generationDate), 'dd MMM yyyy, hh:mm a')}</p>}
                    </div>
                    <SignatureFooter data={data} />
                </div>
                <div className="w-1/2">
                    <div className="flex justify-between p-3 bg-gray-100 rounded-t-lg">
                        <span className="font-semibold">Total Earnings</span>
                        <span className="font-mono">{currencyFormatter.format(totals.earnings + totals.bonus)}</span>
                    </div>
                     <div className="flex justify-between p-3 bg-gray-100">
                        <span className="font-semibold">Total Deductions</span>
                        <span className="font-mono text-red-600">-{currencyFormatter.format(totals.deductions)}</span>
                    </div>
                    <div className={cn("flex justify-between p-4 rounded-b-lg", isNegative ? "bg-red-600 text-white" : "bg-primary text-white")}>
                        <span className="text-lg font-bold">{isNegative ? 'Amount Due' : 'Net Pay'}</span>
                        <span className="text-lg font-bold font-mono">{currencyFormatter.format(Math.abs(totals.net))}</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

const ClassicTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    return (
        <div className="p-10 border-4 border-double border-gray-700 h-full flex flex-col">
            <header className="text-center mb-10">
                <CompanyHeader company={company} className="mb-4 justify-center"/>
                <h1 className="text-3xl font-serif font-bold tracking-widest text-gray-800">PAYMENT ADVICE</h1>
            </header>
            <section className="mb-6 border-y border-gray-400 py-4">
                 <div className="grid grid-cols-2 gap-4">
                    <p><strong className="w-24 inline-block">EMPLOYEE:</strong> {employee.name}</p>
                    <p><strong className="w-24 inline-block">PAY PERIOD:</strong> {formatDate(payPeriod)}</p>
                    <p><strong className="w-24 inline-block">DEPARTMENT:</strong> {employee.group}</p>
                    <p><strong className="w-24 inline-block">PAY DATE:</strong> {format(new Date(), 'dd/MM/yyyy')}</p>
                </div>
            </section>
            <section className="grid grid-cols-2 gap-10 flex-grow">
                <div>
                     <h3 className="font-bold font-serif border-b border-gray-400 mb-2 pb-1">Earnings</h3>
                     <div className="flex justify-between">
                         <span className="text-sm"><EarningDetails earnings={earnings} /></span>
                         <span className="font-mono">{currencyFormatter.format(earnings.total)}</span>
                     </div>
                     {bonus && bonus.amount > 0 && (
                        <div className="flex justify-between">
                           <span className="text-sm">{bonus.caption || 'Bonus'}</span>
                           <span className="font-mono">{currencyFormatter.format(bonus.amount)}</span>
                       </div>
                     )}
                </div>
                <div>
                    <h3 className="font-bold font-serif border-b border-gray-400 mb-2 pb-1">Deductions</h3>
                    {deductions.map((d, i) => (
                         <div key={i} className="flex justify-between">
                             <span><DeductionName deduction={d} /></span>
                             <span className="font-mono">{currencyFormatter.format(d.amount)}</span>
                         </div>
                    ))}
                </div>
            </section>
            <section className="mt-auto pt-4">
                <div className="flex justify-between items-end">
                    <div>
                        <div className="text-xs text-gray-500">
                            {generationDate && <p>Generated on: {format(new Date(generationDate), 'dd/MM/yyyy hh:mm a')}</p>}
                        </div>
                        <SignatureFooter data={data} />
                    </div>
                    <div className="w-1/3 space-y-2 border-t-4 border-double border-gray-700 pt-4">
                        <div className="flex justify-between"><span>Gross Pay:</span> <span className="font-mono">{currencyFormatter.format(totals.earnings + totals.bonus)}</span></div>
                        <div className="flex justify-between"><span>Deductions:</span> <span className="font-mono">{currencyFormatter.format(totals.deductions)}</span></div>
                        <div className="flex justify-between font-bold text-lg border-t border-gray-400 pt-2 mt-2">
                            <span>{isNegative ? 'Amount Due:' : 'Net Pay:'}</span>
                            <span className={cn("font-mono", isNegative && "text-red-600")}>{currencyFormatter.format(Math.abs(totals.net))}</span>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

const MinimalistTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    return (
        <div className="p-12 bg-white space-y-8 font-sans h-full flex flex-col">
            <header className="flex justify-between items-start">
                 <div className="flex items-center gap-4">
                    {company?.logo && <Image src={company.logo} alt="Company Logo" width={40} height={40} className="object-contain" />}
                    <div>
                        <h1 className="text-xl font-semibold">{company?.name || 'Payment Slip'}</h1>
                        <p className="text-sm text-gray-500">{formatDate(payPeriod)}</p>
                    </div>
                </div>
                <CompanyHeader company={company} className="text-right text-xs" />
            </header>
            <div className="text-sm">
                <p className="font-semibold">{employee.name}</p>
                <p className="text-gray-600">{employee.company} - {employee.group}</p>
            </div>
            <div className="flex-grow space-y-4">
                <div>
                    <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Gross Earnings</span>
                        <span className="font-medium">{currencyFormatter.format(totals.earnings + totals.bonus)}</span>
                    </div>
                    {earnings.hours > 0 && 
                        <div className="flex justify-between py-1 pl-4">
                            <span className="text-gray-500 text-xs"><EarningDetails earnings={earnings} /></span>
                            <span className="font-medium text-xs">{currencyFormatter.format(earnings.total)}</span>
                        </div>
                    }
                    {bonus && bonus.amount > 0 && (
                        <div className="flex justify-between py-1 pl-4">
                            <span className="text-gray-500 text-xs">{bonus.caption || 'Bonus'}</span>
                            <span className="font-medium text-xs">{currencyFormatter.format(bonus.amount)}</span>
                        </div>
                    )}
                </div>
                <div>
                     <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Deductions</span>
                        <span className="font-medium text-red-600">-{currencyFormatter.format(totals.deductions)}</span>
                    </div>
                    {deductions.map((d, i) => (
                        <div key={i} className="flex justify-between py-1 pl-4">
                            <span className="text-gray-500 text-xs"><DeductionName deduction={d} /></span>
                            <span className="font-medium text-xs">{currencyFormatter.format(d.amount)}</span>
                        </div>
                    ))}
                </div>
                 <SignatureFooter data={data} />
            </div>
            <div className={cn("flex justify-between items-center p-4 rounded-md mt-auto", isNegative ? "bg-red-100" : "bg-gray-100")}>
                <h2 className={cn("text-lg font-semibold", isNegative && "text-red-700")}>{isNegative ? 'Amount Due' : 'Net Pay'}</h2>
                <p className={cn("text-xl font-bold font-mono", isNegative && "text-red-700")}>{currencyFormatter.format(Math.abs(totals.net))}</p>
            </div>
            <footer className="text-center text-xs text-gray-400">
                 {generationDate && <p>Generated on {format(new Date(generationDate), 'PPp')}</p>}
            </footer>
        </div>
    );
};

const CorporateTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
     return (
        <div className="p-8 bg-gray-50 h-full flex flex-col">
            <div className="bg-blue-800 text-white p-4 rounded-t-lg flex justify-between items-center">
                 <CompanyHeader company={company} className="text-white"/>
                <p className="text-lg">Employee Payslip</p>
            </div>
            <div className="border p-6 flex-grow flex flex-col">
                <table className="w-full mb-6 text-sm">
                    <tbody>
                        <tr>
                            <td className="font-bold p-2">EMPLOYEE NAME</td>
                            <td className="p-2">{employee.name}</td>
                            <td className="font-bold p-2">PAY DATE</td>
                            <td className="p-2">{format(new Date(), 'dd/MM/yyyy')}</td>
                        </tr>
                        <tr>
                            <td className="font-bold p-2">DEPARTMENT</td>
                            <td className="p-2">{employee.group}</td>
                            <td className="font-bold p-2">PAY PERIOD</td>
                            <td className="p-2">{formatDate(payPeriod)}</td>
                        </tr>
                    </tbody>
                </table>

                <div className="grid grid-cols-2 gap-8 flex-grow">
                    <div>
                        <h3 className="bg-gray-200 p-2 font-bold text-gray-700">Earnings</h3>
                        <table className="w-full text-sm">
                           <tbody>
                                <tr>
                                    <td className="p-2 text-xs"><EarningDetails earnings={earnings} simple/></td>
                                    <td className="p-2 text-right font-mono">{currencyFormatter.format(earnings.total)}</td>
                                </tr>
                                {bonus && bonus.amount > 0 && (
                                    <tr>
                                        <td className="p-2 text-xs">{bonus.caption || 'Bonus'}</td>
                                        <td className="p-2 text-right font-mono">{currencyFormatter.format(bonus.amount)}</td>
                                    </tr>
                                )}
                           </tbody>
                           <tfoot>
                               <tr className="border-t">
                                   <td className="p-2 font-bold text-right">Total Earnings</td>
                                   <td className="p-2 text-right font-bold font-mono">{currencyFormatter.format(totals.earnings + totals.bonus)}</td>
                               </tr>
                           </tfoot>
                        </table>
                    </div>
                    <div>
                        <h3 className="bg-gray-200 p-2 font-bold text-gray-700">Deductions</h3>
                        <table className="w-full text-sm">
                           <tbody>
                               {deductions.map((d, i) => (
                                    <tr key={i}>
                                        <td className="p-2"><DeductionName deduction={d} /></td>
                                        <td className="p-2 text-right font-mono">{currencyFormatter.format(d.amount)}</td>
                                    </tr>
                               ))}
                           </tbody>
                           <tfoot>
                               <tr className="border-t">
                                   <td className="p-2 font-bold text-right">Total Deductions</td>
                                   <td className="p-2 text-right font-bold font-mono">{currencyFormatter.format(totals.deductions)}</td>
                               </tr>
                           </tfoot>
                        </table>
                    </div>
                </div>

                 <div className="flex justify-between items-end mt-8">
                    <SignatureFooter data={data} />
                    <div className={cn("w-1/3 p-4 rounded-lg", isNegative ? "bg-red-100" : "bg-blue-50")}>
                        <div className={cn("flex justify-between text-lg font-bold", isNegative && "text-red-700")}>
                            <span>{isNegative ? 'AMOUNT DUE' : 'NET PAY'}</span>
                            <span className="font-mono">{currencyFormatter.format(Math.abs(totals.net))}</span>
                        </div>
                    </div>
                </div>
            </div>
             <footer className="text-right text-xs text-gray-400 p-2 border-t">
                 {generationDate && <p>Generated on: {format(new Date(generationDate), 'dd-MMM-yyyy @ hh:mm a')}</p>}
            </footer>
        </div>
    );
};

const CreativeTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    return (
        <div className={cn("p-10 h-full flex flex-col font-sans", isNegative ? "bg-red-50" : "bg-green-50")}>
            <header className="flex justify-between items-center mb-8">
                <div>
                     {company?.logo && <Image src={company.logo} alt="Company Logo" width={50} height={50} className="object-contain mb-2" />}
                    <h1 className="text-2xl font-bold">{company?.name}</h1>
                </div>
                <div className="text-right">
                    <p className="text-3xl font-light tracking-wider text-gray-500">INVOICE</p>
                    <p className="text-xs"># {generationDate ? new Date(generationDate).getTime() : ''}</p>
                </div>
            </header>
            
            <section className="grid grid-cols-2 gap-8 text-sm mb-10">
                <div>
                    <h3 className="text-gray-500 uppercase text-xs tracking-widest mb-2">Billed To</h3>
                    <p className="font-semibold">{employee.name}</p>
                </div>
                 <div className="text-right">
                    <h3 className="text-gray-500 uppercase text-xs tracking-widest mb-1">Pay Date</h3>
                    <p className="font-medium">{format(new Date(), 'MMMM dd, yyyy')}</p>
                     <h3 className="text-gray-500 uppercase text-xs tracking-widest mt-2 mb-1">Period</h3>
                    <p className="font-medium">{formatDate(payPeriod)}</p>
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
                         <tr className="border-b border-gray-200">
                            <td className="p-3">
                                <p><EarningDetails earnings={earnings} /></p>
                            </td>
                            <td className="p-3 text-right font-mono">{currencyFormatter.format(earnings.total)}</td>
                        </tr>
                         {bonus && bonus.amount > 0 && (
                            <tr className="border-b border-gray-200">
                                <td className="p-3">
                                    <p>{bonus.caption || 'Bonus'}</p>
                                </td>
                                <td className="p-3 text-right font-mono">{currencyFormatter.format(bonus.amount)}</td>
                            </tr>
                        )}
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
                                <tr key={i} className="border-b border-gray-200">
                                    <td className="p-3"><DeductionName deduction={d} /></td>
                                    <td className="p-3 text-right font-mono text-red-500">({currencyFormatter.format(d.amount)})</td>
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
                        <p className="font-mono">{currencyFormatter.format(totals.earnings + totals.bonus)}</p>
                    </div>
                     <div className="flex justify-between">
                        <p className="text-gray-600">Deductions:</p>
                        <p className="font-mono">{currencyFormatter.format(totals.deductions)}</p>
                    </div>
                     <div className={cn("flex justify-between text-2xl font-bold mt-4 pt-2 border-t-2", isNegative ? "border-red-400 text-red-600" : "border-green-400 text-green-600")}>
                        <p>{isNegative ? "Due" : "Total"}</p>
                        <p className="font-mono">{currencyFormatter.format(Math.abs(totals.net))}</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

const ElegantTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    return (
        <div className="p-12 bg-white h-full flex flex-col font-serif" style={{ color: '#3D4852' }}>
            <header className="text-center mb-12">
                 {company?.logo && <Image src={company.logo} alt="Company Logo" width={60} height={60} className="object-contain mx-auto mb-4 rounded-full" />}
                <h1 className="text-4xl font-thin tracking-widest uppercase">{company?.name || 'Company Name'}</h1>
                <p className="text-sm tracking-wider">{company?.address}</p>
            </header>
            
            <div className="flex justify-between items-start mb-10">
                <div>
                    <h2 className="text-lg font-semibold mb-2">Payslip</h2>
                    <p className="text-sm"><span className="text-gray-500">To:</span> {employee.name}</p>
                </div>
                <div className="text-right text-sm">
                    <p><span className="text-gray-500">Date:</span> {format(new Date(), 'MMMM d, yyyy')}</p>
                    <p><span className="text-gray-500">Period:</span> {formatDate(payPeriod)}</p>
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
                         <tr className="border-b border-gray-200">
                            <td className="p-3">
                                <p className="font-medium"><EarningDetails earnings={earnings} /></p>
                            </td>
                            <td className="p-3 text-right font-mono">{currencyFormatter.format(earnings.total)}</td>
                        </tr>
                         {bonus && bonus.amount > 0 && (
                             <tr className="border-b border-gray-200">
                                <td className="p-3">
                                    <p className="font-medium">{bonus.caption || 'Bonus'}</p>
                                </td>
                                <td className="p-3 text-right font-mono">{currencyFormatter.format(bonus.amount)}</td>
                            </tr>
                        )}
                         {deductions.map((d, i) => (
                            <tr key={i} className="border-b border-gray-200">
                                <td className="p-3">{d.name}</td>
                                <td className="p-3 text-right font-mono text-red-500">-{currencyFormatter.format(d.amount)}</td>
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
                            <span className="font-mono">{currencyFormatter.format(totals.earnings + totals.bonus)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Deductions</span>
                            <span className="font-mono">-{currencyFormatter.format(totals.deductions)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-xl border-t-2 border-gray-300 mt-3 pt-3">
                            <span>{isNegative ? 'Balance Due' : 'Net Total'}</span>
                            <span className="font-mono">{currencyFormatter.format(Math.abs(totals.net))}</span>
                        </div>
                    </div>
                </div>
                <p className="text-center text-xs text-gray-400 mt-10">Thank you for your business.</p>
            </footer>
        </div>
    );
};


// --- Thermal Template ---

const ThermalTemplate = ({ data }: { data: PaymentSlipData }) => {
    const { company, employee, payPeriod, earnings, bonus, deductions, totals, generationDate } = data;
    const isNegative = totals.net < 0;
    const hr = () => <hr className="border-dashed my-2 border-black" />;
    return (
        <div className="p-2 font-mono text-xs text-black bg-white">
            {company?.logo && <Image src={company.logo} alt="Company Logo" width={80} height={40} className="object-contain mx-auto mb-2" />}
            <p className="text-center font-bold text-sm">{company?.name}</p>
            <p className="text-center text-[10px]">{company?.address}</p>
            <p className="text-center text-[10px] mb-2">{company?.mobile1}</p>
            <p className="text-center font-bold text-sm mb-2">Pay Slip</p>
            {hr()}
            <p><strong>Date:</strong> {format(new Date(), 'dd/MM/yy hh:mm a')}</p>
            <p><strong>Employee:</strong> {employee.name}</p>
            <p><strong>Period:</strong> {formatDate(payPeriod)}</p>
            {hr()}
            <h2 className="font-bold underline mb-1">EARNINGS</h2>
            <div className="flex justify-between">
                <span>Work ({earnings.hours}hr)</span>
                <span>{currencyFormatter.format(totals.earnings)}</span>
            </div>
             {bonus && bonus.amount > 0 && (
                <div className="flex justify-between">
                    <span>{bonus.caption || 'Bonus'}</span>
                    <span>{currencyFormatter.format(bonus.amount)}</span>
                </div>
            )}
            {hr()}
            <h2 className="font-bold underline mb-1">DEDUCTIONS</h2>
            {deductions.map((d, i) => (
                <div key={i} className="flex justify-between">
                    <span><DeductionName deduction={d} /></span>
                    <span>{currencyFormatter.format(d.amount)}</span>
                </div>
            ))}
            {hr()}
            <div className="flex justify-between font-bold">
                <span>Total Earnings:</span>
                <span>{currencyFormatter.format(totals.earnings + totals.bonus)}</span>
            </div>
            <div className="flex justify-between font-bold">
                <span>Total Deductions:</span>
                <span>{currencyFormatter.format(totals.deductions)}</span>
            </div>
             {hr()}
             <div className={cn("flex justify-between font-bold text-sm p-2 my-2", isNegative ? "bg-red-600 text-white" : "bg-black text-white")}>
                <span>{isNegative ? 'AMOUNT DUE:' : 'NET PAY:'}</span>
                <span>{currencyFormatter.format(Math.abs(totals.net))}</span>
            </div>
            {data.signatureData && (
                <div className="mt-4 flex flex-col items-center">
                    <Image src={data.signatureData} alt="Signature" width={80} height={40} className="bg-white" />
                     <p className="text-center text-[8px] border-t border-dashed w-full pt-1 mt-1">
                        {data.signatureTimestamp ? format(new Date(data.signatureTimestamp), 'dd/MM/yy hh:mma') : ''}
                        <br/>
                        {data.remark || 'Signed'}
                    </p>
                </div>
            )}
             <p className="text-center mt-4 text-[8px]">
                {generationDate ? `Generated: ${format(new Date(generationDate), 'dd/MM/yy hh:mma')}` : 'Thank you!'}
            </p>
        </div>
    );
};
