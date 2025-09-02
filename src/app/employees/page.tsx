
"use client";

import { useContext } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Search } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { AddEmployeeDialog } from '@/components/AddEmployeeDialog';
import { Button } from '@/components/ui/button';
import { EmployeeContext } from '@/context/EmployeeContext';

export default function EmployeesPage() {
  noStore();
  const { employees } = useContext(EmployeeContext);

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
            <div className="relative w-full md:max-w-sm">
                <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search employees by name, company..." className="pl-8" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {employees.map(employee => (
              <Link href={`/employees/${employee.id}`} key={employee.id} className="block">
                <Card className="flex flex-col h-full hover:border-primary transition-colors duration-300">
                  <CardContent className="p-6 flex flex-col items-center gap-4 text-center">
                    <Avatar className="h-24 w-24 border-2 border-primary/50">
                      <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                      <AvatarFallback>{employee.initials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-grow">
                      <CardTitle className="font-headline text-xl">{employee.name}</CardTitle>
                      <CardDescription>{employee.company} - {employee.group}</CardDescription>
                    </div>
                     <div>
                       <p className="text-sm text-muted-foreground">Current Balance</p>
                       <p className={`text-2xl font-bold ${employee.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                         ₹{Math.abs(employee.balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                       </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
