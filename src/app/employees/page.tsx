
"use client";

import { memo, useContext, useState, useMemo } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Search, Plus, ShieldX } from 'lucide-react';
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
import { EmployeeContext } from '@/context/EmployeeContext';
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
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';

const AddEmployeeDialog = dynamic(() => import('@/components/client/AddEmployeeDialog').then(mod => mod.AddEmployeeDialog), { ssr: false });

function EmployeesPageComponent() {
  noStore();
  const { employees, clearMultipleEmployeeDebits } = useContext(EmployeeContext);
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold font-headline">Employees</h1>
          <p className="text-xs text-muted-foreground">Manage your workforce with ease.</p>
        </div>
        <Button onClick={() => setIsAddEmployeeDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Employee
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex justify-between items-center">
             <div className="flex items-center gap-4">
               <CardTitle className="text-lg">All Employees</CardTitle>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={selectedWithDebit === 0} className="border-amber-500/50 text-amber-600 hover:bg-amber-50 hover:text-amber-700">
                      <ShieldX className="h-4 w-4 mr-2" />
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
            <div className="relative max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                className="pl-8 h-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="!p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="py-1 w-10 text-center">
                   <Checkbox
                    checked={isAllFilteredSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead className="px-2 py-1">Employee</TableHead>
                <TableHead className="text-right px-2 py-1">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map(employee => (
                <TableRow key={employee.id} data-state={selectedEmployeeIds.includes(employee.id) && "selected"}>
                  <TableCell className="p-1 text-center">
                     <Checkbox
                        checked={selectedEmployeeIds.includes(employee.id)}
                        onCheckedChange={(checked) => handleSelectEmployee(employee.id, !!checked)}
                        aria-label={`Select ${employee.name}`}
                      />
                  </TableCell>
                  <TableCell className="p-1">
                    <Link href={`/employees/${employee.id}`} className="flex items-center gap-2 hover:underline">
                      <Avatar className="h-6 w-6 border">
                        <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                        <AvatarFallback>{employee.initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-xs">{employee.name}</p>
                        <p className="text-[10px] text-muted-foreground">{employee.company} - {employee.group}</p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="text-right p-1">
                    <Link href={`/employees/${employee.id}`} className="block">
                      <p className={`font-mono text-sm font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {isAddEmployeeDialogOpen && (
          <AddEmployeeDialog 
              open={isAddEmployeeDialogOpen}
              onOpenChange={setIsAddEmployeeDialogOpen}
          />
        )}
    </div>
  )
}

export default memo(EmployeesPageComponent);
