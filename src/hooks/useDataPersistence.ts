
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
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let storedItem: string | null = null;
        try {
            storedItem = localStorage.getItem(key);
            if (storedItem !== null) {
                setData(safelyParseJSON(storedItem, initialValue));
            }
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
        }
        setIsLoading(false); // Signal that initial loading is complete
    }, [key, initialValue]);

    useEffect(() => {
        // This effect runs only after the initial loading is complete
        if (!isLoading) {
            try {
                const serializedData = JSON.stringify(data);
                localStorage.setItem(key, serializedData);
            } catch (error) {
                console.error(`Error setting localStorage key “${key}”:`, error);
            }
        }
    }, [key, data, isLoading]);
    
    return { data, setData, isLoading };
}
    
    