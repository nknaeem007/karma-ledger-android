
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
    // This function runs only on the initial render.
    // We avoid accessing localStorage here directly on the client during SSR.
    // The actual data loading from localStorage will happen in useEffect.
    return initialValue;
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load from localStorage only on the client-side after mount
  useEffect(() => {
    try {
      const storedItem = localStorage.getItem(key);
      if (storedItem) {
        setData(safelyParseJSON<T>(storedItem, initialValue));
      }
    } catch (error) {
      console.error(`Error reading localStorage key “${key}”:`, error);
    } finally {
      setIsLoading(false);
    }
  }, [key, initialValue]);

  // Save to localStorage whenever data changes
  useEffect(() => {
    if (isLoading) {
      return; // Don't save during initial loading phase
    }
    try {
      const serializedData = JSON.stringify(data);
      localStorage.setItem(key, serializedData);
    } catch (error) {
      console.error(`Error setting localStorage key “${key}”:`, error);
    }
  }, [key, data, isLoading]);

  return { data, setData, isLoading };
}
