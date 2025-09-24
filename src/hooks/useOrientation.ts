
"use client";

import { useState, useEffect } from 'react';

type Orientation = 'portrait' | 'landscape';

export function useOrientation(): Orientation {
  const [orientation, setOrientation] = useState<Orientation>('landscape');

  useEffect(() => {
    const getOrientation = () => {
        return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
    }

    const handleResize = () => {
        setOrientation(getOrientation());
    };

    // Set initial orientation
    if (typeof window !== 'undefined') {
        setOrientation(getOrientation());
    }
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return orientation;
}
