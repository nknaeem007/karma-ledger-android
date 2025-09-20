
"use client";

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, Sector } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EmployeeContext } from '@/context/EmployeeContext';
import { useTheme } from 'next-themes';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { format, startOfMonth, subMonths } from 'date-fns';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

function AnalyzePageComponent() {
    const { transactions, employees } = React.useContext(EmployeeContext);
    const { theme } = useTheme();

    const totals = React.useMemo(() => {
        const totalCredit = transactions
            .filter(t => t.type === 'Credit')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalDebit = transactions
            .filter(t => t.type === 'Debit')
            .reduce((sum, t) => sum + t.amount, 0);
        return { totalCredit, totalDebit };
    }, [transactions]);

    const monthlyData = React.useMemo(() => {
        const last6Months = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i));
        
        const data = last6Months.map(monthDate => {
            const monthStart = startOfMonth(monthDate);
            const monthKey = format(monthStart, 'MMM yyyy');

            const monthTransactions = transactions.filter(t => format(new Date(t.date), 'MMM yyyy') === monthKey);
            
            const credit = monthTransactions.filter(t => t.type === 'Credit').reduce((sum, t) => sum + t.amount, 0);
            const debit = monthTransactions.filter(t => t.type === 'Debit').reduce((sum, t) => sum + t.amount, 0);

            return {
                name: format(monthStart, 'MMM'),
                Credit: credit,
                Debit: debit,
            };
        });

        return data;

    }, [transactions]);
    
    const employeeTransactionVolume = React.useMemo(() => {
        const volumeMap = new Map<string, number>();
        transactions.forEach(t => {
            volumeMap.set(t.employeeId, (volumeMap.get(t.employeeId) || 0) + 1);
        });

        return Array.from(volumeMap.entries())
            .map(([employeeId, count]) => {
                const employee = employees.find(e => e.id === employeeId);
                return {
                    name: employee?.name.split(' ')[0] || 'Unknown', // Use only first name
                    value: count
                }
            })
            .sort((a,b) => b.value - a.value)
            .slice(0, 6);
            
    }, [transactions, employees]);
    
    const employeeDebitData = React.useMemo(() => {
        return employees.map(employee => ({
            name: employee.name,
            value: Math.abs(employee.balance < 0 ? employee.balance : 0)
        })).filter(e => e.value > 0).sort((a, b) => b.value - a.value).slice(0, 6);
    }, [employees]);
    
    const chartConfig: ChartConfig = React.useMemo(() => ({
        Credit: {
            label: 'Credit',
            color: 'hsl(var(--chart-2))',
        },
        Debit: {
            label: 'Debit',
            color: 'hsl(var(--chart-5))',
        }
    }), []);

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h1 className="text-2xl font-bold font-headline">Analysis</h1>
                <p className="text-sm text-muted-foreground">Visual insights into your financial data.</p>
            </div>
            
             <Card>
                <CardContent className="p-3 flex justify-around items-center">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-green-500/20 rounded-md">
                           <TrendingUp className="h-4 w-4 text-green-600" />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Total Credit</p>
                            <p className="text-base font-bold text-green-600">₹{totals.totalCredit.toLocaleString('en-IN')}</p>
                        </div>
                    </div>
                    <Separator orientation="vertical" className="h-10"/>
                    <div className="flex items-center gap-2">
                         <div className="p-2 bg-red-500/20 rounded-md">
                           <TrendingDown className="h-4 w-4 text-red-600" />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Total Debit</p>
                            <p className="text-base font-bold text-red-600">₹{totals.totalDebit.toLocaleString('en-IN')}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="p-4">
                    <CardTitle>Monthly Credit vs Debit</CardTitle>
                    <CardDescription>Comparison over the last 6 months.</CardDescription>
                </CardHeader>
                <CardContent className="pl-0 pr-4">
                   <ChartContainer config={chartConfig} className="w-full h-[180px] sm:h-[250px]">
                        <BarChart data={monthlyData}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{fontSize: 10}} />
                            <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `₹${Number(value)/1000}k`} tick={{fontSize: 10}} width={40} />
                            <Tooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="dot" />}
                            />
                            <Legend wrapperStyle={{fontSize: '12px'}}/>
                            <Bar dataKey="Credit" fill="var(--color-Credit)" radius={4} />
                            <Bar dataKey="Debit" fill="var(--color-Debit)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                 <Card>
                    <CardHeader className="p-4">
                        <CardTitle>Top 6 Employee Debits</CardTitle>
                        <CardDescription>Highest outstanding debit balance.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={{}} className="w-full h-[180px] sm:h-[250px]">
                            <PieChart>
                                <Tooltip content={<ChartTooltipContent nameKey="name" />} />
                                <Pie
                                    data={employeeDebitData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={60}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                    nameKey="name"
                                    labelLine={false}
                                    label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                                        const RADIAN = Math.PI / 180;
                                        const radius = innerRadius + (outerRadius - innerRadius) * 1.3;
                                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                        const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                        return (
                                        <text x={x} y={y} fill="currentColor" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-[10px] fill-foreground">
                                            {employeeDebitData[index].name.split(' ')[0]} ({(percent * 100).toFixed(0)}%)
                                        </text>
                                        );
                                    }}
                                >
                                     {employeeDebitData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="p-4">
                        <CardTitle>Top 6 Employee Transaction Volume</CardTitle>
                        <CardDescription>Employees with the most transactions.</CardDescription>
                    </CardHeader>
                    <CardContent className="pl-0 pr-4">
                        <ChartContainer config={{}} className="w-full h-[180px] sm:h-[250px]">
                             <BarChart data={employeeTransactionVolume} layout="vertical" margin={{ left: 10, right: 10 }}>
                                <CartesianGrid horizontal={false} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={70} tick={{fontSize: 10}} />
                                <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent />} />
                                <Bar dataKey="value" name="Transactions" fill="var(--color-Credit)" radius={4} />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

const MemoizedAnalyzePageComponent = React.memo(AnalyzePageComponent);
MemoizedAnalyzePageComponent.displayName = "AnalyzePageComponent";

export default MemoizedAnalyzePageComponent;
