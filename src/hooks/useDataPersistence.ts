
"use client";

import { useState, useEffect, useCallback, Dispatch, SetStateAction } from 'react';
import { getFromDb, setToDb } from '@/lib/idb';

export function useDataPersistence<T>(key: string, initialValue: T): { data: T; setData: Dispatch<SetStateAction<T>>; isLoaded: boolean; } {
    const [data, setDataState] = useState<T>(initialValue);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const loadData = async () => {
            if (typeof window !== 'undefined') {
                try {
                    const savedValue = await getFromDb<T>(key);
                    if (isMounted) {
                        if (savedValue !== undefined) {
                            setDataState(savedValue);
                        }
                    }
                } catch (error) {
                    console.error(`Error reading IndexedDB key “${key}”:`, error);
                } finally {
                    if (isMounted) {
                        setIsLoaded(true); // This now only happens AFTER the async operation is complete.
                    }
                }
            } else {
                 if (isMounted) {
                    setIsLoaded(true);
                 }
            }
        };

        loadData();

        return () => {
            isMounted = false;
        };
    }, [key]);
    
    const setData: Dispatch<SetStateAction<T>> = useCallback((newValue) => {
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
