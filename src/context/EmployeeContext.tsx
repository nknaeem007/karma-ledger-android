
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
    clearMultipleEmployeeDebits: (employeeIds: string[], addTransaction: (payload: CreateTransactionPayload) => Promise<void>) => Promise<number>;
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
    const { isLoaded, _rawEmployees, _setRawEmployees, _attachments, _setAttachments, generateUniqueId, _transactions, _setTransactions } = useAppComponent();
    
    const employees = useMemo(() => {
        if (!isLoaded) return [];
        return (_rawEmployees || []).map(employee => {
            const employeeTransactions = (_transactions || []).filter(
                t => t && t.id && t.employeeId === employee.id && !t.isDiscarded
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
    }, [isLoaded, _rawEmployees, _transactions, _attachments]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        if (!isLoaded) return;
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
    }, [isLoaded, _rawEmployees, _setRawEmployees, _setAttachments, generateUniqueId]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        if (!isLoaded) return;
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
    }, [isLoaded, _setRawEmployees, _setAttachments]);

    const deleteEmployee = useCallback((employeeId: string) => {
        if (!isLoaded) return;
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
    }, [isLoaded, _transactions, _rawEmployees, _setRawEmployees, _setTransactions, _setAttachments]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        if (!isLoaded) return;
        _setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    }, [isLoaded, _setRawEmployees]);
    
    const toggleMultipleEmployeeDebitLock = useCallback((employeeIds: string[]) => {
        if (!isLoaded) return;
        _setRawEmployees(prevRaw => {
            if (!prevRaw) return [];
            const isAnySelectedLocked = prevRaw.some(e => employeeIds.includes(e.id) && e.isDebitLocked);
            const newLockState = !isAnySelectedLocked;
            return prevRaw.map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: newLockState } : e);
        });
    }, [isLoaded, _setRawEmployees]);
    
    const clearMultipleEmployeeDebits = useCallback(async (employeeIds: string[], addTransaction: (payload: CreateTransactionPayload) => Promise<void>) => {
        if (!isLoaded) return 0;
        const employeesToClear = employees.filter(e => 
            employeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked
        );

        if (employeesToClear.length === 0) return 0;
        
        for (const employee of employeesToClear) {
            const payload: CreateTransactionPayload = {
                employeeIds: [employee.id],
                type: 'Credit',
                amount: Math.abs(employee.balance),
                date: new Date().toISOString(),
                note: 'Debit Cleared',
            };
            await addTransaction(payload);
        }

        return employeesToClear.length;

    }, [isLoaded, employees]);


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
