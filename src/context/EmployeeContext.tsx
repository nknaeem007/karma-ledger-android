
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef, useContext } from 'react';
import type { Employee, NewEmployeeData, Transaction, CreateTransactionPayload } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';
import { endOfDay } from 'date-fns';

interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    toggleMultipleEmployeeDebitLock: (employeeIds: string[]) => void;
    clearMultipleEmployeeDebits: (employeeIds: string[]) => Promise<number>;
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: [],
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    toggleMultipleEmployeeDebitLock: () => {},
    clearMultipleEmployeeDebits: async () => 0,
});

export const useEmployeeContext = () => useContext(EmployeeContext);

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { _rawEmployees, _setRawEmployees, _attachments, _setAttachments, generateUniqueId, _transactions, _setTransactions } = useAppComponent();
    const { creditCategories } = useSettingsContext();


    const employees = useMemo(() => {
        return (_rawEmployees || []).map(employee => {
            const employeeTransactions = (_transactions || []).filter(
                t => t.employeeId === employee.id && !t.isDiscarded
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
    }, [_rawEmployees, _setRawEmployees, _setAttachments, generateUniqueId]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        const { avatarFile, ...restData } = employeeData;
        
        if (avatarFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const avatarDataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: dataUrl}}));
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
    
    const clearMultipleEmployeeDebits = useCallback(async (employeeIds: string[]): Promise<number> => {
        const employeesToClear = employees.filter(e => 
            employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked
        );

        if (employeesToClear.length === 0) return 0;
        
        const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));

        const transactionsToCreate: CreateTransactionPayload[] = employeesToClear.map(employee => ({
            employeeIds: [employee.id],
            type: 'Credit',
            amount: Math.abs(employee.balance),
            date: new Date().toISOString(),
            note: 'Debit Cleared',
            categoryId: settlementCategory?.id,
        }));
        
        // Use a standard for...of loop with await to ensure sequential addition.
        // This is safer than Promise.all if the addTransaction function has side effects
        // that could interfere with each other (though in this case it might be fine, it's a good practice).
        for (const payload of transactionsToCreate) {
             const newTransaction = {
                id: generateUniqueId('t'),
                ...payload
            };
            _setTransactions(prev => [...(prev || []), {
                id: newTransaction.id,
                employeeId: payload.employeeIds[0],
                type: payload.type,
                amount: payload.amount,
                date: payload.date,
                note: payload.note || '',
                categoryId: payload.categoryId,
            }]);
        }

        return employeesToClear.length;

    }, [employees, creditCategories, _setTransactions, generateUniqueId]);


    const contextValue: EmployeeContextType = {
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
