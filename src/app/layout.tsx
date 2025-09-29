
'use client'

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from 'next-themes';
import React, { useContext } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { EmployeeProvider } from '@/context/EmployeeContext';
import { TransactionProvider } from '@/context/TransactionContext';
import { ReminderProvider } from '@/context/ReminderContext';
import { PaymentSlipProvider } from '@/context/PaymentSlipContext';
import { SettingsProvider, useSettingsContext, SettingsContext } from '@/context/SettingsContext';
import { AppProvider } from '@/context/AppContext';

const ThemedLayout = ({ children }: { children: React.ReactNode }) => {
  const settingsContext = useContext(SettingsContext);
  
  // Directly use the themes from next-themes, and add our custom themes.
  const themes = ['light', 'dark', 'system', 'ocean', 'forest', 'sunset', 'mint', 'desert', 'ruby', 'glass'];

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      themes={themes}
      value={settingsContext?.appTheme}
    >
      <AppLayout>
        {children}
      </AppLayout>
    </ThemeProvider>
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
            <TransactionProvider>
              <EmployeeProvider>
                  <ReminderProvider>
                    <PaymentSlipProvider>
                      <ThemedLayout>
                        {children}
                      </ThemedLayout>
                    </PaymentSlipProvider>
                  </ReminderProvider>
              </EmployeeProvider>
            </TransactionProvider>
          </SettingsProvider>
        </AppProvider>
        <Toaster />
      </body>
    </html>
  );
}
