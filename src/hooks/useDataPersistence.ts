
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
        // Initialize with the fallback value to ensure server and initial client render match.
        return initialValue;
    });

    // This effect runs only on the client, after the initial render.
    // This is the safe place to access localStorage and set the state.
    useEffect(() => {
        try {
            const item = window.localStorage.getItem(key);
            // Only update state if there's something in localStorage.
            // Otherwise, we stick with the initialValue.
            if (item) {
                setData(safelyParseJSON(item, initialValue));
            }
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    // This effect runs whenever 'data' changes, safely persisting it to localStorage.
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
