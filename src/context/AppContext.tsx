

"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useRef, useContext, Dispatch, SetStateAction, useEffect } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';
import type { Employee, Transaction, Reminder, StoredSlip, AutoBackupSettings, CompanyDetails, PasswordSettings, TransactionCategory, SpecialDeduction, StoredCompanyPayslip, ClientCompany } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
<<<<<<< HEAD
import { downloadFile } from '@/lib/utils';

=======
>>>>>>> bb455276e7676b60b6b946828b738852a6e39afd

export const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus', 'removeAdminPassword'],
    securityQuestions: [{ question: '', answer: '' }],
    autoLockDebit: true,
};

export const defaultCompanyDetails: CompanyDetails = { name: '', email: '', mobile1: '', mobile2: '', address: '', logo: '' };

export const defaultAutoBackupSettings: AutoBackupSettings = { enabled: false, frequency: 'weekly', time: '09:00', lastBackup: null };

export type Settings = {
    categories: { credit: TransactionCategory[]; debit: TransactionCategory[] };
    clientCompanies: ClientCompany[];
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
    backupData: (type: 'full' | 'update' | 'auto') => Promise<void>;
    restoreData: (file: File, mode: 'full' | 'update') => Promise<boolean>;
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
    _companyPayslips: StoredCompanyPayslip[];
    _setCompanyPayslips: Dispatch<SetStateAction<StoredCompanyPayslip[]>>;
    _isCompanyPayslipsLoaded: boolean;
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
    const { toast } = useToast();
    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', []);
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', []);
    const { data: reminders, setData: setReminders, isLoaded: remindersLoaded } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: specialDeductions, setData: setSpecialDeductions, isLoaded: specialDeductionsLoaded } = useDataPersistence<SpecialDeduction[]>('specialDeductions', []);
    const { data: companyPayslips, setData: setCompanyPayslips, isLoaded: companyPayslipsLoaded } = useDataPersistence<StoredCompanyPayslip[]>('companyPayslips', []);
    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence<Settings>('settings', {
        categories: initialCategories,
        clientCompanies: [],
        adminPassword: null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'modern',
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

<<<<<<< HEAD
    const isLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && specialDeductionsLoaded && attachmentsLoaded && iconLoaded && settingsLoaded && companyPayslipsLoaded;
=======
    const isLoaded = employeesLoaded && transactionsLoaded && remindersLoaded && slipsLoaded && specialDeductionsLoaded && attachmentsLoaded && iconLoaded && settingsLoaded && lastBackupDateLoaded;
>>>>>>> bb455276e7676b60b6b946828b738852a6e39afd
    
     const backupData = useCallback(async (type: 'full' | 'update' | 'auto') => {
        const backupType = type === 'auto' ? 'full' : type;

        const dataToBackup = {
            type: backupType,
            employees: rawEmployees,
            transactions,
            reminders,
            paymentSlips,
            specialDeductions,
            companyPayslips,
            settings: allSettings,
            appIcon,
            attachments,
        };
        const zip = new JSZip();
        zip.file("karma_ledger_backup.json", JSON.stringify(dataToBackup, null, 2));
<<<<<<< HEAD
        const zipBlob = await zip.generateAsync({
            type: "blob",
            compression: "DEFLATE",
            compressionOptions: {
                level: 9
            }
        });
        
        const prefix = type === 'auto' ? 'auto-' : (type === 'update' ? 'update-' : 'full-');
        const filename = `kl-${prefix}${format(new Date(), 'yyMMdd-HHmm')}.zip`;
        downloadFile(zipBlob, filename);
=======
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
>>>>>>> bb455276e7676b60b6b946828b738852a6e39afd

    }, [rawEmployees, transactions, reminders, paymentSlips, specialDeductions, allSettings, appIcon, attachments, companyPayslips]);

    const restoreData = useCallback(async (file: File, mode: 'full' | 'update'): Promise<boolean> => {
        try {
            const JSZip = (await import('jszip')).default;
            const zip = new JSZip();
            const contents = await zip.loadAsync(file);
            const jsonFile = Object.values(contents.files).find(f => f.name.endsWith('.json'));

            if (!jsonFile) {
                console.error("Restore Error: No file ending with .json found in the backup zip. Archive contents:", Object.keys(contents.files));
                return false;
            }
            
            const dataText = await jsonFile.async("string");
            const data = JSON.parse(dataText);

            if (mode === 'full') {
                 const defaultSettings: Settings = {
                    categories: initialCategories,
                    clientCompanies: [],
                    adminPassword: null,
                    passwordSettings: defaultPasswordSettings,
                    appTheme: 'default',
                    paymentSlipTemplate: 'modern',
                    companyDetails: defaultCompanyDetails,
                    autoBackupSettings: defaultAutoBackupSettings,
                };
                const restoredSettings: Settings = {
                    ...defaultSettings,
                    ...data.settings,
                    clientCompanies: data.settings?.clientCompanies || [],
                    passwordSettings: { ...defaultPasswordSettings, ...(data.settings?.passwordSettings || {}) },
                    autoBackupSettings: { ...defaultAutoBackupSettings, ...(data.settings?.autoBackupSettings || {}) },
                };
                setRawEmployees(data.employees || []);
                setTransactions(data.transactions || []);
                setReminders(data.reminders || []);
                setPaymentSlips(data.paymentSlips || []);
                setSpecialDeductions(data.specialDeductions || []);
                setCompanyPayslips(data.companyPayslips || []);
                setAllSettings(restoredSettings);
                setAppIcon(data.appIcon || null);
                setAttachments(data.attachments || {});
            } else { // mode === 'update'
                const mergeById = <T extends {id: string}>(
                    currentData: T[],
                    incomingData: T[]
                ): T[] => {
                    if (!incomingData || !Array.isArray(incomingData)) return currentData;
                    const existingIds = new Set(currentData.map(item => item.id));
                    const newItems = incomingData.filter(item => !existingIds.has(item.id));
                    return [...currentData, ...newItems];
                };

                setRawEmployees(prev => mergeById(prev || [], data.employees || []));
                setTransactions(prev => mergeById(prev || [], data.transactions || []));
                setReminders(prev => mergeById(prev || [], data.reminders || []));
                setPaymentSlips(prev => mergeById(prev || [], data.paymentSlips || []));
                setSpecialDeductions(prev => mergeById(prev || [], data.specialDeductions || []));
                setCompanyPayslips(prev => mergeById(prev || [], data.companyPayslips || []));
                
                setAttachments(prev => ({
                    ...prev,
                    ...(data.attachments || {})
                }));

                if (data.settings) {
                    setAllSettings(prev => {
                        const incomingCreditCategories = data.settings.categories?.credit || [];
                        const incomingDebitCategories = data.settings.categories?.debit || [];
                        const incomingClientCompanies = data.settings.clientCompanies || [];

                        const newSettings: Settings = {
                            ...prev,
                            categories: {
                                credit: mergeById(prev.categories?.credit || [], incomingCreditCategories),
                                debit: mergeById(prev.categories?.debit || [], incomingDebitCategories),
                            },
                            clientCompanies: mergeById(prev.clientCompanies || [], incomingClientCompanies),
                        };
                        
                        return newSettings;
                    });
                }
            }
            return true;
        } catch (error) {
            console.error('Restore failed:', error);
            return false;
        }
    }, [setRawEmployees, setTransactions, setReminders, setPaymentSlips, setSpecialDeductions, setCompanyPayslips, setAllSettings, setAppIcon, setAttachments]);
    
    const resetAllData = useCallback(async () => {
        await backupData('full');
        setRawEmployees([]);
        setTransactions([]);
        setReminders([]);
        setPaymentSlips([]);
        setSpecialDeductions([]);
        setCompanyPayslips([]);
        setAllSettings({ 
            categories: initialCategories,
            clientCompanies: [],
            adminPassword: null,
            passwordSettings: defaultPasswordSettings,
            appTheme: 'default',
            paymentSlipTemplate: 'modern',
            companyDetails: defaultCompanyDetails,
            autoBackupSettings: defaultAutoBackupSettings,
        });
        setAppIcon(null);
        setAttachments({});
<<<<<<< HEAD
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setSpecialDeductions, setCompanyPayslips, setAllSettings, setAppIcon, setAttachments]);
    
    // Automatic Backup Effect
    useEffect(() => {
        if (!isLoaded || !allSettings.autoBackupSettings.enabled) return;

        const { frequency, time, lastBackup } = allSettings.autoBackupSettings;
        const now = new Date();
        const lastBackupDate = lastBackup ? new Date(lastBackup) : null;
        
        let shouldBackup = false;
        if (!lastBackupDate) {
            shouldBackup = true;
        } else {
            const daysSinceLastBackup = (now.getTime() - lastBackupDate.getTime()) / (1000 * 3600 * 24);
            if (frequency === 'daily' && daysSinceLastBackup >= 1) shouldBackup = true;
            if (frequency === 'weekly' && daysSinceLastBackup >= 7) shouldBackup = true;
            if (frequency === 'monthly' && daysSinceLastBackup >= 30) shouldBackup = true;
        }

        const [backupHour, backupMinute] = time.split(':').map(Number);
        if (shouldBackup && now.getHours() >= backupHour && now.getMinutes() >= backupMinute) {
             console.log("Performing automatic backup...");
             backupData('auto').then(() => {
                setAllSettings(prev => ({
                    ...prev,
                    autoBackupSettings: { ...prev.autoBackupSettings, lastBackup: new Date().toISOString() }
                }));
                toast({
                    title: "Automatic Backup Complete",
                    description: "Your data has been automatically backed up and downloaded."
                });
             });
        }
    }, [isLoaded, allSettings.autoBackupSettings, backupData, setAllSettings, toast]);
=======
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
>>>>>>> bb455276e7676b60b6b946828b738852a6e39afd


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
        _companyPayslips: companyPayslips,
        _setCompanyPayslips: setCompanyPayslips,
        _isCompanyPayslipsLoaded: companyPayslipsLoaded,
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
