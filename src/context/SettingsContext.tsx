
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import type { TransactionCategory, NewCategoryData, AutoBackupSettings, PasswordSettings, CompanyDetails } from '@/lib/types';
import { initialCategories } from '@/lib/initial-data';
import { useAppComponent } from './AppContext';


const defaultPasswordSettings: PasswordSettings = {
    protectedActions: ['deleteEmployee', 'deleteTransaction', 'clearDebit', 'resetData', 'deleteSlip', 'changeSlipStatus'],
    securityQuestions: [{ question: '', answer: '' }],
};

const defaultCompanyDetails: CompanyDetails = { name: '', email: '', mobile1: '', mobile2: '', address: '', logo: '' };

const defaultAutoBackupSettings: AutoBackupSettings = { enabled: false, frequency: 'weekly', time: '09:00' };

interface SettingsContextType {
    isLoaded: boolean;
    creditCategories: TransactionCategory[];
    debitCategories: TransactionCategory[];
    addCategory: (type: 'credit' | 'debit', category: NewCategoryData) => void;
    updateCategory: (type: 'credit' | 'debit', category: TransactionCategory) => void;
    deleteCategory: (type: 'credit' | 'debit', categoryId: string) => void;
    adminPassword: string | null;
    setAdminPassword: (password: string | null) => void;
    passwordSettings: PasswordSettings;
    setPasswordSettings: (settings: PasswordSettings) => void;
    appTheme: string;
    setAppTheme: (theme: string) => void;
    paymentSlipTemplate: string;
    setPaymentSlipTemplate: (template: string) => void;
    companyDetails: CompanyDetails;
    setCompanyDetails: (details: CompanyDetails) => void;
    autoBackupSettings: AutoBackupSettings;
    setAutoBackupSettings: (settings: AutoBackupSettings) => void;
}

export const SettingsContext = createContext<SettingsContextType>({
    isLoaded: false,
    creditCategories: [],
    debitCategories: [],
    addCategory: () => {},
    updateCategory: () => {},
    deleteCategory: () => {},
    adminPassword: null,
    setAdminPassword: () => {},
    passwordSettings: defaultPasswordSettings,
    appTheme: 'default',
    setAppTheme: () => {},
    paymentSlipTemplate: 'template1',
    setPaymentSlipTemplate: () => {},
    companyDetails: defaultCompanyDetails,
    setCompanyDetails: () => {},
    autoBackupSettings: defaultAutoBackupSettings,
    setAutoBackupSettings: () => {},
    setPasswordSettings: () => {},
});

export const useSettingsContext = () => useContext(SettingsContext);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded: appIsLoaded, generateUniqueId, commitIdCounter } = useAppComponent();

    const { data: allSettings, setData: setAllSettings, isLoaded: settingsLoaded } = useDataPersistence('settings', {
        categories: initialCategories,
        adminPassword: null as string | null,
        passwordSettings: defaultPasswordSettings,
        appTheme: 'default',
        paymentSlipTemplate: 'template1',
        companyDetails: defaultCompanyDetails,
        autoBackupSettings: defaultAutoBackupSettings,
    });
    
    const isLoaded = appIsLoaded && settingsLoaded;

    const { categories, adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = allSettings || {};
    const { credit, debit } = categories || {};

    const setAdminPassword = useCallback((pw: string | null) => {
        setAllSettings(prev => ({...prev, adminPassword: pw}));
    }, [setAllSettings]);

    const setPasswordSettings = useCallback((ps: PasswordSettings) => {
        setAllSettings(prev => ({...prev, passwordSettings: ps}));
    }, [setAllSettings]);

    const setAppTheme = useCallback((theme: string) => {
        setAllSettings(prev => ({...prev, appTheme: theme}));
    }, [setAllSettings]);

    const setPaymentSlipTemplate = useCallback((tmpl: string) => {
        setAllSettings(prev => ({...prev, paymentSlipTemplate: tmpl}));
    }, [setAllSettings]);

    const setCompanyDetails = useCallback((cd: CompanyDetails) => {
        setAllSettings(prev => ({...prev, companyDetails: cd}));
    }, [setAllSettings]);

    const setAutoBackupSettings = useCallback((as: AutoBackupSettings) => {
        setAllSettings(prev => ({...prev, autoBackupSettings: as}));
    }, [setAllSettings]);


    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = { ...category, id: generateUniqueId('c') };
        commitIdCounter();
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: [...(prev.categories?.[type] || []), newCategory]
            }
        }));
    }, [setAllSettings, generateUniqueId, commitIdCounter]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).map(c => c.id === category.id ? category : c)
            }
        }));
    }, [setAllSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).filter(c => c.id !== categoryId)
            }
        }));
    }, [setAllSettings]);

    const contextValue: SettingsContextType = {
        isLoaded,
        creditCategories: credit || [], 
        debitCategories: debit || [],
        addCategory, updateCategory, deleteCategory,
        adminPassword: adminPassword || null, setAdminPassword,
        passwordSettings: passwordSettings || defaultPasswordSettings, setPasswordSettings,
        appTheme: appTheme || 'default', setAppTheme,
        paymentSlipTemplate: paymentSlipTemplate || 'template1', setPaymentSlipTemplate,
        companyDetails: companyDetails || defaultCompanyDetails, setCompanyDetails,
        autoBackupSettings: autoBackupSettings || defaultAutoBackupSettings, setAutoBackupSettings,
    };

    return (
        <SettingsContext.Provider value={contextValue}>
            {children}
        </SettingsContext.Provider>
    );
};
