
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import type { AutoBackupSettings } from '@/app/settings/page';
import { icons } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import JSZip from 'jszip';
import type { StoredSlip } from '@/app/gallery/page';

const initialEmployeesRaw = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    mobileNumber: '9876543210',
    company: 'BuildCo',
    group: 'Team A',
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
    lastPayment: '2023-10-27',
    avatar: 'https://picsum.photos/100/100?random=6',
    initials: 'VR'
  },
];

const initialTransactions = [
    { id: 't1', employeeId: '1', type: 'Credit' as const, amount: 2500, date: '2024-05-20T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't2', employeeId: '1', type: 'Debit' as const, amount: 500, date: '2024-05-22T14:30:00.000Z', note: 'Advance for tools', categoryId: 'advance', categoryName: 'Advance', categoryIcon: 'Coins', categoryColor: '#f97316' },
    { id: 't3', employeeId: '2', type: 'Credit' as const, amount: 2500, date: '2024-05-13T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't4', employeeId: '4', type: 'Debit' as const, amount: 150, date: '2024-05-15T12:00:00.000Z', note: 'Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
    { id: 't5', employeeId: '2', type: 'Credit' as const, amount: 1250, date: '2023-10-24T10:00:00.000Z', note: 'Old Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't6', employeeId: '4', type: 'Debit' as const, amount: 200, date: '2023-10-22T12:00:00.000Z', note: 'Old Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
    { id: 't7', employeeId: '5', type: 'Credit' as const, amount: 750, date: '2023-10-28T10:00:00.000Z', note: 'Old Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't8', employeeId: '6', type: 'Debit' as const, amount: 150, date: '2023-10-27T12:00:00.000Z', note: 'Old Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
];


const initialCategories = {
    credit: [
        { id: 'salary', name: 'Salary', icon: 'Landmark' as const, color: '#22c55e' },
        { id: 'bonus', name: 'Bonus / Incentive', icon: 'Star' as const, color: '#f59e0b' },
        { id: 'reimbursement', name: 'Reimbursement', icon: 'Receipt' as const, color: '#14b8a6' },

    ],
    debit: [
        { id: 'advance', name: 'Salary Advance', icon: 'Coins' as const, color: '#f97316' },
        { id: 'food', name: 'Food & Drinks', icon: 'UtensilsCrossed' as const, color: '#db2777' },
        { id: 'loan', name: 'Loan EMI', icon: 'Banknote' as const, color: '#ef4444' },
        { id: 'other', name: 'Other Deduction', icon: 'CircleOff' as const, color: '#8b5cf6' },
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
    signatureData?: string; // base64 data URI for signature
};

export type NewTransactionData = Omit<Transaction, 'id'>;
export type UpdateTransactionData = Partial<Omit<Transaction, 'id'>> & { id: string };


export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
}
export type NewCategoryData = Omit<TransactionCategory, 'id'>;

export type TransactionSplit = {
    employeeId: string;
    amount: number;
}


interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData | NewTransactionData[]) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => void;
    deleteTransaction: (transactionId: string) => void;
    clearEmployeeDebit: (employeeId: string) => void;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount'>, splits: TransactionSplit[]) => void;
    restoreData: (file: File) => void;
    backupData: () => void;
    resetAllData: () => void;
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
    deleteTransaction: () => {},
    clearEmployeeDebit: () => {},
    clearMultipleEmployeeDebits: () => {},
    updateAndSplitTransaction: () => {},
    restoreData: () => {},
    backupData: () => {},
    resetAllData: () => {},
    creditCategories: [],
    debitCategories: [],
    addCategory: () => {},
    updateCategory: () => {},
    deleteCategory: () => {},
});

const calculateBalances = (employees: Omit<Employee, 'balance'>[], transactions: Transaction[]): Employee[] => {
    const balances = new Map<string, number>();
    transactions.forEach(t => {
        const currentBalance = balances.get(t.employeeId) || 0;
        const change = t.type === 'Credit' ? t.amount : -t.amount;
        balances.set(t.employeeId, currentBalance + change);
    });

    return employees.map(emp => ({
        ...emp,
        balance: balances.get(emp.id) || 0,
    }));
};

// Helper function to convert data URI to Blob
function dataURItoBlob(dataURI: string) {
    const byteString = atob(dataURI.split(',')[1]);
    const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
}


export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [rawEmployees, setRawEmployees] = useState<Omit<Employee, 'balance'>[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [creditCategories, setCreditCategories] = useState<TransactionCategory[]>([]);
    const [debitCategories, setDebitCategories] = useState<TransactionCategory[]>([]);
    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings | null>(null);
    const { toast } = useToast();

    const backupData = useCallback(async () => {
        const zip = new JSZip();

        const dataToBackup = {
            employees: rawEmployees,
            transactions,
            categories: { credit: creditCategories, debit: debitCategories },
        };
        zip.file("data.json", JSON.stringify(dataToBackup, null, 2));
        
        const slipsJSON = localStorage.getItem('paymentSlips');
        if (slipsJSON) {
            const slips: StoredSlip[] = JSON.parse(slipsJSON);
            const slipMetadata = slips.map(({ imageData, ...meta }) => meta);
            zip.file("slips.json", JSON.stringify(slipMetadata, null, 2));

            const slipsFolder = zip.folder("slips");
            if (slipsFolder) {
                slips.forEach(slip => {
                    const blob = dataURItoBlob(slip.imageData);
                    slipsFolder.file(`${slip.id}.jpg`, blob);
                });
            }
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        const date = new Date().toISOString().split('T')[0];
        link.download = `karma-ledger-backup-${date}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    }, [rawEmployees, transactions, creditCategories, debitCategories]);

    const restoreData = useCallback(async (file: File) => {
        const zip = new JSZip();
        try {
            const contents = await zip.loadAsync(file);
            
            const dataFile = contents.file("data.json");
            if (!dataFile) throw new Error("Backup is missing data.json");

            const dataText = await dataFile.async("string");
            const data = JSON.parse(dataText);

            if (!data.employees || !data.transactions) {
                 throw new Error('Invalid backup file format.');
            }

            setRawEmployees(data.employees);
            setTransactions(data.transactions);
            if (data.categories) {
                setCreditCategories(data.categories.credit || []);
                setDebitCategories(data.categories.debit || []);
            } else {
                 setCreditCategories(initialCategories.credit);
                setDebitCategories(initialCategories.debit);
            }

            const slipsFile = contents.file("slips.json");
            if (slipsFile) {
                const slipsText = await slipsFile.async("string");
                const slipMetadata: Omit<StoredSlip, 'imageData'>[] = JSON.parse(slipsText);
                const slipsFolder = contents.folder("slips");
                
                if (slipsFolder) {
                    const restoredSlips: StoredSlip[] = [];
                    for (const meta of slipMetadata) {
                        const imgFile = slipsFolder.file(`${meta.id}.jpg`);
                        if (imgFile) {
                            const imgBlob = await imgFile.async("blob");
                            const reader = new FileReader();
                            const imageData = await new Promise<string>((resolve) => {
                                reader.onload = () => resolve(reader.result as string);
                                reader.readAsDataURL(imgBlob);
                            });
                            restoredSlips.push({ ...meta, imageData });
                        }
                    }
                    localStorage.setItem('paymentSlips', JSON.stringify(restoredSlips));
                }
            }

            toast({ title: 'Restore Successful', description: 'Your data has been restored.' });
        } catch (error) {
            console.error('Restore error:', error);
            toast({ variant: 'destructive', title: 'Restore Failed', description: (error as Error).message || 'Could not restore data from ZIP.' });
        }
    }, [toast]);


    const loadAutoBackupSettings = useCallback(() => {
         const savedSettings = localStorage.getItem('autoBackupSettings');
        if (savedSettings) {
            setAutoBackupSettings(JSON.parse(savedSettings));
        } else {
            setAutoBackupSettings(null);
        }
    }, []);

    // Effect for loading data from localStorage ONCE on startup
    useEffect(() => {
        try {
            const storedEmployees = localStorage.getItem('employees');
            const storedTransactions = localStorage.getItem('transactions');
            const storedCategories = localStorage.getItem('transactionCategories');
            
            let loadedTransactions = initialTransactions;
            let loadedRawEmployees: Omit<Employee, 'balance'>[] = initialEmployeesRaw;
            
            if (storedTransactions) {
                loadedTransactions = JSON.parse(storedTransactions);
            }
            
            if (storedEmployees) {
                loadedRawEmployees = JSON.parse(storedEmployees);
            }
            setRawEmployees(loadedRawEmployees);
            setTransactions(loadedTransactions);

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
            setRawEmployees(initialEmployeesRaw);
            setTransactions(initialTransactions);
            setCreditCategories(initialCategories.credit);
            setDebitCategories(initialCategories.debit);
        }

        loadAutoBackupSettings();
        window.addEventListener('storage', loadAutoBackupSettings);
        
        return () => window.removeEventListener('storage', loadAutoBackupSettings);
    }, [loadAutoBackupSettings]);

    // Recalculate balances whenever rawEmployees or transactions change
    useEffect(() => {
        const finalEmployees = calculateBalances(rawEmployees, transactions);
        setEmployees(finalEmployees);
    }, [rawEmployees, transactions]);

    // Effect for SAVING data to localStorage whenever it changes
    useEffect(() => {
        // We don't save on the initial empty render.
        if (rawEmployees.length === 0 && transactions.length === 0) return;
        
        localStorage.setItem('employees', JSON.stringify(rawEmployees));
        localStorage.setItem('transactions', JSON.stringify(transactions));
        localStorage.setItem('transactionCategories', JSON.stringify({ credit: creditCategories, debit: debitCategories }));
        
    }, [rawEmployees, transactions, creditCategories, debitCategories]);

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
                    if (now.getDate() !== lastBackupDate.getDate()) {
                        shouldBackup = true;
                    }
                    break;
                case 'weekly':
                    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    if (lastBackupDate < sevenDaysAgo) {
                        shouldBackup = true;
                    }
                    break;
                case 'monthly':
                     const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), hours, minutes);
                     if (lastBackupDate < oneMonthAgo) {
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

    const addEmployee = useCallback((newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        
        const createEmployee = (avatarUrl: string) => {
            const newEmployeeRaw: Omit<Employee, 'balance'> = {
                ...restData,
                id: 'e' + (Math.random().toString(36).substr(2, 9)),
                lastPayment: new Date().toISOString().split('T')[0],
                avatar: avatarUrl,
                initials: newEmployeeData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
            };
            setRawEmployees(prev => [...prev, newEmployeeRaw]);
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

        setTransactions(prev => [...newTransactions, ...prev]);
    }, []);

    const updateTransaction = useCallback((transactionData: UpdateTransactionData) => {
        setTransactions(prev => prev.map(t =>
            t.id === transactionData.id ? { ...t, ...transactionData } as Transaction : t
        ));
    }, []);

    const deleteTransaction = useCallback((transactionId: string) => {
        setTransactions(prev => prev.filter(t => t.id !== transactionId));
    }, []);

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount'>, splits: TransactionSplit[]) => {
        const newTransactionsForSplits: NewTransactionData[] = splits.map(split => ({
            ...masterData,
            employeeId: split.employeeId,
            amount: split.amount,
        }));

        const newFullTransactions = newTransactionsForSplits.map(t => ({
            ...t,
            id: `t${Math.random().toString(36).substr(2, 9)}`,
            date: t.date || new Date().toISOString(),
        }));

        setTransactions(prev => {
            const filtered = prev.filter(t => t.id !== originalTransactionId);
            return [...newFullTransactions, ...filtered];
        });
    }, []);

    const clearEmployeeDebit = useCallback((employeeId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee || employee.balance >= 0) {
            toast({
                variant: 'destructive',
                title: 'No Debit to Clear',
                description: `${employee?.name} does not have an outstanding debit balance.`,
            });
            return;
        };

        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));

        const settlementTransaction: NewTransactionData = {
            employeeId: employeeId,
            type: 'Credit',
            amount: Math.abs(employee.balance),
            date: new Date().toISOString(),
            note: 'Debit Cleared',
            categoryId: settlementCategory?.id,
            categoryName: settlementCategory?.name || 'Settlement',
            categoryIcon: settlementCategory?.icon || 'ShieldCheck',
            categoryColor: settlementCategory?.color || '#22c55e',
        };

        addTransaction(settlementTransaction);
        toast({
            title: 'Debit Cleared',
            description: `The debit balance for ${employee.name} has been settled.`,
        });

    }, [employees, creditCategories, addTransaction, toast]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]) => {
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const transactionsToCreate: NewTransactionData[] = [];
        let clearedCount = 0;

        employeeIds.forEach(id => {
            const employee = employees.find(e => e.id === id);
            if(employee && employee.balance < 0) {
                transactionsToCreate.push({
                    employeeId: id,
                    type: 'Credit',
                    amount: Math.abs(employee.balance),
                    date: new Date().toISOString(),
                    note: 'Bulk Debit Cleared',
                    categoryId: settlementCategory?.id,
                    categoryName: settlementCategory?.name || 'Settlement',
                    categoryIcon: settlementCategory?.icon || 'ShieldCheck',
                    categoryColor: settlementCategory?.color || '#22c55e',
                });
                clearedCount++;
            }
        });

        if (transactionsToCreate.length > 0) {
            addTransaction(transactionsToCreate);
            toast({
                title: 'Debits Cleared',
                description: `Successfully cleared debit balances for ${clearedCount} employee(s).`,
            });
        } else {
             toast({
                title: 'No Debits to Clear',
                description: 'None of the selected employees had a debit balance.',
            });
        }
    }, [employees, creditCategories, addTransaction, toast]);

    const resetAllData = useCallback(async () => {
        await backupData();
        toast({
            title: 'Automatic Backup Complete',
            description: 'A backup has been saved before resetting.'
        });

        setRawEmployees([]);
        setTransactions([]);
        setCreditCategories(initialCategories.credit);
        setDebitCategories(initialCategories.debit);
        localStorage.removeItem('employees');
        localStorage.removeItem('transactions');
        localStorage.removeItem('transactionCategories');
        localStorage.removeItem('paymentSlips');
        localStorage.removeItem('lastAutoBackup');
        // We keep theme/accent color settings
    }, [backupData, toast]);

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
        deleteTransaction,
        clearEmployeeDebit,
        clearMultipleEmployeeDebits,
        updateAndSplitTransaction,
        restoreData, 
        backupData,
        resetAllData,
        creditCategories,
        debitCategories,
        addCategory,
        updateCategory,
        deleteCategory,
    }), [employees, addEmployee, transactions, addTransaction, updateTransaction, deleteTransaction, clearEmployeeDebit, clearMultipleEmployeeDebits, updateAndSplitTransaction, restoreData, backupData, resetAllData, creditCategories, debitCategories, addCategory, updateCategory, deleteCategory]);

    return (
        <EmployeeContext.Provider value={value}>
            {children}
        </EmployeeContext.Provider>
    );
};
