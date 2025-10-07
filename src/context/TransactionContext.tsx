
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Transaction, UpdateTransactionData, TransactionSplit, TransactionCategory, CreateTransactionPayload } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface TransactionContextType {
    transactions: Transaction[];
    isTransactionsLoaded: boolean;
    addTransaction: (transactionData: CreateTransactionPayload) => Promise<void>;
    updateTransaction: (transactionData: UpdateTransactionData) => Promise<void>;
    deleteTransaction: (transactionId: string) => void;
    toggleTransactionDiscard: (transactionId: string, remark?: string) => void;
    updateAndSplitTransaction: (originalTransactionId: string, masterData: Omit<Transaction, 'id' | 'employeeId' | 'amount' | 'isDiscarded' | 'discardRemark'>, splits: TransactionSplit[]) => void;
}

export const TransactionContext = createContext<TransactionContextType>({
    transactions: [],
    isTransactionsLoaded: false,
    addTransaction: async () => {},
    updateTransaction: async () => {},
    deleteTransaction: () => {},
    toggleTransactionDiscard: () => {},
    updateAndSplitTransaction: () => {},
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
                    attachmentName: attachmentFile?.name,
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

    const updateAndSplitTransaction = useCallback((originalTransactionId: string, masterData: Omit<Transaction, 'id' | 'employeeId' | 'amount' | 'isDiscarded' | 'discardRemark'>, splits: TransactionSplit[]) => {
        if (!isTransactionsLoaded) return;
        
        _setTransactions(prevTransactions => {
            const txns = prevTransactions || [];
            
            // Create new transactions for each split
            const newTransactions = splits.map(split => ({
                ...masterData,
                id: generateUniqueId('t'),
                employeeId: split.employeeId,
                amount: split.amount,
                note: "Split Transaction", // Override note for clarity
                remark: masterData.note, // Keep original note in remark
            }));

            // If the original transaction had an attachment, copy it to the new transactions
            const attachmentKey = `attachment_${originalTransactionId}`;
            const attachment = _attachments?.[attachmentKey];
            if (attachment) {
                const newAttachments: Record<string, { name: string; dataUrl: string }> = {};
                newTransactions.forEach(nt => {
                    newAttachments[`attachment_${nt.id}`] = attachment;
                });
                _setAttachments(prev => ({ ...prev, ...newAttachments }));
            }
            
            // Mark the original transaction as discarded and add the new ones
            const finalTransactions = txns.map(t => {
                if (t.id === originalTransactionId) {
                    return { ...t, isDiscarded: true, discardRemark: 'Split into multiple transactions' };
                }
                return t;
            }).concat(newTransactions);

            return finalTransactions;
        });
    }, [isTransactionsLoaded, _setTransactions, _setAttachments, generateUniqueId, _attachments]);


    const transactionsWithDetails = useMemo(() => {
        if (!isTransactionsLoaded) {
            return [];
        }

        const allCategories: TransactionCategory[] = [...(creditCategories || []), ...(debitCategories || [])];
        
        return (_transactions || [])
            .filter(t => t && t.id) // Defensive filter to remove any corrupted data
            .map(t => {
                const category = t.categoryId ? allCategories.find(c => c.id === t.categoryId) : undefined;
            
                let categoryInstanceCount: number | undefined = undefined;
                if (category?.hasCounter) {
                    const employeeCategoryTransactions = (_transactions || [])
                        .filter(txn => txn.employeeId === t.employeeId && txn.categoryId === t.categoryId && !txn.isDiscarded)
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                    
                    const count = employeeCategoryTransactions.findIndex(txn => txn.id === t.id) + 1;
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

    const contextValue: TransactionContextType = {
        transactions: transactionsWithDetails,
        isTransactionsLoaded,
        addTransaction, 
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
