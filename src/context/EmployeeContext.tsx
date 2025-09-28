
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef, useContext } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { Employee, NewEmployeeData } from '@/lib/types';
import { useTransactionContext } from './TransactionContext';
import { useAppComponent } from './AppContext';

interface EmployeeContextType {
    isLoaded: boolean;
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    toggleMultipleEmployeeDebitLock: (employeeIds: string[]) => void;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => any[];
}

export const EmployeeContext = createContext<EmployeeContextType>({
    isLoaded: false,
    employees: [],
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    toggleMultipleEmployeeDebitLock: () => {},
    clearMultipleEmployeeDebits: () => [],
});

export const useEmployeeContext = () => useContext(EmployeeContext);

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded: appIsLoaded, attachments, setAttachments, generateUniqueId, commitIdCounter } = useAppComponent();
    const { data: rawEmployees, setData: setRawEmployees, isLoaded: employeesLoaded } = useDataPersistence<Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'>[]>('employees', []);
    const { transactions, setTransactions, creditCategories } = useTransactionContext();
    const isLoaded = appIsLoaded && employeesLoaded;

    const employees = useMemo(() => {
        if (!isLoaded) return [];
        return (rawEmployees || []).map(employee => {
            const employeeTransactions = (transactions || []).filter(
                t => t.employeeId === employee.id && !t.isDiscarded && new Date(t.date) <= new Date()
            );
            const balance = employeeTransactions.reduce((acc, t) => {
                return acc + (t.type === 'Credit' ? t.amount : -t.amount);
            }, 0);
            return {
                ...employee,
                balance,
                avatarDataUrl: attachments?.[`avatar_${employee.id}`]?.dataUrl,
                initials: employee.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
            };
        });
    }, [rawEmployees, transactions, attachments, isLoaded]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = newEmployeeData;
        const employeeId = generateUniqueId('e');
        
        const newEmployee: Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${(rawEmployees || []).length + 1}/100/100`,
            isIgnored: false,
        };

        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        setRawEmployees(prev => ([...(prev || []), newEmployee]));
        commitIdCounter();
    }, [rawEmployees, setRawEmployees, setAttachments, generateUniqueId, commitIdCounter]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
            };
            reader.readAsDataURL(avatarFile);
        }
        
        setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, ...restData } : e));
    }, [setRawEmployees, setAttachments]);

    const deleteEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => (prev || []).filter(e => e.id !== employeeId));
        setTransactions(prev => (prev || []).filter(t => t.employeeId !== employeeId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`avatar_${employeeId}`];
            (transactions || []).forEach(t => {
                if (t.employeeId === employeeId) {
                    delete newAttachments[`attachment_${t.id}`];
                }
            })
            return newAttachments;
        });
    }, [transactions, setRawEmployees, setTransactions, setAttachments]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    }, [setRawEmployees]);
    
    const toggleMultipleEmployeeDebitLock = useCallback((employeeIds: string[]) => {
        setRawEmployees(prev => (prev || []).map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: !e.isDebitLocked } : e));
    }, [setRawEmployees]);
    
    const clearMultipleEmployeeDebits = useCallback((employeeIds: string[]) => {
        const employeesToClear = employees.filter(e => employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked);
        if (employeesToClear.length === 0) return [];
        
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
        const newCreditTransactions = employeesToClear.map((employee) => ({
            id: generateUniqueId('t'),
            employeeId: employee.id,
            type: 'Credit',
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
        isLoaded,
        employees, 
        addEmployee, 
        updateEmployee, 
        deleteEmployee, 
        toggleIgnoreEmployee, 
        toggleMultipleEmployeeDebitLock,
        clearMultipleEmployeeDebits,
    };

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
