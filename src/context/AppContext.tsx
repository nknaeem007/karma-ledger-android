

"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useRef, useContext, Dispatch, SetStateAction, useEffect } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';
import type { Employee, Transaction, Reminder, StoredSlip, AutoBackupSettings, CompanyDetails, PasswordSettings, TransactionCategory, SpecialDeduction } from '@/lib/types';
import { Loader2 } from 'lucide-react';


export const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus', 'removeAdminPassword'],
    securityQuestions: [{ question: '', answer: '' }],
    autoLockDebit: true,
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
    isRealtimeSyncEnabled: boolean;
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
    _isEmployeesLoaded: boolean;
    _transactions: Transaction[];
    _setTransactions: Dispatch<SetStateAction<Transaction[]>>;
    _isTransactionsLoaded: boolean;
    _reminders: Reminder[];
    _setReminders: Dispatch<SetStateAction<Reminder[]>>;
    _isRemindersLoaded: boolean;
    _paymentSlips: StoredSlip[];
    _setPaymentSlips: Dispatch<SetStateAction<StoredSlip[]>>;
    _isSlipsLoaded: boolean;
    _specialDeductions: SpecialDeduction[];
    _setSpecialDeductions: Dispatch<SetStateAction<SpecialDeduction[]>>;
    _isSpecialDeductionsLoaded: boolean;
    _allSettings: Settings;
    _setAllSettings: Dispatch<SetStateAction<Settings>>;
    _isSettingsLoaded: boolean;
    _attachments: Record<string, {name: string, dataUrl: string}>;
    _setAttachments: Dispatch<SetStateAction<Record<string, {name: string, dataUrl: string}>>>;
    _isAttachmentsLoaded: boolean;
    _appIcon: string | null;
    _setAppIcon: (icon: string | null) => void;
    _isIconLoaded: boolean;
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
    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence<Settings>('settings', {
        categories: initialCategories,
        adminPassword: null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
        isRealtimeSyncEnabled: true,
    }, false); // Initially, we won't persist settings until we can check the sync setting.

    const isRealtimeSyncEnabled = allSettings?.isRealtimeSyncEnabled ?? true;

    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', [], isRealtimeSyncEnabled);
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', [], isRealtimeSyncEnabled);
    const { data: reminders, setData: setReminders, isLoaded: remindersLoaded } = useDataPersistence<Reminder[]>('reminders', [], isRealtimeSyncEnabled);
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', [], isRealtimeSyncEnabled);
    const { data: specialDeductions, setData: setSpecialDeductions, isLoaded: specialDeductionsLoaded } = useDataPersistence<SpecialDeduction[]>('specialDeductions', [], isRealtimeSyncEnabled);
    const { data: attachments, setData: setAttachments, isLoaded: attachmentsLoaded } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {}, isRealtimeSyncEnabled);
    const { data: appIcon, setData: setAppIcon, isLoaded: iconLoaded } = useDataPersistence<string | null>('appIcon', null, isRealtimeSyncEnabled);

    // Settings are always persisted.
    useEffect(() => {
        if(settingsLoaded){
            setAllSettings(allSettings);
        }
    }, [allSettings, setAllSettings, settingsLoaded]);
    
    const generateUniqueId = useCallback((prefix: string) => {
        const newId = Date.now() + Math.random();
        return `${prefix}_${newId.toString(36)}`;
    }, []);

    const isLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && specialDeductionsLoaded && attachmentsLoaded && iconLoaded && settingsLoaded;
    
     const backupData = useCallback(async () => {
        const dataToBackup = { employees: rawEmployees, transactions, reminders, paymentSlips, specialDeductions, settings: allSettings, appIcon, attachments };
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
    }, [rawEmployees, transactions, reminders, paymentSlips, specialDeductions, allSettings, appIcon, attachments]);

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
                isRealtimeSyncEnabled: true,
            };

            const restoredSettings: Settings = {
                ...defaultSettings,
                ...data.settings,
                passwordSettings: {
                    ...defaultPasswordSettings,
                    ...(data.settings?.passwordSettings || {}),
                }
            };
            
            setRawEmployees(data.employees || []);
            setTransactions(data.transactions || []);
            setReminders(data.reminders || []);
            setPaymentSlips(data.paymentSlips || []);
            setSpecialDeductions(data.specialDeductions || []);
            setAllSettings(restoredSettings);
            setAppIcon(data.appIcon || null);
            setAttachments(data.attachments || {});
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [setRawEmployees, setTransactions, setReminders, setPaymentSlips, setSpecialDeductions, setAllSettings, setAppIcon, setAttachments]);
    
    const resetAllData = useCallback(async () => {
        await backupData();
        setRawEmployees([]);
        setTransactions([]);
        setReminders([]);
        setPaymentSlips([]);
        setSpecialDeductions([]);
        setAllSettings({ 
            categories: initialCategories,
            adminPassword: null,
            passwordSettings: defaultPasswordSettings,
            appTheme: 'default',
            paymentSlipTemplate: 'template1',
            companyDetails: defaultCompanyDetails,
            autoBackupSettings: defaultAutoBackupSettings,
            isRealtimeSyncEnabled: true,
        });
        setAppIcon(null);
        setAttachments({});
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setSpecialDeductions, setAllSettings, setAppIcon, setAttachments]);

    const contextValue: AppContextType = {
        isLoaded,
        backupData,
        restoreData,
        resetAllData,
        generateUniqueId,
        _rawEmployees: rawEmployees,
        _setRawEmployees: setRawEmployees,
        _isEmployeesLoaded: employeesLoaded,
        _transactions: transactions,
        _setTransactions: setTransactions,
        _isTransactionsLoaded: transactionsLoaded,
        _reminders: reminders,
        _setReminders: setReminders,
        _isRemindersLoaded: remindersLoaded,
        _paymentSlips: paymentSlips,
        _setPaymentSlips: setPaymentSlips,
        _isSlipsLoaded: slipsLoaded,
        _specialDeductions: specialDeductions,
        _setSpecialDeductions: setSpecialDeductions,
        _isSpecialDeductionsLoaded: specialDeductionsLoaded,
        _allSettings: allSettings,
        _setAllSettings: setAllSettings,
        _isSettingsLoaded: settingsLoaded,
        _attachments: attachments,
        _setAttachments: setAttachments,
        _isAttachmentsLoaded: attachmentsLoaded,
        _appIcon: appIcon,
        _setAppIcon: setAppIcon,
        _isIconLoaded: iconLoaded,
    };
    
    if (!isLoaded) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    
    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
};
