
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useRef, useContext, Dispatch, SetStateAction, useEffect } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { initialCategories } from '@/lib/initial-data';
import JSZip from 'jszip';

interface AppContextType {
    isLoaded: boolean;
    attachments: Record<string, {name: string, dataUrl: string}>;
    setAttachments: Dispatch<SetStateAction<Record<string, {name: string, dataUrl: string}>>>;
    appIcon: string | null;
    setAppIcon: (icon: string | null) => void;
    backupData: () => Promise<void>;
    restoreData: (file: File) => Promise<boolean>;
    resetAllData: () => Promise<void>;
    generateUniqueId: (prefix: string) => string;
    commitIdCounter: () => void;
}

export const AppContext = createContext<AppContextType>({
    isLoaded: false,
    attachments: {},
    setAttachments: () => {},
    appIcon: null,
    setAppIcon: () => {},
    backupData: async () => {},
    restoreData: async () => false,
    resetAllData: async () => {},
    generateUniqueId: () => '',
    commitIdCounter: () => {},
});

export const useAppComponent = () => useContext(AppContext);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const { data: attachments, setData: setAttachments, isLoaded: attachmentsLoaded } = useDataPersistence<Record<string, {name: string, dataUrl: string}>>('attachments', {});
    const { data: appIcon, setData: setAppIcon, isLoaded: iconLoaded } = useDataPersistence<string | null>('appIcon', null);
    const { data: idCounter, setData: setIdCounter, isLoaded: idCounterLoaded } = useDataPersistence<number>('idCounter', 0);
    const idCounterRef = useRef(idCounter);
    
    // Raw data states for backup/restore
    const { data: rawEmployees, setData: setRawEmployees } = useDataPersistence('employees', []);
    const { data: transactions, setData: setTransactions } = useDataPersistence('transactions', []);
    const { data: reminders, setData: setReminders } = useDataPersistence('reminders', []);
    const { data: paymentSlips, setData: setPaymentSlips } = useDataPersistence('paymentSlips', []);
    const { data: allSettings, setData: setAllSettings } = useDataPersistence('settings', {});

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
    
    const isLoaded = attachmentsLoaded && iconLoaded && idCounterLoaded;
    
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
            setAllSettings(data.settings || { categories: initialCategories });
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
        setAllSettings({ categories: initialCategories });
        setAppIcon(null);
        setAttachments({});
        setIdCounter(0);
    }, [backupData, setRawEmployees, setTransactions, setReminders, setPaymentSlips, setAllSettings, setAppIcon, setAttachments, setIdCounter]);

    const contextValue: AppContextType = {
        isLoaded,
        attachments,
        setAttachments,
        appIcon, 
        setAppIcon,
        backupData,
        restoreData,
        resetAllData,
        generateUniqueId,
        commitIdCounter
    };

    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
};
