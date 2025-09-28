

'use client'

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from 'next-themes';
import React, { useContext, useEffect } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { EmployeeProvider, EmployeeContext } from '@/context/EmployeeContext';

function ThemedBody({ children }: { children: React.ReactNode }) {
    const { appTheme } = useContext(EmployeeContext);
    
    useEffect(() => {
        document.body.classList.remove('theme-default', 'theme-ocean', 'theme-forest', 'theme-sunset', 'theme-mint', 'theme-desert', 'theme-ruby', 'theme-glass');
        document.body.classList.add(`theme-${appTheme}`);
    }, [appTheme]);

    return <>{children}</>;
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Code+Pro&display=swap" rel="stylesheet" />
      </head>
      <body>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <EmployeeProvider>
                <AppLayout>
                  <ThemedBody>
                    {children}
                  </ThemedBody>
                </AppLayout>
            </EmployeeProvider>
          </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
