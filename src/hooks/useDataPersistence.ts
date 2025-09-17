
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
      // This function now runs only once on initial component mount on the client.
      // However, to be safe against hydration errors, we don't access localStorage here.
      return initialValue;
    });

    useEffect(() => {
        // This effect runs only on the client, after the initial render.
        // This is the safe place to access localStorage.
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
        // This effect runs whenever 'data' changes, safely persisting it.
        try {
            const serializedData = JSON.stringify(data);
            window.localStorage.setItem(key, serializedData);
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, data]);
    
    return { data, setData };
}
