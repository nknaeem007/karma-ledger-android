
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';

interface EmployeeContextType {
    isDataLoaded: boolean;
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    toggleMultipleEmployeeDebitLock: (employeeIds: string[]) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData) => Promise<void>;
    addTransactions: (transactions: Transaction[]) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => void;
    reminders: Reminder[];
    addReminder: (reminderData: NewReminderData) => Promise<void>;
    updateReminder: (reminderData: UpdateReminderData) => Promise<void>;
    deleteReminder: (reminderId: string) => void;
    toggleReminderCompletion: (reminderId: string) => void;
    paymentSlips: StoredSlip[];
    saveSlip: (slip: StoredSlip, overwriteId?: string) => void;
    updateSlips: (slips: StoredSlip[]) => void;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => Transaction[];
    restoreData: (file: File) => Promise<boolean>;
    backupData: () => Promise<void>;
    resetAllData: () => Promise<void>;
    creditCategories: TransactionCategory[];
    debitCategories: TransactionCategory[];
    addCategory: (type: 'credit' | 'debit', category: NewCategoryData) => void;
    updateCategory: (type: 'credit' | 'debit', category: TransactionCategory) => void;
    deleteCategory: (type: 'credit' | 'debit', categoryId: string) => void;
    adminPassword: string | null;
    setAdminPassword: (password: string | null) => void;
    passwordSettings: PasswordSettings;
    setPasswordSettings: (settings: PasswordSettings) => void;
    appTheme: string;
    setAppTheme: (theme: string) => void;
    paymentSlipTemplate: string;
    setPaymentSlipTemplate: (template: string) => void;
    companyDetails: CompanyDetails;
    setCompanyDetails: (details: CompanyDetails) => void;
    appIcon: string | null;
    setAppIcon: (icon: string | null) => void;
    autoBackupSettings: AutoBackupSettings;
    setAutoBackupSettings: (settings: AutoBackupSettings) => void;
    bonusReport: any[]; 
    specialCategoryReport: any[];
}

const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus'],
    securityQuestions: [{ question: '', answer: '' }],
};

const defaultCompanyDetails: CompanyDetails = { name: '', email: '', mobile1: '', mobile2: '', address: '', logo: '' };

const defaultAutoBackupSettings: AutoBackupSettings = { enabled: false, frequency: 'weekly', time: '09:00' };

export const EmployeeContext = createContext<EmployeeContextType>({
    isDataLoaded: false,
    employees: [],
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    toggleMultipleEmployeeDebitLock: () => {},
    transactions: [],
    addTransaction: async () => {},
    addTransactions: () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    updateAndSplitTransaction: () => {},
    reminders: [],
    addReminder: async () => {},
    updateReminder: async () => {},
    deleteReminder: () => {},
    toggleReminderCompletion: () => {},
    paymentSlips: [],
    saveSlip: () => {},
    updateSlips: () => {},
    clearMultipleEmployeeDebits: () => [],
    restoreData: async () => false,
    backupData: async () => {},
    resetAllData: async () => {},
    creditCategories: [],
    debitCategories: [],
    addCategory: () => {},
    updateCategory: () => {},
    deleteCategory: () => {},
    adminPassword: null,
    setAdminPassword: () => {},
    passwordSettings: defaultPasswordSettings,
    setPasswordSettings: () => {},
    appTheme: 'default',
    setAppTheme: () => {},
    paymentSlipTemplate: 'template1',
    setPaymentSlipTemplate: () => {},
    companyDetails: defaultCompanyDetails,
    setCompanyDetails: () => {},
    appIcon: null,
    setAppIcon: () => {},
    autoBackupSettings: defaultAutoBackupSettings,
    setAutoBackupSettings: () => {},
    bonusReport: [],
    specialCategoryReport: [],
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { data: rawEmployees, setData: setRawEmployees } = useDataPersistence<Omit<Employee, 'balance' | 'avatarDataUrl'>[]>('employees', []);
    const { data: transactions, setData: setTransactions } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    
    // Settings are grouped into one object for persistence
    const { data: allSettings, setData: setAllSettings } = useDataPersistence('settings', {
        categories: initialCategories,
        adminPassword: null as string | null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });

    const { data: appIcon, setData: setAppIcon } = useDataPersistence<string | null>('appIcon', null);
    
    // We still need local state for avatars since they are large and loaded on demand
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [isDataLoaded, setIsDataLoaded] = useState(true); // Simplified for offline model

    const { adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = allSettings;
    const { creditCategories, debitCategories } = allSettings.categories || initialCategories;
    
    const employees = useMemo(() => {
        return (rawEmployees || []).map(employee => {
            const employeeTransactions = (transactions || []).filter(
                t => t.employeeId === employee.id && !t.isDiscarded && new Date(t.date) <= new Date()
            );

            const balance = employeeTransactions.reduce((acc, t) => {
                return acc + (t.type === 'Credit' ? t.amount : -t.amount);
            }, 0);

            return {
                ...employee,
                balance,
                avatarDataUrl: avatars[employee.id],
            };
        });
    }, [rawEmployees, transactions, avatars]);
    
    const addEmployee = async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = 'e' + (Math.random().toString(36).substr(2, 9));
        
        const newEmployee: Omit<Employee, 'balance' | 'avatarDataUrl'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${(rawEmployees || []).length + 1}/100/100`,
            initials: newEmployeeData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            isIgnored: false,
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                // No need to save to DB, just update local state
                setAvatars(prev => ({...prev, [employeeId]: avatarDataUrl}));
            };
            reader.readAsDataURL(avatarFile);
        }

        setRawEmployees([...(rawEmployees || []), newEmployee]);
    };

    const updateEmployee = async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                 setAvatars(prev => ({...prev, [employeeId]: avatarDataUrl}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        setRawEmployees((rawEmployees || []).map(e => e.id === employeeId ? {
            ...e,
            ...restData,
            initials: restData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
        } : e));
    };

    const deleteEmployee = (employeeId: string) => {
        setRawEmployees((rawEmployees || []).filter(e => e.id !== employeeId));
        setTransactions((transactions || []).filter(t => t.employeeId !== employeeId));
        // Also remove avatar from local state
        setAvatars(prev => {
            const newAvatars = {...prev};
            delete newAvatars[employeeId];
            return newAvatars;
        });
    };

    const toggleIgnoreEmployee = (employeeId: string) => {
        setRawEmployees((rawEmployees || []).map(e =>
            e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e
        ));
    };
    
    const toggleMultipleEmployeeDebitLock = (employeeIds: string[]) => {
        setRawEmployees((rawEmployees || []).map(e =>
            employeeIds.includes(e.id) ? { ...e, isDebitLocked: !e.isDebitLocked } : e
        ));
    };

    const addTransaction = async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, ...restData } = transactionData;

        const newTransactions: Transaction[] = [];
        const category = restData.type === 'Credit'
            ? creditCategories.find(c => c.id === restData.categoryId)
            : debitCategories.find(c => c.id === restData.categoryId);

        for (const empId of employeeIds || []) {
            const transactionId = `t${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
            let counter;
            if (category?.hasCounter) {
                const employeeTransactions = transactions.filter(
                    t => t.employeeId === empId && t.categoryId === category.id
                );
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                counter = maxCounter + 1;
            }

            const newTransaction: Transaction = {
                id: transactionId,
                employeeId: empId,
                type: restData.type,
                amount: restData.amount,
                date: typeof date === 'string' ? date : date.toISOString(),
                note: restData.note || category?.name || '',
                counter,
                categoryId: category?.id,
                categoryName: category?.name,
                categoryIcon: category?.icon,
                categoryColor: category?.color,
                signatureData: restData.signatureData,
                remark: restData.remark
            };
            
            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                     // We can't easily store attachments in the main state,
                     // this would require a separate persisted state for attachments.
                     // For simplicity, we are skipping this in the offline model.
                };
                reader.readAsDataURL(attachmentFile);
            }
            newTransactions.push(newTransaction);
        }
        setTransactions([...(transactions || []), ...newTransactions]);
    };
    
    const addTransactions = (newTransactions: Transaction[]) => {
        setTransactions(prev => [...prev, ...newTransactions]);
    };
    
    const updateTransaction = async (transactionData: UpdateTransactionData) => {
         setTransactions((transactions || []).map(t => t.id === transactionData.id ? { ...t, ...transactionData } : t));
    };
    
    const deleteTransaction = (transactionId: string) => {
        setTransactions((transactions || []).filter(t => t.id !== transactionId));
    };
    
    const toggleTransactionDiscard = (transactionId: string, remark?: string) => {
        setTransactions((transactions || []).map(t =>
            t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t
        ));
    };

    const updateAndSplitTransaction = (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        const otherTransactions = (transactions || []).filter(t => t.id !== originalTransactionId);
        const newTransactions: Transaction[] = splits.map(split => {
            const newId = `t${Date.now()}_${split.employeeId}`;
            return {
                id: newId,
                date: masterData.date || new Date().toISOString(),
                note: "Split Transaction",
                type: masterData.type,
                employeeId: split.employeeId,
                amount: split.amount,
                categoryId: masterData.categoryId,
                categoryName: masterData.categoryName,
                categoryIcon: masterData.categoryIcon,
                categoryColor: masterData.categoryColor,
            };
        });
        setTransactions([...otherTransactions, ...newTransactions]);
    };
    
     const addReminder = async (reminderData: NewReminderData) => {
        const reminderId = 'r' + Date.now();
        const newReminder: Reminder = {
            ...reminderData,
            id: reminderId,
            isCompleted: false,
        };
        setReminders([...(reminders || []), newReminder]);
    };

    const updateReminder = async (reminderData: UpdateReminderData) => {
        setReminders((reminders || []).map(r => r.id === reminderData.id ? {...r, ...reminderData} : r));
    };

    const deleteReminder = (reminderId: string) => {
        setReminders((reminders || []).filter(r => r.id !== reminderId));
    };

    const toggleReminderCompletion = (reminderId: string) => {
        setReminders((reminders || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    };
    
    const saveSlip = (slip: StoredSlip, overwriteId?: string) => {
        setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                const index = prevSlips.findIndex(s => s.id === overwriteId);
                if (index !== -1) {
                    const newSlips = [...prevSlips];
                    newSlips[index] = { ...slip, id: overwriteId };
                    return newSlips;
                }
            }
            return [...prevSlips, slip];
        });
    };

    const updateSlips = (slips: StoredSlip[]) => {
        setPaymentSlips(slips);
    };

    const clearMultipleEmployeeDebits = (employeeIds: string[]) => {
        const employeesToClear = employees.filter(e => employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked);
        if (employeesToClear.length === 0) return [];
    
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
    
        const newCreditTransactions: Transaction[] = [];
    
        employeesToClear.forEach(employee => {
             newCreditTransactions.push({
                id: `t${Date.now()}_${employee.id}`,
                employeeId: employee.id,
                type: 'Credit',
                amount: Math.abs(employee.balance),
                date: new Date().toISOString(),
                note: 'Debit Cleared',
                categoryId: settlementCategory?.id,
                categoryName: settlementCategory?.name || 'Settlement',
                categoryIcon: settlementCategory?.icon || 'ShieldCheck',
                categoryColor: settlementCategory?.color || '#3b82f6',
            });
        });
        
        return newCreditTransactions;
    };
    
     const backupData = async () => {
        const dataToBackup = {
            employees: rawEmployees,
            transactions,
            reminders,
            paymentSlips,
            settings: allSettings,
            appIcon,
        };

        const zip = new JSZip();
        zip.file("karma_ledger_backup.json", JSON.stringify(dataToBackup, null, 2));
        
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        const date = new Date().toISOString().split('T')[0];
        link.download = `karma-ledger-backup-${date}.zip`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const restoreData = async (file: File): Promise<boolean> => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        try {
            const contents = await zip.loadAsync(file);
            const dataFile = contents.file("karma_ledger_backup.json");
            if (!dataFile) throw new Error("Backup file not found in zip.");
            
            const dataText = await dataFile.async("string");
            const data = JSON.parse(dataText);

            setRawEmployees(data.employees || []);
            setTransactions(data.transactions || []);
            setReminders(data.reminders || []);
            setPaymentSlips(data.paymentSlips || []);
            setAllSettings(data.settings || {
                categories: initialCategories,
                adminPassword: null,
                passwordSettings: defaultPasswordSettings,
                appTheme: 'default',
                paymentSlipTemplate: 'template1',
                companyDetails: defaultCompanyDetails,
                autoBackupSettings: defaultAutoBackupSettings,
            });
            setAppIcon(data.appIcon || null);
            
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    };
    
    const resetAllData = async () => {
        await backupData();
        setRawEmployees([]);
        setTransactions([]);
        setReminders([]);
        setPaymentSlips([]);
        setAllSettings({
            categories: initialCategories,
            adminPassword: null,
            passwordSettings: defaultPasswordSettings,
            appTheme: 'default',
            paymentSlipTemplate: 'template1',
            companyDetails: defaultCompanyDetails,
            autoBackupSettings: defaultAutoBackupSettings,
        });
        setAppIcon(null);
    };

    const addCategory = (type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = {
            ...category,
            id: 'c' + Date.now(),
        };
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...prev.categories,
                [type]: [...(prev.categories[type] || []), newCategory],
            },
        }));
    };

    const updateCategory = (type: 'credit' | 'debit', category: TransactionCategory) => {
       setAllSettings(prev => ({
           ...prev,
           categories: {
               ...prev.categories,
               [type]: (prev.categories[type] || []).map(c => c.id === category.id ? category : c),
           },
       }));
    };

    const deleteCategory = (type: 'credit' | 'debit', categoryId: string) => {
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...prev.categories,
                [type]: (prev.categories[type] || []).filter(c => c.id !== categoryId),
            },
        }));
    };

    const contextValue: EmployeeContextType = {
        isDataLoaded,
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock,
        transactions, addTransaction, addTransactions, updateTransaction, deleteTransaction, toggleTransactionDiscard,
        updateAndSplitTransaction,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips, clearMultipleEmployeeDebits,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory,
        adminPassword, setAdminPassword: (pw) => setAllSettings(s => ({...s, adminPassword: pw})),
        passwordSettings, setPasswordSettings: (ps) => setAllSettings(s => ({...s, passwordSettings: ps})),
        appTheme, setAppTheme: (theme) => setAllSettings(s => ({...s, appTheme: theme})),
        paymentSlipTemplate, setPaymentSlipTemplate: (tmpl) => setAllSettings(s => ({...s, paymentSlipTemplate: tmpl})),
        companyDetails, setCompanyDetails: (cd) => setAllSettings(s => ({...s, companyDetails: cd})),
        appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings: (as) => setAllSettings(s => ({...s, autoBackupSettings: as})),
        bonusReport: [],
        specialCategoryReport: [],
    };

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
