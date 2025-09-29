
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

// This component now correctly syncs the theme from settings with the next-themes provider.
const ThemeController = ({ children }: { children: React.ReactNode }) => {
  const { appTheme } = useSettingsContext();

  return (
    <NextThemesProvider
      attribute="class"
      theme={appTheme}
      enableSystem
      disableTransitionOnChange
      themes={['light', 'dark', 'default', 'ocean', 'forest', 'sunset', 'mint', 'desert', 'ruby', 'glass']}
    >
      {children}
    </NextThemesProvider>
  );
};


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
        <AppProvider>
          <SettingsProvider>
            <ThemeController>
              <TransactionProvider>
                <EmployeeProvider>
                    <ReminderProvider>
                      <PaymentSlipProvider>
                        <AppLayout>
                          {children}
                        </AppLayout>
                      </PaymentSlipProvider>
                    </ReminderProvider>
                </EmployeeProvider>
              </TransactionProvider>
            </ThemeController>
          </SettingsProvider>
        </AppProvider>
        <Toaster />
      </body>
    </html>
  );
}
