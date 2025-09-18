
"use client";

import { memo, useContext, useState, useMemo } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Search, Plus, ShieldX, EyeOff, Trash2, MoreVertical, RotateCw, Filter, Edit } from 'lucide-react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { EmployeeContext, Employee } from '@/context/EmployeeContext';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import { CardDescription } from '@/components/ui/card';

const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog'), { ssr: false });


function EmployeesPageComponent() {
  noStore();
  const { employees, clearMultipleEmployeeDebits, deleteEmployee, toggleIgnoreEmployee } = useContext(EmployeeContext);
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);


  const filteredEmployees = useMemo(() => {
    return employees.filter(employee => {
        const searchMatch = employee.name.toLowerCase().includes(searchTerm.toLowerCase());
        const statusMatch = statusFilter === 'all' || (statusFilter === 'ignored' ? employee.isIgnored : !employee.isIgnored);
        return searchMatch && statusMatch;
    });
  }, [employees, searchTerm, statusFilter]);


  const selectedWithDebit = useMemo(() => {
    return selectedEmployeeIds.filter(id => {
      const emp = employees.find(e => e.id === id);
      return emp && emp.balance < 0;
    }).length;
  }, [selectedEmployeeIds, employees]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedEmployeeIds(filteredEmployees.map(e => e.id));
    } else {
      setSelectedEmployeeIds([]);
    }
  };

  const handleSelectEmployee = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedEmployeeIds(prev => [...prev, id]);
    } else {
      setSelectedEmployeeIds(prev => prev.filter(empId => empId !== id));
    }
  };

  const isAllFilteredSelected = filteredEmployees.length > 0 && selectedEmployeeIds.length === filteredEmployees.length;

  const handleClearDebits = () => {
    const clearedCount = clearMultipleEmployeeDebits(selectedEmployeeIds);
    if (clearedCount > 0) {
      toast({
          title: 'Debits Cleared',
          description: `Successfully cleared debit balances for ${clearedCount} employee(s).`,
      });
    } else {
       toast({
          title: 'No Debits to Clear',
          description: 'None of the selected employees had a debit balance.',
      });
    }
    setSelectedEmployeeIds([]);
  }

  const handleDeleteRequest = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    deleteEmployee(employeeId);
    toast({
        title: 'Employee Deleted',
        description: `${employee?.name || 'The employee'} has been permanently deleted.`,
    });
  }

   const handleToggleIgnore = (employeeId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        if (!employee) return;
        
        toggleIgnoreEmployee(employeeId);
        toast({
            title: `Profile ${employee.isIgnored ? 'Restored' : 'Ignored'}`,
            description: `${employee.name}'s profile is now ${employee.isIgnored ? 'visible' : 'hidden'}.`,
        });
    };
    
    const openEditDialog = (employee: Employee) => {
      setEditingEmployee(employee);
    };

  return (
    <>
    <div className="flex flex-col gap-4">
       <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-bold font-headline">Employees</h1>
            <p className="text-sm text-muted-foreground">Manage your workforce with ease.</p>
          </div>
          <AddEmployeeDialog
              open={isAddEmployeeDialogOpen}
              onOpenChange={setIsAddEmployeeDialogOpen}
              trigger={
                  <Button size="sm" className="h-9">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Employee
                  </Button>
              }
          />
        </div>
      </div>
      <Card>
        <CardHeader className="p-4">
            <div className="flex flex-col sm:flex-row gap-2 justify-between items-center">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search employees..."
                        className="pl-8 h-9"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 absolute right-0.5 top-0.5">
                                <Filter className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56">
                            <DropdownMenuLabel>Show Employees</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                                <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="active">Active</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="ignored">Ignored</DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" disabled={selectedWithDebit === 0} className="h-9 w-full sm:w-auto shrink-0">
                        <ShieldX className="mr-2 h-4 w-4" />
                        Clear Debits ({selectedWithDebit})
                    </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                        This will settle the outstanding debit for {selectedWithDebit} selected employee(s) by creating a credit transaction for each. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleClearDebits}>Proceed</AlertDialogAction>
                    </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </CardHeader>
        <CardContent className="!p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="py-2 w-10 text-center">
                   <Checkbox
                    checked={isAllFilteredSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead className="px-2 py-2">Employee</TableHead>
                <TableHead className="text-right px-2 py-2">Balance</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map(employee => (
                <TableRow key={employee.id} data-state={selectedEmployeeIds.includes(employee.id) && "selected"} className={cn(employee.isIgnored && 'bg-muted/50')}>
                  <TableCell className="p-0 text-center w-10">
                     <Checkbox
                        className="m-2"
                        checked={selectedEmployeeIds.includes(employee.id)}
                        onCheckedChange={(checked) => handleSelectEmployee(employee.id, !!checked)}
                        aria-label={`Select ${employee.name}`}
                      />
                  </TableCell>
                  <TableCell className="p-1 px-2">
                    <Link href={`/employees/${employee.id}`} className="flex items-center gap-2 hover:underline">
                      <Avatar className="h-6 w-6 border">
                        <AvatarImage src={employee.avatarDataUrl || employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                        <AvatarFallback className="text-[10px]">{employee.initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className={cn("font-medium text-xs leading-tight", employee.isIgnored && "text-muted-foreground line-through")}>{employee.name}</p>
                        <p className="text-[10px] text-muted-foreground">{employee.company} - {employee.group}</p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="text-right p-1 px-2">
                    <Link href={`/employees/${employee.id}`} className="block">
                      <p className={`font-mono text-xs font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </Link>
                  </TableCell>
                  <TableCell className="p-0 text-center w-10">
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
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete Permanently</span>
                            </DropdownMenuItem>
                           </AlertDialogTrigger>
                           <AlertDialogContent>
                               <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete {employee.name} and all their data.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteRequest(employee.id)}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                           </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
           {filteredEmployees.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
                <p>No employees found.</p>
                {employees.length > 0 && <p className="text-xs">Try adjusting your search or filter.</p>}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* This dialog is now controlled via the button in the header */}
      <AddEmployeeDialog 
          open={isAddEmployeeDialogOpen}
          onOpenChange={setIsAddEmployeeDialogOpen}
      />

      {editingEmployee && (
        <AddEmployeeDialog
          open={!!editingEmployee}
          onOpenChange={(isOpen) => !isOpen && setEditingEmployee(null)}
          employee={editingEmployee}
        />
      )}
    </div>
    </>
  )
}

export default memo(EmployeesPageComponent);
    
