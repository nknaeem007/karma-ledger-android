
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData, Transaction, NewTransactionData, UpdateTransactionData, TransactionCategory, NewCategoryData, TransactionSplit, AutoBackupSettings, StoredSlip, ProtectedAction, PasswordSettings, Reminder, NewReminderData, UpdateReminderData, CompanyDetails } from '@/lib/types';
import { initialCategories, initialEmployeesRaw, initialTransactions } from '@/lib/initial-data';
import { addMonths, startOfDay } from 'date-fns';
import { db, collection, doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, query, where, onSnapshot } from '@/lib/firebase';


// This would be replaced by actual user authentication
const USER_ID = "default_user";

interface EmployeeContextType {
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

const calculateBalances = (employees: Omit<Employee, 'balance'>[], transactions: Transaction[]): Employee[] => {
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
    const [rawEmployees, setRawEmployees] = useState<Omit<Employee, 'balance'>[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    
    // Local state for large files (attachments, slips) using IndexedDB via useDataPersistence
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: appIcon, setData: setAppIcon } = useDataPersistence<string | null>('appIcon', null);

    // Hybrid state: settings are in Firestore, but some need to be accessed synchronously
    const [categories, setCategories] = useState<{ credit: TransactionCategory[]; debit: TransactionCategory[] }>(initialCategories);
    const [adminPassword, setAdminPassword] = useState<string | null>(null);
    const [passwordSettings, setPasswordSettings] = useState<PasswordSettings>(defaultPasswordSettings);
    const [appTheme, setAppTheme] = useState<string>('default');
    const [paymentSlipTemplate, setPaymentSlipTemplate] = useState<string>('template1');
    const [companyDetails, setCompanyDetails] = useState<CompanyDetails>(defaultCompanyDetails);
    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings>(defaultAutoBackupSettings);

    // Reports are derived state, can be local
    const [bonusReport, setBonusReport] = useState<any[]>([]);
    const [specialCategoryReport, setSpecialCategoryReport] = useState<any[]>([]);

    useEffect(() => {
        const settingsUnsub = onSnapshot(settingsDocRef(), (doc) => {
            if (doc.exists()) {
                const settings = doc.data();
                setCategories(settings.categories || initialCategories);
                setAdminPassword(settings.adminPassword || null);
                setPasswordSettings(settings.passwordSettings || defaultPasswordSettings);
                setAppTheme(settings.appTheme || 'default');
                setPaymentSlipTemplate(settings.paymentSlipTemplate || 'template1');
                setCompanyDetails(settings.companyDetails || defaultCompanyDetails);
                setAutoBackupSettings(settings.autoBackupSettings || defaultAutoBackupSettings);
            } else {
                // Set initial settings in Firestore if they don't exist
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
        
        const employeesUnsub = onSnapshot(employeesColRef(), (snapshot) => {
            const emps = snapshot.docs.map(doc => doc.data() as Omit<Employee, 'balance'>);
            setRawEmployees(emps);
        });

        const transactionsUnsub = onSnapshot(transactionsColRef(), (snapshot) => {
            const trans = snapshot.docs.map(doc => doc.data() as Transaction);
            setTransactions(trans);
        });

        const remindersUnsub = onSnapshot(remindersColRef(), (snapshot) => {
            const rems = snapshot.docs.map(doc => doc.data() as Reminder);
            setReminders(rems);
        });

        return () => {
            settingsUnsub();
            employeesUnsub();
            transactionsUnsub();
            remindersUnsub();
        };
    }, []);

    const updateSettings = useCallback(async (newSettings: any) => {
        await setDoc(settingsDocRef(), newSettings, { merge: true });
    }, []);

    const creditCategories = categories.credit;
    const debitCategories = categories.debit;
    
    const employees = useMemo(() => calculateBalances(rawEmployees, transactions), [rawEmployees, transactions]);

    const backupData = useCallback(async () => {
        // This remains a local action, backing up all data including cloud data snapshots and local files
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
            appTheme,
            paymentSlipTemplate,
            companyDetails,
            appIcon,
            autoBackupSettings,
            reports: {
                bonusReport,
                specialCategoryReport,
            }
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

    }, [rawEmployees, transactions, creditCategories, debitCategories, reminders, paymentSlips, adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, appIcon, autoBackupSettings, bonusReport, specialCategoryReport]);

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

            const batch = writeBatch(db);

            // Clear existing Firestore data
            const existingEmployees = await getDocs(employeesColRef());
            existingEmployees.forEach(doc => batch.delete(doc.ref));
            const existingTransactions = await getDocs(transactionsColRef());
            existingTransactions.forEach(doc => batch.delete(doc.ref));
            const existingReminders = await getDocs(remindersColref());
            existingReminders.forEach(doc => batch.delete(doc.ref));
            
            // Add new data
            (data.employees || []).forEach((emp: Employee) => {
                const { balance, ...rawEmp } = emp;
                batch.set(doc(employeesColRef(), emp.id), rawEmp);
            });
            (data.transactions || []).forEach((trans: Transaction) => {
                 batch.set(doc(transactionsColRef(), trans.id), trans);
            });
             (data.reminders || []).forEach((rem: Reminder) => {
                batch.set(doc(remindersColRef(), rem.id), rem);
            });
            
            // Set settings
            batch.set(settingsDocRef(), {
                categories: data.categories || initialCategories,
                adminPassword: data.adminPassword || null,
                passwordSettings: data.passwordSettings || defaultPasswordSettings,
                appTheme: data.appTheme || 'default',
                paymentSlipTemplate: data.paymentSlipTemplate || 'template1',
                companyDetails: data.companyDetails || defaultCompanyDetails,
                autoBackupSettings: data.autoBackupSettings || defaultAutoBackupSettings,
            });

            await batch.commit();

            // Local data restore
            setPaymentSlips(data.paymentSlips || []);
            setAppIcon(data.appIcon || null);
            setBonusReport(data.reports?.bonusReport || []);
            setSpecialCategoryReport(data.reports?.specialCategoryReport || []);
            
            // No reload needed due to onSnapshot listeners
            return true;
        } catch (error) {
            console.error('Restore error:', error);
            return false;
        }
    }, [setPaymentSlips, setAppIcon, setBonusReport, setSpecialCategoryReport]);


    // Auto backup logic remains the same as it's a local action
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
        const employeeId = 'e' + (Math.random().toString(36).substr(2, 9));
        
        const createEmployee = async (avatarDataUrl?: string) => {
            const newEmployeeRaw: Omit<Employee, 'balance'> = {
                ...restData,
                id: employeeId,
                lastPayment: new Date().toISOString().split('T')[0],
                avatar: `https://picsum.photos/seed/${rawEmployees.length + 1}/100/100`,
                avatarDataUrl: avatarDataUrl,
                initials: newEmployeeData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
                isIgnored: false,
            };
            // Save avatar to local IndexedDB, not to employee doc
            if (avatarDataUrl) {
                await setToDb(`avatar_${employeeId}`, avatarDataUrl);
                // No need to store in firestore doc
                delete newEmployeeRaw.avatarDataUrl;
            }
            await setDoc(doc(employeesColRef(), employeeId), newEmployeeRaw);
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                createEmployee(e.target?.result as string);
            };
            reader.readAsDataURL(avatarFile);
        } else {
            await createEmployee();
        }
    }, [rawEmployees.length]);
    
    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        const applyUpdate = async (avatarDataUrl?: string) => {
            const empDocRef = doc(employeesColRef(), employeeId);
            const currentDoc = await getDoc(empDocRef);
            const currentData = currentDoc.data();
            
            const updatedData = {
                ...currentData,
                ...restData,
                initials: restData.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            };

            // Avatar is managed locally
            if (avatarDataUrl !== undefined) {
                await setToDb(`avatar_${employeeId}`, avatarDataUrl);
            }
            delete updatedData.avatarDataUrl;
            
            await setDoc(empDocRef, updatedData, { merge: true });
        }

       if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                applyUpdate(e.target?.result as string);
            };
            reader.readAsDataURL(avatarFile);
        } else {
            await applyUpdate();
        }
    }, []);

    const deleteEmployee = useCallback(async (employeeId: string) => {
        const batch = writeBatch(db);
        batch.delete(doc(employeesColRef(), employeeId));
        const q = query(transactionsColRef(), where("employeeId", "==", employeeId));
        const transSnapshot = await getDocs(q);
        transSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        await deleteFromDb(`avatar_${employeeId}`);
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

    const addReminder = useCallback(async (reminderData: NewReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        const reminderId = 'r' + (Math.random().toString(36).substr(2, 9));

        const createReminder = async (attachmentDataUrl?: string, attachmentName?: string) => {
            const newReminder: Reminder = {
                id: reminderId,
                ...restData,
                isCompleted: false,
            };
            if (attachmentDataUrl) {
                await setToDb(`reminder_attachment_${reminderId}`, { data: attachmentDataUrl, name: attachmentName });
            }
            await setDoc(doc(remindersColRef(), reminderId), newReminder);
        };
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => createReminder(e.target?.result as string, attachmentFile.name);
            reader.readAsDataURL(attachmentFile);
        } else {
            await createReminder();
        }
    }, []);

     const addTransaction = useCallback(async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, time, ...restData } = transactionData;
        const [hours, minutes] = time.split(':').map(Number);
        const combinedDateTime = new Date(date);
        combinedDateTime.setHours(hours, minutes);

        const processTransactions = async (attachmentDataUrl?: string, attachmentName?: string) => {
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

                const newTransaction: Transaction = {
                    id: transactionId,
                    employeeId: empId,
                    type: restData.type,
                    amount: restData.amount,
                    date: combinedDateTime.toISOString(),
                    note: restData.note || category?.name || '',
                    counter,
                    categoryId: category?.id,
                    categoryName: category?.name,
                    categoryIcon: category?.icon,
                    categoryColor: category?.color,
                    signatureData: restData.signatureData,
                    remark: restData.remark
                };
                
                if (attachmentDataUrl) {
                    await setToDb(`transaction_attachment_${transactionId}`, { data: attachmentDataUrl, name: attachmentName });
                }

                batch.set(doc(transactionsColRef(), transactionId), newTransaction);
            }
            await batch.commit();
        }

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => processTransactions(e.target?.result as string, attachmentFile.name);
            reader.readAsDataURL(attachmentFile);
        } else {
            await processTransactions();
        }
    }, [creditCategories, debitCategories, transactions]);

    const addTransactions = useCallback(async (newTransactions: Transaction[]) => {
      const batch = writeBatch(db);
      newTransactions.forEach(t => {
          batch.set(doc(transactionsColRef(), t.id), t);
      });
      await batch.commit();
    }, []);

    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        
        const applyUpdate = async (attachmentDataUrl?: string, attachmentName?: string) => {
            if (attachmentDataUrl) {
                await setToDb(`transaction_attachment_${restData.id}`, { data: attachmentDataUrl, name: attachmentName });
            } else if ('attachmentFile' in transactionData && !attachmentFile) {
                 await deleteFromDb(`transaction_attachment_${restData.id}`);
            }

            const { id, ...dataToSave } = restData;
            await setDoc(doc(transactionsColRef(), id), dataToSave, { merge: true });
        };

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => applyUpdate(e.target?.result as string, attachmentFile.name);
            reader.readAsDataURL(attachmentFile);
        } else {
            await applyUpdate();
        }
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
        // Clear local data first
        setPaymentSlips([]);
        setAppIcon(null);
        // Then clear cloud data
        const batch = writeBatch(db);
        const collections = [employeesColRef(), transactionsColRef(), remindersColRef()];
        for(const col of collections) {
            const snapshot = await getDocs(col);
            snapshot.forEach(doc => batch.delete(doc.ref));
        }
        batch.delete(settingsDocRef());
        await batch.commit();
        // No reload needed due to listeners
    }, [backupData, setPaymentSlips, setAppIcon]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData): Promise<void> => {
        const { attachmentFile, ...restData } = reminderData;
        
        const applyUpdate = async (attachmentDataUrl?: string, attachmentName?: string) => {
            if (attachmentDataUrl) {
                await setToDb(`reminder_attachment_${restData.id}`, { data: attachmentDataUrl, name: attachmentName });
            }
            await setDoc(doc(remindersColRef(), restData.id), restData, { merge: true });
        };

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => applyUpdate(e.target?.result as string, attachmentFile.name);
            reader.readAsDataURL(attachmentFile);
        } else {
            await applyUpdate();
        }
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
            ...categories,
            [type]: [...categories[type], newCategory],
        };
        updateSettings({ categories: newCategories });
    }, [categories, updateSettings]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
       const newCategories = {
           ...categories,
           [type]: categories[type].map(c => c.id === category.id ? category : c),
       };
       updateSettings({ categories: newCategories });
    }, [categories, updateSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        const newCategories = {
            ...categories,
            [type]: categories[type].filter(c => c.id !== categoryId),
        };
        updateSettings({ categories: newCategories });
    }, [categories, updateSettings]);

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
