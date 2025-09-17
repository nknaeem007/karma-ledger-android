
"use client";

import { useState, useEffect } from 'react';

function safelyParseJSON<T>(jsonString: string | null, fallback: T): T {
    if (jsonString === null) {
        return fallback;
    }
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.warn('Failed to parse JSON from localStorage, using fallback.', e);
        return fallback;
    }
}

export function useDataPersistence<T>(key: string, initialValue: T) {
    const [data, setData] = useState<T>(() => {
        // This function now only provides the initial value.
        // It does NOT access localStorage during the initial render.
        return initialValue;
    });

    useEffect(() => {
        // This effect runs only on the client, after the component has mounted.
        // This is the safe place to read from localStorage.
        try {
            const item = window.localStorage.getItem(key);
            if (item) {
                setData(safelyParseJSON(item, initialValue));
            }
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
        }
    }, [key, initialValue]);


    useEffect(() => {
        // This effect runs whenever the data changes, saving it back to localStorage.
        try {
            const serializedData = JSON.stringify(data);
            window.localStorage.setItem(key, serializedData);
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, data]);
    
    return { data, setData };
}
