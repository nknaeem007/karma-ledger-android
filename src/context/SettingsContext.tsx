
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { TransactionCategory, NewCategoryData, AutoBackupSettings, PasswordSettings, CompanyDetails, ClientCompany } from '@/lib/types';
import { useAppComponent, defaultPasswordSettings, defaultCompanyDetails, defaultAutoBackupSettings, Settings } from './AppContext';
import { initialCategories } from '@/lib/initial-data';
import { useTheme } from 'next-themes';

interface SettingsContextType {
    creditCategories: TransactionCategory[];
    debitCategories: TransactionCategory[];
    addCategory: (type: 'credit' | 'debit', category: NewCategoryData) => void;
    updateCategory: (type: 'credit' | 'debit', category: TransactionCategory) => void;
    deleteCategory: (type: 'credit' | 'debit', categoryId: string) => void;
    clientCompanies: ClientCompany[];
    addClientCompany: (name: string) => void;
    updateClientCompany: (id: string, name: string) => void;
    deleteClientCompany: (id: string) => void;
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
}


export const SettingsContext = createContext<SettingsContextType>({
    creditCategories: [],
    debitCategories: [],
    addCategory: () => {},
    updateCategory: () => {},
    deleteCategory: () => {},
    clientCompanies: [],
    addClientCompany: () => {},
    updateClientCompany: () => {},
    deleteClientCompany: () => {},
    adminPassword: null,
    setAdminPassword: () => {},
    passwordSettings: defaultPasswordSettings,
    appTheme: 'default',
    setAppTheme: () => {},
    paymentSlipTemplate: 'modern',
    setPaymentSlipTemplate: () => {},
    companyDetails: defaultCompanyDetails,
    setCompanyDetails: () => {},
    autoBackupSettings: defaultAutoBackupSettings,
    setAutoBackupSettings: () => {},
    setPasswordSettings: () => {},
    appIcon: null,
    setAppIcon: () => {},
});

export const useSettingsContext = () => useContext(SettingsContext);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded, _allSettings, _setAllSettings, _appIcon, _setAppIcon, generateUniqueId } = useAppComponent();
    const { setTheme } = useTheme();

    const { categories, clientCompanies, adminPassword, passwordSettings, appTheme, paymentSlipTemplate, companyDetails, autoBackupSettings } = _allSettings;
    const { credit, debit } = categories || {credit: [], debit: []};

    const setAdminPassword = useCallback((pw: string | null) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, adminPassword: pw}));
    }, [isLoaded, _setAllSettings]);

    const setPasswordSettings = useCallback((ps: PasswordSettings) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, passwordSettings: ps}));
    }, [isLoaded, _setAllSettings]);

    const setAppTheme = useCallback((theme: string) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, appTheme: theme}));
    }, [isLoaded, _setAllSettings]);

    const setPaymentSlipTemplate = useCallback((tmpl: string) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, paymentSlipTemplate: tmpl}));
    }, [isLoaded, _setAllSettings]);

    const setCompanyDetails = useCallback((cd: CompanyDetails) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, companyDetails: cd}));
    }, [isLoaded, _setAllSettings]);

    const setAutoBackupSettings = useCallback((as: AutoBackupSettings) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({...prev, autoBackupSettings: as}));
    }, [isLoaded, _setAllSettings]);


    const addCategory = useCallback((type: 'credit' | 'debit', category: NewCategoryData) => {
        if (!isLoaded) return;
        const newCategory: TransactionCategory = { ...category, id: generateUniqueId('c') };
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: [...(prev.categories?.[type] || []), newCategory]
            }
        }));
    }, [isLoaded, _setAllSettings, generateUniqueId]);

    const updateCategory = useCallback((type: 'credit' | 'debit', category: TransactionCategory) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).map(c => c.id === category.id ? category : c)
            }
        }));
    }, [isLoaded, _setAllSettings]);

    const deleteCategory = useCallback((type: 'credit' | 'debit', categoryId: string) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({
            ...prev,
            categories: {
                ...(prev.categories || initialCategories),
                [type]: (prev.categories?.[type] || []).filter(c => c.id !== categoryId)
            }
        }));
    }, [isLoaded, _setAllSettings]);

    const addClientCompany = useCallback((name: string) => {
        if (!isLoaded) return;
        const newCompany: ClientCompany = { name, id: generateUniqueId('cc') };
        _setAllSettings(prev => ({
            ...prev,
            clientCompanies: [...(prev.clientCompanies || []), newCompany]
        }));
    }, [isLoaded, _setAllSettings, generateUniqueId]);

    const updateClientCompany = useCallback((id: string, name: string) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({
            ...prev,
            clientCompanies: (prev.clientCompanies || []).map(c => c.id === id ? { ...c, name } : c)
        }));
    }, [isLoaded, _setAllSettings]);

    const deleteClientCompany = useCallback((id: string) => {
        if (!isLoaded) return;
        _setAllSettings(prev => ({
            ...prev,
            clientCompanies: (prev.clientCompanies || []).filter(c => c.id !== id)
        }));
    }, [isLoaded, _setAllSettings]);

    const contextValue: SettingsContextType = useMemo(() => ({
        creditCategories: credit || [], 
        debitCategories: debit || [],
        addCategory, updateCategory, deleteCategory,
        clientCompanies: clientCompanies || [],
        addClientCompany, updateClientCompany, deleteClientCompany,
        adminPassword: adminPassword || null, setAdminPassword,
        passwordSettings: passwordSettings || defaultPasswordSettings, setPasswordSettings,
        appTheme: appTheme || 'default', setAppTheme,
        paymentSlipTemplate: paymentSlipTemplate || 'modern', setPaymentSlipTemplate,
        companyDetails: companyDetails || defaultCompanyDetails, setCompanyDetails,
        autoBackupSettings: autoBackupSettings || defaultAutoBackupSettings, setAutoBackupSettings,
        appIcon: _appIcon,
        setAppIcon: _setAppIcon,
    }), [credit, debit, addCategory, updateCategory, deleteCategory, clientCompanies, addClientCompany, updateClientCompany, deleteClientCompany, adminPassword, setAdminPassword, passwordSettings, setPasswordSettings, appTheme, setAppTheme, paymentSlipTemplate, setPaymentSlipTemplate, companyDetails, setCompanyDetails, autoBackupSettings, setAutoBackupSettings, _appIcon, _setAppIcon]);

    return (
        <SettingsContext.Provider value={contextValue}>
            {children}
        </SettingsContext.Provider>
    );
};
