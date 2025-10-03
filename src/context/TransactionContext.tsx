

"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Transaction, NewTransactionData, UpdateTransactionData, TransactionSplit, TransactionCategory } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface TransactionContextType {
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData) => Promise<void>;
    addTransactions: (transactions: Transaction[]) => void;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<NewTransactionData, 'employeeId' | 'amount' | 'employeeIds' | 'time'>, splits: TransactionSplit[]) => void;
    clearEmployeeDebit: (employeeId: string) => Transaction | null;
    generateUniqueId: (prefix: string) => string;
    commitIdCounter: () => void;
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
    clearEmployeeDebit: () => null,
    generateUniqueId: () => '',
    commitIdCounter: () => {},
    _setTransactions: () => {},
});

export const useTransactionContext = () => useContext(TransactionContext);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { _transactions, _setTransactions, _attachments, _setAttachments, generateUniqueId, commitIdCounter } = useAppComponent();
    const { creditCategories, debitCategories } = useSettingsContext();

    const addTransaction = useCallback(async (transactionData: NewTransactionData) => {
        const { attachmentFile, employeeIds, date, time, ...restData } = transactionData;
        const newTransactions: Transaction[] = [];

        const transactionDate = new Date(date);
        if (time) {
            const [hours, minutes] = time.split(':').map(Number);
            transactionDate.setHours(hours, minutes);
        }
        
        for (const empId of employeeIds || []) {
            const transactionId = generateUniqueId('t');
            
            const category = restData.type === 'Credit'
                ? creditCategories.find(c => c.id === restData.categoryId)
                : debitCategories.find(c => c.id === restData.categoryId);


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
                date: transactionDate.toISOString(),
                note: restData.note || category?.name || '',
                categoryId: category?.id,
                categoryName: category?.name,
                categoryIcon: category?.icon,
                categoryColor: category?.color,
                signatureData: restData.signatureData,
                remark: restData.remark,
                attachmentName: attachmentFile?.name,
                isJournalEntry: category?.isSpecial,
            };
            newTransactions.push(newTransaction);
        }
        _setTransactions(prev => ([...(prev || []), ...newTransactions]));
        commitIdCounter();
    }, [creditCategories, debitCategories, _setTransactions, _setAttachments, generateUniqueId, commitIdCounter]);
    
    const addTransactions = useCallback((newTransactions: Transaction[]) => {
        const transactionsWithIds = newTransactions.map(t => t.id ? t : {...t, id: generateUniqueId('t')});
        _setTransactions(prev => [...(prev || []), ...transactionsWithIds]);
        commitIdCounter();
    }, [_setTransactions, generateUniqueId, commitIdCounter]);

    const clearEmployeeDebit = useCallback((employeeId: string): Transaction | null => {
        const employeeTransactions = (_transactions || []).filter(t => t.employeeId === employeeId && !t.isDiscarded);
        const balance = employeeTransactions.reduce((acc, t) => acc + (t.type === 'Credit' ? t.amount : -t.amount), 0);

        if (balance >= 0) return null;

        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransaction: Transaction = {
            id: generateUniqueId('t'),
            employeeId: employeeId,
            type: 'Credit',
            amount: Math.abs(balance),
            date: new Date().toISOString(),
            note: 'Debit Cleared',
            categoryId: settlementCategory?.id,
            categoryName: settlementCategory?.name || 'Settlement',
            categoryIcon: settlementCategory?.icon || 'ShieldCheck',
            categoryColor: settlementCategory?.color || '#3b82f6',
        };
        commitIdCounter();
        return newCreditTransaction;
    }, [_transactions, creditCategories, generateUniqueId, commitIdCounter]);
    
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

        const category = restData.type === 'Credit'
            ? creditCategories.find(c => c.id === restData.categoryId)
            : debitCategories.find(c => c.id === restData.categoryId);

        _setTransactions(prev => (prev || []).map(t => t.id === restData.id ? { ...t, ...restData, attachmentName: attachmentFile?.name ?? t.attachmentName, isJournalEntry: category?.isSpecial } : t));
    }, [_setTransactions, _setAttachments, creditCategories, debitCategories]);
    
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

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<NewTransactionData & Transaction, 'employeeId' | 'amount' | 'employeeIds' | 'time'>, splits: TransactionSplit[]) => {
        _setTransactions(prev => {
            const allTransactions = prev || [];
            const originalTransaction = allTransactions.find(t => t.id === originalTransactionId);
            if (!originalTransaction) return allTransactions;

            const otherTransactions = allTransactions.filter(t => t.id !== originalTransactionId);
            
            const newTransactions = splits.map((split): Transaction => {
                const newId = generateUniqueId('t');
                
                // Copy attachment if it exists
                if (originalTransaction.attachmentName) {
                    const attachmentKey = `attachment_${originalTransaction.id}`;
                    const newAttachmentKey = `attachment_${newId}`;
                    const attachment = _attachments[attachmentKey];
                    if (attachment) {
                         _setAttachments(prevAttachments => ({
                            ...prevAttachments,
                            [newAttachmentKey]: attachment
                        }));
                    }
                }

                const category = masterData.type === 'Credit'
                    ? creditCategories.find(c => c.id === masterData.categoryId)
                    : debitCategories.find(c => c.id === masterData.categoryId);

                return {
                    id: newId,
                    date: typeof masterData.date === 'string' ? masterData.date : masterData.date.toISOString(),
                    note: "Split Transaction",
                    remark: originalTransaction.note, // Carry over original note as remark
                    type: masterData.type,
                    employeeId: split.employeeId,
                    amount: split.amount,
                    categoryId: masterData.categoryId,
                    categoryName: masterData.categoryName,
                    categoryIcon: masterData.categoryIcon,
                    categoryColor: masterData.categoryColor,
                    attachmentName: originalTransaction.attachmentName, // Persist attachment info
                    isJournalEntry: category?.isSpecial,
                };
            });
            commitIdCounter();
            return [...otherTransactions, ...newTransactions];
        });
    }, [_setTransactions, _setAttachments, _attachments, generateUniqueId, commitIdCounter, creditCategories, debitCategories]);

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
        addTransaction, 
        addTransactions, 
        updateTransaction, 
        deleteTransaction, 
        toggleTransactionDiscard,
        updateAndSplitTransaction,
        clearEmployeeDebit,
        generateUniqueId,
        commitIdCounter,
        _setTransactions
    };

    return (
        <TransactionContext.Provider value={contextValue}>
            {children}
        </TransactionContext.Provider>
    );
};
