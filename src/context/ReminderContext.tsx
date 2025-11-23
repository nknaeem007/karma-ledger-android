
"use client";

import React, { createContext, useState, ReactNode, useEffect, useCallback, useMemo, useContext } from 'react';
import type { Reminder, NewReminderData, UpdateReminderData } from '@/lib/types';
import { useAppComponent } from './AppContext';

interface ReminderContextType {
    reminders: Reminder[];
    isRemindersLoaded: boolean;
    addReminder: (reminderData: NewReminderData) => Promise<void>;
    updateReminder: (reminderData: UpdateReminderData) => Promise<void>;
    deleteReminder: (reminderId: string) => void;
    toggleReminderCompletion: (reminderId: string) => void;
}

export const ReminderContext = createContext<ReminderContextType>({
    reminders: [],
    isRemindersLoaded: false,
    addReminder: async () => {},
    updateReminder: async () => {},
    deleteReminder: () => {},
    toggleReminderCompletion: () => {},
});

export const useReminderContext = () => useContext(ReminderContext);

export const ReminderProvider = ({ children }: { children: ReactNode }) => {
    const { 
        _reminders, _setReminders, _isRemindersLoaded,
        _attachments, _setAttachments, _isAttachmentsLoaded,
        generateUniqueId 
    } = useAppComponent();

    const isRemindersLoaded = _isRemindersLoaded && _isAttachmentsLoaded;

    const addReminder = useCallback(async (reminderData: NewReminderData) => {
        if (!isRemindersLoaded) return;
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
    }, [isRemindersLoaded, _setReminders, _setAttachments, generateUniqueId]);

    const updateReminder = useCallback(async (reminderData: UpdateReminderData) => {
        if (!isRemindersLoaded) return;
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
    }, [isRemindersLoaded, _setReminders, _setAttachments]);

    const deleteReminder = useCallback((reminderId: string) => {
        if (!isRemindersLoaded) return;
        _setReminders(prev => (prev || []).filter(r => r.id !== reminderId));
        _setAttachments(prev => {
            const newAttachments = {...prev};
            delete newAttachments[`attachment_${reminderId}`];
            return newAttachments;
        });
    }, [isRemindersLoaded, _setReminders, _setAttachments]);

    const toggleReminderCompletion = useCallback((reminderId: string) => {
        if (!isRemindersLoaded) return;
        _setReminders(prev => (prev || []).map(r => r.id === reminderId ? {...r, isCompleted: !r.isCompleted} : r));
    }, [isRemindersLoaded, _setReminders]);

    const remindersWithDetails = useMemo(() => {
        if (!isRemindersLoaded) return [];
        return (_reminders || []).map(r => ({
            ...r,
            attachmentDataUrl: _attachments?.[`attachment_${r.id}`]?.dataUrl
        }));
    }, [isRemindersLoaded, _reminders, _attachments]);

    const contextValue: ReminderContextType = useMemo(() => ({
        reminders: remindersWithDetails,
        isRemindersLoaded,
        addReminder, 
        updateReminder, 
        deleteReminder, 
        toggleReminderCompletion,
    }), [remindersWithDetails, isRemindersLoaded, addReminder, updateReminder, deleteReminder, toggleReminderCompletion]);

    return (
        <ReminderContext.Provider value={contextValue}>
            {children}
        </ReminderContext.Provider>
    );
};
