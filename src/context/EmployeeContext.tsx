

"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, PendingInstallment, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData } from '@/lib/types';
import { initialCategories, initialEmployeesRaw, initialTransactions } from '@/lib/initial-data';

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
    clearEmployeeDebit: (employeeId: string) => boolean;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => number;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount'>, splits: TransactionSplit[]) => void;
    getPendingInstallments: () => PendingInstallment[];
    reminders: Reminder[];
    addReminder: (reminderData: NewReminderData) => Promise<void>;
    updateReminder: (reminderData: UpdateReminderData) => Promise<void>;
    deleteReminder: (reminderId: string) => void;
    toggleReminderCompletion: (reminderId: string) => void;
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
}

const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus'],
    securityQuestions: [{ question: '', answer: '' }],
};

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
    clearEmployeeDebit: () => false,
    clearMultipleEmployeeDebits: () => 0,
    updateAndSplitTransaction: () => {},
    getPendingInstallments: () => [],
    reminders: [],
    addReminder: async () => {},
    updateReminder: async () => {},
    deleteReminder: () => {},
    toggleReminderCompletion: () => {},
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
});

const calculateBalances = (employees: Omit<Employee, 'balance' | 'isIgnored'>[], transactions: Transaction[]): Employee[] => {
    const balances = new Map<string, number>();
    transactions.forEach(t => {
        const currentBalance = balances.get(t.employeeId) || 0;
        const change = t.type === 'Credit' ? t.amount : -t.amount;
        balances.set(t.employeeId, currentBalance + change);
    });

    return employees.map(emp => ({
        ...emp,
        balance: balances.get(emp.id) || 0,
        isIgnored: emp.isIgnored || false,
    }));
};

export const EmployeeProvider = ({ children }: { children: React.ReactNode }) => {
    
    const {
        data: rawEmployees,
        setData: setRawEmployees,
    } = useDataPersistence<Omit<Employee, 'balance'| 'isIgnored'>[]>('employees', initialEmployeesRaw);

    const {
        data: transactions,
        setData: setTransactions,
    } = useDataPersistence<Transaction[]>('transactions', initialTransactions);

    const {
        data: categories,
        setData: setCategories,
    } = useDataPersistence<{ credit: TransactionCategory[]; debit: TransactionCategory[] }>('transactionCategories', initialCategories);

    const {
        data: adminPassword,
        setData: setAdminPassword,
    } = useDataPersistence<string | null>('adminPassword', null);
    
    const {
        data: passwordSettings,
        setData: setPasswordSettings,
    } = useDataPersistence<PasswordSettings>('passwordSettings', defaultPasswordSettings);

    const {
        data: reminders,
        setData: setReminders,
    } = useDataPersistence<Reminder[]>('reminders', []);

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings | null>(null);
    const [showReminders, setShowReminders] = useState(false);

    const creditCategories = categories.credit;
    const debitCategories = categories.debit;

    const toggleReminders = useCallback(() => setShowReminders(s => !s), []);
    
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
        loadAutoBackupSettings();
        window.addEventListener('storage', loadAutoBackupSettings);
        
        return () => window.removeEventListener('storage', loadAutoBackupSettings);
    }, [loadAutoBackupSettings]);

    // Recalculate balances whenever rawEmployees or transactions change
    useEffect(() => {
        const finalEmployees = calculateBalances(rawEmployees, transactions);
        setEmployees(finalEmployees);
    }, [rawEmployees, transactions]);


    const backupData = useCallback(async () => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();

        const dataToBackup = {
            employees: rawEmployees,
            transactions,
            categories: { credit: creditCategories, debit: debitCategories },
            reminders,
        };
        zip.file("data.json", JSON.stringify(dataToBackup, null, 2));
        
        const slipsJSON = localStorage.getItem('paymentSlips');
        if (slipsJSON) {
            const slips: StoredSlip[] = JSON.parse(slipsJSON);
            const slipMetadata = slips.map(({ imageData, ...meta }) => meta);
            zip.file("slips.json", JSON.stringify(slipMetadata, null, 2));

            const slipsFolder = zip.folder("slips");

            // Helper function to convert data URI to Blob
            const dataURItoBlob = (dataURI: string) => {
                const byteString = atob(dataURI.split(',')[1]);
                const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) {
                    ia[i] = byteString.charCodeAt(i);
                }
                return new Blob([ab], { type: mimeString });
            }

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
        const date = new Date().toISOString().split('T')[0];
        link.download = `karma-ledger-backup-${date}.zip`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    }, [rawEmployees, transactions, creditCategories, debitCategories, reminders]);

    const restoreData = useCallback(async (file: File): Promise<boolean> => {
        const JSZip = (await import('jszip')).default;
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
             setReminders(data.reminders || []);
            if (data.categories) {
                setCategories({credit: data.categories.credit || [], debit: data.categories.debit || []})
            } else {
                 setCategories(initialCategories);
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
                            const blob = await imgFile.async("blob");
                            const reader = new FileReader();
                            const imageData = await new Promise<string>((resolve) => {
                                reader.onload = () => resolve(reader.result as string);
                                reader.readAsDataURL(blob);
                            });
                            restoredSlips.push({ ...meta, imageData });
                        }
                    }
                    localStorage.setItem('paymentSlips', JSON.stringify(restoredSlips));
                }
            } else {
                localStorage.removeItem('paymentSlips');
            }
            window.location.reload();
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [setRawEmployees, setTransactions, setReminders, setCategories]);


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
            const newEmployeeRaw: Omit<Employee, 'balance'> = {
                ...restData,
                id: 'e' + (Math.random().toString(36).substr(2, 9)),
                lastPayment: new Date().toISOString().split('T')[0],
                avatar: avatarDataUrl || `https://picsum.photos/seed/${rawEmployees.length + 1}/100/100`,
                avatarDataUrl: avatarDataUrl,
                initials: newEmployeeData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
                isIgnored: false,
            };
            setRawEmployees(prev => [...prev, newEmployeeRaw]);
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
    }, [rawEmployees.length, setRawEmployees]);
    
    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        const applyUpdate = (avatarDataUrl?: string) => {
             setRawEmployees(prev => prev.map(emp => {
                if (emp.id === employeeId) {
                    const updatedEmp: Omit<Employee, 'balance'> = {
                        ...emp,
                        ...restData,
                        initials: restData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
                    };
                    if (avatarDataUrl !== undefined) {
                        updatedEmp.avatarDataUrl = avatarDataUrl;
                        updatedEmp.avatar = avatarDataUrl;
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

    const addTransaction = useCallback(async (
        transactionData: (Omit<NewTransactionData, 'employeeId'> & { employeeIds: string[] }) | NewTransactionData
    ) => {
        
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

        const { attachmentFile, ...finalRestData } = restData as (Omit<NewTransactionData, 'employeeId'|'employeeIds'|'attachmentFile'> & {attachmentFile?: File});


        const processTransactions = (attachmentDataUrl?: string, attachmentName?: string) => {
            const transactionsToAdd: Transaction[] = [];
            
            if (!employeeIdList) return;

            employeeIdList.forEach(employeeId => {
                let finalNote = finalRestData.note;
                let counterValue: number | undefined = undefined;

                const category = finalRestData.type === 'Credit' 
                    ? creditCategories.find(c => c.id === finalRestData.categoryId) 
                    : debitCategories.find(c => c.id === finalRestData.categoryId) 
                    || (finalRestData.type === 'Debit' ? debitCategories.find(c => c.name.toLowerCase().includes('advance')) : undefined);
                
                if (category?.hasCounter) {
                    const existingCount = transactions
                        .filter(pt => pt.employeeId === employeeId && pt.categoryId === finalRestData.categoryId)
                        .reduce((max, curr) => Math.max(max, curr.counterValue || 0), 0);
                    
                    counterValue = existingCount + 1;

                    if (!finalRestData.note) { // Only auto-generate note if one isn't provided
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
            
             setTransactions(prev => [...transactionsToAdd, ...prev]);
        }
        
       if (attachmentFile) {
            return new Promise<void>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    processTransactions(e.target?.result as string, attachmentFile.name);
                    resolve();
                };
                reader.onerror = (error) => reject(error);
                reader.readAsDataURL(attachmentFile);
            });
        } else {
            processTransactions();
            return Promise.resolve();
        }

    }, [creditCategories, debitCategories, transactions, setTransactions]);

    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData as (UpdateTransactionData & { attachmentFile?: File });
        
        const applyUpdate = (attachmentDataUrl?: string, attachmentName?: string) => {
            setTransactions(prev => prev.map(t => {
                if (t.id === restData.id) {
                    let finalNote = restData.note;

                    // Re-calculate counter note if category supports it
                    const category = restData.type === 'Credit' 
                        ? creditCategories.find(c => c.id === restData.categoryId) 
                        : debitCategories.find(c => c.id === restData.categoryId);

                    if (category?.hasCounter && t.counterValue) {
                         if (!restData.note) { // Only auto-generate note if one isn't provided
                            if (t.totalInstallments) {
                                finalNote = `${category.name} (${t.counterValue} of ${t.totalInstallments})`;
                            } else {
                                finalNote = `${category.name} #${t.counterValue}`;
                            }
                        }
                    }

                    const updatedTransaction: Transaction = { ...t, ...restData, note: finalNote || t.note };
                     if (attachmentFile) {
                        updatedTransaction.attachmentDataUrl = attachmentDataUrl;
                        updatedTransaction.attachmentName = attachmentName;
                    } else if (attachmentDataUrl === null) { // Explicitly remove attachment
                        delete updatedTransaction.attachmentDataUrl;
                        delete updatedTransaction.attachmentName;
                    }
                    return updatedTransaction;
                }
                return t;
            }));
        };

        if (attachmentFile) {
            return new Promise<void>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    applyUpdate(e.target?.result as string, attachmentFile.name);
                    resolve();
                };
                 reader.onerror = (error) => reject(error);
                reader.readAsDataURL(attachmentFile);
            });
        } else {
             // If no new file is provided, attachmentFile will be undefined.
             // We need to differentiate between "no change" and "remove existing".
             // We'll use a `null` value for attachmentDataUrl to signal removal.
             if (!('attachmentFile' in transactionData)) {
                 // No change, attachmentFile field was not in the form data
                 applyUpdate();
             } else {
                 // The field was present but empty, meaning user wants to remove it.
                 applyUpdate(null as any);
             }
            return Promise.resolve();
        }
    }, [setTransactions, creditCategories, debitCategories]);

    const deleteTransaction = useCallback((transactionId: string) => {
        setTransactions(prev => prev.filter(t => t.id !== transactionId));
    }, [setTransactions]);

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
        } as Transaction));

        setTransactions(prev => {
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
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const transactionsToCreate: (Omit<NewTransactionData, "employeeId"> & { employeeIds: string[] })[] = [];
        let clearedCount = 0;

        employeeIds.forEach(id => {
            const employee = employees.find(e => e.id === id);
            if(employee && employee.balance < 0) {
                transactionsToCreate.push({
                    employeeIds: [id],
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
            transactionsToCreate.forEach(t => addTransaction(t as any)) // temp fix
        }
        return clearedCount;
    }, [employees, creditCategories, addTransaction]);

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
        setAdminPassword(null);
        localStorage.removeItem('paymentSlips');
        localStorage.removeItem('lastAutoBackup');
        window.location.reload();
    }, [backupData, setRawEmployees, setTransactions, setCategories, setReminders, setAdminPassword]);


    const addReminder = useCallback(async (reminderData: NewReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        
        const createReminder = (attachmentDataUrl?: string, attachmentName?: string) => {
             const newReminder: Reminder = {
                id: 'r' + (Math.random().toString(36).substr(2, 9)),
                ...restData,
                isCompleted: false,
                attachmentDataUrl,
                attachmentName,
            };
            setReminders(prev => [...prev, newReminder]);
        };

        if (attachmentFile) {
            return new Promise<void>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    createReminder(e.target?.result as string, attachmentFile.name);
                    resolve();
                };
                reader.onerror = reject;
                reader.readAsDataURL(attachmentFile);
            });
        } else {
            createReminder();
            return Promise.resolve();
        }
    }, [setReminders]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;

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
        };

         if (attachmentFile) {
            return new Promise<void>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    applyUpdate(e.target?.result as string, attachmentFile.name);
                    resolve();
                };
                 reader.onerror = reject;
                reader.readAsDataURL(attachmentFile);
            });
        } else {
            applyUpdate();
            return Promise.resolve();
        }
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
        setCategories(prev => {
            const newCategories = {...prev};
            if (type === 'credit') {
                newCategories.credit.push(newCategory);
            } else {
                newCategories.debit.push(newCategory);
            }
            return newCategories;
        });
    }, [setCategories]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
       setCategories(prev => {
           const newCategories = {...prev};
           if (type === 'credit') {
               newCategories.credit = newCategories.credit.map(c => c.id === category.id ? category : c);
           } else {
               newCategories.debit = newCategories.debit.map(c => c.id === category.id ? category : c);
           }
           return newCategories;
       })
    }, [setCategories]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        setCategories(prev => {
            const newCategories = {...prev};
            if (type === 'credit') {
                newCategories.credit = newCategories.credit.filter(c => c.id !== categoryId);
            } else {
                newCategories.debit = newCategories.debit.filter(c => c.id !== categoryId);
            }
            return newCategories;
        });
    }, [setCategories]);

    const contextValue = useMemo(() => ({
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        toggleIgnoreEmployee,
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        clearEmployeeDebit,
        clearMultipleEmployeeDebits,
        updateAndSplitTransaction,
        getPendingInstallments,
        reminders,
        addReminder,
        updateReminder,
        deleteReminder,
        toggleReminderCompletion,
        restoreData,
        backupData,
        resetAllData,
        creditCategories,
        debitCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        adminPassword,
        setAdminPassword,
        passwordSettings,
        setPasswordSettings,
        showReminders,
        toggleReminders,
    }), [
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee,
        transactions, addTransaction, updateTransaction, deleteTransaction, clearEmployeeDebit,
        clearMultipleEmployeeDebits, updateAndSplitTransaction, getPendingInstallments,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, setAdminPassword,
        passwordSettings, setPasswordSettings, showReminders, toggleReminders
    ]);


    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};

    