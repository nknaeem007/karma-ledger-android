

"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useContext } from 'react';
import type { StoredCompanyPayslip } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface CompanyPayslipContextType {
    companyPayslips: StoredCompanyPayslip[];
    isLoaded: boolean;
    getPayslip: (id: string) => StoredCompanyPayslip | undefined;
    savePayslip: (slipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'>, idToUpdate?: string) => StoredCompanyPayslip;
    deletePayslip: (id: string) => void;
}

export const CompanyPayslipContext = createContext<CompanyPayslipContextType>({
    companyPayslips: [],
    isLoaded: false,
    getPayslip: () => undefined,
    savePayslip: () => ({} as StoredCompanyPayslip),
    deletePayslip: () => {},
});

export const useCompanyPayslipContext = () => useContext(CompanyPayslipContext);

export const CompanyPayslipProvider = ({ children }: { children: ReactNode }) => {
    const { 
        _companyPayslips, 
        _setCompanyPayslips, 
        _isCompanyPayslipsLoaded, 
        generateUniqueId 
    } = useAppComponent();

    const getPayslip = useCallback((id: string) => {
        return (_companyPayslips || []).find(p => p.id === id);
    }, [_companyPayslips]);

    const savePayslip = useCallback((slipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt'>, idToUpdate?: string): StoredCompanyPayslip => {
        let savedSlip: StoredCompanyPayslip;

        _setCompanyPayslips(prev => {
            const prevSlips = prev || [];
            if (idToUpdate) {
                const existingSlip = prevSlips.find(s => s.id === idToUpdate);
                savedSlip = { ...existingSlip!, ...slipData, id: idToUpdate, createdAt: existingSlip?.createdAt || new Date().toISOString() };
                return prevSlips.map(s => s.id === idToUpdate ? savedSlip : s);
            } else {
                const newId = generateUniqueId('cp');
                savedSlip = { ...slipData, id: newId, createdAt: new Date().toISOString() };
                return [...prevSlips, savedSlip];
            }
        });
        
        // @ts-ignore
        return savedSlip;

    }, [_setCompanyPayslips, generateUniqueId]);

    const deletePayslip = useCallback((id: string) => {
        _setCompanyPayslips(prev => (prev || []).filter(p => p.id !== id));
    }, [_setCompanyPayslips]);


    const contextValue: CompanyPayslipContextType = useMemo(() => ({
        companyPayslips: _companyPayslips || [],
        isLoaded: _isCompanyPayslipsLoaded,
        getPayslip,
        savePayslip,
        deletePayslip
    }), [_companyPayslips, _isCompanyPayslipsLoaded, getPayslip, savePayslip, deletePayslip]);

    return (
        <CompanyPayslipContext.Provider value={contextValue}>
            {children}
        </CompanyPayslipContext.Provider>
    );
};
