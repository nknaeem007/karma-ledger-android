

"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import { initialCategories, initialEmployeesRaw, initialTransactions } from '@/lib/initial-data';
import { addDays, addMonths, parseISO, set } from 'date-fns';

interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData) => Promise<void>;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    clearEmployeeDebit: (employeeId: string) => boolean;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => number;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => void;
    forceCloseEmi: (recurringId: string) => void;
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
    emiRecordSearch: string;
    setEmiRecordSearch: (searchTerm: string) => void;
}

const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus', 'forceCloseEmi'],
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
    forceCloseEmi: () => {},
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
    emiRecordSearch: '',
    setEmiRecordSearch: () => {},
});

const calculateBalances = (employees: Omit<Employee, 'balance'>[], transactions: Transaction[]): Employee[] => {
    const balances = new Map<string, number>();
    const now = new Date();
    const validTransactions = transactions.filter(t => !t.isDiscarded && new Date(t.date) <= now);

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
    const [emiRecordSearch, setEmiRecordSearch] = useState('');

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

    const addTransaction = useCallback((transactionData: NewTransactionData) => {
        return new Promise<void>((resolve, reject) => {
            const { employeeIds, recurring, attachmentFile, ...restData } = transactionData;

            const processTransactions = (attachmentDataUrl?: string, attachmentName?: string) => {
                setTransactions(prevTransactions => {
                    let transactionsToAdd: Transaction[] = [];
                    const category = restData.type === 'Credit'
                        ? creditCategories.find(c => c.id === restData.categoryId)
                        : debitCategories.find(c => c.id === restData.categoryId);
                    const recurringId = recurring?.isRecurring ? `rec_${Date.now()}` : undefined;

                    for (const employeeId of employeeIds) {
                        let counterStart = 0;
                        if (category?.hasCounter) {
                            const employeeCategoryTransactions = prevTransactions.filter(
                                t => t.employeeId === employeeId && t.categoryId === category.id && !t.recurringId
                            );
                            const recurringGroups = new Set(employeeCategoryTransactions.map(t => t.recurringId).filter(Boolean));
                            counterStart = employeeCategoryTransactions.filter(t=>!t.recurringId).length + recurringGroups.size;
                        }

                        const installments = recurring?.isRecurring ? (recurring.installments || 1) : 1;

                        for (let i = 0; i < installments; i++) {
                            let transactionDate: Date;
                            if (recurring?.isRecurring && recurring.scheduleType === 'custom') {
                                const baseDate = parseISO(recurring.startDate!);
                                const [hours, minutes] = (recurring.startTime || "00:00").split(':').map(Number);
                                const startDate = set(baseDate, { hours, minutes });

                                if (recurring.frequency === 'daily') {
                                    transactionDate = addDays(startDate, i);
                                } else if (recurring.frequency === 'weekly') {
                                    transactionDate = addDays(startDate, i * 7);
                                } else if (recurring.frequency === 'every_15_days') {
                                    transactionDate = addDays(startDate, i * 15);
                                } else { // monthly
                                    transactionDate = addMonths(startDate, i);
                                }
                            } else if (recurring?.isRecurring && recurring.scheduleType === 'default') {
                                // For default scheduling, use a far-future date (e.g., year 2100) as a placeholder.
                                transactionDate = new Date(2100, 0, i + 1, 0, 0, 0);
                            } else {
                                // For non-recurring transactions
                                transactionDate = new Date(restData.date);
                            }
                            
                            const counterValue = category?.hasCounter ? counterStart + i + 1 : undefined;

                            transactionsToAdd.push({
                                ...restData,
                                employeeId,
                                id: `t${Math.random().toString(36).substr(2, 9)}`,
                                date: transactionDate.toISOString(),
                                note: restData.note || '',
                                counterValue: recurring?.isRecurring ? i + 1 : counterValue,
                                totalInstallments: installments,
                                categoryId: category?.id,
                                categoryName: category?.name,
                                categoryIcon: category?.icon,
                                categoryColor: category?.color,
                                attachmentDataUrl,
                                attachmentName,
                                recurringId,
                            });
                        }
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

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        setTransactions(prev => {
            const newFullTransactions: Transaction[] = splits.map(split => ({
                ...(masterData as Omit<Transaction, 'id'| 'employeeId' | 'amount'>),
                employeeId: split.employeeId,
                amount: split.amount,
                id: `t${Math.random().toString(36).substr(2, 9)}`,
                date: masterData.date || new Date().toISOString(),
            }));
            const filtered = prev.filter(t => t.id !== originalTransactionId);
            return [...newFullTransactions, ...filtered];
        });
    }, [setTransactions]);
    
    const forceCloseEmi = useCallback((recurringId: string) => {
        setTransactions(prev => {
            const now = new Date();
            return prev.filter(t => {
                // Keep the transaction if it's not part of the EMI, or if it's already past due
                return t.recurringId !== recurringId || new Date(t.date) <= now;
            });
        });
    }, [setTransactions]);

    const clearEmployeeDebit = useCallback((employeeId: string): boolean => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee || employee.balance >= 0) {
            return false;
        }

        setTransactions(currentTransactions => {
            const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
            const clearTime = new Date();
            const newTransactions = [...currentTransactions];

            // 1. Create the settlement transaction
            const settlementTransaction: Transaction = {
                employeeId: employeeId,
                type: 'Credit',
                amount: Math.abs(employee.balance),
                date: clearTime.toISOString(),
                note: 'Debit Cleared',
                categoryId: settlementCategory?.id,
                categoryName: settlementCategory?.name,
                categoryIcon: settlementCategory?.icon,
                categoryColor: settlementCategory?.color,
                id: `t${Date.now()}_${Math.random()}`,
            };
            newTransactions.push(settlementTransaction);

            // 2. Find the next unscheduled EMI for this employee
            const unpaidEmis = newTransactions
                .filter(t => 
                    t.employeeId === employeeId && 
                    t.recurringId &&
                    new Date(t.date).getFullYear() === 2100
                )
                .sort((a, b) => (a.counterValue || 0) - (b.counterValue || 0));

            // 3. If an unscheduled EMI exists, update its date
            if (unpaidEmis.length > 0) {
                const nextEmiToSchedule = unpaidEmis[0];
                const nextEmiDate = new Date(clearTime.getTime() + 1000); // 1 second after debit clear
                
                const emiIndex = newTransactions.findIndex(t => t.id === nextEmiToSchedule.id);
                if (emiIndex > -1) {
                    newTransactions[emiIndex] = {
                        ...newTransactions[emiIndex],
                        date: nextEmiDate.toISOString()
                    };
                }
            }
            
            return newTransactions;
        });
        
        return true;
    }, [employees, creditCategories, setTransactions]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]): number => {
        const employeesToClear = employees.filter(emp => employeeIds.includes(emp.id) && emp.balance < 0);
        if (employeesToClear.length === 0) return 0;
    
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));

        const transactionsToCreate: NewTransactionData[] = employeesToClear.map(emp => ({
            employeeIds: [emp.id],
            type: 'Credit' as const,
            amount: Math.abs(emp.balance),
            date: new Date().toISOString(),
            note: 'Bulk Debit Cleared',
            categoryId: settlementCategory?.id,
        }));
        
        transactionsToCreate.forEach(t => addTransaction(t));

        return employeesToClear.length;
    }, [creditCategories, employees, addTransaction]);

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
        clearMultipleEmployeeDebits, updateAndSplitTransaction, forceCloseEmi,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, setAdminPassword,
        passwordSettings, setPasswordSettings, showReminders, toggleReminders,
        accentColor, setAccentColor, paymentSlipTemplate, setPaymentSlipTemplate,
        companyDetails, setCompanyDetails, appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings,
        emiRecordSearch, setEmiRecordSearch,
    }), [
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee,
        transactions, addTransaction, updateTransaction, deleteTransaction, toggleTransactionDiscard, clearEmployeeDebit,
        clearMultipleEmployeeDebits, updateAndSplitTransaction, forceCloseEmi,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, setAdminPassword,
        passwordSettings, setPasswordSettings, showReminders, toggleReminders,
        accentColor, setAccentColor, paymentSlipTemplate, setPaymentSlipTemplate,
        companyDetails, setCompanyDetails, appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings,
        emiRecordSearch, setEmiRecordSearch
    ]);


    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};





    
