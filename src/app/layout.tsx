
'use client'

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes';
import React, { useEffect } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { EmployeeProvider } from '@/context/EmployeeContext';
import { TransactionProvider } from '@/context/TransactionContext';
import { ReminderProvider } from '@/context/ReminderContext';
import { PaymentSlipProvider } from '@/context/PaymentSlipContext';
import { SettingsProvider, useSettingsContext } from '@/context/SettingsContext';
import { AppProvider } from '@/context/AppContext';
import { cn } from '@/lib/utils';
import { CompanyPayslipProvider } from '@/context/CompanyPayslipContext';

function ThemeController({ children }: { children: React.ReactNode }) {
  const { appTheme } = useSettingsContext();
  
  return <div className={cn(appTheme !== 'default' && `theme-${appTheme}`)}>{children}</div>;
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    const savedFontSize = localStorage.getItem('fontSize');
    if (savedFontSize) {
        document.documentElement.style.fontSize = `${savedFontSize}px`;
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => console.log('Service Worker registered with scope:', registration.scope))
        .catch((error) => console.log('Service Worker registration failed:', error));
    }
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
<<<<<<< HEAD
=======
        <meta name="theme-color" content="#000000" />
>>>>>>> bb455276e7676b60b6b946828b738852a6e39afd
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Code+Pro&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AppProvider>
          <SettingsProvider>
            <NextThemesProvider
              attribute="class"
              themes={['light', 'dark', 'system']}
              defaultTheme="system"
            >
              <ThemeController>
                <EmployeeProvider>
                  <TransactionProvider>
                    <CompanyPayslipProvider>
                      <ReminderProvider>
                        <PaymentSlipProvider>
                          <AppLayout>
                            {children}
                          </AppLayout>
                        </PaymentSlipProvider>
                      </ReminderProvider>
                    </CompanyPayslipProvider>
                  </TransactionProvider>
                </EmployeeProvider>
              </ThemeController>
            </NextThemesProvider>
          </SettingsProvider>
        </AppProvider>
        <Toaster />
      </body>
    </html>
  );
}
