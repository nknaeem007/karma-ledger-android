
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AppLayout } from '@/components/AppLayout';
import { cn } from '@/lib/utils';
import { EmployeeProvider } from '@/context/EmployeeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from 'next-themes';
import React, { useState, useEffect } from 'react';
import { ClientOnly } from '@/components/ClientOnly';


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
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Code+Pro&display=swap" rel="stylesheet" />
      </head>
      <body className={cn("font-body antialiased")}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
            <ClientOnly>
              <AuthProvider>
                <EmployeeProvider>
                    <AppLayout>
                        {children}
                    </AppLayout>
                </EmployeeProvider>
              </AuthProvider>
            </ClientOnly>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
