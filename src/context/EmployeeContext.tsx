
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import JSZip from 'jszip';
import { initialCategories } from '@/lib/initial-data';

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
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { data: rawEmployees, setData: setRawEmployees } = useDataPersistence<Omit<Employee, 'balance' | 'initials'>[]>('employees', []);
    const { data: transactions, setData: setTransactions } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: attachments, setData: setAttachments } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {});
    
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
    
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    useEffect(() => {
        if (rawEmployees) {
            setIsDataLoaded(true);
        }
    }, [rawEmployees]);
    
    const { adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = allSettings || {};
    const { creditCategories, debitCategories } = allSettings?.categories || initialCategories;
    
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
                avatarDataUrl: attachments?.[`avatar_${employee.id}`]?.dataUrl,
                initials: employee.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            };
        });
    }, [rawEmployees, transactions, attachments]);
    
    const addEmployee = async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = 'e' + Date.now();
        
        const newEmployee: Omit<Employee, 'balance' | 'initials'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${(rawEmployees || []).length + 1}/100/100`,
            isIgnored: false,
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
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
                setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        setRawEmployees((rawEmployees || []).map(e => e.id === employeeId ? { ...e, ...restData } : e));
    };

    const deleteEmployee = (employeeId: string) => {
        setRawEmployees((rawEmployees || []).filter(e => e.id !== employeeId));
        setTransactions((transactions || []).filter(t => t.employeeId !== employeeId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`avatar_${employeeId}`];
            // Also delete transaction attachments associated with this employee
            (transactions || []).forEach(t => {
                if (t.employeeId === employeeId) {
                    delete newAttachments[`attachment_${t.id}`];
                }
            })
            return newAttachments;
        });
    };

    const toggleIgnoreEmployee = (employeeId: string) => {
        setRawEmployees((rawEmployees || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    };
    
    const toggleMultipleEmployeeDebitLock = (employeeIds: string[]) => {
        setRawEmployees((rawEmployees || []).map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: !e.isDebitLocked } : e));
    };

    const addTransaction = async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, ...restData } = transactionData;
        const newTransactions: Transaction[] = [];
        const category = restData.type === 'Credit'
            ? creditCategories.find(c => c.id === restData.categoryId)
            : debitCategories.find(c => c.id === restData.categoryId);

        for (const empId of employeeIds || []) {
            const transactionId = `t${Date.now()}_${empId.substring(0, 4)}`;
            let counter;
            if (category?.hasCounter) {
                const employeeTransactions = transactions.filter(t => t.employeeId === empId && t.categoryId === category.id);
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                counter = maxCounter + 1;
            }

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    setAttachments(prev => ({...prev, [`attachment_${transactionId}`]: {name: attachmentFile.name, dataUrl}}));
                };
                reader.readAsDataURL(attachmentFile);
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
                remark: restData.remark,
                attachmentName: attachmentFile?.name,
            };
            newTransactions.push(newTransaction);
        }
        setTransactions([...(transactions || []), ...newTransactions]);
    };
    
    const addTransactions = (newTransactions: Transaction[]) => {
        setTransactions(prev => [...prev, ...newTransactions]);
    };
    
    const updateTransaction = async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${restData.id}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        setTransactions((transactions || []).map(t => t.id === restData.id ? { ...t, ...restData, attachmentName: attachmentFile?.name ?? t.attachmentName } : t));
    };
    
    const deleteTransaction = (transactionId: string) => {
        setTransactions((transactions || []).filter(t => t.id !== transactionId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${transactionId}`];
            return newAttachments;
        });
    };
    
    const toggleTransactionDiscard = (transactionId: string, remark?: string) => {
        setTransactions((transactions || []).map(t => t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t));
    };

    const updateAndSplitTransaction = (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        const otherTransactions = (transactions || []).filter(t => t.id !== originalTransactionId);
        const newTransactions: Transaction[] = splits.map(split => ({
            id: `t${Date.now()}_${split.employeeId}`,
            date: masterData.date || new Date().toISOString(),
            note: "Split Transaction",
            type: masterData.type,
            employeeId: split.employeeId,
            amount: split.amount,
            categoryId: masterData.categoryId,
            categoryName: masterData.categoryName,
            categoryIcon: masterData.categoryIcon,
            categoryColor: masterData.categoryColor,
        }));
        setTransactions([...otherTransactions, ...newTransactions]);
    };
    
     const addReminder = async (reminderData: NewReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        const reminderId = 'r' + Date.now();

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${reminderId}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        const newReminder: Reminder = { ...rest, id: reminderId, isCompleted: false, attachmentName: attachmentFile?.name };
        setReminders([...(reminders || []), newReminder]);
    };

    const updateReminder = async (reminderData: UpdateReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${rest.id}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }
        setReminders((reminders || []).map(r => r.id === rest.id ? {...r, ...rest, attachmentName: attachmentFile?.name ?? r.attachmentName} : r));
    };

    const deleteReminder = (reminderId: string) => {
        setReminders((reminders || []).filter(r => r.id !== reminderId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${reminderId}`];
            return newAttachments;
        });
    };

    const toggleReminderCompletion = (reminderId: string) => {
        setReminders((reminders || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    };
    
    const saveSlip = (slip: StoredSlip, overwriteId?: string) => {
        setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                return prevSlips.map(s => s.id === overwriteId ? { ...slip, id: overwriteId } : s);
            }
            return [...prevSlips, slip];
        });
    };

    const updateSlips = (slips: StoredSlip[]) => setPaymentSlips(slips);

    const clearMultipleEmployeeDebits = (employeeIds: string[]) => {
        const employeesToClear = employees.filter(e => employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked);
        if (employeesToClear.length === 0) return [];
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransactions: Transaction[] = employeesToClear.map(employee => ({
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
        }));
        return newCreditTransactions;
    };
    
     const backupData = async () => {
        const dataToBackup = { employees: rawEmployees, transactions, reminders, paymentSlips, settings: allSettings, appIcon, attachments };
        const zip = new JSZip();
        zip.file("karma_ledger_backup.json", JSON.stringify(dataToBackup, null, 2));
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.download = `karma-ledger-backup-${new Date().toISOString().split('T')[0]}.zip`;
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
            setAllSettings(data.settings || { categories: initialCategories, adminPassword: null, passwordSettings: defaultPasswordSettings, appTheme: 'default', paymentSlipTemplate: 'template1', companyDetails: defaultCompanyDetails, autoBackupSettings: defaultAutoBackupSettings });
            setAppIcon(data.appIcon || null);
            setAttachments(data.attachments || {});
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
        setAllSettings({ categories: initialCategories, adminPassword: null, passwordSettings: defaultPasswordSettings, appTheme: 'default', paymentSlipTemplate: 'template1', companyDetails: defaultCompanyDetails, autoBackupSettings: defaultAutoBackupSettings });
        setAppIcon(null);
        setAttachments({});
    };

    const addCategory = (type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = { ...category, id: 'c' + Date.now() };
        setAllSettings({ ...allSettings, categories: { ...allSettings.categories, [type]: [...(allSettings.categories[type] || []), newCategory] } });
    };

    const updateCategory = (type: 'credit' | 'debit', category: TransactionCategory) => {
       setAllSettings({ ...allSettings, categories: { ...allSettings.categories, [type]: (allSettings.categories[type] || []).map(c => c.id === category.id ? category : c) } });
    };

    const deleteCategory = (type: 'credit' | 'debit', categoryId: string) => {
        setAllSettings({ ...allSettings, categories: { ...allSettings.categories, [type]: (allSettings.categories[type] || []).filter(c => c.id !== categoryId) } });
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
        adminPassword: adminPassword ?? null,
        setAdminPassword: (pw) => setAllSettings({...allSettings, adminPassword: pw}),
        passwordSettings: passwordSettings ?? defaultPasswordSettings,
        setPasswordSettings: (ps) => setAllSettings({...allSettings, passwordSettings: ps}),
        appTheme: appTheme ?? 'default',
        setAppTheme: (theme) => setAllSettings({...allSettings, appTheme: theme}),
        paymentSlipTemplate: paymentSlipTemplate ?? 'template1',
        setPaymentSlipTemplate: (tmpl) => setAllSettings({...allSettings, paymentSlipTemplate: tmpl}),
        companyDetails: companyDetails ?? defaultCompanyDetails,
        setCompanyDetails: (cd) => setAllSettings({...allSettings, companyDetails: cd}),
        appIcon, setAppIcon,
        autoBackupSettings: autoBackupSettings ?? defaultAutoBackupSettings,
        setAutoBackupSettings: (as) => setAllSettings({...allSettings, autoBackupSettings: as}),
    };

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
