
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Transaction, UpdateTransactionData, TransactionCategory, CreateTransactionPayload, TransactionSplit } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface TransactionContextType {
    transactions: Transaction[];
    isTransactionsLoaded: boolean;
    addTransaction: (transactionData: CreateTransactionPayload) => Promise<void>;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    splitTransaction: (originalTransaction: Transaction, splits: TransactionSplit[]) => Promise<void>;
}

export const TransactionContext = createContext<TransactionContextType>({
    transactions: [],
    isTransactionsLoaded: false,
    addTransaction: async () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    splitTransaction: async () => {},
});

export const useTransactionContext = () => useContext(TransactionContext);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { 
        _transactions, _setTransactions, _isTransactionsLoaded,
        _attachments, _setAttachments,
        generateUniqueId 
    } = useAppComponent();
    const { creditCategories, debitCategories } = useSettingsContext();

    const isTransactionsLoaded = _isTransactionsLoaded;

    const addTransaction = useCallback(async (payload: CreateTransactionPayload) => {
        if (!isTransactionsLoaded) return;
        const { attachmentFile, employeeIds, ...restData } = payload;
        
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

        _setTransactions(prev => {
            const newTransactions: Transaction[] = [];
            const newAttachments: Record<string, {name: string, dataUrl: string}> = {};

            for (const empId of employeeIds) {
                const transactionId = generateUniqueId('t');
                
                 if (attachmentData) {
                     newAttachments[`attachment_${transactionId}`] = attachmentData;
                } else if (payload.attachmentDataUrl) {
                    newAttachments[`attachment_${transactionId}`] = {
                        name: payload.attachmentName || 'attachment',
                        dataUrl: payload.attachmentDataUrl,
                    };
                }

                const newTransaction: Transaction = {
                    id: transactionId,
                    employeeId: empId,
                    type: restData.type,
                    amount: restData.amount,
                    date: restData.date,
                    note: restData.note || category?.name || '',
                    categoryId: category?.id,
                    signatureData: restData.signatureData,
                    remark: restData.remark,
                    attachmentName: attachmentFile?.name || payload.attachmentName,
                    isSplit: payload.isSplit,
                };
                newTransactions.push(newTransaction);
            }
            
            if (Object.keys(newAttachments).length > 0) {
                _setAttachments(prevAttachments => ({...prevAttachments, ...newAttachments}));
            }

            return [...(prev || []), ...newTransactions];
        });

    }, [isTransactionsLoaded, creditCategories, debitCategories, _setTransactions, _setAttachments, generateUniqueId]);

    const updateTransaction = useCallback(async (transactionData: UpdateTransactionData) => {
        if (!isTransactionsLoaded) return;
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
    }, [isTransactionsLoaded, _setTransactions, _setAttachments]);
    
    const deleteTransaction = useCallback((transactionId: string) => {
        if (!isTransactionsLoaded) return;
        _setTransactions(prev => (prev || []).filter(t => t.id !== transactionId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${transactionId}`];
            return newAttachments;
        });
    }, [isTransactionsLoaded, _setTransactions, _setAttachments]);
    
    const toggleTransactionDiscard = useCallback((transactionId: string, remark?: string) => {
        if (!isTransactionsLoaded) return;
        _setTransactions(prev => (prev || []).map(t => t.id === transactionId ? { ...t, isDiscarded: !t.isDiscarded, discardRemark: !t.isDiscarded ? remark : undefined } : t));
    }, [isTransactionsLoaded, _setTransactions]);

    const splitTransaction = useCallback(async (originalTransaction: Transaction, splits: TransactionSplit[]) => {
        if (!isTransactionsLoaded) return;
        
        for (const split of splits) {
            if (split.amount > 0) {
                const payload: CreateTransactionPayload = {
                    employeeIds: [split.employeeId],
                    type: originalTransaction.type,
                    amount: split.amount,
                    date: originalTransaction.date,
                    note: originalTransaction.note,
                    categoryId: originalTransaction.categoryId,
                    signatureData: originalTransaction.signatureData,
                    remark: originalTransaction.remark,
                    isSplit: true,
                    attachmentDataUrl: originalTransaction.attachmentDataUrl,
                    attachmentName: originalTransaction.attachmentName,
                };
                await addTransaction(payload);
            }
        }

        // Discard the original transaction
        toggleTransactionDiscard(originalTransaction.id, `Split into ${splits.length} transactions.`);

    }, [isTransactionsLoaded, addTransaction, toggleTransactionDiscard]);

    const transactionsWithDetails = useMemo(() => {
        if (!isTransactionsLoaded) {
            return [];
        }

        const allCategories: TransactionCategory[] = [...(creditCategories || []), ...(debitCategories || [])];
        
        return (_transactions || [])
            .filter(t => t && t.id)
            .map(t => {
                const category = t.categoryId ? allCategories.find(c => c.id === t.categoryId) : undefined;
            
                let categoryInstanceCount: number | undefined = undefined;
                if (category?.hasCounter) {
                    const allEmployeeCategoryTransactions = (_transactions || [])
                        .filter(txn => txn.employeeId === t.employeeId && (txn.categoryId === t.categoryId || txn.categoryId === 'counter_reset') && !txn.isDiscarded)
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                    
                    const currentTxnIndex = allEmployeeCategoryTransactions.findIndex(txn => txn.id === t.id);

                    // Find the last reset transaction before the current one
                    const lastResetIndex = allEmployeeCategoryTransactions
                        .slice(0, currentTxnIndex)
                        .findLastIndex(txn => txn.categoryId === 'counter_reset');

                    // Filter transactions after the last reset
                    const transactionsSinceReset = allEmployeeCategoryTransactions
                        .slice(lastResetIndex + 1)
                        .filter(txn => txn.categoryId === t.categoryId);

                    const count = transactionsSinceReset.findIndex(txn => txn.id === t.id) + 1;

                    if (count > 0) {
                        categoryInstanceCount = count;
                    }
                }
                
                return {
                    ...t,
                    attachmentDataUrl: _attachments?.[`attachment_${t.id}`]?.dataUrl,
                    categoryName: category?.name || t.note || 'Uncategorized',
                    categoryIcon: category?.icon || 'Tag',
                    categoryColor: category?.color,
                    categoryInstanceCount: categoryInstanceCount,
                };
        });
    }, [isTransactionsLoaded, _transactions, _attachments, creditCategories, debitCategories]);

    const contextValue: TransactionContextType = useMemo(() => ({
        transactions: transactionsWithDetails,
        isTransactionsLoaded,
        addTransaction, 
        updateTransaction, 
        deleteTransaction, 
        toggleTransactionDiscard,
        splitTransaction,
    }), [transactionsWithDetails, isTransactionsLoaded, addTransaction, updateTransaction, deleteTransaction, toggleTransactionDiscard, splitTransaction]);

    return (
        <TransactionContext.Provider value={contextValue}>
            {children}
        </TransactionContext.Provider>
    );
};
