

"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, PendingInstallment, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import { initialCategories, initialEmployeesRaw, initialTransactions } from '@/lib/initial-data';
import { addDays, addMonths, parseISO } from 'date-fns';

interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: (Omit<NewTransactionData, 'employeeId'> & { employeeIds: string[] }) | NewTransactionData) => Promise<void>;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    clearEmployeeDebit: (employeeId: string) => boolean;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => number;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount'>, splits: TransactionSplit[]) => void;
    getPendingInstallments: () => PendingInstallment[];
    reminders: Reminder[];
    addReminder: (reminderData: NewReminderData) => Promise<void>;
    updateReminder: (reminderData: UpdateReminderData) => Promise<void>;
    deleteReminder: (reminderId: string) => void;
    toggleReminderCompletion: (reminderId: string) => void;
    paymentSlips: StoredSlip[];
    saveSlip: (slip: StoredSlip, overwriteId?: string) => void;
    updateSlips: (slips: StoredSlip[]) => void;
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
    showReminders: boolean;
    toggleReminders: () => void;
    accentColor: string;
    setAccentColor: (color: string) => void;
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
    employees: [],
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    transactions: [],
    addTransaction: async () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    clearEmployeeDebit: () => false,
    clearMultipleEmployeeDebits: () => 0,
    updateAndSplitTransaction: () => {},
    getPendingInstallments: () => [],
    reminders: [],
    addReminder: async () => {},
    updateReminder: async () => {},
    deleteReminder: () => {},
    toggleReminderCompletion: () => {},
    paymentSlips: [],
    saveSlip: () => {},
    updateSlips: () => {},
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
    showReminders: false,
    toggleReminders: () => {},
    accentColor: '195 90% 50%',
    setAccentColor: () => {},
    paymentSlipTemplate: 'template1',
    setPaymentSlipTemplate: () => {},
    companyDetails: defaultCompanyDetails,
    setCompanyDetails: () => {},
    appIcon: null,
    setAppIcon: () => {},
    autoBackupSettings: defaultAutoBackupSettings,
    setAutoBackupSettings: () => {},
});

const calculateBalances = (employees: Omit<Employee, 'balance'>[], transactions: Transaction[]): Employee[] => {
    const balances = new Map<string, number>();
    const validTransactions = transactions.filter(t => !t.isDiscarded && new Date(t.date) <= new Date());

    validTransactions.forEach(t => {
        const currentBalance = balances.get(t.employeeId) || 0;
        const change = t.type === 'Credit' ? t.amount : -t.amount;
        balances.set(t.employeeId, currentBalance + change);
    });

    return employees.map(emp => ({
        ...emp,
        balance: balances.get(emp.id) || 0,
    }));
};

export const EmployeeProvider = ({ children }: { children: React.ReactNode }) => {
    
    const { data: rawEmployees, setData: setRawEmployees } = useDataPersistence<Omit<Employee, 'balance'>[]>('employees', initialEmployeesRaw);
    const { data: transactions, setData: setTransactions } = useDataPersistence<Transaction[]>('transactions', initialTransactions);
    const { data: categories, setData: setCategories } = useDataPersistence<{ credit: TransactionCategory[]; debit: TransactionCategory[] }>('transactionCategories', initialCategories);
    const { data: adminPassword, setData: setAdminPassword } = useDataPersistence<string | null>('adminPassword', null);
    const { data: passwordSettings, setData: setPasswordSettings } = useDataPersistence<PasswordSettings>('passwordSettings', defaultPasswordSettings);
    const { data: reminders, setData: setReminders } = useDataPersistence<Reminder[]>('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: accentColor, setData: setAccentColor } = useDataPersistence<string>('accentColor', '195 90% 50%');
    const { data: paymentSlipTemplate, setData: setPaymentSlipTemplate } = useDataPersistence<string>('paymentSlipTemplate', 'template1');
    const { data: companyDetails, setData: setCompanyDetails } = useDataPersistence<CompanyDetails>('companyDetails', defaultCompanyDetails);
    const { data: appIcon, setData: setAppIcon } = useDataPersistence<string | null>('appIcon', null);
    const { data: autoBackupSettings, setData: setAutoBackupSettings } = useDataPersistence<AutoBackupSettings>('autoBackupSettings', defaultAutoBackupSettings);
    const { data: showReminders, setData: setShowReminders } = useDataPersistence<boolean>('showReminders', false);

    const creditCategories = categories.credit;
    const debitCategories = categories.debit;

    const toggleReminders = useCallback(() => setShowReminders(s => !s), [setShowReminders]);

    useEffect(() => {
        const root = window.document.documentElement;
        root.style.setProperty('--primary', accentColor);
        root.style.setProperty('--accent', accentColor);
        root.style.setProperty('--ring', accentColor);
    }, [accentColor]);

    const employees = useMemo(() => calculateBalances(rawEmployees, transactions), [rawEmployees, transactions]);

    const backupData = useCallback(async () => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();

        const allData = {
            employees: rawEmployees,
            transactions,
            categories: { credit: creditCategories, debit: debitCategories },
            reminders,
            paymentSlips,
            adminPassword,
            passwordSettings,
            accentColor,
            paymentSlipTemplate,
            companyDetails,
            appIcon,
            autoBackupSettings,
            showReminders,
        };

        zip.file("karma_ledger_backup.json", JSON.stringify(allData, null, 2));
        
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

    }, [rawEmployees, transactions, creditCategories, debitCategories, reminders, paymentSlips, adminPassword, passwordSettings, accentColor, paymentSlipTemplate, companyDetails, appIcon, autoBackupSettings, showReminders]);

    const restoreData = useCallback(async (file: File): Promise<boolean> => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        try {
            const contents = await zip.loadAsync(file);
            const dataFile = contents.file("karma_ledger_backup.json");
            if (!dataFile) throw new Error("Backup is missing karma_ledger_backup.json");

            const dataText = await dataFile.async("string");
            const data = JSON.parse(dataText);

            if (!data.employees || !data.transactions) {
                 throw new Error('Invalid backup file format.');
            }

            setRawEmployees(data.employees || initialEmployeesRaw);
            setTransactions(data.transactions || initialTransactions);
            setCategories(data.categories || initialCategories);
            setReminders(data.reminders || []);
            setPaymentSlips(data.paymentSlips || []);
            setAdminPassword(data.adminPassword || null);
            setPasswordSettings(data.passwordSettings || defaultPasswordSettings);
            setAccentColor(data.accentColor || '195 90% 50%');
            setPaymentSlipTemplate(data.paymentSlipTemplate || 'template1');
            setCompanyDetails(data.companyDetails || defaultCompanyDetails);
            setAppIcon(data.appIcon || null);
            setAutoBackupSettings(data.autoBackupSettings || defaultAutoBackupSettings);
            setShowReminders(data.showReminders || false);
            
            window.location.reload();
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [
        setRawEmployees, setTransactions, setReminders, setCategories, setPaymentSlips,
        setAdminPassword, setPasswordSettings, setAccentColor, setPaymentSlipTemplate,
        setCompanyDetails, setAppIcon, setAutoBackupSettings, setShowReminders
    ]);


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

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        
        const createEmployee = (avatarDataUrl?: string) => {
            setRawEmployees(prev => {
                const newEmployeeRaw: Omit<Employee, 'balance'> = {
                    ...restData,
                    id: 'e' + (Math.random().toString(36).substr(2, 9)),
                    lastPayment: new Date().toISOString().split('T')[0],
                    avatar: avatarDataUrl || `https://picsum.photos/seed/${prev.length + 1}/100/100`,
                    avatarDataUrl: avatarDataUrl,
                    initials: newEmployeeData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
                    isIgnored: false,
                };
                return [...prev, newEmployeeRaw];
            });
        };

        if (avatarFile) {
            return new Promise<void>((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    createEmployee(dataUrl);
                    resolve();
                };
                reader.readAsDataURL(avatarFile);
            });
        } else {
            createEmployee();
            return Promise.resolve();
        }
    }, [setRawEmployees]);
    
    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        const applyUpdate = (avatarDataUrl?: string) => {
             setRawEmployees(prev => prev.map(emp => {
                if (emp.id === employeeId) {
                    const updatedEmp: Omit<Employee, 'balance'> = {
                        ...emp,
                        ...restData,
                        initials: restData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
                    };
                    if (avatarDataUrl !== undefined) {
                        updatedEmp.avatarDataUrl = avatarDataUrl;
                        // Also update the main avatar to the new data URL if it exists, otherwise keep old or generate new
                        updatedEmp.avatar = avatarDataUrl || `https://picsum.photos/seed/${prev.findIndex(e => e.id === emp.id) + 1}/100/100`;
                    }
                    return updatedEmp;
                }
                return emp;
            }));
        }

       if (avatarFile) {
            return new Promise<void>((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    applyUpdate(dataUrl);
                    resolve();
                };
                reader.readAsDataURL(avatarFile);
            });
        } else {
            applyUpdate();
            return Promise.resolve();
        }
    }, [setRawEmployees]);

    const deleteEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => prev.filter(emp => emp.id !== employeeId));
        setTransactions(prev => prev.filter(t => t.employeeId !== employeeId));
    }, [setRawEmployees, setTransactions]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => 
            prev.map(emp => 
                emp.id === employeeId ? { ...emp, isIgnored: !emp.isIgnored } : emp
            )
        );
    }, [setRawEmployees]);

    const addReminder = useCallback((reminderData: NewReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        
        return new Promise<void>((resolve, reject) => {
            const createReminder = (attachmentDataUrl?: string, attachmentName?: string) => {
                const newReminder: Reminder = {
                    id: 'r' + (Math.random().toString(36).substr(2, 9)),
                    ...restData,
                    isCompleted: false,
                    attachmentDataUrl,
                    attachmentName,
                };
                setReminders(prev => [...prev, newReminder]);
                resolve();
            };

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    createReminder(e.target?.result as string, attachmentFile.name);
                };
                reader.onerror = reject;
                reader.readAsDataURL(attachmentFile);
            } else {
                createReminder();
            }
        });
    }, [setReminders]);

    const addTransaction = useCallback((
        transactionData: (Omit<NewTransactionData, 'employeeId'> & { employeeIds: string[] }) | NewTransactionData
    ) => {
        
        return new Promise<void>((resolve, reject) => {
            let employeeIdList: string[];
            let restData: Omit<NewTransactionData, 'employeeId' | 'employeeIds'>;

            if ('employeeIds' in transactionData) {
                const { employeeIds, ...rData } = transactionData;
                employeeIdList = employeeIds;
                restData = rData;
            } else {
                const { employeeId, ...rData } = transactionData;
                employeeIdList = [employeeId];
                restData = rData;
            }

            const { attachmentFile, recurring, ...finalRestData } = restData as (Omit<NewTransactionData, 'employeeId'|'employeeIds'|'attachmentFile'> & {attachmentFile?: File});

            const processTransactions = (attachmentDataUrl?: string, attachmentName?: string) => {
                 setTransactions(prevTransactions => {
                    const transactionsToAdd: Transaction[] = [];
                    
                    if (!employeeIdList) return prevTransactions;

                     const category = finalRestData.type === 'Credit' 
                            ? creditCategories.find(c => c.id === finalRestData.categoryId) 
                            : debitCategories.find(c => c.id === finalRestData.categoryId);

                    if (recurring?.enabled && employeeIdList.length > 0) {
                        const { firstPaymentDate, firstPaymentTime, numberOfInstallments, frequency } = recurring;
                        let currentDate = parseISO(firstPaymentDate);
                        const [hours, minutes] = firstPaymentTime.split(':').map(Number);
                        currentDate.setHours(hours, minutes);

                        for (let i = 1; i <= numberOfInstallments; i++) {
                            const note = `${finalRestData.note || category?.name || 'Installment'} (${i} of ${numberOfInstallments})`;
                            
                             employeeIdList.forEach(employeeId => {
                                transactionsToAdd.push({
                                    ...finalRestData,
                                    employeeId,
                                    id: `t${Math.random().toString(36).substr(2, 9)}`,
                                    date: currentDate.toISOString(),
                                    note: note,
                                    counterValue: i,
                                    totalInstallments: numberOfInstallments,
                                    categoryId: category?.id,
                                    categoryName: category?.name,
                                    categoryIcon: category?.icon,
                                    categoryColor: category?.color,
                                    attachmentDataUrl,
                                    attachmentName,
                                });
                            });
                            
                            if (frequency === 'weekly') currentDate = addDays(currentDate, 7);
                            else if (frequency === '15-days') currentDate = addDays(currentDate, 15);
                            else if (frequency === 'monthly') currentDate = addMonths(currentDate, 1);
                        }
                    } else {
                        employeeIdList.forEach(employeeId => {
                            let finalNote = finalRestData.note;
                            let counterValue: number | undefined;
                            
                            if (category?.hasCounter) {
                                if (finalRestData.counterValue) {
                                    counterValue = finalRestData.counterValue;
                                } else {
                                    const existingCount = prevTransactions
                                        .filter(pt => pt.employeeId === employeeId && pt.categoryId === finalRestData.categoryId)
                                        .reduce((max, curr) => Math.max(max, curr.counterValue || 0), 0);
                                    counterValue = existingCount + 1;
                                }

                                if (!finalRestData.note) {
                                    if (finalRestData.totalInstallments) {
                                        finalNote = `${category.name} (${counterValue} of ${finalRestData.totalInstallments})`;
                                    } else {
                                        finalNote = `${category.name} #${counterValue}`;
                                    }
                                }
                            }
                            
                            transactionsToAdd.push({
                                ...finalRestData,
                                employeeId,
                                id: `t${Math.random().toString(36).substr(2, 9)}`,
                                date: finalRestData.date || new Date().toISOString(),
                                note: finalNote || "",
                                counterValue: counterValue,
                                categoryId: category?.id,
                                categoryName: category?.name,
                                categoryIcon: category?.icon,
                                categoryColor: category?.color,
                                attachmentDataUrl,
                                attachmentName,
                            });
                        });
                    }
                    
                    return [...transactionsToAdd, ...prevTransactions];
                });
                resolve();
            }
            
            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    processTransactions(e.target?.result as string, attachmentFile.name);
                };
                reader.onerror = (error) => reject(error);
                reader.readAsDataURL(attachmentFile);
            } else {
                processTransactions();
            }
        });
    }, [creditCategories, debitCategories, setTransactions]);

    const updateTransaction = useCallback((transactionData: UpdateTransactionData) => {
        return new Promise<void>((resolve, reject) => {
            const { attachmentFile, ...restData } = transactionData as (UpdateTransactionData & { attachmentFile?: File });
            
            const applyUpdate = (attachmentDataUrl?: string, attachmentName?: string) => {
                setTransactions(prev => prev.map(t => {
                    if (t.id === restData.id) {
                        const updatedTransaction: Transaction = { ...t, ...restData };
                        
                        if (attachmentFile) {
                            updatedTransaction.attachmentDataUrl = attachmentDataUrl;
                            updatedTransaction.attachmentName = attachmentName;
                        } else if ('attachmentFile' in transactionData && !attachmentFile) {
                            delete updatedTransaction.attachmentDataUrl;
                            delete updatedTransaction.attachmentName;
                        }
                        
                        return updatedTransaction;
                    }
                    return t;
                }));
                resolve();
            };

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    applyUpdate(e.target?.result as string, attachmentFile.name);
                };
                reader.onerror = (error) => reject(error);
                reader.readAsDataURL(attachmentFile);
            } else {
                applyUpdate();
            }
        });
    }, [setTransactions]);

    const deleteTransaction = useCallback((transactionId: string) => {
        setTransactions(prev => prev.filter(t => t.id !== transactionId));
    }, [setTransactions]);

    const toggleTransactionDiscard = useCallback((transactionId: string, remark?: string) => {
        setTransactions(prev => prev.map(t => {
            if (t.id === transactionId) {
                const isCurrentlyDiscarded = t.isDiscarded;
                return {
                    ...t,
                    isDiscarded: !isCurrentlyDiscarded,
                    discardRemark: !isCurrentlyDiscarded ? remark : undefined
                };
            }
            return t;
        }));
    }, [setTransactions]);

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount'>, splits: TransactionSplit[]) => {
        setTransactions(prev => {
            const newFullTransactions: Transaction[] = splits.map(split => ({
                ...(masterData as Transaction),
                employeeId: split.employeeId,
                amount: split.amount,
                id: `t${Math.random().toString(36).substr(2, 9)}`,
                date: masterData.date || new Date().toISOString(),
            }));
            const filtered = prev.filter(t => t.id !== originalTransactionId);
            return [...newFullTransactions, ...filtered];
        });
    }, [setTransactions]);

    const clearEmployeeDebit = useCallback((employeeId: string): boolean => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee || employee.balance >= 0) {
            return false;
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

        addTransaction({...(settlementTransaction as any), employeeIds: [employeeId] });
        return true;
    }, [employees, creditCategories, addTransaction]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]): number => {
        const employeesToClear = employees.filter(emp => employeeIds.includes(emp.id) && emp.balance < 0);
        if (employeesToClear.length === 0) return 0;
    
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));

        const transactionsToCreate: NewTransactionData[] = employeesToClear.map(emp => ({
            employeeId: emp.id,
            type: 'Credit' as const,
            amount: Math.abs(emp.balance),
            date: new Date().toISOString(),
            note: 'Bulk Debit Cleared',
            categoryId: settlementCategory?.id,
            categoryName: settlementCategory?.name || 'Settlement',
            categoryIcon: settlementCategory?.icon || 'ShieldCheck',
            categoryColor: settlementCategory?.color || '#22c55e',
        }));
        
        transactionsToCreate.forEach(t => addTransaction(t));

        return employeesToClear.length;
    }, [creditCategories, employees, addTransaction]);

    const getPendingInstallments = useCallback((): PendingInstallment[] => {
        const counterCategories = [...creditCategories, ...debitCategories].filter(c => c.hasCounter);
        if (counterCategories.length === 0) return [];
    
        const pending: PendingInstallment[] = [];
    
        for (const employee of rawEmployees) {
            for (const category of counterCategories) {
                const employeeTransactionsForCategory = transactions
                    .filter(t => t.employeeId === employee.id && t.categoryId === category.id)
                    .sort((a, b) => (b.counterValue || 0) - (a.counterValue || 0));

                const lastTransaction = employeeTransactionsForCategory[0];
    
                if (lastTransaction) {
                    const lastCounter = lastTransaction.counterValue || 0;
                    const totalInstallments = lastTransaction.totalInstallments;

                    if (totalInstallments && lastCounter >= totalInstallments) {
                        continue; // All installments paid, so no reminder needed
                    }

                    pending.push({
                        employee: employee as Employee,
                        category: category,
                        lastCounterValue: lastCounter,
                        nextCounterValue: lastCounter + 1,
                        totalInstallments: totalInstallments,
                    });
                }
            }
        }
        return pending.sort((a, b) => a.employee.name.localeCompare(b.employee.name));
    }, [creditCategories, debitCategories, rawEmployees, transactions]);

    const resetAllData = useCallback(async () => {
        await backupData();
        setRawEmployees([]);
        setTransactions([]);
        setCategories(initialCategories);
        setReminders([]);
        setPaymentSlips([]);
        setAdminPassword(null);
        window.location.reload();
    }, [backupData, setRawEmployees, setTransactions, setCategories, setReminders, setAdminPassword, setPaymentSlips]);

    const updateReminder = useCallback((reminderData: UpdateReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        
        return new Promise<void>((resolve, reject) => {
            const applyUpdate = (attachmentDataUrl?: string, attachmentName?: string) => {
                setReminders(prev => prev.map(r => {
                    if (r.id === restData.id) {
                        const updatedReminder: Reminder = { ...r, ...restData };
                        if (attachmentFile) {
                            updatedReminder.attachmentDataUrl = attachmentDataUrl;
                            updatedReminder.attachmentName = attachmentName;
                        }
                        return updatedReminder;
                    }
                    return r;
                }));
                resolve();
            };

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    applyUpdate(e.target?.result as string, attachmentFile.name);
                };
                reader.onerror = reject;
                reader.readAsDataURL(attachmentFile);
            } else {
                applyUpdate();
            }
        });
    }, [setReminders]);

    const deleteReminder = useCallback((reminderId: string) => {
        setReminders(prev => prev.filter(r => r.id !== reminderId));
    }, [setReminders]);

    const toggleReminderCompletion = useCallback((reminderId: string) => {
        setReminders(prev => prev.map(r => r.id === reminderId ? { ...r, isCompleted: !r.isCompleted } : r));
    }, [setReminders]);

    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = {
            ...category,
            id: 'c' + (Math.random().toString(36).substr(2, 9)),
        };
        setCategories(prev => ({
            ...prev,
            [type]: [...prev[type], newCategory],
        }));
    }, [setCategories]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
       setCategories(prev => ({
           ...prev,
           [type]: prev[type].map(c => c.id === category.id ? category : c),
       }));
    }, [setCategories]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        setCategories(prev => ({
            ...prev,
            [type]: prev[type].filter(c => c.id !== categoryId),
        }));
    }, [setCategories]);

    const saveSlip = useCallback((slip: StoredSlip, overwriteId?: string) => {
        setPaymentSlips(prev => {
            if (overwriteId) {
                const index = prev.findIndex(s => s.id === overwriteId);
                if (index !== -1) {
                    const newSlips = [...prev];
                    newSlips[index] = { ...slip, id: overwriteId, status: prev[index].status }; // Preserve status
                    return newSlips;
                }
            }
            return [...prev, slip];
        });
    }, [setPaymentSlips]);

    const updateSlips = useCallback((slips: StoredSlip[]) => {
        setPaymentSlips(slips);
    }, [setPaymentSlips]);

    const contextValue = useMemo(() => ({
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee,
        transactions, addTransaction, updateTransaction, deleteTransaction, toggleTransactionDiscard, clearEmployeeDebit,
        clearMultipleEmployeeDebits, updateAndSplitTransaction, getPendingInstallments,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, setAdminPassword,
        passwordSettings, setPasswordSettings, showReminders, toggleReminders,
        accentColor, setAccentColor, paymentSlipTemplate, setPaymentSlipTemplate,
        companyDetails, setCompanyDetails, appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings,
    }), [
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee,
        transactions, addTransaction, updateTransaction, deleteTransaction, toggleTransactionDiscard, clearEmployeeDebit,
        clearMultipleEmployeeDebits, updateAndSplitTransaction, getPendingInstallments,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, setAdminPassword,
        passwordSettings, setPasswordSettings, showReminders, toggleReminders,
        accentColor, setAccentColor, paymentSlipTemplate, setPaymentSlipTemplate,
        companyDetails, setCompanyDetails, appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings
    ]);


    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
