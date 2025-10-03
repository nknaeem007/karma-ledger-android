
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Transaction, UpdateTransactionData, TransactionSplit, TransactionCategory, CreateTransactionPayload, JournalEntry } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface TransactionContextType {
    transactions: Transaction[];
    journalEntries: JournalEntry[];
    addTransaction: (transactionData: CreateTransactionPayload) => Promise<void>;
    addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<Transaction, 'id' | 'employeeId' | 'amount'>, splits: TransactionSplit[]) => void;
}

export const TransactionContext = createContext<TransactionContextType>({
    transactions: [],
    journalEntries: [],
    addTransaction: async () => {},
    addJournalEntry: () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    updateAndSplitTransaction: () => {},
});

export const useTransactionContext = () => useContext(TransactionContext);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { _transactions, _setTransactions, _attachments, _setAttachments, generateUniqueId, _journal, _setJournal } = useAppComponent();
    const { creditCategories, debitCategories } = useSettingsContext();

    const addTransaction = useCallback(async (payload: CreateTransactionPayload) => {
        const { attachmentFile, employeeIds, ...restData } = payload;
        
        const newTransactions: Transaction[] = [];
        const newAttachments: Record<string, {name: string, dataUrl: string}> = {};

        let attachmentData: { name: string; dataUrl: string } | undefined;
        if (attachmentFile) {
             const reader = new FileReader();
             const promise = new Promise<string>((resolve, reject) => {
                reader.onload = e => resolve(e.target?.result as string);
                reader.onerror = e => reject(e);
             });
             reader.readAsDataURL(attachmentFile);
             const dataUrl = await promise;
             attachmentData = { name: attachmentFile.name, dataUrl };
        }
        
        const category = restData.type === 'Credit'
            ? creditCategories.find(c => c.id === restData.categoryId)
            : debitCategories.find(c => c.id === restData.categoryId);

        for (const empId of employeeIds) {
            const transactionId = generateUniqueId('t');
            
            if (attachmentData) {
                 newAttachments[`attachment_${transactionId}`] = attachmentData;
            }

            const newTransaction: Transaction = {
                id: transactionId,
                employeeId: empId,
                type: restData.type,
                amount: restData.amount,
                date: restData.date,
                note: restData.note || category?.name || '',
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

        if (Object.keys(newAttachments).length > 0) {
            _setAttachments(prev => ({...prev, ...newAttachments}));
        }

    }, [creditCategories, debitCategories, _setTransactions, _setAttachments, generateUniqueId]);
    
    const addJournalEntry = useCallback((entry: Omit<JournalEntry, 'id'>) => {
        const newEntry: JournalEntry = {
            ...entry,
            id: generateUniqueId('j'),
        };
        _setJournal(prev => [...(prev || []), newEntry]);
    }, [_setJournal, generateUniqueId]);

    
    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        const { attachmentFile, ...restData } = transactionData;
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`attachment_${restData.id}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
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

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<Transaction, 'id' | 'employeeId' | 'amount'>, splits: TransactionSplit[]) => {
        _setTransactions(prevTransactions => {
            const txns = prevTransactions || [];
            const originalTransaction = txns.find(t => t.id === originalTransactionId);
            if (!originalTransaction) return txns;
    
            // Create the new split transactions
            const newTransactions = splits.map(split => ({
                ...masterData,
                id: generateUniqueId('t'),
                employeeId: split.employeeId,
                amount: split.amount,
                note: "Split Transaction",
                remark: masterData.note,
                attachmentName: originalTransaction.attachmentName,
            }));
    
            // Handle attachments if they exist
            const attachmentKey = `attachment_${originalTransactionId}`;
            const attachment = _attachments?.[attachmentKey];
            if (attachment) {
                const newAttachments: Record<string, { name: string; dataUrl: string }> = {};
                newTransactions.forEach(nt => {
                    newAttachments[`attachment_${nt.id}`] = attachment;
                });
                _setAttachments(prev => ({ ...prev, ...newAttachments }));
            }
    
            // Create the updated (discarded) version of the original transaction
            const discardedOriginal = {
                ...originalTransaction,
                isDiscarded: true,
                discardRemark: 'Split into multiple transactions'
            };
    
            // Filter out the original transaction and add the discarded version plus the new splits
            const otherTransactions = txns.filter(t => t.id !== originalTransactionId);
            
            return [...otherTransactions, discardedOriginal, ...newTransactions];
        });
    }, [_setTransactions, _setAttachments, generateUniqueId, _attachments]);


    const transactionsWithDetails = useMemo(() => {
        const allCategories: TransactionCategory[] = [...(creditCategories || []), ...(debitCategories || [])];
        const transactionsWithCounters = (_transactions || []).map(t => {
            const category = allCategories.find(c => c.id === t.categoryId);
            
            if (category?.hasCounter) {
                const employeeCategoryTransactions = (_transactions || [])
                    .filter(txn => txn.employeeId === t.employeeId && txn.categoryId === t.categoryId && !txn.isDiscarded)
                    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                
                const count = employeeCategoryTransactions.findIndex(txn => txn.id === t.id) + 1;
                return {...t, categoryInstanceCount: count};
            }
            return t;
        });

        return (transactionsWithCounters || []).map(t => {
            const category = allCategories.find(c => c.id === t.categoryId);
            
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
        journalEntries: _journal || [],
        addTransaction, 
        addJournalEntry,
        updateTransaction, 
        deleteTransaction, 
        toggleTransactionDiscard,
        updateAndSplitTransaction,
    };

    return (
        <TransactionContext.Provider value={contextValue}>
            {children}
        </TransactionContext.Provider>
    );
};
