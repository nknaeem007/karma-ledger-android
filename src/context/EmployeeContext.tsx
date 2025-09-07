
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import type { AutoBackupSettings } from '@/app/settings/page';
import { icons } from 'lucide-react';
import { parseISO } from 'date-fns';

const initialEmployees = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    mobileNumber: '9876543210',
    company: 'BuildCo',
    group: 'Team A',
    balance: -500.00,
    lastPayment: '2023-10-25',
    avatar: 'https://picsum.photos/100/100?random=1',
    initials: 'RK'
  },
  {
    id: '2',
    name: 'Suresh Singh',
    mobileNumber: '9876543211',
    company: 'InfraWorks',
    group: 'Team B',
    balance: 1250.00,
    lastPayment: '2023-10-24',
    avatar: 'https://picsum.photos/100/100?random=2',
    initials: 'SS'
  },
  {
    id: '3',
    name: 'Priya Sharma',
    mobileNumber: '9876543212',
    company: 'BuildCo',
    group: 'Team A',
    balance: 0.00,
    lastPayment: '2023-10-23',
    avatar: 'https://picsum.photos/100/100?random=3',
    initials: 'PS'
  },
  {
    id: '4',
    name: 'Amit Patel',
    mobileNumber: '9876543213',
    company: 'InfraWorks',
    group: 'Team C',
    balance: -200.00,
    lastPayment: '2023-10-22',
    avatar: 'https://picsum.photos/100/100?random=4',
    initials: 'AP'
  },
  {
    id: '5',
    name: 'Sunita Devi',
    mobileNumber: '9876543214',
    company: 'ConstructX',
    group: 'Team A',
    balance: 750.00,
    lastPayment: '2023-10-28',
    avatar: 'https://picsum.photos/100/100?random=5',
    initials: 'SD'
  },
  {
    id: '6',
    name: 'Vikram Rathore',
    mobileNumber: '9876543215',
    company: 'BuildCo',
    group: 'Team B',
    balance: -150.00,
    lastPayment: '2023-10-27',
    avatar: 'https://picsum.photos/100/100?random=6',
    initials: 'VR'
  },
];

const initialTransactions = [
    { id: 't1', employeeId: '1', type: 'Credit' as const, amount: 2500, date: '2024-05-20T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Wallet', categoryColor: '#22c55e' },
    { id: 't2', employeeId: '1', type: 'Debit' as const, amount: 500, date: '2024-05-22T14:30:00.000Z', note: 'Advance for tools', categoryId: 'advance', categoryName: 'Advance', categoryIcon: 'IndianRupee', categoryColor: '#f97316' },
    { id: 't3', employeeId: '2', type: 'Credit' as const, amount: 2500, date: '2024-05-13T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Wallet', categoryColor: '#22c55e' },
    { id: 't4', employeeId: '4', type: 'Debit' as const, amount: 150, date: '2024-05-15T12:00:00.000Z', note: 'Lunch expense', categoryId: 'expense', categoryName: 'Expense', categoryIcon: 'ShoppingCart', categoryColor: '#db2777' },
];

const initialCategories = {
    credit: [
        { id: 'salary', name: 'Salary', icon: 'Wallet' as const, color: '#22c55e' },
        { id: 'bonus', name: 'Bonus', icon: 'Award' as const, color: '#f59e0b' },
    ],
    debit: [
        { id: 'advance', name: 'Advance', icon: 'IndianRupee' as const, color: '#f97316' },
        { id: 'expense', name: 'Expense', icon: 'ShoppingCart' as const, color: '#db2777' },
        { id: 'fine', name: 'Fine', icon: 'CircleOff' as const, color: '#ef4444' },
    ]
}

export type Employee = {
    id: string;
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    balance: number;
    lastPayment: string;
    avatar: string;
    initials: string;
};

type NewEmployeeData = {
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    avatarFile?: File;
};

export type Transaction = {
    id: string;
    employeeId: string;
    type: 'Credit' | 'Debit';
    amount: number;
    date: string;
    note: string;
    attachment?: any;
    categoryId?: string;
    categoryName?: string;
    categoryIcon?: keyof typeof icons;
    categoryColor?: string;
};

export type NewTransactionData = Omit<Transaction, 'id'>;

export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
}
export type NewCategoryData = Omit<TransactionCategory, 'id'>;


interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData | NewTransactionData[]) => void;
    updateTransaction: (updatedTransaction: Transaction) => void;
    restoreData: (employees: Employee[], transactions: Transaction[], categories?: { credit: TransactionCategory[], debit: TransactionCategory[]}) => void;
    backupData: () => void;
    creditCategories: TransactionCategory[];
    debitCategories: TransactionCategory[];
    addCategory: (type: 'credit' | 'debit', category: NewCategoryData) => void;
    updateCategory: (type: 'credit' | 'debit', category: TransactionCategory) => void;
    deleteCategory: (type: 'credit' | 'debit', categoryId: string) => void;
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: [],
    addEmployee: () => {},
    transactions: [],
    addTransaction: () => {},
    updateTransaction: () => {},
    restoreData: () => {},
    backupData: () => {},
    creditCategories: [],
    debitCategories: [],
    addCategory: () => {},
    updateCategory: () => {},
    deleteCategory: () => {},
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [creditCategories, setCreditCategories] = useState<TransactionCategory[]>([]);
    const [debitCategories, setDebitCategories] = useState<TransactionCategory[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);
    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings | null>(null);

    const backupData = useCallback(() => {
        const dataToBackup = {
            employees,
            transactions,
            categories: { credit: creditCategories, debit: debitCategories },
        };
        const dataStr = JSON.stringify(dataToBackup, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const date = new Date().toISOString().split('T')[0];
        link.download = `karma-ledger-backup-${date}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, [employees, transactions, creditCategories, debitCategories]);

    const loadAutoBackupSettings = useCallback(() => {
         const savedSettings = localStorage.getItem('autoBackupSettings');
        if (savedSettings) {
            setAutoBackupSettings(JSON.parse(savedSettings));
        } else {
            setAutoBackupSettings(null);
        }
    }, []);

    useEffect(() => {
        try {
            const storedEmployees = localStorage.getItem('employees');
            const storedTransactions = localStorage.getItem('transactions');
            const storedCategories = localStorage.getItem('transactionCategories');

            if (storedEmployees && storedTransactions) {
                setEmployees(JSON.parse(storedEmployees));
                setTransactions(JSON.parse(storedTransactions).map((t: Transaction) => ({...t, date: t.date || new Date().toISOString()})).sort((a: Transaction, b: Transaction) => parseISO(b.date).getTime() - parseISO(a.date).getTime()));

            } else {
                // For initial load, calculate balances from scratch
                const balances = new Map<string, number>();
                initialTransactions.forEach(t => {
                    const currentBalance = balances.get(t.employeeId) || 0;
                    const newBalance = t.type === 'Credit' ? currentBalance + t.amount : currentBalance - t.amount;
                    balances.set(t.employeeId, newBalance);
                });

                const updatedInitialEmployees = initialEmployees.map(e => ({
                    ...e,
                    balance: balances.get(e.id) || 0,
                }));
                setEmployees(updatedInitialEmployees);
                setTransactions(initialTransactions);
            }

            if (storedCategories) {
                const { credit, debit } = JSON.parse(storedCategories);
                setCreditCategories(credit || initialCategories.credit);
                setDebitCategories(debit || initialCategories.debit);
            } else {
                setCreditCategories(initialCategories.credit);
                setDebitCategories(initialCategories.debit);
            }


        } catch (error) {
            console.error("Failed to load data from localStorage", error);
            setEmployees(initialEmployees);
            setTransactions(initialTransactions);
            setCreditCategories(initialCategories.credit);
            setDebitCategories(initialCategories.debit);
        }
        loadAutoBackupSettings();
        setIsLoaded(true);

        window.addEventListener('storage', loadAutoBackupSettings);
        return () => window.removeEventListener('storage', loadAutoBackupSettings);

    }, [loadAutoBackupSettings]);

    // Auto backup logic
    useEffect(() => {
        const checkBackup = () => {
            if (!autoBackupSettings || !autoBackupSettings.enabled) return;

            const lastBackup = localStorage.getItem('lastAutoBackup');
            const now = new Date();
            const [hours, minutes] = autoBackupSettings.time.split(':').map(Number);
            const backupTimeToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);

            if (now < backupTimeToday) return; 

            if (!lastBackup) { 
                console.log("Performing initial automatic backup.");
                backupData();
                localStorage.setItem('lastAutoBackup', now.toISOString());
                return;
            }

            const lastBackupDate = new Date(lastBackup);
            let shouldBackup = false;
            
            switch (autoBackupSettings.frequency) {
                case 'daily':
                    if (lastBackupDate < backupTimeToday) {
                        shouldBackup = true;
                    }
                    break;
                case 'weekly':
                    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    if (lastBackupDate < sevenDaysAgo && now >= backupTimeToday) {
                        shouldBackup = true;
                    }
                    break;
                case 'monthly':
                     const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), hours, minutes);
                     if (lastBackupDate < oneMonthAgo && now >= backupTimeToday) {
                        shouldBackup = true;
                    }
                    break;
            }

            if (shouldBackup) {
                console.log(`Performing scheduled ${autoBackupSettings.frequency} backup.`);
                backupData();
                localStorage.setItem('lastAutoBackup', now.toISOString());
            }
        };

        const interval = setInterval(checkBackup, 60 * 60 * 1000); // Check every hour
        checkBackup();

        return () => clearInterval(interval);
    }, [autoBackupSettings, backupData]);

    useEffect(() => {
        if(isLoaded) {
            localStorage.setItem('employees', JSON.stringify(employees));
            localStorage.setItem('transactions', JSON.stringify(transactions));
            localStorage.setItem('transactionCategories', JSON.stringify({ credit: creditCategories, debit: debitCategories }));
        }
    }, [employees, transactions, creditCategories, debitCategories, isLoaded]);

    const addEmployee = useCallback((newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        
        const createEmployee = (avatarUrl: string) => {
            const newEmployee: Employee = {
                ...restData,
                id: 'e' + (Math.random().toString(36).substr(2, 9)),
                balance: 0,
                lastPayment: new Date().toISOString().split('T')[0],
                avatar: avatarUrl,
                initials: newEmployeeData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
            };
            setEmployees(prevEmployees => [...prevEmployees, newEmployee]);
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onloadend = () => {
                createEmployee(reader.result as string);
            };
            reader.readAsDataURL(avatarFile);
        } else {
            const placeholderAvatar = `https://picsum.photos/100/100?random=${employees.length + 1}`;
            createEmployee(placeholderAvatar);
        }
    }, [employees.length]);

    const addTransaction = useCallback((transactionData: NewTransactionData | NewTransactionData[]) => {
        const transactionsToAdd = Array.isArray(transactionData) ? transactionData : [transactionData];

        const newTransactions = transactionsToAdd.map(t => ({
            ...t,
            id: `t${Math.random().toString(36).substr(2, 9)}`,
            date: t.date || new Date().toISOString(),
        }));

        setTransactions(prev => [...newTransactions, ...prev].sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()));
        
        const balanceChanges = new Map<string, number>();
        transactionsToAdd.forEach(t => {
            const change = t.type === 'Credit' ? t.amount : -t.amount;
            balanceChanges.set(t.employeeId, (balanceChanges.get(t.employeeId) || 0) + change);
        });

        setEmployees(prev => 
            prev.map(emp => {
                if (balanceChanges.has(emp.id)) {
                    return {...emp, balance: emp.balance + (balanceChanges.get(emp.id) || 0)};
                }
                return emp;
            })
        );
    }, []);
    
    const updateTransaction = useCallback((updatedTransaction: Transaction) => {
        let originalTransaction: Transaction | undefined;
        setTransactions(prev => {
            originalTransaction = prev.find(t => t.id === updatedTransaction.id);
            const newTransactions = prev.map(t => {
                if (t.id === updatedTransaction.id) {
                    return updatedTransaction;
                }
                return t;
            });
            return newTransactions.sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
        });

        if (originalTransaction) {
            const originalAmount = originalTransaction.type === 'Credit' ? originalTransaction.amount : -originalTransaction.amount;
            const updatedAmount = updatedTransaction.type === 'Credit' ? updatedTransaction.amount : -updatedTransaction.amount;
            const balanceDifference = updatedAmount - originalAmount;

            setEmployees(prev =>
                prev.map(emp => {
                    if (emp.id === updatedTransaction.employeeId) {
                        // If the employee ID hasn't changed, just update the balance
                        if (originalTransaction?.employeeId === updatedTransaction.employeeId) {
                            return { ...emp, balance: emp.balance + balanceDifference };
                        }
                    }
                    // If the employee ID has changed, we need to adjust balances for both old and new employee
                    // This case is not handled as employeeId is disabled on edit form.
                    // If it were enabled, we'd need to find the old employee and revert their balance,
                    // and find the new employee and apply the new balance.
                    return emp;
                })
            );
        }
    }, []);


    const restoreData = useCallback((newEmployees: Employee[], newTransactions: Transaction[], categories?: { credit: TransactionCategory[], debit: TransactionCategory[]}) => {
        setEmployees(newEmployees);
        setTransactions(newTransactions.sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()));
        if (categories) {
            setCreditCategories(categories.credit || []);
            setDebitCategories(categories.debit || []);
        }
    }, []);

    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = {
            ...category,
            id: 'c' + (Math.random().toString(36).substr(2, 9)),
        };
        if (type === 'credit') {
            setCreditCategories(prev => [...prev, newCategory]);
        } else {
            setDebitCategories(prev => [...prev, newCategory]);
        }
    }, []);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
        if (type === 'credit') {
            setCreditCategories(prev => prev.map(c => c.id === category.id ? category : c));
        } else {
            setDebitCategories(prev => prev.map(c => c.id === category.id ? category : c));
        }
    }, []);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        if (type === 'credit') {
            setCreditCategories(prev => prev.filter(c => c.id !== categoryId));
        } else {
            setDebitCategories(prev => prev.filter(c => c.id !== categoryId));
        }
    }, []);

    const value = useMemo(() => ({ 
        employees, 
        addEmployee, 
        transactions, 
        addTransaction, 
        updateTransaction,
        restoreData, 
        backupData,
        creditCategories,
        debitCategories,
        addCategory,
        updateCategory,
        deleteCategory
    }), [employees, addEmployee, transactions, addTransaction, updateTransaction, restoreData, backupData, creditCategories, debitCategories, addCategory, updateCategory, deleteCategory]);

    return (
        <EmployeeContext.Provider value={value}>
            {isLoaded ? children : null}
        </EmployeeContext.Provider>
    );
};
