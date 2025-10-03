
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useRef, useContext, Dispatch, SetStateAction, useEffect } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';
import type { Employee, Transaction, Reminder, StoredSlip, AutoBackupSettings, CompanyDetails, PasswordSettings, TransactionCategory, JournalEntry } from '@/lib/types';
import { Loader2 } from 'lucide-react';


export const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus', 'removeAdminPassword'],
    securityQuestions: [{ question: '', answer: '' }],
};

export const defaultCompanyDetails: CompanyDetails = { name: '', email: '', mobile1: '', mobile2: '', address: '', logo: '' };

export const defaultAutoBackupSettings: AutoBackupSettings = { enabled: false, frequency: 'weekly', time: '09:00' };

export type Settings = {
    categories: { credit: TransactionCategory[]; debit: TransactionCategory[] };
    adminPassword: string | null;
    passwordSettings: PasswordSettings;
    appTheme: string;
    paymentSlipTemplate: string;
    companyDetails: CompanyDetails;
    autoBackupSettings: AutoBackupSettings;
}

interface AppContextType {
    isLoaded: boolean;
    
    // Functions
    backupData: () => Promise<void>;
    restoreData: (file: File) => Promise<boolean>;
    resetAllData: () => Promise<void>;
    generateUniqueId: (prefix: string) => string;
    
    // Exposed for direct use by other contexts
    _rawEmployees: Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[];
    _setRawEmployees: Dispatch<SetStateAction<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>>;
    _transactions: Transaction[];
    _setTransactions: Dispatch<SetStateAction<Transaction[]>>;
    _reminders: Reminder[];
    _setReminders: Dispatch<SetStateAction<Reminder[]>>;
    _paymentSlips: StoredSlip[];
    _setPaymentSlips: Dispatch<SetStateAction<StoredSlip[]>>;
    _allSettings: Settings;
    _setAllSettings: Dispatch<SetStateAction<Settings>>;
    _attachments: Record<string, {name: string, dataUrl: string}>;
    _setAttachments: Dispatch<SetStateAction<Record<string, {name: string, dataUrl: string}>>>;
    _appIcon: string | null;
    _setAppIcon: (icon: string | null) => void;
}

export const AppContext = createContext<AppContextType | null>(null);

export const useAppComponent = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAppComponent must be used within an AppProvider');
    }
    return context;
}

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', []);
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders, isLoaded: remindersLoaded } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: attachments, setData: setAttachments, isLoaded: attachmentsLoaded } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {});
    const { data: appIcon, setData: setAppIcon, isLoaded: iconLoaded } = useDataPersistence<string | null>('appIcon', null);
    const { data: idCounter, setData: setIdCounter, isLoaded: idCounterLoaded } = useDataPersistence<number>('idCounter', 0);
    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence<Settings>('settings', {
        categories: initialCategories,
        adminPassword: null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });
    
    const generateUniqueId = useCallback((prefix: string) => {
        let newId: number;
        let finalId: string = '';
        setIdCounter(prevCounter => {
            newId = prevCounter + 1;
            finalId = `${prefix}_${newId}`;
            return newId;
        });
        return finalId;
    }, [setIdCounter]);

    const isLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && attachmentsLoaded && iconLoaded && idCounterLoaded && settingsLoaded;
    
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
            
            const defaultSettings: Settings = {
                categories: initialCategories,
                adminPassword: null,
                passwordSettings: defaultPasswordSettings,
                appTheme: 'default',
                paymentSlipTemplate: 'template1',
                companyDetails: defaultCompanyDetails,
                autoBackupSettings: defaultAutoBackupSettings,
            };

            const restoredSettings = { ...defaultSettings, ...data.settings };
            
            setRawEmployees(data.employees || []);
            setTransactions(data.transactions || []);
            setReminders(data.reminders || []);
            setPaymentSlips(data.paymentSlips || []);
            setAllSettings(restoredSettings);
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
        setAttachments({});
        setIdCounter(0);
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setAllSettings, setAppIcon, setAttachments, setIdCounter]);

    const contextValue: AppContextType = {
        isLoaded,
        backupData,
        restoreData,
        resetAllData,
        generateUniqueId,
        _rawEmployees: rawEmployees,
        _setRawEmployees: setRawEmployees,
        _transactions: transactions,
        _setTransactions: setTransactions,
        _reminders: reminders,
        _setReminders: setReminders,
        _paymentSlips: paymentSlips,
        _setPaymentSlips: setPaymentSlips,
        _allSettings: allSettings,
        _setAllSettings: setAllSettings,
        _attachments: attachments,
        _setAttachments: setAttachments,
        _appIcon: appIcon,
        _setAppIcon: setAppIcon,
    };

    if (!isLoaded) {
        return <div className="flex h-screen w-full items-center justify-center"><Loader2 className="animate-spin h-8 w-8"/></div>;
    }
    
    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
};
