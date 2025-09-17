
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

    // This effect runs only on the client, after the initial render.
    // This is the safe place to access localStorage and set the state.
    useEffect(() => {
        try {
            const item = window.localStorage.getItem(key);
            // If there's something in localStorage, update the state.
            // Otherwise, the state remains `initialValue`.
            if (item) {
                setData(safelyParseJSON(item, initialValue));
            }
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
        }
    // The empty dependency array ensures this effect runs only once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    // This effect runs whenever 'data' changes, safely persisting it to localStorage.
    useEffect(() => {
        try {
            // Do not save the initial value to local storage if nothing exists yet
            // This prevents writing the default data over existing user data on first load
            if (data === initialValue && !window.localStorage.getItem(key)) {
                return;
            }
            const serializedData = JSON.stringify(data);
            window.localStorage.setItem(key, serializedData);
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, data, initialValue]);
    
    return { data, setData };
}
