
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
import { useIsMobile } from '@/hooks/use-mobile';

function EmployeesPageComponent() {
  noStore();
  const { employees } = useContext(EmployeeContext);
  const [searchTerm, setSearchTerm] = useState('');
  const isMobile = useIsMobile();

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline">Employees</h1>
          <p className="text-muted-foreground">Manage your workforce with ease.</p>
        </div>
        <AddEmployeeDialog />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
            <CardTitle>All Employees</CardTitle>
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="!p-0">
          {isMobile ? (
            <div className="space-y-2 p-2">
              {filteredEmployees.map(employee => (
                <Link href={`/employees/${employee.id}`} key={employee.id}>
                  <Card className="p-3">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12 border">
                        <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                        <AvatarFallback>{employee.initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-grow">
                        <p className="font-medium">{employee.name}</p>
                        <p className="text-sm text-muted-foreground">{employee.company} - {employee.group}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                          ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-xs text-muted-foreground">Balance</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map(employee => (
                  <TableRow key={employee.id}>
                    <TableCell>
                      <Link href={`/employees/${employee.id}`} className="flex items-center gap-4 hover:underline">
                        <Avatar className="h-10 w-10 border">
                          <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                          <AvatarFallback>{employee.initials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{employee.name}</p>
                          <p className="text-sm text-muted-foreground hidden md:block">{employee.company}</p>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/employees/${employee.id}`} className="block">
                        <p className="font-medium">{employee.group}</p>
                        <p className="text-sm text-muted-foreground">Group</p>
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/employees/${employee.id}`} className="block">
                        <p className={`font-mono text-lg font-semibold ${employee.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                          ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default memo(EmployeesPageComponent);
