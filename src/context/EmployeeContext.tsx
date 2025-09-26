

"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import { db, collection, doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, query, where, onSnapshot } from '@/lib/firebase';
import { getFromDb, setToDb, deleteFromDb } from '@/lib/idb';
import { initialCategories } from '@/lib/initial-data';

// This would be replaced by actual user authentication
const USER_ID = "default_user";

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

const calculateBalances = (employees: Omit<Employee, 'balance' | 'avatarDataUrl'>[], transactions: Transaction[], avatars: Record<string, string>): Employee[] => {
    return employees.map(employee => {
        const employeeTransactions = transactions.filter(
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
};

const userDocRef = () => doc(db, "users", USER_ID);
const employeesColRef = () => collection(userDocRef(), "employees");
const transactionsColRef = () => collection(userDocRef(), "transactions");
const remindersColRef = () => collection(userDocRef(), "reminders");
const settingsDocRef = () => doc(userDocRef(), "settings", "appSettings");


export const EmployeeProvider = ({ children }: { children: React.ReactNode }) => {
    
    // Firestore-backed state
    const [rawEmployees, setRawEmployees] = useState<Omit<Employee, 'balance' | 'avatarDataUrl'>[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    
    // Local state for large files (attachments, slips) using IndexedDB via useDataPersistence
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: appIcon, setData: setAppIcon } = useDataPersistence<string | null>('appIcon', null);
    const [avatars, setAvatars] = useState<Record<string, string>>({});


    // All settings are now managed through a single state object synced with Firestore
    const [allSettings, setAllSettings] = useState({
        categories: initialCategories,
        adminPassword: null as string | null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });

    // Reports are derived state, can be local
    const [bonusReport, setBonusReport] = useState<any[]>([]);
    const [specialCategoryReport, setSpecialCategoryReport] = useState<any[]>([]);
    const [isDataLoaded, setIsDataLoaded] = useState(false);


    useEffect(() => {
        let isMounted = true;

        const setupListeners = async () => {
            try {
                const settingsUnsub = onSnapshot(settingsDocRef(), (doc) => {
                     if (!isMounted) return;
                    if (doc.exists()) {
                        const settingsData = doc.data();
                        setAllSettings({
                            categories: settingsData.categories || initialCategories,
                            adminPassword: settingsData.adminPassword || null,
                            passwordSettings: settingsData.passwordSettings || defaultPasswordSettings,
                            appTheme: settingsData.appTheme || 'default',
                            paymentSlipTemplate: settingsData.paymentSlipTemplate || 'template1',
                            companyDetails: settingsData.companyDetails || defaultCompanyDetails,
                            autoBackupSettings: settingsData.autoBackupSettings || defaultAutoBackupSettings,
                        });
                    } else {
                        // If settings don't exist, create them
                         setDoc(settingsDocRef(), { 
                            categories: initialCategories,
                            adminPassword: null,
                            passwordSettings: defaultPasswordSettings,
                            appTheme: 'default',
                            paymentSlipTemplate: 'template1',
                            companyDetails: defaultCompanyDetails,
                            autoBackupSettings: defaultAutoBackupSettings,
                        });
                    }
                });
                
                const employeesUnsub = onSnapshot(employeesColRef(), async (snapshot) => {
                     if (!isMounted) return;
                    const emps = snapshot.docs.map(doc => doc.data() as Omit<Employee, 'balance' | 'avatarDataUrl'>);
                    const avatarUrls: Record<string, string> = {};
                    for (const emp of emps) {
                        const url = await getFromDb<string>(`avatar_${emp.id}`);
                        if (url) {
                            avatarUrls[emp.id] = url;
                        }
                    }
                    setAvatars(avatarUrls);
                    setRawEmployees(emps);
                });

                const transactionsUnsub = onSnapshot(transactionsColRef(), async (snapshot) => {
                     if (!isMounted) return;
                    const trans = snapshot.docs.map(doc => doc.data() as Transaction);
                    for(const t of trans) {
                        const attachment = await getFromDb<{data: string, name: string}>(`transaction_attachment_${t.id}`);
                        if(attachment) {
                            t.attachmentDataUrl = attachment.data;
                            t.attachmentName = attachment.name;
                        }
                    }
                    setTransactions(trans);
                });

                const remindersUnsub = onSnapshot(remindersColRef(), async (snapshot) => {
                     if (!isMounted) return;
                    const rems = snapshot.docs.map(doc => doc.data() as Reminder);
                     for(const r of rems) {
                        const attachment = await getFromDb<{data: string, name: string}>(`reminder_attachment_${r.id}`);
                        if(attachment) {
                            r.attachmentDataUrl = attachment.data;
                            r.attachmentName = attachment.name;
                        }
                    }
                    setReminders(rems);
                });

                // Initial fetch to confirm connection before setting data as loaded
                await getDoc(settingsDocRef());
                if (isMounted) {
                  setIsDataLoaded(true);
                }

                return () => {
                    settingsUnsub();
                    employeesUnsub();
                    transactionsUnsub();
                    remindersUnsub();
                };
            } catch(error) {
                console.error("Firestore connection failed on initial load:", error);
                // The app will remain in a loading state, which is handled in AppLayout
            }
        };

        const unsubscribePromise = setupListeners();

        return () => {
            isMounted = false;
            unsubscribePromise.then(unsub => unsub && unsub());
        };
    }, []);

    const updateSettings = useCallback(async (newSettings: Partial<typeof allSettings>) => {
        await setDoc(settingsDocRef(), newSettings, { merge: true });
    }, []);

    const { adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = allSettings;
    const { creditCategories, debitCategories } = allSettings.categories || initialCategories;
    
    const employees = useMemo(() => calculateBalances(rawEmployees, transactions, avatars), [rawEmployees, transactions, avatars]);

    const backupData = useCallback(async () => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();

        // Local data to be included
        const localDataToBackup = {
            paymentSlips,
            appIcon
        };
        zip.file("local_data.json", JSON.stringify(localDataToBackup, null, 2));

        // Note: Firestore data is not included in this client-side backup.
        // This function now primarily backs up data stored in IndexedDB.
        
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        const date = new Date().toISOString().split('T')[0];
        link.download = `karma-ledger-local-backup-${date}.zip`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    }, [paymentSlips, appIcon]);

    const restoreData = useCallback(async (file: File): Promise<boolean> => {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        try {
            const contents = await zip.loadAsync(file);
            const dataFile = contents.file("local_data.json");
            if (!dataFile) {
                // For backward compatibility, check for the old format
                const oldDataFile = contents.file("karma_ledger_backup.json");
                if (!oldDataFile) throw new Error("Backup is missing required data files.");
                
                const oldDataText = await oldDataFile.async("string");
                const oldData = JSON.parse(oldDataText);
                
                if (oldData.employees && oldData.transactions) { // It's an old full backup
                     // This is a complex operation and requires a full Firestore rewrite logic.
                    // For now, we will focus on restoring local data.
                    console.warn("Full data restore from old format is not fully supported in this version. Restoring local data only.");
                    if(oldData.paymentSlips) setPaymentSlips(oldData.paymentSlips);
                    if(oldData.appIcon) setAppIcon(oldData.appIcon);
                    return true;
                } else {
                     throw new Error('Invalid or unsupported backup file format.');
                }
            }

            const dataText = await dataFile.async("string");
            const data = JSON.parse(dataText);

            setPaymentSlips(data.paymentSlips || []);
            setAppIcon(data.appIcon || null);
            
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [setPaymentSlips, setAppIcon]);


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

        const interval = setInterval(checkBackup, 60 * 60 * 1000);
        checkBackup();

        return () => clearInterval(interval);
    }, [autoBackupSettings, backupData]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = 'e' + (Math.random().toString(36).substr(2, 9));
        
        const newEmployeeRaw: Omit<Employee, 'balance' | 'avatarDataUrl'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${rawEmployees.length + 1}/100/100`,
            initials: newEmployeeData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            isIgnored: false,
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const avatarDataUrl = e.target?.result as string;
                await setToDb(`avatar_${employeeId}`, avatarDataUrl);
                setAvatars(prev => ({...prev, [employeeId]: avatarDataUrl}));
            };
            reader.readAsDataURL(avatarFile);
        }
        await setDoc(doc(employeesColRef(), employeeId), newEmployeeRaw);

    }, [rawEmployees.length]);
    
    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        const empDocRef = doc(employeesColRef(), employeeId);
        const currentDoc = await getDoc(empDocRef);
        const currentData = currentDoc.data();
        
        const updatedData = {
            ...currentData,
            ...restData,
            initials: restData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const avatarDataUrl = e.target?.result as string;
                await setToDb(`avatar_${employeeId}`, avatarDataUrl);
                setAvatars(prev => ({...prev, [employeeId]: avatarDataUrl}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        await setDoc(empDocRef, updatedData, { merge: true });
    }, []);

    const deleteEmployee = useCallback(async (employeeId: string) => {
        const batch = writeBatch(db);
        batch.delete(doc(employeesColRef(), employeeId));
        const q = query(transactionsColRef(), where("employeeId", "==", employeeId));
        const transSnapshot = await getDocs(q);
        transSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        await deleteFromDb(`avatar_${employeeId}`);
        setAvatars(prev => {
            const newAvatars = {...prev};
            delete newAvatars[employeeId];
            return newAvatars;
        });
    }, []);

    const toggleIgnoreEmployee = useCallback(async (employeeId: string) => {
        const empDocRef = doc(employeesColRef(), employeeId);
        const emp = employees.find(e => e.id === employeeId);
        if (emp) {
            await setDoc(empDocRef, { isIgnored: !emp.isIgnored }, { merge: true });
        }
    }, [employees]);

    const toggleMultipleEmployeeDebitLock = useCallback(async (employeeIds: string[]) => {
        const batch = writeBatch(db);
        employeeIds.forEach(id => {
            const emp = employees.find(e => e.id === id);
            if (emp) {
                 batch.set(doc(employeesColRef(), id), { isDebitLocked: !emp.isDebitLocked }, { merge: true });
            }
        });
        await batch.commit();
    }, [employees]);

     const addTransaction = useCallback(async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, ...restData } = transactionData;

        const batch = writeBatch(db);
        const category = restData.type === 'Credit'
            ? creditCategories.find(c => c.id === restData.categoryId)
            : debitCategories.find(c => c.id === restData.categoryId);

        for (const empId of employeeIds || []) {
            const transactionId = `t${Math.random().toString(36).substr(2, 9)}`;
            let counter;
            if (category?.hasCounter) {
                const employeeTransactions = transactions.filter(
                    t => t.employeeId === empId && t.categoryId === category.id
                );
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                counter = maxCounter + 1;
            }

            const newTransaction: Omit<Transaction, 'attachmentDataUrl' | 'attachmentName'> = {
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
                reader.onload = async (e) => {
                    await setToDb(`transaction_attachment_${transactionId}`, { data: e.target?.result as string, name: attachmentFile.name });
                };
                reader.readAsDataURL(attachmentFile);
            }

            batch.set(doc(transactionsColRef(), transactionId), newTransaction);
        }
        await batch.commit();
        
    }, [creditCategories, debitCategories, transactions]);
    
    const addReminder = useCallback(async (reminderData: NewReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        const reminderId = 'r' + (Math.random().toString(36).substr(2, 9));

        const newReminder: Omit<Reminder, 'attachmentDataUrl' | 'attachmentName'> = {
            id: reminderId,
            ...restData,
            isCompleted: false,
        };
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                await setToDb(`reminder_attachment_${reminderId}`, { data: e.target?.result as string, name: attachmentFile.name });
            };
            reader.readAsDataURL(attachmentFile);
        }
        
        await setDoc(doc(remindersColRef(), reminderId), newReminder);
    }, []);

    const addTransactions = useCallback(async (newTransactions: Transaction[]) => {
      const batch = writeBatch(db);
      newTransactions.forEach(t => {
          batch.set(doc(transactionsColRef(), t.id), t);
      });
      await batch.commit();
    }, []);

    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, id, ...restData } = transactionData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                await setToDb(`transaction_attachment_${id}`, { data: e.target?.result as string, name: attachmentFile.name });
            };
            reader.readAsDataURL(attachmentFile);
        } else if ('attachmentFile' in transactionData && !attachmentFile) {
             await deleteFromDb(`transaction_attachment_${id}`);
        }

        const dataToSave = {...restData};
        // @ts-ignore
        delete dataToSave.attachmentDataUrl; delete dataToSave.attachmentName;

        await setDoc(doc(transactionsColRef(), id), dataToSave, { merge: true });
    }, []);

    const deleteTransaction = useCallback(async (transactionId: string) => {
        await deleteDoc(doc(transactionsColRef(), transactionId));
        await deleteFromDb(`transaction_attachment_${transactionId}`);
    }, []);

    const toggleTransactionDiscard = useCallback(async (transactionId: string, remark?: string) => {
        const trans = transactions.find(t => t.id === transactionId);
        if(trans) {
            await setDoc(doc(transactionsColRef(), transactionId), { 
                isDiscarded: !trans.isDiscarded,
                discardRemark: !trans.isDiscarded ? remark : undefined,
            }, { merge: true });
        }
    }, [transactions]);

    const updateAndSplitTransaction = useCallback(async (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        const batch = writeBatch(db);
        batch.delete(doc(transactionsColRef(), originalTransactionId));
        
        splits.forEach(split => {
            const newId = `t${Math.random().toString(36).substr(2, 9)}`;
            const newTransaction: Omit<Transaction, 'id'> = {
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
            batch.set(doc(transactionsColRef(), newId), newTransaction);
        });

        await batch.commit();
    }, []);

    const resetAllData = useCallback(async () => {
        await backupData();
        setPaymentSlips([]);
        setAppIcon(null);
        setAvatars({});
        
        // This is a dangerous operation. Clearing all local data first.
        const allAvatarKeys = rawEmployees.map(e => `avatar_${e.id}`);
        const allAttachmentKeys = transactions.map(t => `transaction_attachment_${t.id}`);
        const allReminderAttachmentKeys = reminders.map(r => `reminder_attachment_${r.id}`);
        
        await Promise.all([
            ...allAvatarKeys.map(deleteFromDb),
            ...allAttachmentKeys.map(deleteFromDb),
            ...allReminderAttachmentKeys.map(deleteFromDb)
        ]);
        
        const batch = writeBatch(db);
        const collections = [employeesColRef(), transactionsColRef(), remindersColRef()];
        for(const col of collections) {
            const snapshot = await getDocs(col);
            snapshot.forEach(doc => batch.delete(doc.ref));
        }
        batch.delete(settingsDocRef());
        await batch.commit();
        
    }, [backupData, setPaymentSlips, setAppIcon, rawEmployees, transactions, reminders]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData): Promise<void> => {
        const { attachmentFile, id, ...restData } = reminderData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                 await setToDb(`reminder_attachment_${id}`, { data: e.target?.result as string, name: attachmentFile.name });
            };
            reader.readAsDataURL(attachmentFile);
        }
        
        const dataToSave = {...restData};
        // @ts-ignore
        delete dataToSave.attachmentDataUrl; delete dataToSave.attachmentName;

        await setDoc(doc(remindersColRef(), id), dataToSave, { merge: true });
    }, []);

    const deleteReminder = useCallback(async (reminderId: string) => {
        await deleteDoc(doc(remindersColRef(), reminderId));
        await deleteFromDb(`reminder_attachment_${reminderId}`);
    }, []);

    const toggleReminderCompletion = useCallback(async (reminderId: string) => {
        const reminder = reminders.find(r => r.id === reminderId);
        if (reminder) {
            await setDoc(doc(remindersColRef(), reminderId), { isCompleted: !reminder.isCompleted }, { merge: true });
        }
    }, [reminders]);

    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = {
            ...category,
            id: 'c' + (Math.random().toString(36).substr(2, 9)),
        };
        const newCategories = {
            ...allSettings.categories,
            [type]: [...(allSettings.categories?.[type] || []), newCategory],
        };
        updateSettings({ categories: newCategories });
    }, [allSettings.categories, updateSettings]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
       const newCategories = {
           ...allSettings.categories,
           [type]: (allSettings.categories?.[type] || []).map(c => c.id === category.id ? category : c),
       };
       updateSettings({ categories: newCategories });
    }, [allSettings.categories, updateSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        const newCategories = {
            ...allSettings.categories,
            [type]: (allSettings.categories?.[type] || []).filter(c => c.id !== categoryId),
        };
        updateSettings({ categories: newCategories });
    }, [allSettings.categories, updateSettings]);

    const saveSlip = useCallback((slip: StoredSlip, overwriteId?: string) => {
        setPaymentSlips(prev => {
            if (overwriteId) {
                const index = prev.findIndex(s => s.id === overwriteId);
                if (index !== -1) {
                    const newSlips = [...prev];
                    newSlips[index] = { ...slip, id: overwriteId };
                    return newSlips;
                }
            }
            return [...prev, slip];
        });
    }, [setPaymentSlips]);

    const updateSlips = useCallback((slips: StoredSlip[]) => {
        setPaymentSlips(slips);
    }, [setPaymentSlips]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]) => {
        const employeesToClear = employees.filter(e => employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked);
        if (employeesToClear.length === 0) return [];
    
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
    
        const newCreditTransactions: Transaction[] = [];
    
        employeesToClear.forEach(employee => {
             newCreditTransactions.push({
                id: `t${Math.random().toString(36).substr(2, 9)}`,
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
    
    }, [employees, creditCategories]);

    const contextValue = useMemo(() => ({
        isDataLoaded,
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock,
        transactions, addTransaction, addTransactions, updateTransaction, deleteTransaction, toggleTransactionDiscard,
        updateAndSplitTransaction,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips, clearMultipleEmployeeDebits, 
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, 
        adminPassword, setAdminPassword: (pw) => updateSettings({ adminPassword: pw }),
        passwordSettings, setPasswordSettings: (ps) => updateSettings({ passwordSettings: ps }), 
        appTheme, setAppTheme: (theme) => updateSettings({ appTheme: theme }), 
        paymentSlipTemplate, setPaymentSlipTemplate: (tmpl) => updateSettings({ paymentSlipTemplate: tmpl }),
        companyDetails, setCompanyDetails: (cd) => updateSettings({ companyDetails: cd }), 
        appIcon, setAppIcon,
        autoBackupSettings, setAutoBackupSettings: (as) => updateSettings({ autoBackupSettings: as }),
        bonusReport, specialCategoryReport,
    }), [
        isDataLoaded,
        employees, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock,
        transactions, addTransaction, addTransactions, updateTransaction, deleteTransaction, toggleTransactionDiscard,
        updateAndSplitTransaction,
        reminders, addReminder, updateReminder, deleteReminder, toggleReminderCompletion,
        paymentSlips, saveSlip, updateSlips, clearMultipleEmployeeDebits, 
        restoreData, backupData, resetAllData, creditCategories, debitCategories,
        addCategory, updateCategory, deleteCategory, adminPassword, updateSettings,
        passwordSettings, appTheme, paymentSlipTemplate,
        companyDetails, appIcon, setAppIcon,
        autoBackupSettings,
        bonusReport, specialCategoryReport,
    ]);

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
