
"use client";

import React, { createContext, useState, ReactNode } from 'react';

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
type NewEmployeeData = Omit<Employee, 'id' | 'balance' | 'lastPayment' | 'avatar' | 'initials'>;

interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => void;
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: initialEmployees,
    addEmployee: () => {},
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const [employees, setEmployees] = useState<Employee[]>(initialEmployees);

    const addEmployee = (newEmployeeData: NewEmployeeData) => {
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
        <EmployeeContext.Provider value={{ employees, addEmployee }}>
            {children}
        </EmployeeContext.Provider>
    );
};
