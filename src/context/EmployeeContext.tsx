
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef, useContext } from 'react';
import type { Employee, NewEmployeeData, Transaction } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    toggleMultipleEmployeeDebitLock: (employeeIds: string[]) => void;
    clearEmployeeDebit: (employeeId: string) => Transaction | null;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => Transaction[];
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: [],
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    toggleMultipleEmployeeDebitLock: () => {},
    clearEmployeeDebit: () => null,
    clearMultipleEmployeeDebits: () => [],
});

export const useEmployeeContext = () => useContext(EmployeeContext);

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { _rawEmployees, _setRawEmployees, _attachments, _setAttachments, generateUniqueId, commitIdCounter, _transactions, _setTransactions } = useAppComponent();
    const { creditCategories } = useSettingsContext();


    const employees = useMemo(() => {
        return (_rawEmployees || []).map(employee => {
            const employeeTransactions = (_transactions || []).filter(
                t => t.employeeId === employee.id && !t.isDiscarded && new Date(t.date) <= new Date()
            );
            const balance = employeeTransactions.reduce((acc, t) => {
                return acc + (t.type === 'Credit' ? t.amount : -t.amount);
            }, 0);
            return {
                ...employee,
                balance,
                avatarDataUrl: _attachments?.[`avatar_${employee.id}`]?.dataUrl,
                initials: employee.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            };
        });
    }, [_rawEmployees, _transactions, _attachments]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = generateUniqueId('e');
        
        const newEmployee: Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${(_rawEmployees || []).length + 1}/100/100`,
            isIgnored: false,
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        _setRawEmployees(prev => ([...(prev || []), newEmployee]));
        commitIdCounter();
    }, [_rawEmployees, _setRawEmployees, _setAttachments, generateUniqueId, commitIdCounter]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        _setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, ...restData } : e));
    }, [_setRawEmployees, _setAttachments]);

    const deleteEmployee = useCallback((employeeId: string) => {
        _setRawEmployees(prev => (prev || []).filter(e => e.id !== employeeId));
        _setTransactions(prev => (prev || []).filter(t => t.employeeId !== employeeId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`avatar_${employeeId}`];
            (_transactions || []).forEach(t => {
                if (t.employeeId === employeeId) {
                    delete newAttachments[`attachment_${t.id}`];
                }
            })
            return newAttachments;
        });
    }, [_transactions, _setRawEmployees, _setTransactions, _setAttachments]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        _setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    }, [_setRawEmployees]);
    
    const toggleMultipleEmployeeDebitLock = useCallback((employeeIds: string[]) => {
        _setRawEmployees(prevRaw => {
            if (!prevRaw) return [];
            const isAnySelectedLocked = prevRaw.some(e => employeeIds.includes(e.id) && e.isDebitLocked);
            const newLockState = !isAnySelectedLocked;
            return prevRaw.map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: newLockState } : e);
        });
    }, [_setRawEmployees]);
    
    const clearEmployeeDebit = useCallback((employeeId: string): Transaction | null => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee || employee.balance >= 0) return null;

        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransaction: Transaction = {
            id: generateUniqueId('t'),
            employeeId: employeeId,
            type: 'Credit',
            amount: Math.abs(employee.balance),
            date: new Date().toISOString(),
            note: 'Debit Cleared',
            categoryId: settlementCategory?.id,
            categoryName: settlementCategory?.name || 'Settlement',
            categoryIcon: settlementCategory?.icon || 'ShieldCheck',
            categoryColor: settlementCategory?.color || '#3b82f6',
        };
        commitIdCounter();
        return newCreditTransaction;
    }, [employees, creditCategories, generateUniqueId, commitIdCounter]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]): Transaction[] => {
        const employeesToClear = employees.filter(e => 
            employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked
        );
        if (employeesToClear.length === 0) return [];
        
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransactions = employeesToClear.map((employee) => ({
            id: generateUniqueId('t'),
            employeeId: employee.id,
            type: 'Credit' as 'Credit' | 'Debit',
            amount: Math.abs(employee.balance),
            date: new Date().toISOString(),
            note: 'Debit Cleared',
            categoryId: settlementCategory?.id,
            categoryName: settlementCategory?.name || 'Settlement',
            categoryIcon: settlementCategory?.icon || 'ShieldCheck',
            categoryColor: settlementCategory?.color || '#3b82f6',
        }));
        commitIdCounter();
        return newCreditTransactions;
    }, [employees, creditCategories, generateUniqueId, commitIdCounter]);


    const contextValue: EmployeeContextType = {
        employees, 
        addEmployee, 
        updateEmployee, 
        deleteEmployee, 
        toggleIgnoreEmployee, 
        toggleMultipleEmployeeDebitLock,
        clearEmployeeDebit,
        clearMultipleEmployeeDebits,
    };

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
