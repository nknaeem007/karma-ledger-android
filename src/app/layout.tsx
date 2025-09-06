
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
        "background_color": "#ffffff",
        "theme_color": "#06b6d4",
        "description": "A comprehensive ledger for managing labor expenses and payments.",
        "orientation": "portrait-primary",
        "id": "/",
        "scope": "/",
        "lang": "en-US",
        "dir": "ltr",
        "icons": [
          { "src": customIcon, "sizes": "192x192", "type": "image/png" },
          { "src": "/icon-512x512.png", "sizes": "512x512", "type": "image/png" },
          { "src": "/icon-maskable-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
        ],
         "screenshots": [
          {
            "src": "https://picsum.photos/1080/1920?random=1",
            "type": "image/jpeg",
            "sizes": "1080x1920",
            "form_factor": "narrow"
          },
          {
            "src": "https://picsum.photos/1280/800?random=2",
            "type": "image/jpeg",
            "sizes": "1280x800",
            "form_factor": "wide"
          }
        ],
        "shortcuts": [
          {
            "name": "Add New Employee",
            "short_name": "New Employee",
            "description": "Quickly add a new employee to the ledger.",
            "url": "/employees",
            "icons": [{ "src": "/icon-shortcut-employee.png", "sizes": "96x96" }]
          },
          {
            "name": "Generate Payment Slip",
            "short_name": "New Slip",
            "description": "Generate a new payment slip for an employee.",
            "url": "/payment-slip",
            "icons": [{ "src": "/icon-shortcut-slip.png", "sizes": "96x96" }]
          }
        ],
        "categories": [
          "business",
          "finance",
          "productivity"
        ]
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
