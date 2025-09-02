
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useContext } from 'react';
import {
  Home,
  Users,
  MessageSquareText,
  Settings,
  Wallet,
  Plus,
  X,
  Minus
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import { AddTransactionDialog, NewTransactionData } from './AddTransactionDialog';
import { EmployeeContext } from '@/context/EmployeeContext';

const menuItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/send-sms', label: 'Send SMS', icon: MessageSquareText },
];

const settingsMenuItem = { href: '/settings', label: 'Settings', icon: Settings };

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'Credit' | 'Debit' | null>(null);
  const { addTransaction } = useContext(EmployeeContext);

  const handleAddTransaction = (transaction: NewTransactionData) => {
    addTransaction(transaction);
    setDialogType(null);
  };
  
  const openDialog = (type: 'Credit' | 'Debit') => {
    setDialogType(type);
    setIsFabMenuOpen(false);
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-primary text-primary-foreground">
                <Wallet size={24} />
            </div>
            <h1 className="text-xl font-semibold font-headline group-data-[collapsible=icon]:hidden">
              Karma Ledger
            </h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={{ children: item.label }}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
             <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === settingsMenuItem.href}
                  tooltip={{ children: settingsMenuItem.label }}
                >
                  <Link href={settingsMenuItem.href}>
                    <settingsMenuItem.icon />
                    <span>{settingsMenuItem.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
          </SidebarMenu>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1 group-data-[collapsible=icon]:w-auto w-full hover:bg-sidebar-accent rounded-md cursor-pointer">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="https://picsum.photos/100" alt="Admin" data-ai-hint="person portrait"/>
                  <AvatarFallback>AD</AvatarFallback>
                </Avatar>
                <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                  <span className="text-sm font-semibold">Admin User</span>
                  <span className="text-xs text-muted-foreground">admin@example.com</span>
                </div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 mb-2" align="end">
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Billing</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur-sm px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30">
          <SidebarTrigger className="md:hidden" />
          <div className="flex-1">
             {/* Can add breadcrumbs or page title here */}
          </div>
          <div>
            <Button variant="ghost" size="icon" asChild>
                <Link href="/settings">
                    <Settings className="h-5 w-5" />
                </Link>
            </Button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
        
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-2">
            {isFabMenuOpen && (
                <div className="flex flex-col-reverse items-center gap-2">
                   <Button
                        variant="default"
                        className="rounded-full w-12 h-12 shadow-md bg-green-500 hover:bg-green-600 text-white"
                        size="icon"
                        onClick={() => openDialog('Credit')}
                    >
                        <Plus className="h-5 w-5" />
                    </Button>
                     <Button
                        variant="destructive"
                        className="rounded-full w-12 h-12 shadow-md"
                        size="icon"
                        onClick={() => openDialog('Debit')}
                    >
                        <Minus className="h-5 w-5" />
                    </Button>
                </div>
            )}
            <Button
                className="rounded-full w-14 h-14 shadow-lg bg-primary text-primary-foreground hover:bg-primary/90"
                size="icon"
                onClick={() => setIsFabMenuOpen(!isFabMenuOpen)}
            >
                {isFabMenuOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
            </Button>
        </div>

        {dialogType && (
          <AddTransactionDialog
            type={dialogType}
            onAddTransaction={handleAddTransaction}
            open={!!dialogType}
            onOpenChange={(isOpen) => !isOpen && setDialogType(null)}
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
