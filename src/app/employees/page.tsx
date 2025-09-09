
"use client";

import { memo, useContext, useState } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Search, Plus } from 'lucide-react';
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
import { AddEmployeeDialog } from '@/components/AddEmployeeDialog';
import { EmployeeContext } from '@/context/EmployeeContext';

function EmployeesPageComponent() {
  noStore();
  const { employees } = useContext(EmployeeContext);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-headline">Employees</h1>
          <p className="text-sm text-muted-foreground">Manage your workforce with ease.</p>
        </div>
        <AddEmployeeDialog />
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg">All Employees</CardTitle>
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
                <TableHead className="px-3 py-2">Employee</TableHead>
                <TableHead className="px-3 py-2">Details</TableHead>
                <TableHead className="text-right px-3 py-2">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map(employee => (
                <TableRow key={employee.id}>
                  <TableCell className="p-2">
                    <Link href={`/employees/${employee.id}`} className="flex items-center gap-3 hover:underline">
                      <Avatar className="h-8 w-8 border">
                        <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                        <AvatarFallback>{employee.initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{employee.name}</p>
                        <p className="text-xs text-muted-foreground hidden md:block">{employee.company}</p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="p-2">
                    <Link href={`/employees/${employee.id}`} className="block">
                      <p className="text-sm font-medium">{employee.group}</p>
                      <p className="text-xs text-muted-foreground">Group</p>
                    </Link>
                  </TableCell>
                  <TableCell className="text-right p-2">
                    <Link href={`/employees/${employee.id}`} className="block">
                      <p className={`font-mono text-base font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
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
    </div>
  )
}

export default memo(EmployeesPageComponent);
