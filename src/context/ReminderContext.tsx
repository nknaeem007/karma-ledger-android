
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
    const { reminders, setReminders, attachments, setAttachments, generateUniqueId, commitIdCounter } = useAppComponent();

    const addReminder = useCallback(async (reminderData: NewReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        const reminderId = generateUniqueId('r');
        commitIdCounter();

        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${reminderId}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }

        const newReminder: Reminder = { ...rest, id: reminderId, isCompleted: false, attachmentName: attachmentFile?.name };
        setReminders(prev => ([...(prev || []), newReminder]));
    }, [setReminders, setAttachments, generateUniqueId, commitIdCounter]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData) => {
        const { attachmentFile, ...rest } = reminderData;
        if (attachmentFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setAttachments(prev => ({...prev, [`attachment_${rest.id}`]: {name: attachmentFile.name, dataUrl: dataUrl}}));
            };
            reader.readAsDataURL(attachmentFile);
        }
        setReminders(prev => (prev || []).map(r => r.id === rest.id ? {...r, ...rest, attachmentName: attachmentFile?.name ?? r.attachmentName} : r));
    }, [setReminders, setAttachments]);

    const deleteReminder = useCallback((reminderId: string) => {
        setReminders(prev => (prev || []).filter(r => r.id !== reminderId));
        setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${reminderId}`];
            return newAttachments;
        });
    }, [setReminders, setAttachments]);

    const toggleReminderCompletion = useCallback((reminderId: string) => {
        setReminders(prev => (prev || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    }, [setReminders]);

    const remindersWithDetails = useMemo(() => {
        return (reminders || []).map(r => ({
            ...r,
            attachmentDataUrl: attachments?.[`attachment_${r.id}`]?.dataUrl
        }));
    }, [reminders, attachments]);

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
