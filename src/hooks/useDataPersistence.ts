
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
  const [data, setData] = useState<T>(() => {
    // This function runs only on the client, once.
    // It avoids running localStorage on the server.
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const storedItem = localStorage.getItem(key);
      return safelyParseJSON<T>(storedItem, initialValue);
    } catch (error) {
      console.error(`Error reading localStorage key “${key}”:`, error);
      return initialValue;
    }
  });

  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    try {
      const serializedData = JSON.stringify(data);
      localStorage.setItem(key, serializedData);
    } catch (error) {
      console.error(`Error setting localStorage key “${key}”:`, error);
    }
  }, [key, data, isLoaded]);

  const isLoading = !isLoaded;

  return { data, setData, isLoading };
}
