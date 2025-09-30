
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { TransactionCategory, NewCategoryData, AutoBackupSettings, PasswordSettings, CompanyDetails } from '@/lib/types';
import { useAppComponent, defaultPasswordSettings, defaultCompanyDetails, defaultAutoBackupSettings, Settings } from './AppContext';
import { initialCategories } from '@/lib/initial-data';

interface SettingsContextType {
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
    appIcon: string | null;
    setAppIcon: (icon: string | null) => void;
    neonEffectEnabled: boolean;
    setNeonEffectEnabled: (enabled: boolean) => void;
}


export const SettingsContext = createContext<SettingsContextType>({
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
    appIcon: null,
    setAppIcon: () => {},
    neonEffectEnabled: false,
    setNeonEffectEnabled: () => {},
});

export const useSettingsContext = () => useContext(SettingsContext);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const { _allSettings, _setAllSettings, _appIcon, _setAppIcon, generateUniqueId, commitIdCounter } = useAppComponent();

    const { categories, adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings, neonEffectEnabled } = _allSettings;
    const { credit, debit } = categories || {credit: [], debit: []};

    const setAdminPassword = useCallback((pw: string | null) => {
        _setAllSettings(prev => ({...prev, adminPassword: pw}));
    }, [_setAllSettings]);

    const setPasswordSettings = useCallback((ps: PasswordSettings) => {
        _setAllSettings(prev => ({...prev, passwordSettings: ps}));
    }, [_setAllSettings]);

    const setAppTheme = useCallback((theme: string) => {
        _setAllSettings(prev => ({...prev, appTheme: theme}));
    }, [_setAllSettings]);

    const setPaymentSlipTemplate = useCallback((tmpl: string) => {
        _setAllSettings(prev => ({...prev, paymentSlipTemplate: tmpl}));
    }, [_setAllSettings]);

    const setCompanyDetails = useCallback((cd: CompanyDetails) => {
        _setAllSettings(prev => ({...prev, companyDetails: cd}));
    }, [_setAllSettings]);

    const setAutoBackupSettings = useCallback((as: AutoBackupSettings) => {
        _setAllSettings(prev => ({...prev, autoBackupSettings: as}));
    }, [_setAllSettings]);

    const setNeonEffectEnabled = useCallback((enabled: boolean) => {
        _setAllSettings(prev => ({...prev, neonEffectEnabled: enabled }));
    }, [_setAllSettings]);


    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        const newCategory: TransactionCategory = { ...category, id: generateUniqueId('c') };
        commitIdCounter();
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: [...(prev.categories?.[type] || []), newCategory]
            }
        }));
    }, [_setAllSettings, generateUniqueId, commitIdCounter]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).map(c => c.id === category.id ? category : c)
            }
        }));
    }, [_setAllSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).filter(c => c.id !== categoryId)
            }
        }));
    }, [_setAllSettings]);

    const contextValue: SettingsContextType = {
        creditCategories: credit || [], 
        debitCategories: debit || [],
        addCategory, updateCategory, deleteCategory,
        adminPassword: adminPassword || null, setAdminPassword,
        passwordSettings: passwordSettings || defaultPasswordSettings, setPasswordSettings,
        appTheme: appTheme || 'default', setAppTheme,
        paymentSlipTemplate: paymentSlipTemplate || 'template1', setPaymentSlipTemplate,
        companyDetails: companyDetails || defaultCompanyDetails, setCompanyDetails,
        autoBackupSettings: autoBackupSettings || defaultAutoBackupSettings, setAutoBackupSettings,
        appIcon: _appIcon,
        setAppIcon: _setAppIcon,
        neonEffectEnabled: neonEffectEnabled || false,
        setNeonEffectEnabled
    };

    return (
        <SettingsContext.Provider value={contextValue}>
            {children}
        </SettingsContext.Provider>
    );
};
