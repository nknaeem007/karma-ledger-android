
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

function ThemeController({ children }: { children: React.ReactNode }) {
  const { appTheme, neonEffectEnabled } = useSettingsContext();
  const { setTheme, theme } = useTheme();

  useEffect(() => {
    // If the user's saved setting is 'default', next-themes controls light/dark/system
    // If it's a specific theme, we command next-themes to use that class.
    if (appTheme && appTheme !== 'default' && theme !== appTheme) {
        setTheme(appTheme);
    } else if (!appTheme || appTheme === 'default') {
        // If the setting is default, let next-themes do its thing,
        // but if the current theme is a custom one, switch it back to system/light/dark
        const isCustomTheme = !['light', 'dark', 'system'].includes(theme || '');
        if (isCustomTheme) {
            setTheme('system'); // or whatever default you prefer
        }
    }
  }, [appTheme, setTheme, theme]);
  
  useEffect(() => {
    document.body.classList.toggle('neon-enabled', neonEffectEnabled);
  }, [neonEffectEnabled]);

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
        <AppProvider>
          <SettingsProvider>
            <NextThemesProvider
              attribute="class"
              themes={['light', 'dark', 'system', 'ocean', 'forest', 'sunset', 'mint', 'desert', 'ruby', 'glass', 'theme-3d', 'transparent']}
            >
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
            </NextThemesProvider>
          </SettingsProvider>
        </AppProvider>
        <Toaster />
      </body>
    </html>
  );
}

    
