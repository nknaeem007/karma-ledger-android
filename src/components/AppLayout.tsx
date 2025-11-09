
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState, useEffect, useContext } from 'react';
import Image from 'next/image';
import {
  Home,
  Users,
  PieChart,
  Settings,
  Wallet,
  Plus,
  Minus,
  MessageSquareText,
  UserPlus,
  Scale,
  GalleryVertical,
  LogOut,
  Bell,
  Banknote,
  ListCollapse,
  Repeat,
  History,
  ShieldQuestion,
  TrendingDown,
  Star,
  Award,
  WifiOff,
  Loader2,
  Building,
  ArrowLeft,
} from 'lucide-react';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import { Separator } from './ui/separator';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useOrientation } from '@/hooks/useOrientation';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';

const AddTransactionDialog = dynamic(() => import('./client/AddTransactionDialog'), { ssr: false });
const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });


const menuItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/analyze', label: 'Analyze', icon: PieChart },
  { href: '/special-report', label: 'Special Report', icon: Star },
  { href: '/bonus-report', label: 'Bonus Report', icon: Award },
  { href: '/reminders', label: 'Reminders', icon: Bell },
  { href: '/payment-slip', label: 'Generate Slip', icon: Scale },
  { href: '/company-payslip', label: 'Create Company Slip', icon: Building },
  { href: '/company-payslips', label: 'Company Payslips', icon: GalleryVertical },
  { href: '/bulk-payslip', label: 'Bulk Payslip', icon: ListCollapse },
  { href: '/gallery', label: 'Gallery', icon: GalleryVertical },
  { href: '/bulk-advance', label: 'Bulk Advance', icon: Banknote },
  { href: '/bulk-transactions', label: 'Bulk Transactions', icon: Banknote },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [transactionDialogType, setTransactionDialogType] = useState<'Credit' | 'Debit' | null>(null);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);
  const isMobile = useIsMobile();
  const orientation = useOrientation();
  const [isFabVisible, setIsFabVisible] = useState(true);
  const inactivityTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const { employees } = useEmployeeContext();
  const { transactions } = useTransactionContext();
  const { appTheme } = useSettingsContext();

  const totalDebit = React.useMemo(() => {
    return (employees || []).reduce((sum, employee) => {
        if (employee.balance < 0) {
            return sum + Math.abs(employee.balance);
        }
        return sum;
    }, 0);
  }, [employees]);
  
    useEffect(() => {
    const savedFontSize = localStorage.getItem('fontSize');
    if (savedFontSize) {
        document.documentElement.style.fontSize = `${savedFontSize}px`;
    }
  }, []);
  
  useEffect(() => {
    const handleActivity = () => {
      setIsFabVisible(true);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      inactivityTimerRef.current = setTimeout(() => {
        setIsFabVisible(false);
      }, 2000);
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);

    handleActivity();

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, []);

  const bottomNavItems = [
     { href: '/', label: 'Dashboard', icon: Home },
     { href: '/employees', label: 'Employees', icon: Users },
     { href: '/payment-slip', label: 'Slip', icon: Scale },
     { href: '/analyze', label: 'Analyze', icon: PieChart },
     { href: '/settings', label: 'Settings', icon: Settings },
  ];
  
  const showBottomNav = isMobile || (!isMobile && orientation === 'portrait');
  
  return (
    <SidebarProvider defaultOpen={false}>
      <Sidebar collapsible={isMobile ? "offcanvas" : "icon"}>
        <SidebarHeader>
          <div className="flex items-center gap-2 p-2">
            <div className="p-1.5 rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <Wallet size={24} />
            </div>
            <h1 className="text-xl font-semibold font-headline group-data-[collapsible=icon]:hidden">
              Karma Ledger
            </h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
           <SidebarMenu className="p-2">
            {menuItems.map(item => (
                <SidebarMenuItem key={item.href}>
                    <Link href={item.href}>
                      <SidebarMenuButton
                          isActive={pathname === item.href}
                          tooltip={{ children: item.label }}
                          size="sm"
                      >
                          <item.icon />
                          <span>{item.label}</span>
                      </SidebarMenuButton>
                    </Link>
                </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
           <SidebarMenu className="p-2">
                <SidebarMenuItem>
                    <Link href="/settings">
                        <SidebarMenuButton isActive={pathname === '/settings'} tooltip={{children: "Settings"}} size="sm">
                            <Settings/>
                            <span>Settings</span>
                        </SidebarMenuButton>
                    </Link>
                </SidebarMenuItem>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <div className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1 group-data-[collapsible=icon]:w-auto hover:bg-sidebar-accent rounded-md cursor-pointer">
                        <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                          <span className="text-sm font-semibold">{'Admin User'}</span>
                          <span className="text-xs text-muted-foreground">{'admin@example.com'}</span>
                        </div>
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 mb-2" align="end">
                      <DropdownMenuItem disabled>Profile</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem disabled>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
            </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      
      <SidebarInset>
          <div className={cn(
            "flex flex-col h-svh overflow-hidden",
            showBottomNav && "pb-16"
          )}>
            <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur-sm sm:px-6 z-10">
                <div className="flex items-center gap-2">
                    {!isMobile && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => window.history.back()}>
                          <ArrowLeft />
                      </Button>
                    )}
                    <SidebarTrigger />
                    <h1 className="text-base font-semibold md:hidden">Karma Ledger</h1>
                </div>
                <div className="flex items-center gap-1 sm:gap-2 border rounded-full px-2 py-1 bg-muted/50 text-sm">
                    <Link href="/employees" className="flex items-center gap-1.5 hover:text-primary px-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="font-bold">{(employees || []).length}</span>
                    </Link>
                    <Separator orientation="vertical" className="h-5" />
                    <div className="flex items-center gap-1.5 px-2">
                        <TrendingDown className="h-4 w-4 text-red-500" />
                        <span className="font-bold text-red-500">₹{totalDebit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    </div>
                    <Separator orientation="vertical" className="h-5" />
                    <Link href="/gallery" passHref>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                            <GalleryVertical className="h-4 w-4" />
                        </Button>
                    </Link>
                    <Link href="/reminders" passHref>
                        <Button variant={pathname === '/reminders' ? "secondary" : "ghost"} size="icon" className="h-7 w-7">
                            <Bell className="h-4 w-4" />
                        </Button>
                    </Link>
                </div>
            </header>
            <main className="flex-1 overflow-y-auto p-4 sm:px-6 sm:py-4 md:py-6">
                {children}
            </main>
          </div>
          
          {showBottomNav && (
              <div className="fixed bottom-0 left-0 right-0 h-16 bg-background/95 backdrop-blur-sm border-t z-40 flex justify-around items-center">
                  {bottomNavItems.map(item => (
                      <Link href={item.href} key={item.href} className={cn(
                          "flex flex-col items-center justify-center gap-1 w-full h-full text-muted-foreground transition-colors",
                          pathname === item.href && "text-primary font-medium"
                      )}>
                          <item.icon className="h-5 w-5" />
                          <span className="text-xs">{item.label}</span>
                      </Link>
                  ))}
              </div>
          )}

           <div
            className={cn(
                "fixed left-4 z-50 transition-opacity duration-300",
                showBottomNav ? "bottom-20" : "bottom-4",
                isFabVisible ? "opacity-100" : "opacity-0 pointer-events-none"
            )}
            >
                <Button
                    variant="secondary"
                    className="rounded-full w-12 h-12 shadow-lg"
                    size="icon"
                    onClick={() => window.history.back()}
                >
                    <ArrowLeft className="h-6 w-6" />
                </Button>
            </div>

          <div className={cn(
            "fixed right-4 z-50 transition-opacity duration-300",
            showBottomNav ? "bottom-20" : "bottom-4",
            isFabVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button className="rounded-full w-14 h-14 shadow-lg" size="icon">
                          <Plus className="h-6 w-6" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 mb-2" align="end">
                      <DropdownMenuItem onSelect={() => setTransactionDialogType('Credit')}>
                          <Plus className="mr-2 h-4 w-4 text-green-500" />
                          <span>Add Credit</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setTransactionDialogType('Debit')}>
                              <Minus className="mr-2 h-4 w-4 text-red-500" />
                          <span>Add Debit</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                       <Link href="/bulk-advance">
                          <DropdownMenuItem>
                              <Users className="mr-2 h-4 w-4" />
                              <span>Bulk Advance</span>
                          </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem onSelect={() => setIsAddEmployeeDialogOpen(true)}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          <span>Add Employee</span>
                      </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
          </div>


          {transactionDialogType && (
            <AddTransactionDialog
              type={transactionDialogType}
              open={!!transactionDialogType}
              onOpenChange={(isOpen) => !isOpen && setTransactionDialogType(null)}
            />
          )}
          
          {isAddEmployeeDialogOpen && (
            <AddEmployeeDialog 
                open={isAddEmployeeDialogOpen}
                onOpenChange={setIsAddEmployeeDialogOpen}
            />
          )}
      </SidebarInset>
    </SidebarProvider>
  );
}
