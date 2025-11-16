
"use client";

import React, { useContext, useState, useMemo, useCallback } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Search, Plus, EyeOff, Trash2, MoreVertical, RotateCw, Filter, Edit, Ban, Building, ChevronDown, Lock, Unlock } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { Employee } from '@/lib/types';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useIsMobile } from '@/hooks/use-mobile';
import { Label } from '@/components/ui/label';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { useTransactionContext } from '@/context/TransactionContext';
import { useSettingsContext } from '@/context/SettingsContext';

const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });


const EmployeesPage = () => {
  noStore();
  const { employees, deleteEmployee, toggleIgnoreEmployee, toggleMultipleEmployeeDebitLock, clearMultipleEmployeeDebits } = useEmployeeContext();
  const { addTransaction } = useTransactionContext();
  const { creditCategories } = useSettingsContext();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [recentlyCleared, setRecentlyCleared] = useState<string[]>([]);
  const isMobile = useIsMobile();


  const uniqueCompanies = useMemo(() => {
    const companies = new Set<string>();
    employees.forEach(employee => {
      if (employee.company) {
        companies.add(employee.company);
      }
    });
    return Array.from(companies);
  }, [employees]);


  const filteredEmployees = useMemo(() => {
    return employees.filter(employee => {
        const searchMatch = employee.name.toLowerCase().includes(searchTerm.toLowerCase());
        const statusMatch = statusFilter === 'all' || (statusFilter === 'ignored' ? employee.isIgnored : !employee.isIgnored);
        const companyMatch = companyFilter === 'all' || employee.company === companyFilter;
        return searchMatch && statusMatch && companyMatch;
    });
  }, [employees, searchTerm, statusFilter, companyFilter]);


  const handleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
      setSelectedEmployeeIds(filteredEmployees.map(e => e.id));
    } else {
      setSelectedEmployeeIds([]);
    }
  }, [filteredEmployees]);

  const handleSelectEmployee = useCallback((id: string, checked: boolean) => {
    if (checked) {
      setSelectedEmployeeIds(prev => [...prev, id]);
    } else {
      setSelectedEmployeeIds(prev => prev.filter(empId => empId !== id));
    }
  }, []);

  const isAllFilteredSelected = useMemo(() => filteredEmployees.length > 0 && selectedEmployeeIds.length === filteredEmployees.length, [filteredEmployees, selectedEmployeeIds]);

  const handleDeleteRequest = useCallback((employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return;
    deleteEmployee(employeeId);
    toast({
        title: 'Employee Deleted',
        description: `${employee?.name || 'The employee'} has been permanently deleted.`,
    });
  }, [employees, deleteEmployee, toast]);

   const handleToggleIgnore = useCallback((employeeId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee) return;
        
        toggleIgnoreEmployee(employeeId);
        toast({
            title: `Profile ${employee.isIgnored ? 'Restored' : 'Ignored'}`,
            description: `${employee.name}'s profile is now ${employee.isIgnored ? 'visible' : 'hidden'}.`,
        });
    }, [employees, toggleIgnoreEmployee, toast]);
    
    const openEditDialog = useCallback((employee: Employee) => {
      setEditingEmployee(employee);
    }, []);
    
  const closeEditDialog = useCallback(() => setEditingEmployee(null), []);

  const selectedDebitEmployees = useMemo(() => {
    return selectedEmployeeIds.map(id => employees.find(e => e.id === id)).filter(e => e && e.balance < 0 && !e.isDebitLocked);
  }, [selectedEmployeeIds, employees]);

  const handleBulkClearDebit = useCallback(async () => {
    const settlementCategory = creditCategories.find(c => c.name.toLowerCase().includes('settlement'));
    
    const addTransactionWithCategory = async (payload: any) => {
        await addTransaction({
            ...payload,
            categoryId: settlementCategory?.id,
        });
    };

    const clearedCount = await clearMultipleEmployeeDebits(selectedEmployeeIds, addTransactionWithCategory);
    
    if (clearedCount > 0) {
      const clearedIds = employees
        .filter(e => selectedEmployeeIds.includes(e.id) && e.balance < 0 && !e.isDebitLocked)
        .map(e => e.id);

      setRecentlyCleared(clearedIds);
      setSelectedEmployeeIds([]);
      toast({
        title: 'Debit Cleared',
        description: `Successfully cleared debits for ${clearedCount} employee(s).`,
      });
      setTimeout(() => setRecentlyCleared([]), 2000);
    } else {
        toast({
            variant: 'destructive',
            title: 'No Debits to Clear',
            description: 'No employees with clearable debits were selected.',
        });
    }
}, [clearMultipleEmployeeDebits, selectedEmployeeIds, addTransaction, creditCategories, toast, employees]);


  const handleToggleLock = () => {
    toggleMultipleEmployeeDebitLock(selectedEmployeeIds);
    toast({
      title: 'Debit Locks Updated',
      description: 'The debit lock status has been toggled for the selected employees.'
    });
    setSelectedEmployeeIds([]);
  }

  const handleBulkResetCounters = useCallback(async () => {
    const resetCategory = creditCategories.find(c => c.id === 'counter_reset');
    if (!resetCategory) {
        toast({ variant: 'destructive', title: 'Error', description: 'Counter Reset category not found.' });
        return;
    }
    
    await addTransaction({
        employeeIds: selectedEmployeeIds,
        type: 'Credit',
        amount: 0,
        date: new Date().toISOString(),
        note: `Bulk counter reset for ${selectedEmployeeIds.length} employees`,
        categoryId: resetCategory.id,
    });

    toast({
        title: 'Counters Reset',
        description: `Counters for ${selectedEmployeeIds.length} employee(s) have been reset.`,
    });
    setSelectedEmployeeIds([]);
}, [addTransaction, creditCategories, selectedEmployeeIds, toast]);

  const selectedAreLocked = useMemo(() => {
    if (selectedEmployeeIds.length === 0) return false;
    return selectedEmployeeIds.some(id => employees.find(e => e.id === id)?.isDebitLocked);
  }, [selectedEmployeeIds, employees]);
  
  const renderEmployeeItem = (employee: Employee) => {
        const isSelected = selectedEmployeeIds.includes(employee.id);
        
        return (
            <div 
                key={employee.id} 
                data-state={isSelected && "selected"} 
                className={cn(
                    "flex items-center p-2 border-b last:border-b-0 data-[state=selected]:bg-muted",
                    employee.isIgnored && 'bg-muted/50',
                    recentlyCleared.includes(employee.id) && 'bg-blue-100 dark:bg-blue-900/30 transition-colors duration-1000',
                    employee.isDebitLocked && 'bg-orange-100 dark:bg-orange-900/30'
                )}
            >
                <Checkbox
                    className="mr-3"
                    checked={isSelected}
                    onCheckedChange={(checked) => handleSelectEmployee(employee.id, !!checked)}
                    aria-label={`Select ${employee.name}`}
                />
                <Link href={`/employees/${employee.id}`} className="flex-1 flex items-center gap-3 hover:underline" onClick={(e) => e.stopPropagation()}>
                    <div className="flex-1 overflow-hidden">
                        <p className={cn("font-medium text-sm leading-tight truncate", employee.isIgnored && "text-muted-foreground line-through")}>{employee.name}</p>
                        <p className={`font-mono text-xs font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                    </div>
                </Link>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon" className="h-8 w-8">
                             <MoreVertical className="h-4 w-4" />
                         </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => openEditDialog(employee)}>
                            <Edit className="mr-2 h-4 w-4" />
                            <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => handleToggleIgnore(employee.id)}>
                            {employee.isIgnored ? <RotateCw className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                            <span>{employee.isIgnored ? 'Restore Profile' : 'Ignore Profile'}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <PasswordPromptDialog
                            title="Are you absolutely sure?"
                            description={`This action cannot be undone. This will permanently delete ${employee.name} and all their data.`}
                            onConfirm={() => handleDeleteRequest(employee.id)}
                            action="deleteEmployee"
                        >
                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete Permanently</span>
                            </DropdownMenuItem>
                        </PasswordPromptDialog>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        );
    };


  return (
    <>
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div>
          <h1 className="text-xl md:text-2xl font-bold font-headline">Employees</h1>
          <p className="text-sm md:text-base text-muted-foreground">Manage your workforce with ease.</p>
        </div>
      </div>
      <Card>
        <CardHeader className="p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2 justify-between items-start">
                 <div className="flex w-full sm:max-w-md border rounded-lg overflow-hidden">
                    <div className="relative flex-grow">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search employees..."
                            className="pl-8 border-0 rounded-r-none focus-visible:ring-0"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-auto rounded-none border-l">
                                <Filter className="mr-2 h-4 w-4" />
                                <span className="hidden sm:inline">Status</span>
                                <ChevronDown className="ml-2 h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end">
                            <ScrollArea className="max-h-72">
                                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                                <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                                    <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="active">Active</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="ignored">Ignored</DropdownMenuRadioItem>
                                </DropdownMenuRadioGroup>
                            </ScrollArea>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                             <Button variant="ghost" className="h-auto rounded-l-none border-l">
                                <Building className="mr-2 h-4 w-4" />
                                <span className="hidden sm:inline">Company</span>
                                <ChevronDown className="ml-2 h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end">
                           <ScrollArea className="max-h-72">
                                 <DropdownMenuLabel>Filter by Company</DropdownMenuLabel>
                                <DropdownMenuRadioGroup value={companyFilter} onValueChange={setCompanyFilter}>
                                    <DropdownMenuRadioItem value="all">All Companies</DropdownMenuRadioItem>
                                    {uniqueCompanies.map(company => (
                                        <DropdownMenuRadioItem key={company} value={company}>{company}</DropdownMenuRadioItem>
                                    ))}
                                </DropdownMenuRadioGroup>
                            </ScrollArea>
                        </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
            </div>
            <div className="grid grid-cols-2 gap-2 max-w-sm">
              <AddEmployeeDialog open={isAddEmployeeDialogOpen} onOpenChange={setIsAddEmployeeDialogOpen} trigger={
                  <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Employee
                  </Button>
              } />
              <PasswordPromptDialog
                  title="Are you absolutely sure?"
                  description={`This will clear the debit balance for ${selectedDebitEmployees.length} employee(s). Locked employees will be ignored. This action creates a new credit transaction for each.`}
                  onConfirm={handleBulkClearDebit}
                  action="clearDebit"
              >
                  <Button variant="destructive" disabled={selectedDebitEmployees.length === 0}>
                      <Ban className="mr-2 h-4 w-4" />
                      Clear Debit
                  </Button>
              </PasswordPromptDialog>
              <Button 
                variant="outline"
                onClick={handleToggleLock}
                disabled={selectedEmployeeIds.length === 0}
                className="bg-orange-400 hover:bg-orange-500 text-white"
                >
                {selectedAreLocked ? <Unlock className="mr-2 h-4 w-4"/> : <Lock className="mr-2 h-4 w-4" />}
                {selectedAreLocked ? 'Unlock Debits' : 'Lock Debits'}
              </Button>
              <Button
                variant="outline"
                onClick={handleBulkResetCounters}
                disabled={selectedEmployeeIds.length === 0}
              >
                <RotateCw className="mr-2 h-4 w-4"/>
                Reset Counters
              </Button>
          </div>
        </CardHeader>
        <CardContent className="!p-0">
          {!isMobile ? (
            <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="py-2 w-12 text-center">
                       <Checkbox
                        checked={isAllFilteredSelected}
                        onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                        aria-label="Select all"
                      />
                    </TableHead>
                    <TableHead className="px-2 py-2 md:px-4">Employee</TableHead>
                    <TableHead className="text-right px-2 py-2 md:px-4">Balance</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map(employee => (
                    <TableRow 
                        key={employee.id} 
                        data-state={selectedEmployeeIds.includes(employee.id) && "selected"} 
                        className={cn(
                            employee.isIgnored && 'bg-muted/50',
                            recentlyCleared.includes(employee.id) && 'bg-blue-100 dark:bg-blue-900/30 transition-colors duration-1000',
                             employee.isDebitLocked && 'bg-orange-100 dark:bg-orange-900/30'
                        )}
                    >
                      <TableCell className="p-0 text-center w-12">
                         <Checkbox
                            className="m-3"
                            checked={selectedEmployeeIds.includes(employee.id)}
                            onCheckedChange={(checked) => handleSelectEmployee(employee.id, !!checked)}
                            aria-label={`Select ${employee.name}`}
                          />
                      </TableCell>
                      <TableCell className="p-2 md:p-4">
                        <Link href={`/employees/${employee.id}`} className="flex items-center gap-3 hover:underline" onClick={(e) => e.stopPropagation()}>
                          <div>
                            <p className={cn("font-medium text-sm leading-tight", employee.isIgnored && "text-muted-foreground line-through")}>{employee.name}</p>
                            <p className="text-xs text-muted-foreground">{employee.company} - {employee.group}</p>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="text-right p-2 md:p-4">
                        <Link href={`/employees/${employee.id}`} className="block" onClick={(e) => e.stopPropagation()}>
                          <p className={`font-mono text-sm font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </Link>
                      </TableCell>
                      <TableCell className="p-0 text-center w-12">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="h-8 w-8">
                                 <MoreVertical className="h-4 w-4" />
                             </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => openEditDialog(employee)}>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handleToggleIgnore(employee.id)}>
                              {employee.isIgnored ? <RotateCw className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                              <span>{employee.isIgnored ? 'Restore Profile' : 'Ignore Profile'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <PasswordPromptDialog
                                title="Are you absolutely sure?"
                                description={`This action cannot be undone. This will permanently delete ${employee.name} and all their data.`}
                                onConfirm={() => handleDeleteRequest(employee.id)}
                                action="deleteEmployee"
                            >
                                <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>Delete Permanently</span>
                                </DropdownMenuItem>
                            </PasswordPromptDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
            </Table>
           ) : (
            <div className="border-t">
              <div className="flex items-center p-2 border-b">
                  <Checkbox
                      id="select-all-mobile"
                      checked={isAllFilteredSelected}
                      onCheckedChange={handleSelectAll}
                      className="mr-3"
                  />
                  <Label htmlFor="select-all-mobile" className="flex-1 font-medium">
                      {isAllFilteredSelected ? 'Deselect All' : `Select All (${filteredEmployees.length})`}
                  </Label>
                  <span className="text-sm font-medium">{selectedEmployeeIds.length} selected</span>
              </div>
              {filteredEmployees.map(renderEmployeeItem)}
            </div>
           )}
           {filteredEmployees.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
                <p>No employees found.</p>
                {employees.length > 0 && <p className="text-xs">Try adjusting your search or filter.</p>}
            </div>
          )}
        </CardContent>
      </Card>

      {editingEmployee && (
        <AddEmployeeDialog
          open={!!editingEmployee}
          onOpenChange={(isOpen) => !isOpen && closeEditDialog()}
          employee={editingEmployee}
        />
      )}
    </div>
    </>
  )
};
export default React.memo(EmployeesPage);

    