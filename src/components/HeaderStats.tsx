
"use client";

import React from 'react';
import Link from 'next/link';
import { Users, TrendingDown, TrendingUp, GalleryVertical, History } from 'lucide-react';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Separator } from './ui/separator';
import { Button } from './ui/button';

export function HeaderStats({ onToggleReminders, showReminders }: { onToggleReminders: () => void, showReminders: boolean }) {
    const { employees, transactions } = React.useContext(EmployeeContext);

    const totalDebit = React.useMemo(() => {
        return transactions
            .filter(t => t.type === 'Debit')
            .reduce((sum, t) => sum + t.amount, 0);
    }, [transactions]);

    return (
        <div className="flex items-center gap-1 sm:gap-2 border rounded-full px-2 py-1 bg-muted/50 text-sm">
            <Link href="/employees" className="flex items-center gap-1.5 hover:text-primary px-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="font-bold">{employees.length}</span>
            </Link>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-1.5 px-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <Link href="/gallery" passHref>
                 <Button variant="ghost" size="icon" className="h-7 w-7">
                    <GalleryVertical className="h-4 w-4" />
                </Button>
            </Link>
            <Button variant={showReminders ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={onToggleReminders}>
                <History className="h-4 w-4" />
            </Button>
        </div>
    );
}
