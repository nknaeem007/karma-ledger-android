
"use client";

import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AppLayout } from '@/components/AppLayout';
import { cn } from '@/lib/utils';
import { EmployeeProvider } from '@/context/EmployeeContext';
import { ThemeProvider } from 'next-themes';
import React from 'react';


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  React.useEffect(() => {
    const customIcon = localStorage.getItem('pwa-icon-192');
    if (customIcon) {
      const manifest = {
        "name": "Karma Ledger",
        "short_name": "Karma Ledger",
        "start_url": ".",
        "display": "standalone",
        "background_color": "#fff",
        "description": "Labour Expense Tracker",
        "icons": [{
          "src": customIcon,
          "sizes": "192x192",
          "type": "image/png"
        }, {
          "src": "icon-512x512.png",
          "sizes": "512x512",
          "type": "image/png"
        }]
      };
      const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
      const manifestURL = URL.createObjectURL(blob);
      
      const link = document.querySelector('[rel="manifest"]');
      if (link) {
        link.setAttribute('href', manifestURL);
      }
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
          <EmployeeProvider>
            <AppLayout>
              {children}
            </AppLayout>
          </EmployeeProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}

