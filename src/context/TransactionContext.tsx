
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Transaction, NewTransactionData, UpdateTransactionData, TransactionSplit } from '@/lib/types';
import { useSettingsContext } from './SettingsContext';
import { useAppComponent } from './AppContext';

interface TransactionContextType {
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData) => Promise<void>;
    addTransactions: (transactions: Transaction[]) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => void;
    _setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
}

export const TransactionContext = createContext<TransactionContextType>({
    transactions: [],
    addTransaction: async () => {},
    addTransactions: () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    updateAndSplitTransaction: () => {},
    _setTransactions: () => {},
});

export const useTransactionContext = () => useContext(TransactionContext);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { _transactions, _setTransactions, _attachments, _setAttachments, generateUniqueId, commitIdCounter } = useAppComponent();
    const { creditCategories, debitCategories } = useSettingsContext();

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
                const employeeTransactions = (_transactions || []).filter(t => t.employeeId === empId && t.categoryId === category.id);
                const maxCounter = employeeTransactions.reduce((max, t) => Math.max(max, t.counter || 0), 0);
                installmentCounter = maxCounter + 1;
            }

            if (attachmentFile) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target?.result as string;
                    _setAttachments(prev => ({...prev, [`attachment_${transactionId}`]: {name: attachmentFile.name, dataUrl}}));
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
        _setTransactions(prev => ([...(prev || []), ...newTransactions]));
        commitIdCounter();
    }, [_transactions, creditCategories, debitCategories, _setTransactions, _setAttachments, generateUniqueId, commitIdCounter]);
    
    const addTransactions = useCallback((newTransactions: Transaction[]) => {
        const transactionsWithIds = newTransactions.map(t => t.id ? t : {...t, id: generateUniqueId('t')});
        _setTransactions(prev => [...(prev || []), ...transactionsWithIds]);
        commitIdCounter();
    }, [_setTransactions, generateUniqueId, commitIdCounter]);
    
    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`attachment_${restData.id}`]: {name: attachmentFile.name, dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        _setTransactions(prev => (prev || []).map(t => t.id === restData.id ? { ...t, ...restData, attachmentName: attachmentFile?.name ?? t.attachmentName } : t));
    }, [_setTransactions, _setAttachments]);
    
    const deleteTransaction = useCallback((transactionId: string) => {
        _setTransactions(prev => (prev || []).filter(t => t.id !== transactionId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${transactionId}`];
            return newAttachments;
        });
    }, [_setTransactions, _setAttachments]);
    
    const toggleTransactionDiscard = useCallback((transactionId: string, remark?: string) => {
        _setTransactions(prev => (prev || []).map(t => t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t));
    }, [_setTransactions]);

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds'>, splits: TransactionSplit[]) => {
        let newTransactions: Transaction[] = [];
        _setTransactions(prev => {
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
    }, [_setTransactions, generateUniqueId, commitIdCounter]);

    const transactionsWithDetails = useMemo(() => {
        return (_transactions || []).map(t => {
            const category = t.type === 'Credit' 
                ? creditCategories.find(c => c.id === t.categoryId) 
                : debitCategories.find(c => c.id === t.categoryId);
            
            return {
                ...t,
                attachmentDataUrl: _attachments?.[`attachment_${t.id}`]?.dataUrl,
                categoryName: t.categoryName || category?.name || 'Uncategorized',
                categoryIcon: t.categoryIcon || category?.icon || 'Tag',
                categoryColor: t.categoryColor || category?.color,
            };
        });
    }, [_transactions, _attachments, creditCategories, debitCategories]);

    const contextValue: TransactionContextType = {
        transactions: transactionsWithDetails,
        addTransaction, 
        addTransactions, 
        updateTransaction, 
        deleteTransaction, 
        toggleTransactionDiscard,
        updateAndSplitTransaction,
        _setTransactions
    };

    return (
        <TransactionContext.Provider value={contextValue}>
            {children}
        </TransactionContext.Provider>
    );
};
