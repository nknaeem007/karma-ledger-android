
"use client";

import React, { createContext, useState, ReactNode, useCallback, useMemo, useContext } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { StoredSlip } from '@/lib/types';
import { useAppComponent } from './AppContext';

interface PaymentSlipContextType {
    isLoaded: boolean;
    paymentSlips: StoredSlip[];
    saveSlip: (slip: StoredSlip, overwriteId?: string) => void;
    updateSlips: (slips: StoredSlip[]) => void;
    paymentSlipTemplate: string;
}

export const PaymentSlipContext = createContext<PaymentSlipContextType>({
    isLoaded: false,
    paymentSlips: [],
    saveSlip: () => {},
    updateSlips: () => {},
    paymentSlipTemplate: 'template1',
});

export const usePaymentSlipContext = () => useContext(PaymentSlipContext);

export const PaymentSlipProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded: appIsLoaded, generateUniqueId, commitIdCounter } = useAppComponent();
    const { data: paymentSlips, setData: setPaymentSlips, isLoaded: slipsLoaded } = useDataPersistence<StoredSlip[]>('paymentSlips', []);
    const { data: paymentSlipTemplate, setData: setPaymentSlipTemplate, isLoaded: templateLoaded } = useDataPersistence<string>('paymentSlipTemplate', 'template1');

    const isLoaded = appIsLoaded && slipsLoaded && templateLoaded;

    const saveSlip = useCallback((slip: StoredSlip, overwriteId?: string) => {
        const newSlipId = overwriteId || generateUniqueId('slip');
        const newSlip = { ...slip, id: newSlipId };
        
        setPaymentSlips(prev => {
            const prevSlips = prev || [];
            if (overwriteId) {
                return prevSlips.map(s => s.id === overwriteId ? newSlip : s);
            }
            return [...prevSlips, newSlip];
        });
        
        if (!overwriteId) {
            commitIdCounter();
        }
    }, [setPaymentSlips, generateUniqueId, commitIdCounter]);

    const updateSlips = useCallback((slips: StoredSlip[]) => setPaymentSlips(slips), [setPaymentSlips]);

    const contextValue: PaymentSlipContextType = {
        isLoaded,
        paymentSlips,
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
