
"use client";

import { useState, useEffect, useCallback, Dispatch, SetStateAction } from 'react';
import { getFromDb, setToDb } from '@/lib/idb';

export function useDataPersistence<T>(key: string, initialValue: T): { data: T; setData: Dispatch<SetStateAction<T>>; isLoaded: boolean; } {
    const [data, setDataState] = useState<T>(initialValue);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        let isMounted = true;
        if (typeof window !== 'undefined') {
            getFromDb<T>(key).then(savedValue => {
                if (isMounted) {
                    if (savedValue !== undefined) {
                        setDataState(savedValue);
                    }
                    setIsLoaded(true);
                }
            }).catch(error => {
                console.error(`Error reading IndexedDB key “${key}”:`, error);
                 if (isMounted) {
                    setIsLoaded(true); // Still set to loaded on error to prevent app freeze
                }
            });
        }

        return () => {
            isMounted = false;
        };
    }, [key]);
    
    const setData: Dispatch<SetStateAction<T>> = useCallback((newValue) => {
        // We don't check isLoaded here, because we might need to set data even if initial load isn't finished.
        // The important part is that the component using this knows when it's safe to operate.
        setDataState(prevValue => {
            const resolvedValue = typeof newValue === 'function' 
                ? (newValue as (prevState: T) => T)(prevValue) 
                : newValue;
            
            if (typeof window !== 'undefined') {
                setToDb(key, resolvedValue).catch(error => {
                    console.error(`Error setting IndexedDB key “${key}”:`, error);
                    if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)) {
                        alert('Could not save data: Storage quota exceeded. Please back up your data and clear some space.');
                    }
                });
            }
            
            return resolvedValue;
        });
    }, [key]);

    return { data, setData, isLoaded };
}
