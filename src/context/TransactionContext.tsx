
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Transaction, NewTransactionData, UpdateTransactionData, TransactionSplit } from '@/lib/types';
import { useSettingsContext } from './SettingsContext';
import { useAppComponent } from './AppContext';

interface TransactionContextType {
    isLoaded: boolean;
    transactions: Transaction[];
    creditCategories: any[];
    debitCategories: any[];
    addTransaction: (transactionData: NewTransactionData) => Promise<void>;
    addTransactions: (transactions: Transaction[]) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => void;
    setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
}

export const TransactionContext = createContext<TransactionContextType>({
    isLoaded: false,
    transactions: [],
    creditCategories: [],
    debitCategories: [],
    addTransaction: async () => {},
    addTransactions: () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    updateAndSplitTransaction: () => {},
    setTransactions: () => {},
});

export const useTransactionContext = () => useContext(TransactionContext);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded: appIsLoaded, attachments, setAttachments, generateUniqueId, commitIdCounter } = useAppComponent();
    const { creditCategories, debitCategories, isLoaded: settingsLoaded } = useSettingsContext();
    const { data: transactions, setData: setTransactions, isLoaded: transactionsLoaded } = useDataPersistence<Transaction[]>('transactions', []);

    const isLoaded = appIsLoaded && settingsLoaded && transactionsLoaded;

    const addTransaction = useCallback(async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, ...restData } = transactionData;
        const newTransactions: Transaction[] = [];
        
        for (const empId of employeeIds || []) {
            const transactionId = generateUniqueId('t');
            
            const category = restData.type === 'Credit'
                ? creditCategories.find(c => c.id === restData.categoryId)
                : debitCategories.find(c => c.id === restData.categoryId);

            let installmentCounter;
            if (category?.hasCounter) {
                const employeeTransactions = (transactions || []).filter(t => t.employeeId === empId && t.categoryId === category.id);
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                installmentCounter = maxCounter + 1;
            }

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    setAttachments(prev => ({...prev, [`attachment_${transactionId}`]: {name: attachmentFile.name, dataUrl}}));
                };
                reader.readAsDataURL(attachmentFile);
            }

            const newTransaction: Transaction = {
                id: transactionId,
                employeeId: empId,
                type: restData.type,
                amount: restData.amount,
                date: typeof date === 'string' ? date : date.toISOString(),
                note: restData.note || category?.name || '',
                counter: installmentCounter,
                categoryId: category?.id,
                categoryName: category?.name,
                categoryIcon: category?.icon,
                categoryColor: category?.color,
                signatureData: restData.signatureData,
                remark: restData.remark,
                attachmentName: attachmentFile?.name,
            };
            newTransactions.push(newTransaction);
        }
        setTransactions(prev => ([...(prev || []), ...newTransactions]));
        commitIdCounter();
    }, [transactions, creditCategories, debitCategories, setTransactions, setAttachments, generateUniqueId, commitIdCounter]);
    
    const addTransactions = useCallback((newTransactions: Transaction[]) => {
        const transactionsWithIds = newTransactions.map(t => t.id ? t : {...t, id: generateUniqueId('t')});
        setTransactions(prev => [...(prev || []), ...transactionsWithIds]);
        commitIdCounter();
    }, [setTransactions, generateUniqueId, commitIdCounter]);
    
    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${restData.id}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        setTransactions(prev => (prev || []).map(t => t.id === restData.id ? { ...t, ...restData, attachmentName: attachmentFile?.name ?? t.attachmentName } : t));
    }, [setTransactions, setAttachments]);
    
    const deleteTransaction = useCallback((transactionId: string) => {
        setTransactions(prev => (prev || []).filter(t => t.id !== transactionId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${transactionId}`];
            return newAttachments;
        });
    }, [setTransactions, setAttachments]);
    
    const toggleTransactionDiscard = useCallback((transactionId: string, remark?: string) => {
        setTransactions(prev => (prev || []).map(t => t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t));
    }, [setTransactions]);

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        let newTransactions: Transaction[] = [];
        setTransactions(prev => {
            const otherTransactions = (prev || []).filter(t => t.id !== originalTransactionId);
            newTransactions = splits.map((split) => ({
                id: generateUniqueId('t'),
                date: masterData.date || new Date().toISOString(),
                note: "Split Transaction",
                type: masterData.type,
                employeeId: split.employeeId,
                amount: split.amount,
                categoryId: masterData.categoryId,
                categoryName: masterData.categoryName,
                categoryIcon: masterData.categoryIcon,
                categoryColor: masterData.categoryColor,
            }));
            return [...otherTransactions, ...newTransactions];
        });
        commitIdCounter();
    }, [setTransactions, generateUniqueId, commitIdCounter]);

    const transactionsWithDetails = useMemo(() => {
        return (transactions || []).map(t => {
            const category = t.type === 'Credit' 
                ? creditCategories.find(c => c.id === t.categoryId) 
                : debitCategories.find(c => c.id === t.categoryId);
            
            return {
                ...t,
                attachmentDataUrl: attachments?.[`attachment_${t.id}`]?.dataUrl,
                categoryName: t.categoryName || category?.name || 'Uncategorized',
                categoryIcon: t.categoryIcon || category?.icon || 'Tag',
                categoryColor: t.categoryColor || category?.color,
            };
        });
    }, [transactions, attachments, creditCategories, debitCategories]);

    const contextValue: TransactionContextType = {
        isLoaded,
        transactions: transactionsWithDetails,
        creditCategories,
        debitCategories,
        addTransaction, 
        addTransactions, 
        updateTransaction, 
        deleteTransaction, 
        toggleTransactionDiscard,
        updateAndSplitTransaction,
        setTransactions
    };

    return (
        <TransactionContext.Provider value={contextValue}>
            {children}
        </TransactionContext.Provider>
    );
};
