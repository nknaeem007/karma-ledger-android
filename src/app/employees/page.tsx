"use client";

import { useState } from 'react';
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

const initialEmployees = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    company: 'BuildCo',
    group: 'Team A',
    balance: -500.00,
    lastPayment: '2023-10-25',
    avatar: 'https://picsum.photos/100/100?random=1',
    initials: 'RK'
  },
  {
    id: '2',
    name: 'Suresh Singh',
    company: 'InfraWorks',
    group: 'Team B',
    balance: 1250.00,
    lastPayment: '2023-10-24',
    avatar: 'https://picsum.photos/100/100?random=2',
    initials: 'SS'
  },
  {
    id: '3',
    name: 'Priya Sharma',
    company: 'BuildCo',
    group: 'Team A',
    balance: 0.00,
    lastPayment: '2023-10-23',
    avatar: 'https://picsum.photos/100/100?random=3',
    initials: 'PS'
  },
  {
    id: '4',
    name: 'Amit Patel',
    company: 'InfraWorks',
    group: 'Team C',
    balance: -200.00,
    lastPayment: '2023-10-22',
    avatar: 'https://picsum.photos/100/100?random=4',
    initials: 'AP'
  },
  {
    id: '5',
    name: 'Sunita Devi',
    company: 'ConstructX',
    group: 'Team A',
    balance: 750.00,
    lastPayment: '2023-10-28',
    avatar: 'https://picsum.photos/100/100?random=5',
    initials: 'SD'
  },
  {
    id: '6',
    name: 'Vikram Rathore',
    company: 'BuildCo',
    group: 'Team B',
    balance: -150.00,
    lastPayment: '2023-10-27',
    avatar: 'https://picsum.photos/100/100?random=6',
    initials: 'VR'
  },
];

type Employee = typeof initialEmployees[0];

export default function EmployeesPage() {
  noStore();
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);

  const handleAddEmployee = (newEmployeeData: Omit<Employee, 'id' | 'balance' | 'lastPayment' | 'avatar' | 'initials'>) => {
    const newEmployee: Employee = {
      ...newEmployeeData,
      id: (employees.length + 1).toString(),
      balance: 0,
      lastPayment: new Date().toISOString().split('T')[0],
      avatar: `https://picsum.photos/100/100?random=${employees.length + 1}`,
      initials: newEmployeeData.name.split(' ').map(n => n[0]).join(''),
    };
    setEmployees(prevEmployees => [...prevEmployees, newEmployee]);
  };

  return (
    <div className="flex flex-col gap-6">
       <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline">Employees</h1>
          <p className="text-muted-foreground">Manage your workforce with ease.</p>
        </div>
        <AddEmployeeDialog onEmployeeAdded={handleAddEmployee} />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:max-w-sm">
                <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search employees by name, company..." className="pl-8" />
            </div>
            {/* Filters can go here */}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {employees.map(employee => (
              <Card key={employee.id} className="flex flex-col">
                <CardHeader className="flex flex-col items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={employee.avatar} alt={employee.name} data-ai-hint="person portrait" />
                    <AvatarFallback>{employee.initials}</AvatarFallback>
                  </Avatar>
                  <div className="text-center">
                    <CardTitle className="font-headline">{employee.name}</CardTitle>
                    <CardDescription>{employee.company} - {employee.group}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="text-center flex-grow">
                   <p className="text-sm text-muted-foreground">Current Balance</p>
                   <p className={`text-2xl font-bold ${employee.balance >= 0 ? 'text-foreground' : 'text-destructive'}`}>
                     ₹{Math.abs(employee.balance).toLocaleString('en-IN')}
                   </p>
                </CardContent>
                <CardFooter className="flex justify-center">
                  <Button variant="outline" asChild>
                    <Link href={`/employees/${employee.id}`}>View Profile</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
