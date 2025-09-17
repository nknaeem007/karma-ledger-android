
"use client";

import React from 'react';
import Link from 'next/link';
import { Users, TrendingDown, TrendingUp } from 'lucide-react';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Separator } from './ui/separator';

export function HeaderStats() {
    const { employees, transactions } = React.useContext(EmployeeContext);

    const totalDebit = React.useMemo(() => {
        return transactions
            .filter(t => t.type === 'Debit')
            .reduce((sum, t) => sum + t.amount, 0);
    }, [transactions]);

    const totalCredit = React.useMemo(() => {
        return transactions
            .filter(t => t.type === 'Credit')
            .reduce((sum, t) => sum + t.amount, 0);
    }, [transactions]);

    return (
        <div className="flex items-center gap-2 sm:gap-4 border rounded-full px-3 py-1.5 bg-muted/50 text-sm">
            <Link href="/employees" className="flex items-center gap-2 hover:text-primary">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="font-bold">{employees.length}</span>
            </Link>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="font-bold text-green-500">₹{totalCredit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
        </div>
    );
}
