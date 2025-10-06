
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useRef, useContext, Dispatch, SetStateAction, useEffect } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';
import type { Employee, Transaction, Reminder, StoredSlip, AutoBackupSettings, CompanyDetails, PasswordSettings, TransactionCategory, SpecialDeduction } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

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
    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', []);
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders, isLoaded: remindersLoaded } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: specialDeductions, setData: setSpecialDeductions, isLoaded: specialDeductionsLoaded } = useDataPersistence<SpecialDeduction[]>('specialDeductions', []);
    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence<Settings>('settings', {
        categories: initialCategories,
        adminPassword: null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });
    const { data: attachments, setData: setAttachments, isLoaded: attachmentsLoaded } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {});
    const { data: appIcon, setData: setAppIcon, isLoaded: iconLoaded } = useDataPersistence<string | null>('appIcon', null);
    const { data: lastBackupDate, setData: setLastBackupDate, isLoaded: lastBackupDateLoaded } = useDataPersistence<string | null>('lastBackupDate', null);
    const { toast } = useToast();

    const generateUniqueId = useCallback((prefix: string) => {
        const newId = Date.now() + Math.random();
        return `${prefix}_${newId.toString(36)}`;
    }, []);

    const isLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && specialDeductionsLoaded && attachmentsLoaded && iconLoaded && settingsLoaded && lastBackupDateLoaded;
    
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
        setLastBackupDate(new Date().toISOString());
    }, [rawEmployees, transactions, reminders, paymentSlips, specialDeductions, allSettings, appIcon, attachments, setLastBackupDate]);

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
        });
        setAppIcon(null);
        setAttachments({});
        setLastBackupDate(null);
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setSpecialDeductions, setAllSettings, setAppIcon, setAttachments, setLastBackupDate]);


    useEffect(() => {
        if (!isLoaded || !allSettings.autoBackupSettings.enabled) return;

        const checkAndTriggerBackup = () => {
            const now = new Date();
            const lastBackup = lastBackupDate ? new Date(lastBackupDate) : null;
            const { frequency, time } = allSettings.autoBackupSettings;

            let shouldBackup = false;

            if (!lastBackup) {
                shouldBackup = true; 
            } else {
                const msSinceLastBackup = now.getTime() - lastBackup.getTime();
                let requiredInterval = 0;
                if (frequency === 'daily') requiredInterval = 24 * 60 * 60 * 1000;
                else if (frequency === 'weekly') requiredInterval = 7 * 24 * 60 * 60 * 1000;
                else if (frequency === 'monthly') {
                    const nextMonth = new Date(lastBackup);
                    nextMonth.setMonth(nextMonth.getMonth() + 1);
                    requiredInterval = nextMonth.getTime() - lastBackup.getTime();
                }
                
                if (msSinceLastBackup >= requiredInterval) {
                     const [hours, minutes] = time.split(':').map(Number);
                     if (now.getHours() > hours || (now.getHours() === hours && now.getMinutes() >= minutes)) {
                        shouldBackup = true;
                     }
                }
            }
            
            if (shouldBackup) {
                backupData().then(() => {
                    toast({
                        title: "Automatic Backup Complete",
                        description: `Your data has been automatically backed up as scheduled on ${format(new Date(), 'PP')}.`,
                    });
                });
            }
        };

        const intervalId = setInterval(checkAndTriggerBackup, 60 * 60 * 1000); 

        return () => clearInterval(intervalId);
    }, [isLoaded, allSettings.autoBackupSettings, lastBackupDate, backupData, toast]);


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
