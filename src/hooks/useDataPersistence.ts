
"use client";

import { useState, useEffect, useCallback } from 'react';

// A utility function to safely parse JSON from a string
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
  const [data, setData] = useState<T>(initialValue);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // This effect runs only on the client, after the initial render.
    try {
      const storedItem = localStorage.getItem(key);
      setData(safelyParseJSON<T>(storedItem, initialValue));
    } catch (error) {
      console.error(`Error reading localStorage key “${key}”:`, error);
      // data is already set to initialValue, so no need to setData here
    } finally {
      setIsLoading(false);
    }
  }, [key, initialValue]);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    // Don't save during the initial loading phase
    if (isLoading) {
      return;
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
