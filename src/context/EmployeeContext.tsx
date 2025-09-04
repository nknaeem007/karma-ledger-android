
"use client";

import React, { createContext, useState, ReactNode, useEffect } from 'react';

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

const initialTransactions = [
    { id: 't1', employeeId: '1', type: 'Credit' as const, amount: 2500, date: '2024-05-20T10:00:00.000Z', note: 'Weekly Salary' },
    { id: 't2', employeeId: '1', type: 'Debit' as const, amount: 500, date: '2024-05-22T14:30:00.000Z', note: 'Advance for tools' },
    { id: 't3', employeeId: '2', type: 'Credit' as const, amount: 2500, date: '2024-05-13T10:00:00.000Z', note: 'Weekly Salary' },
    { id: 't4', employeeId: '4', type: 'Debit' as const, amount: 150, date: '2024-05-15T12:00:00.000Z', note: 'Lunch expense' },
];


export type Employee = typeof initialEmployees[0];
type NewEmployeeData = Omit<Employee, 'id' | 'balance' | 'lastPayment' | 'avatar' | 'initials'>;
export type Transaction = {
    id: string;
    employeeId: string;
    type: 'Credit' | 'Debit';
    amount: number;
    date: string;
    note: string;
    attachment?: any;
};
export type NewTransactionData = Omit<Transaction, 'id' | 'date'> & { date?: string };


interface EmployeeContextType {
    employees: Employee[];
    addEmployee: (employeeData: NewEmployeeData) => void;
    transactions: Transaction[];
    addTransaction: (transactionData: NewTransactionData) => void;
    restoreData: (employees: Employee[], transactions: Transaction[]) => void;
}

export const EmployeeContext = createContext<EmployeeContextType>({
    employees: [],
    addEmployee: () => {},
    transactions: [],
    addTransaction: () => {},
    restoreData: () => {},
});

export const EmployeeProvider = ({ children }: { children: ReactNode }) => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        try {
            const storedEmployees = localStorage.getItem('employees');
            const storedTransactions = localStorage.getItem('transactions');

            if (storedEmployees && storedTransactions) {
                setEmployees(JSON.parse(storedEmployees));
                setTransactions(JSON.parse(storedTransactions));
            } else {
                setEmployees(initialEmployees);
                setTransactions(initialTransactions);
            }
        } catch (error) {
            console.error("Failed to load data from localStorage", error);
            setEmployees(initialEmployees);
            setTransactions(initialTransactions);
        }
        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if(isLoaded) {
            localStorage.setItem('employees', JSON.stringify(employees));
            localStorage.setItem('transactions', JSON.stringify(transactions));
        }
    }, [employees, transactions, isLoaded]);

    const addEmployee = (newEmployeeData: NewEmployeeData) => {
        const newEmployee: Employee = {
            ...newEmployeeData,
            id: 'e' + (Math.random().toString(36).substr(2, 9)),
            balance: 0,
            lastPayment: new Date().toISOString().split('T')[0],
            avatar: `https://picsum.photos/100/100?random=${employees.length + 1}`,
            initials: newEmployeeData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
        };
        setEmployees(prevEmployees => [...prevEmployees, newEmployee]);
    };

    const addTransaction = (transactionData: NewTransactionData) => {
        const newTransaction: Transaction = {
            ...transactionData,
            id: `t${Math.random().toString(36).substr(2, 9)}`,
            date: transactionData.date || new Date().toISOString(),
        };

        setTransactions(prevTransactions => [...prevTransactions, newTransaction].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));

        setEmployees(prevEmployees => 
            prevEmployees.map(emp => {
                if (emp.id === transactionData.employeeId) {
                    const newBalance = transactionData.type === 'Credit' 
                        ? emp.balance + transactionData.amount
                        : emp.balance - transactionData.amount;
                    return { ...emp, balance: newBalance };
                }
                return emp;
            })
        );
    };

    const restoreData = (newEmployees: Employee[], newTransactions: Transaction[]) => {
        setEmployees(newEmployees);
        setTransactions(newTransactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    };

    const value = { employees, addEmployee, transactions, addTransaction, restoreData };

    return (
        <EmployeeContext.Provider value={value}>
            {isLoaded ? children : null /* Or a loading spinner */}
        </EmployeeContext.Provider>
    );
};
