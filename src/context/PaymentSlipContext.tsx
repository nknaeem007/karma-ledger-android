
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useContext } from 'react';
import type { StoredSlip, SpecialDeduction } from '@/lib/types';
import { useAppComponent } from './AppContext';

interface PaymentSlipContextType {
    paymentSlips: StoredSlip[];
    specialDeductions: SpecialDeduction[];
    isSlipsLoaded: boolean;
    saveSlip: (slip: Omit<StoredSlip, 'id'>, overwriteId?: string) => void;
    addSpecialDeduction: (deductionData: Omit<SpecialDeduction, 'id'>) => void;
    updateSlips: (slips: StoredSlip[]) => void;
}

export const PaymentSlipContext = createContext<PaymentSlipContextType>({
    paymentSlips: [],
    specialDeductions: [],
    isSlipsLoaded: false,
    saveSlip: () => {},
    addSpecialDeduction: () => {},
    updateSlips: () => {},
});

export const usePaymentSlipContext = () => useContext(PaymentSlipContext);

export const PaymentSlipProvider = ({ children }: { children: ReactNode }) => {
    const { _paymentSlips, _setPaymentSlips, _isSlipsLoaded, generateUniqueId, _specialDeductions, _setSpecialDeductions } = useAppComponent();

    const saveSlip = useCallback((slip: Omit<StoredSlip, 'id'>, overwriteId?: string) => {
        if (!_isSlipsLoaded) return;
        const newSlipId = overwriteId || generateUniqueId('slip');
        const newSlip = { ...slip, id: newSlipId };
        
        _setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                return prevSlips.map(s => s.id === overwriteId ? newSlip : s);
            }
            return [...prevSlips, newSlip];
        });
        
    }, [_isSlipsLoaded, _setPaymentSlips, generateUniqueId]);
    
    const addSpecialDeduction = useCallback((deductionData: Omit<SpecialDeduction, 'id'>) => {
        if (!_isSlipsLoaded) return;
        const newDeduction: SpecialDeduction = { ...deductionData, id: generateUniqueId('sd') };
        _setSpecialDeductions(prev => [...(prev || []), newDeduction]);
    }, [_isSlipsLoaded, _setSpecialDeductions, generateUniqueId]);

    const updateSlips = useCallback((slips: StoredSlip[]) => {
        if (!_isSlipsLoaded) return;
        _setPaymentSlips(slips)
    }, [_isSlipsLoaded, _setPaymentSlips]);

    const contextValue: PaymentSlipContextType = useMemo(() => ({
        paymentSlips: _paymentSlips || [],
        specialDeductions: _specialDeductions || [],
        isSlipsLoaded: _isSlipsLoaded,
        saveSlip,
        addSpecialDeduction,
        updateSlips,
    }), [_paymentSlips, _specialDeductions, _isSlipsLoaded, saveSlip, addSpecialDeduction, updateSlips]);

    return (
        <PaymentSlipContext.Provider value={contextValue}>
            {children}
        </PaymentSlipContext.Provider>
    );
};
