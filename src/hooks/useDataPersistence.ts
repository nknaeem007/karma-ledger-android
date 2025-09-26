

"use client";

import { useState, useEffect, useCallback } from 'react';
import { getFromDb, setToDb } from '@/lib/idb';

export function useDataPersistence<T>(key: string, initialValue: T) {
    const [data, setDataState] = useState<T>(initialValue);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getFromDb<T>(key).then(savedValue => {
                if (savedValue !== undefined) {
                    setDataState(savedValue);
                }
            }).catch(error => {
                console.error(`Error reading IndexedDB key “${key}”:`, error);
            }).finally(() => {
                setIsLoaded(true);
            });
        }
    }, [key]);
    
    const setData = useCallback((newValue: T) => {
        setDataState(newValue);
        if (isLoaded) {
            setToDb(key, newValue).catch(error => {
                console.error(`Error setting IndexedDB key “${key}”:`, error);
                if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)) {
                    alert('Could not save data: Storage quota exceeded. Please back up your data and clear some space.');
                }
            });
        }
    }, [key, isLoaded]);

    return { data, setData };
}
