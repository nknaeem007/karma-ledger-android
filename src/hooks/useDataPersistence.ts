
"use client";

import { useState, useEffect } from 'react';

function safelyParseJSON<T>(jsonString: string | null, fallback: T): T {
    if (!jsonString) {
        return fallback;
    }
    try {
        const parsed = JSON.parse(jsonString);
        return parsed !== null ? parsed : fallback;
    } catch (e) {
        console.warn('Failed to parse JSON from localStorage, using fallback.', e);
        return fallback;
    }
}

export function useDataPersistence<T>(key: string, initialValue: T) {
    const [data, setData] = useState<T>(() => {
        if (typeof window === 'undefined') {
            return initialValue;
        }
        try {
            const storedItem = localStorage.getItem(key);
            return storedItem ? safelyParseJSON<T>(storedItem, initialValue) : initialValue;
        } catch (error) {
            console.error(`Error reading localStorage key “${key}”:`, error);
            return initialValue;
        }
    });

    useEffect(() => {
        try {
            const serializedData = JSON.stringify(data);
            localStorage.setItem(key, serializedData);
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, data]);

    return { data, setData };
}

    