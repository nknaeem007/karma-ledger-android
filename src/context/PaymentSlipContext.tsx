
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useContext } from 'react';
import type { StoredSlip } from '@/lib/types';
import { useAppComponent } from './AppContext';
import { useSettingsContext } from './SettingsContext';

interface PaymentSlipContextType {
    paymentSlips: StoredSlip[];
    saveSlip: (slip: StoredSlip, overwriteId?: string) => void;
    updateSlips: (slips: StoredSlip[]) => void;
    paymentSlipTemplate: string;
}

export const PaymentSlipContext = createContext<PaymentSlipContextType>({
    paymentSlips: [],
    saveSlip: () => {},
    updateSlips: () => {},
    paymentSlipTemplate: 'template1',
});

export const usePaymentSlipContext = () => useContext(PaymentSlipContext);

export const PaymentSlipProvider = ({ children }: { children: ReactNode }) => {
    const { _paymentSlips, _setPaymentSlips, generateUniqueId, commitIdCounter } = useAppComponent();
    const { paymentSlipTemplate } = useSettingsContext();

    const saveSlip = useCallback((slip: StoredSlip, overwriteId?: string) => {
        const newSlipId = overwriteId || generateUniqueId('slip');
        const newSlip = { ...slip, id: newSlipId };
        
        _setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                return prevSlips.map(s => s.id === overwriteId ? newSlip : s);
            }
            return [...prevSlips, newSlip];
        });
        
        if (!overwriteId) {
            commitIdCounter();
        }
    }, [_setPaymentSlips, generateUniqueId, commitIdCounter]);

    const updateSlips = useCallback((slips: StoredSlip[]) => _setPaymentSlips(slips), [_setPaymentSlips]);

    const contextValue: PaymentSlipContextType = {
        paymentSlips: _paymentSlips,
        saveSlip,
        updateSlips,
        paymentSlipTemplate,
    };

    return (
        <PaymentSlipContext.Provider value={contextValue}>
            {children}
        </PaymentSlipContext.Provider>
    );
};
