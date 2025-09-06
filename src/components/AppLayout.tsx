
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useContext, useMemo } from 'react';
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
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuGroup,
} from './ui/dropdown-menu';
import { AddTransactionDialog, NewTransactionData } from './AddTransactionDialog';
import { EmployeeContext } from '@/context/EmployeeContext';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { AddEmployeeDialog } from './AddEmployeeDialog';

const menuItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/analyze', label: 'Analyze', icon: PieChart },
  { href: '/send-sms', label: 'Send SMS', icon: MessageSquareText },
  { href: '/gallery', label: 'Payment Slip Gallery', icon: GalleryVertical },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [transactionDialogType, setTransactionDialogType] = useState<'Credit' | 'Debit' | null>(null);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);
  const { addTransaction, employees, transactions } = useContext(EmployeeContext);
  const isMobile = useIsMobile();

  const handleAddTransaction = (transaction: NewTransactionData) => {
    addTransaction(transaction);
    setTransactionDialogType(null);
  };
  
  const bottomNavItems = [
     { href: '/', label: 'Dashboard', icon: Home },
     { href: '/employees', label: 'Employees', icon: Users },
     { href: '/payment-slip', label: 'Slip', icon: Scale },
     { href: '/analyze', label: 'Analyze', icon: PieChart },
     { href: '/settings', label: 'Settings', icon: Settings },
  ];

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
             <SidebarMenuItem>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <SidebarMenuButton
                        isActive={pathname.startsWith('/settings')}
                        tooltip={{ children: 'Settings & Menu' }}
                      >
                        <Settings />
                        <span>Settings</span>
                      </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 mb-2" side="right" align="start">
                      <DropdownMenuGroup>
                        {menuItems.map(item => (
                           <Link href={item.href} key={item.href}>
                             <DropdownMenuItem className="cursor-pointer">
                               <item.icon className="mr-2 h-4 w-4" />
                               <span>{item.label}</span>
                             </DropdownMenuItem>
                           </Link>
                        ))}
                      </DropdownMenuGroup>
                   </DropdownMenuContent>
                 </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1 group-data-[collapsible=icon]:w-auto hover:bg-sidebar-accent rounded-md cursor-pointer">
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
        <main className="flex-1 p-4 sm:p-6 pb-24">{children}</main>
        
        {/* Bottom Navigation */}
        {isMobile && (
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

        {/* Global Floating Action Button */}
        <div className={cn(
          "fixed right-4 z-50",
          isMobile ? "bottom-20" : "bottom-4"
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
            onAddTransaction={handleAddTransaction}
            open={!!transactionDialogType}
            onOpenChange={(isOpen) => !isOpen && setTransactionDialogType(null)}
          />
        )}
        <AddEmployeeDialog 
            open={isAddEmployeeDialogOpen}
            onOpenChange={setIsAddEmployeeDialogOpen}
        />
      </SidebarInset>
    </SidebarProvider>
  );
}
