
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
    const [data, setData] = useState<T>(initialValue);

    // Load from localStorage only on the client side, after the initial render.
    useEffect(() => {
        try {
            const item = window.localStorage.getItem(key);
            if (item) {
                setData(safelyParseJSON(item, initialValue));
            }
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
        }
    }, [key, initialValue]);

    // Save to localStorage whenever data changes.
    useEffect(() => {
        try {
            const serializedData = JSON.stringify(data);
            window.localStorage.setItem(key, serializedData);
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, data]);
    
    return { data, setData };
}
