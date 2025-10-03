
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Reminder, NewReminderData, UpdateReminderData } from '@/lib/types';
import { useAppComponent } from './AppContext';

interface ReminderContextType {
    reminders: Reminder[];
    addReminder: (reminderData: NewReminderData) => Promise<void>;
    updateReminder: (reminderData: UpdateReminderData) => Promise<void>;
    deleteReminder: (reminderId: string) => void;
    toggleReminderCompletion: (reminderId: string) => void;
}

export const ReminderContext = createContext<ReminderContextType>({
    reminders: [],
    addReminder: async () => {},
    updateReminder: async () => {},
    deleteReminder: () => {},
    toggleReminderCompletion: () => {},
});

export const useReminderContext = () => useContext(ReminderContext);

export const ReminderProvider = ({ children }: { children: ReactNode }) => {
    const { isLoaded, _reminders, _setReminders, _attachments, _setAttachments, generateUniqueId } = useAppComponent();

    const addReminder = useCallback(async (reminderData: NewReminderData) => {
        if (!isLoaded) return;
        const { attachmentFile, ...rest } = reminderData;
        const reminderId = generateUniqueId('r');

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`attachment_${reminderId}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        const newReminder: Reminder = { ...rest, id: reminderId, isCompleted: false, attachmentName: attachmentFile?.name };
        _setReminders(prev => ([...(prev || []), newReminder]));
    }, [isLoaded, _setReminders, _setAttachments, generateUniqueId]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData) => {
        if (!isLoaded) return;
        const { attachmentFile, ...rest } = reminderData;
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                _setAttachments(prev => ({...prev, [`attachment_${rest.id}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }
        _setReminders(prev => (prev || []).map(r => r.id === rest.id ? {...r, ...rest, attachmentName: attachmentFile?.name ?? r.attachmentName} : r));
    }, [isLoaded, _setReminders, _setAttachments]);

    const deleteReminder = useCallback((reminderId: string) => {
        if (!isLoaded) return;
        _setReminders(prev => (prev || []).filter(r => r.id !== reminderId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${reminderId}`];
            return newAttachments;
        });
    }, [isLoaded, _setReminders, _setAttachments]);

    const toggleReminderCompletion = useCallback((reminderId: string) => {
        if (!isLoaded) return;
        _setReminders(prev => (prev || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    }, [isLoaded, _setReminders]);

    const remindersWithDetails = useMemo(() => {
        if (!isLoaded) return [];
        return (_reminders || []).map(r => ({
            ...r,
            attachmentDataUrl: _attachments?.[`attachment_${r.id}`]?.dataUrl
        }));
    }, [isLoaded, _reminders, _attachments]);

    const contextValue: ReminderContextType = {
        reminders: remindersWithDetails,
        addReminder, 
        updateReminder, 
        deleteReminder, 
        toggleReminderCompletion,
    };

    return (
        <ReminderContext.Provider value={contextValue}>
            {children}
        </ReminderContext.Provider>
    );
};
