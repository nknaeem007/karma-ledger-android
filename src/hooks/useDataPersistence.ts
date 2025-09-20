

"use client";

import { useState, useEffect } from 'react';
import { getFromDb, setToDb } from '@/lib/idb';

export function useDataPersistence<T>(key: string, initialValue: T) {
    const [data, setData] = useState<T>(initialValue);

    // Effect to load data from IndexedDB on startup
    useEffect(() => {
        if (typeof window !== 'undefined') {
            getFromDb<T>(key).then(savedValue => {
                if (savedValue !== undefined) {
                    setData(savedValue);
                } else {
                    // If nothing is in the DB, set the initial value
                    setData(initialValue);
                }
            }).catch(error => {
                console.error(`Error reading IndexedDB key “${key}”:`, error);
                setData(initialValue);
            });
        }
    }, [key]); // Only run this effect once when the key changes

    // Effect to save data to IndexedDB whenever it changes
    useEffect(() => {
        // We prevent saving the initial default value on first render
        // until it has been confirmed that nothing is in the DB.
        // The check against initialValue is a simple way to do this,
        // though it's not perfect if the data later becomes the initialValue again.
        if (data !== initialValue) {
            setToDb(key, data).catch(error => {
                console.error(`Error setting IndexedDB key “${key}”:`, error);
                if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)) {
                    alert('Could not save data: Storage quota exceeded. Please back up your data and clear some space.');
                }
            });
        }
    }, [key, data, initialValue]);
    
    return { data, setData };
}
