
import type { TransactionCategory } from './types';

type Categories = {
  credit: TransactionCategory[];
  debit: TransactionCategory[];
}

export const initialCategories: Categories = {
    credit: [
        { id: 'salary', name: 'Salary', icon: 'Landmark' as const, color: '#22c55e' },
        { id: 'bonus', name: 'Bonus / Incentive', icon: 'Star' as const, color: '#f59e0b' },
        { id: 'reimbursement', name: 'Reimbursement', icon: 'Receipt' as const, color: '#14b8a6' },
        { id: 'settlement', name: 'Settlement', icon: 'ShieldCheck' as const, color: '#3b82f6' },
        { id: 'counter_reset', name: 'Counter Reset', icon: 'RotateCw' as const, color: '#64748b' },

    ],
    debit: [
        { id: 'advance', name: 'Salary Advance', icon: 'Coins' as const, color: '#f97316' },
        { id: 'dues', name: 'Dues', icon: 'AlertTriangle' as const, color: '#ef4444' },
        { id: 'food', name: 'Food & Drinks', icon: 'UtensilsCrossed' as const, color: '#db2777' },
        { id: 'other', name: 'Other Deduction', icon: 'CircleOff' as const, color: '#8b5cf6' },
    ]
};
