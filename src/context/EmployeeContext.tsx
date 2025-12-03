
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef, useContext } from 'react';
import type { Employee, NewEmployeeData, Transaction, CreateTransactionPayload } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';
import { endOfDay } from 'date-fns';

interface EmployeeContextType {
    employees: Employee[];
    isEmployeesLoaded: boolean;
    addEmployee: (employeeData: NewEmployeeData) => Promise<void>;
    updateEmployee: (employeeId: string, employeeData: NewEmployeeData) => Promise<void>;
    deleteEmployee: (employeeId: string) => void;
    toggleIgnoreEmployee: (employeeId: string) => void;
    toggleMultipleEmployeeDebitLock: (employeeIds: string[]) => void;
    clearMultipleEmployeeDebits: (employeeIds: string[], addTransaction: (payload: CreateTransactionPayload) => Promise<void>) => Promise<number>;
    resetEmployeeCounters: (employeeIds: string[]) => void;
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: [],
    isEmployeesLoaded: false,
    addEmployee: async () => {},
    updateEmployee: async () => {},
    deleteEmployee: () => {},
    toggleIgnoreEmployee: () => {},
    toggleMultipleEmployeeDebitLock: () => {},
    clearMultipleEmployeeDebits: async () => 0,
    resetEmployeeCounters: () => {},
});

export const useEmployeeContext = () => useContext(EmployeeContext);

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const { 
        _rawEmployees, _setRawEmployees, _isEmployeesLoaded,
        _attachments, _setAttachments,
        _transactions, _setTransactions,
        generateUniqueId 
    } = useAppComponent();
    
    const isEmployeesLoaded = _isEmployeesLoaded;

    const employees = useMemo(() => {
        if (!isEmployeesLoaded) return [];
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
                initials: employee.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
                avatarDataUrl: _attachments?.[`avatar_${employee.id}`]?.dataUrl,
                aadharDataUrl: _attachments?.[`aadhar_${employee.id}`]?.dataUrl,
            };
        });
    }, [isEmployeesLoaded, _rawEmployees, _transactions, _attachments]);

    const addEmployee = useCallback(async (newEmployeeData: NewEmployeeData) => {
        if (!isEmployeesLoaded) return;
        const { avatarFile, aadharFile, ...restData } = newEmployeeData;
        const employeeId = generateUniqueId('e');
        
        const newEmployee: Omit<Employee, 'balance' | 'initials' | 'avatarDataUrl' | 'aadharDataUrl'> = {
            ...restData,
            id: employeeId,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/seed/${(_rawEmployees || []).length + 1}/100/100`,
            isIgnored: false,
        };

        const fileToDataURL = (file: File): Promise<string> => 
            new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => resolve(e.target?.result as string);
                reader.onerror = e => reject(e);
                reader.readAsDataURL(file);
            });

        if (avatarFile) {
            const avatarDataUrl = await fileToDataURL(avatarFile);
            _setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
        }
        if (aadharFile) {
            const aadharDataUrl = await fileToDataURL(aadharFile);
            _setAttachments(prev => ({...prev, [`aadhar_${employeeId}`]: {name: aadharFile.name, dataUrl: aadharDataUrl}}));
        }

        _setRawEmployees(prev => ([...(prev || []), newEmployee]));
    }, [isEmployeesLoaded, _rawEmployees, _setRawEmployees, _setAttachments, generateUniqueId]);

    const updateEmployee = useCallback(async (employeeId: string, employeeData: NewEmployeeData) => {
        if (!isEmployeesLoaded) return;
        const { avatarFile, aadharFile, ...restData } = employeeData;

        const fileToDataURL = (file: File): Promise<string> => 
            new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => resolve(e.target?.result as string);
                reader.onerror = e => reject(e);
                reader.readAsDataURL(file);
            });
        
        if (avatarFile) {
            const avatarDataUrl = await fileToDataURL(avatarFile);
            _setAttachments(prev => ({...prev, [`avatar_${employeeId}`]: {name: avatarFile.name, dataUrl: avatarDataUrl}}));
        }

        if (aadharFile) {
            const aadharDataUrl = await fileToDataURL(aadharFile);
            _setAttachments(prev => ({...prev, [`aadhar_${employeeId}`]: {name: aadharFile.name, dataUrl: aadharDataUrl}}));
        }
        
        _setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, ...restData } : e));
    }, [isEmployeesLoaded, _setRawEmployees, _setAttachments]);

    const deleteEmployee = useCallback((employeeId: string) => {
        if (!isEmployeesLoaded) return;
        _setRawEmployees(prev => (prev || []).filter(e => e.id !== employeeId));
        _setTransactions(prev => (prev || []).filter(t => t.employeeId !== employeeId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`avatar_${employeeId}`];
            delete newAttachments[`aadhar_${employeeId}`];
            (_transactions || []).forEach(t => {
                if (t.employeeId === employeeId) {
                    delete newAttachments[`attachment_${t.id}`];
                }
            })
            return newAttachments;
        });
    }, [isEmployeesLoaded, _transactions, _rawEmployees, _setRawEmployees, _setTransactions, _setAttachments]);

    const toggleIgnoreEmployee = useCallback((employeeId: string) => {
        if (!isEmployeesLoaded) return;
        _setRawEmployees(prev => (prev || []).map(e => e.id === employeeId ? { ...e, isIgnored: !e.isIgnored } : e));
    }, [isEmployeesLoaded, _setRawEmployees]);
    
    const toggleMultipleEmployeeDebitLock = useCallback((employeeIds: string[]) => {
        if (!isEmployeesLoaded) return;
        _setRawEmployees(prevRaw => {
            if (!prevRaw) return [];
            const isAnySelectedLocked = prevRaw.some(e => employeeIds.includes(e.id) && e.isDebitLocked);
            const newLockState = !isAnySelectedLocked;
            return prevRaw.map(e => employeeIds.includes(e.id) ? { ...e, isDebitLocked: newLockState } : e);
        });
    }, [isEmployeesLoaded, _setRawEmployees]);
    
    const clearMultipleEmployeeDebits = useCallback(async (employeeIds: string[], addTransaction: (payload: CreateTransactionPayload) => Promise<void>) => {
        if (!isEmployeesLoaded) return 0;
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

    }, [isEmployeesLoaded, employees]);

    const resetEmployeeCounters = useCallback((employeeIds: string[]) => {
        // This function would need access to addTransaction from TransactionContext
        // It's defined here to be passed in the context, but the implementation
        // that calls addTransaction should be in the component.
    }, []);

    const contextValue: EmployeeContextType = useMemo(() => ({
        employees, 
        isEmployeesLoaded,
        addEmployee, 
        updateEmployee, 
        deleteEmployee, 
        toggleIgnoreEmployee, 
        toggleMultipleEmployeeDebitLock,
        clearMultipleEmployeeDebits,
        resetEmployeeCounters,
    }), [employees, isEmployeesLoaded, addEmployee, updateEmployee, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock, clearMultipleEmployeeDebits, resetEmployeeCounters]);

    return (
        <EmployeeContext.Provider value={contextValue}>
            {children}
        </EmployeeContext.Provider>
    );
};
