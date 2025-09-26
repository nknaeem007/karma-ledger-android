
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Define the google object structure on the window
declare global {
    interface Window {
        google: any;
    }
}

interface GoogleSignInButtonProps {
  onTokenChange: (token: string | null) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onTokenChange }) => {
  const [tokenClient, setTokenClient] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { toast } = useToast();

  const handleSignIn = useCallback(() => {
    if (tokenClient) {
      tokenClient.requestAccessToken();
    } else {
        toast({
            variant: 'destructive',
            title: 'Google Sign-In Error',
            description: 'Google Client ID is missing. Please configure it in your .env file.',
        });
    }
  }, [tokenClient, toast]);

  const handleSignOut = useCallback(() => {
    onTokenChange(null);
    setIsLoggedIn(false);
  }, [onTokenChange]);

  useEffect(() => {
    if (typeof window.google === 'undefined' || typeof window.google.accounts === 'undefined') {
        // Google script might not be loaded yet
        return;
    }

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.error("Google Client ID is not configured.");
      return;
    }

    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (tokenResponse: any) => {
        if (tokenResponse && tokenResponse.access_token) {
          onTokenChange(tokenResponse.access_token);
          setIsLoggedIn(true);
           toast({
            title: 'Signed In',
            description: 'Successfully connected to Google Drive.',
          });
        }
      },
      error_callback: (error: any) => {
        console.error('Google Sign-In Error:', error);
         toast({
          variant: 'destructive',
          title: 'Sign-In Failed',
          description: error?.details || 'Could not sign in to Google. Please try again.',
        });
        onTokenChange(null);
        setIsLoggedIn(false);
      }
    });
    setTokenClient(client);

  }, [onTokenChange, toast]);

  if (isLoggedIn) {
    return (
      <Button onClick={handleSignOut} variant="outline">
        <LogOut className="mr-2 h-4 w-4" />
        Sign Out from Google Drive
      </Button>
    );
  }

  return (
    <Button onClick={handleSignIn}>
      <LogIn className="mr-2 h-4 w-4" />
      Sign In with Google
    </Button>
  );
};
