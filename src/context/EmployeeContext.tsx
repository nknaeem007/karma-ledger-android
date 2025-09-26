
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import JSZip from 'jszip';
import { initialCategories } from '@/lib/initial-data';
import { format } from 'date-fns';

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
    setAppTheme: () => {},
    appTheme: 'default',
    paymentSlipTemplate: 'template1',
    setPaymentSlipTemplate: () => {},
    companyDetails: defaultCompanyDetails,
    setCompanyDetails: () => {},
    appIcon: null,
    setAppIcon: () => {},
    autoBackupSettings: defaultAutoBackupSettings,
    setAutoBackupSettings: () => {},
    setPasswordSettings: () => {},
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', []);
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders, isLoaded: remindersLoaded } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: attachments, setData: setAttachments, isLoaded: attachmentsLoaded } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {});
    
    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence('settings', {
        categories: initialCategories,
        adminPassword: null as string | null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });
    
    const { data: appIcon, setData: setAppIcon, isLoaded: iconLoaded } = useDataPersistence<string | null>('appIcon', null);
    
    const { data: idCounter, setData: setIdCounter, isLoaded: idCounterLoaded } = useDataPersistence<number>('idCounter', 0);
    const idCounterRef = useRef(idCounter);

    useEffect(() => {
        if (idCounterLoaded) {
            idCounterRef.current = idCounter;
        }
    }, [idCounter, idCounterLoaded]);

    const generateUniqueId = useCallback((prefix: string) => {
        const newId = idCounterRef.current + 1;
        idCounterRef.current = newId;
        return `${prefix}_${newId}`;
    }, []);

    const commitIdCounter = useCallback(() => {
        setIdCounter(idCounterRef.current);
    }, [setIdCounter]);
    
    const isDataLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && attachmentsLoaded && settingsLoaded && iconLoaded && idCounterLoaded;
    
    const { credit, debit } = allSettings?.categories || {};
    const { adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = allSettings || {};

    const employees = useMemo(() => {
        if (!isDataLoaded) return [];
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
    }, [rawEmployees, transactions, attachments, isDataLoaded]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = generateUniqueId('e');
        
        const newEmployee: Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'> = {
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
        setRawEmployees(prev => ([...(prev || []), newEmployee]));
        commitIdCounter();
    }, [rawEmployees, setRawEmployees, setAttachments, generateUniqueId, commitIdCounter]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, ...restData } : e));
    }, [setRawEmployees, setAttachments]);

    const deleteEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => (prev || []).filter(e => e.id !== employeeId));
        setTransactions(prev => (prev || []).filter(t => t.employeeId !== employeeId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`avatar_${employeeId}`];
            (transactions || []).forEach(t => {
                if (t.employeeId === employeeId) {
                    delete newAttachments[`attachment_${t.id}`];
                }
            })
            return newAttachments;
        });
    }, [transactions, setRawEmployees, setTransactions, setAttachments]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    }, [setRawEmployees]);
    
    const toggleMultipleEmployeeDebitLock = useCallback((employeeIds: string[]) => {
        setRawEmployees(prev => (prev || []).map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: !e.isDebitLocked } : e));
    }, [setRawEmployees]);

    const addTransaction = useCallback(async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, ...restData } = transactionData;
        const newTransactions: Transaction[] = [];
        const creditCategories = credit || [];
        const debitCategories = debit || [];
        
        for (const empId of employeeIds || []) {
            const transactionId = generateUniqueId('t');
            
            const category = restData.type === 'Credit'
                ? creditCategories.find(c => c.id === restData.categoryId)
                : debitCategories.find(c => c.id === restData.categoryId);

            let installmentCounter;
            if (category?.hasCounter) {
                const employeeTransactions = (transactions || []).filter(t => t.employeeId === empId && t.categoryId === category.id);
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                installmentCounter = maxCounter + 1;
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
                counter: installmentCounter,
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
        setTransactions(prev => ([...(prev || []), ...newTransactions]));
        commitIdCounter();
    }, [transactions, credit, debit, setTransactions, setAttachments, generateUniqueId, commitIdCounter]);
    
    const addTransactions = useCallback((newTransactions: Transaction[]) => {
        const transactionsWithIds = newTransactions.map(t => t.id ? t : {...t, id: generateUniqueId('t')});
        setTransactions(prev => [...(prev || []), ...transactionsWithIds]);
        commitIdCounter();
    }, [setTransactions, generateUniqueId, commitIdCounter]);
    
    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${restData.id}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        setTransactions(prev => (prev || []).map(t => t.id === restData.id ? { ...t, ...restData, attachmentName: attachmentFile?.name ?? t.attachmentName } : t));
    }, [setTransactions, setAttachments]);
    
    const deleteTransaction = useCallback((transactionId: string) => {
        setTransactions(prev => (prev || []).filter(t => t.id !== transactionId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${transactionId}`];
            return newAttachments;
        });
    }, [setTransactions, setAttachments]);
    
    const toggleTransactionDiscard = useCallback((transactionId: string, remark?: string) => {
        setTransactions(prev => (prev || []).map(t => t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t));
    }, [setTransactions]);

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        let newTransactions: Transaction[] = [];
        setTransactions(prev => {
            const otherTransactions = (prev || []).filter(t => t.id !== originalTransactionId);
            newTransactions = splits.map((split) => ({
                id: generateUniqueId('t'),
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
            return [...otherTransactions, ...newTransactions];
        });
        commitIdCounter();
    }, [setTransactions, generateUniqueId, commitIdCounter]);
    
     const addReminder = useCallback(async (reminderData: NewReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        const reminderId = generateUniqueId('r');
        commitIdCounter();

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${reminderId}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        const newReminder: Reminder = { ...rest, id: reminderId, isCompleted: false, attachmentName: attachmentFile?.name };
        setReminders(prev => ([...(prev || []), newReminder]));
    }, [setReminders, setAttachments, generateUniqueId, commitIdCounter]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${rest.id}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }
        setReminders(prev => (prev || []).map(r => r.id === rest.id ? {...r, ...rest, attachmentName: attachmentFile?.name ?? r.attachmentName} : r));
    }, [setReminders, setAttachments]);

    const deleteReminder = useCallback((reminderId: string) => {
        setReminders(prev => (prev || []).filter(r => r.id !== reminderId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${reminderId}`];
            return newAttachments;
        });
    }, [setReminders, setAttachments]);

    const toggleReminderCompletion = useCallback((reminderId: string) => {
        setReminders(prev => (prev || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    }, [setReminders]);
    
    const saveSlip = useCallback((slip: StoredSlip, overwriteId?: string) => {
        const newSlipId = overwriteId || generateUniqueId('slip');
        const newSlip = { ...slip, id: newSlipId };
        
        setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                return prevSlips.map(s => s.id === overwriteId ? newSlip : s);
            }
            return [...prevSlips, newSlip];
        });
        
        if (!overwriteId) {
            commitIdCounter();
        }
    }, [setPaymentSlips, generateUniqueId, commitIdCounter]);

    const updateSlips = useCallback((slips: StoredSlip[]) => setPaymentSlips(slips), [setPaymentSlips]);

    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]) => {
        const employeesToClear = employees.filter(e => employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked);
        if (employeesToClear.length === 0) return [];
        const creditCategories = credit || [];
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransactions: Transaction[] = employeesToClear.map((employee) => ({
            id: generateUniqueId('t'),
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
        commitIdCounter();
        return newCreditTransactions;
    }, [employees, credit, generateUniqueId, commitIdCounter]);
    
     const backupData = useCallback(async () => {
        const dataToBackup = { employees: rawEmployees, transactions, reminders, paymentSlips, settings: allSettings, appIcon, attachments, idCounter };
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
    }, [rawEmployees, transactions, reminders, paymentSlips, allSettings, appIcon, attachments, idCounter]);

    const restoreData = useCallback(async (file: File): Promise<boolean> => {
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
            setIdCounter(data.idCounter || 0);
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [setRawEmployees, setTransactions, setReminders, setPaymentSlips, setAllSettings, setAppIcon, setAttachments, setIdCounter]);
    
    const resetAllData = useCallback(async () => {
        await backupData();
        setRawEmployees([]);
        setTransactions([]);
        setReminders([]);
        setPaymentSlips([]);
        setAllSettings({ categories: initialCategories, adminPassword: null, passwordSettings: defaultPasswordSettings, appTheme: 'default', paymentSlipTemplate: 'template1', companyDetails: defaultCompanyDetails, autoBackupSettings: defaultAutoBackupSettings });
        setAppIcon(null);
        setAttachments({});
        setIdCounter(0);
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setAllSettings, setAppIcon, setAttachments, setIdCounter]);

    const setAdminPassword = useCallback((pw: string | null) => {
        setAllSettings(prev => ({...prev, adminPassword: pw}));
    }, [setAllSettings]);

    const setPasswordSettings = useCallback((ps: PasswordSettings) => {
        setAllSettings(prev => ({...prev, passwordSettings: ps}));
    }, [setAllSettings]);

    const setAppTheme = useCallback((theme: string) => {
        setAllSettings(prev => ({...prev, appTheme: theme}));
    }, [setAllSettings]);

    const setPaymentSlipTemplate = useCallback((tmpl: string) => {
        setAllSettings(prev => ({...prev, paymentSlipTemplate: tmpl}));
    }, [setAllSettings]);

    const setCompanyDetails = useCallback((cd: CompanyDetails) => {
        setAllSettings(prev => ({...prev, companyDetails: cd}));
    }, [setAllSettings]);

    const setAutoBackupSettings = useCallback((as: AutoBackupSettings) => {
        setAllSettings(prev => ({...prev, autoBackupSettings: as}));
    }, [setAllSettings]);


    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = { ...category, id: generateUniqueId('c') };
        commitIdCounter();
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: [...(prev.categories?.[type] || []), newCategory]
            }
        }));
    }, [setAllSettings, generateUniqueId, commitIdCounter]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).map(c => c.id === category.id ? category : c)
            }
        }));
    }, [setAllSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).filter(c => c.id !== categoryId)
            }
        }));
    }, [setAllSettings]);

    const transactionsWithDetails = useMemo(() => {
        const creditCategories = credit || [];
        const debitCategories = debit || [];
        return (transactions || []).map(t => {
            const category = t.type === 'Credit' 
                ? creditCategories.find(c => c.id === t.categoryId) 
                : debitCategories.find(c => c.id === t.categoryId);
            
            return {
                ...t,
                attachmentDataUrl: attachments?.[`attachment_${t.id}`]?.dataUrl,
                categoryName: t.categoryName || category?.name || 'Uncategorized',
                categoryIcon: t.categoryIcon || category?.icon || 'Tag',
                categoryColor: t.categoryColor || category?.color,
            };
        });
    }, [transactions, attachments, credit, debit]);


    const remindersWithDetails = useMemo(() => {
        return (reminders || []).map(r => ({
            ...r,
            attachmentDataUrl: attachments?.[`attachment_${r.id}`]?.dataUrl
        }));
    }, [reminders, attachments]);

    const contextValue: EmployeeContextType = {
        isDataLoaded,
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock,
        transactions: transactionsWithDetails,
        addTransaction, addTransactions, updateTransaction, deleteTransaction, toggleTransactionDiscard,
        updateAndSplitTransaction,
        reminders: remindersWithDetails,
        addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips, clearMultipleEmployeeDebits,
        restoreData, backupData, resetAllData, 
        creditCategories: credit || [], 
        debitCategories: debit || [],
        addCategory, updateCategory, deleteCategory,
        adminPassword: adminPassword || null, setAdminPassword,
        passwordSettings: passwordSettings || defaultPasswordSettings, setPasswordSettings,
        appTheme: appTheme || 'default', setAppTheme,
        paymentSlipTemplate: paymentSlipTemplate || 'template1', setPaymentSlipTemplate,
        companyDetails: companyDetails || defaultCompanyDetails, setCompanyDetails,
        appIcon, setAppIcon,
        autoBackupSettings: autoBackupSettings || defaultAutoBackupSettings, setAutoBackupSettings,
    };

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};

    

    