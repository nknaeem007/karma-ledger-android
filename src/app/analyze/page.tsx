
"use client";

import * as React from 'react';
import { Bar, Cell, Legend, Pie, PieChart, Sector, Tooltip, XAxis, YAxis, ResponsiveContainer, CartesianGrid, BarChart } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useTheme } from 'next-themes';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { format, startOfMonth, subMonths } from 'date-fns';
import { TrendingDown, TrendingUp, Award } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useTransactionContext } from '@/context/TransactionContext';
import { useEmployeeContext } from '@/context/EmployeeContext';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { useSettingsContext } from '@/context/SettingsContext';
import { useIsMobile } from '@/hooks/use-mobile';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AnalyzePageComponent = () => {
    const { transactions } = useTransactionContext();
    const { employees } = useEmployeeContext();
    const { paymentSlips } = usePaymentSlipContext();
    const { creditCategories, debitCategories } = useSettingsContext();
    const { theme } = useTheme();
    const isMobile = useIsMobile();

    const totals = React.useMemo(() => {
        const totalCredit = transactions
            .filter(t => t.type === 'Credit' && !t.isDiscarded)
            .reduce((sum, t) => sum + t.amount, 0);
        const totalDebit = transactions
            .filter(t => t.type === 'Debit' && !t.isDiscarded)
            .reduce((sum, t) => sum + t.amount, 0);
        const totalBonus = paymentSlips
            .filter(slip => slip.data.bonus && slip.data.bonus.amount > 0)
            .reduce((sum, slip) => sum + (slip.data.bonus?.amount || 0), 0)
        return { totalCredit, totalDebit, totalBonus };
    }, [transactions, paymentSlips]);

    const monthlyData = React.useMemo(() => {
        const last6Months = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i));
        
        const data = last6Months.map(monthDate => {
            const monthStart = startOfMonth(monthDate);
            const monthKey = format(monthStart, 'MMM yyyy');

            const monthTransactions = transactions.filter(t => !t.isDiscarded && format(new Date(t.date), 'MMM yyyy') === monthKey);
            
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
        transactions.filter(t => !t.isDiscarded).forEach(t => {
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

    const topBonusEmployees = React.useMemo(() => {
        const bonusMap = new Map<string, number>();
        paymentSlips.forEach(slip => {
            if (slip.data.bonus && slip.data.bonus.amount > 0) {
                 bonusMap.set(slip.data.employee.id, (bonusMap.get(slip.data.employee.id) || 0) + slip.data.bonus.amount);
            }
        });

        return Array.from(bonusMap.entries())
            .map(([employeeId, totalBonus]) => {
                const employee = employees.find(e => e.id === employeeId);
                return { name: employee?.name || 'Unknown', value: totalBonus };
            })
            .sort((a, b) => b.value - a.value)
            .slice(0, 6);
    }, [paymentSlips, employees]);
    
    const specialCategories = React.useMemo(() => 
        [...creditCategories, ...debitCategories].filter(c => c.isSpecial)
    , [creditCategories, debitCategories]);

    const specialCategoryData = React.useMemo(() => {
        const categoryMap = new Map<string, {name: string, value: number}>();
        
        transactions.forEach(t => {
            if (t.isDiscarded) return;
            const category = specialCategories.find(sc => sc.id === t.categoryId);
            if (category) {
                const existing = categoryMap.get(category.id) || { name: category.name, value: 0 };
                categoryMap.set(category.id, { ...existing, value: existing.value + t.amount });
            }
        });

        return Array.from(categoryMap.values()).sort((a, b) => b.value - a.value);

    }, [transactions, specialCategories]);
    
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

    const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name }: any) => {
        const RADIAN = Math.PI / 180;
        // Position label further away on desktop, closer on mobile
        const radius = isMobile 
            ? outerRadius + 15
            : innerRadius + (outerRadius - innerRadius) * 1.3;
        
        const x = cx + radius * Math.cos(-midAngle * RADIAN);
        const y = cy + radius * Math.sin(-midAngle * RADIAN);

        const text = isMobile
            ? `${(percent * 100).toFixed(0)}%`
            : `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`;

        return (
            <text x={x} y={y} fill="currentColor" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-[10px] sm:text-xs fill-foreground">
                {text}
            </text>
        );
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-2xl md:text-3xl font-bold font-headline">Analysis</CardTitle>
                <CardDescription className="text-sm md:text-base text-muted-foreground">Visual insights into your financial data.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 md:space-y-6">
                <Card>
                    <CardContent className="p-3 md:p-4 flex flex-col sm:flex-row justify-around items-stretch sm:items-center gap-3">
                        <div className="flex items-center gap-2 md:gap-3 flex-1">
                            <div className="p-2 md:p-3 bg-green-500/20 rounded-md">
                            <TrendingUp className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
                            </div>
                            <div>
                                <p className="text-xs md:text-sm text-muted-foreground">Total Credit</p>
                                <p className="text-base md:text-lg font-bold text-green-600">₹{totals.totalCredit.toLocaleString('en-IN')}</p>
                            </div>
                        </div>
                        <Separator orientation="vertical" className="h-auto hidden sm:block"/>
                         <Separator className="sm:hidden"/>
                        <div className="flex items-center gap-2 md:gap-3 flex-1">
                            <div className="p-2 md:p-3 bg-red-500/20 rounded-md">
                            <TrendingDown className="h-5 w-5 md:h-6 md:w-6 text-red-600" />
                            </div>
                            <div>
                                <p className="text-xs md:text-sm text-muted-foreground">Total Debit</p>
                                <p className="text-base md:text-lg font-bold text-red-600">₹{totals.totalDebit.toLocaleString('en-IN')}</p>
                            </div>
                        </div>
                        <Separator orientation="vertical" className="h-auto hidden sm:block"/>
                        <Separator className="sm:hidden"/>
                        <div className="flex items-center gap-2 md:gap-3 flex-1">
                            <div className="p-2 md:p-3 bg-yellow-500/20 rounded-md">
                            <Award className="h-5 w-5 md:h-6 md:w-6 text-yellow-600" />
                            </div>
                            <div>
                                <p className="text-xs md:text-sm text-muted-foreground">Total Bonus</p>
                                <p className="text-base md:text-lg font-bold text-yellow-600">₹{totals.totalBonus.toLocaleString('en-IN')}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="p-4 md:p-6">
                        <CardTitle>Monthly Credit vs Debit</CardTitle>
                        <CardDescription>Comparison over the last 6 months.</CardDescription>
                    </CardHeader>
                    <CardContent className="pl-0 pr-2 sm:pr-4 md:pr-6">
                    <ChartContainer config={chartConfig} className="w-full h-[250px] md:h-[300px]">
                            <BarChart data={monthlyData}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{fontSize: 12}} />
                                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `₹${Number(value)/1000}k`} tick={{fontSize: 12}} width={50} />
                                <Tooltip
                                    cursor={false}
                                    content={<ChartTooltipContent indicator="dot" />}
                                />
                                <Legend wrapperStyle={{fontSize: '14px'}}/>
                                <Bar dataKey="Credit" fill="var(--color-Credit)" radius={4} />
                                <Bar dataKey="Debit" fill="var(--color-Debit)" radius={4} />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                    <Card>
                        <CardHeader className="p-4 md:p-6">
                            <CardTitle>Top 6 Employee Debits</CardTitle>
                            <CardDescription>Highest outstanding debit balance.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={{}} className="w-full h-[250px] md:h-[300px]">
                                <PieChart>
                                    <Tooltip content={<ChartTooltipContent nameKey="name" />} />
                                    <Pie
                                        data={employeeDebitData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={isMobile ? 30 : 50}
                                        outerRadius={isMobile ? 50 : 80}
                                        fill="#8884d8"
                                        paddingAngle={5}
                                        dataKey="value"
                                        nameKey="name"
                                        labelLine={false}
                                        label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => renderCustomizedLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name: employeeDebitData[index].name })}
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
                        <CardHeader className="p-4 md:p-6">
                            <CardTitle>Top 6 Employee Transaction Volume</CardTitle>
                            <CardDescription>Employees with the most transactions.</CardDescription>
                        </CardHeader>
                        <CardContent className="pl-0 pr-2 sm:pr-4 md:pr-6">
                            <ChartContainer config={{}} className="w-full h-[250px] md:h-[300px]">
                                <BarChart data={employeeTransactionVolume} layout="vertical" margin={{ left: 10, right: 10 }}>
                                    <CartesianGrid horizontal={false} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={80} tick={{fontSize: 12}} />
                                    <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent />} />
                                    <Bar dataKey="value" name="Transactions" fill="var(--color-Credit)" radius={4} />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                    <Card>
                        <CardHeader className="p-4 md:p-6">
                            <CardTitle>Top 6 Employees by Bonus</CardTitle>
                            <CardDescription>Highest bonus amounts received.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={{}} className="w-full h-[250px] md:h-[300px]">
                                <PieChart>
                                    <Tooltip content={<ChartTooltipContent nameKey="name" />} />
                                    <Pie
                                        data={topBonusEmployees}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={isMobile ? 30 : 50}
                                        outerRadius={isMobile ? 50 : 80}
                                        fill="#ffc658"
                                        paddingAngle={5}
                                        dataKey="value"
                                        nameKey="name"
                                        labelLine={false}
                                        label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => renderCustomizedLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name: topBonusEmployees[index].name })}
                                    >
                                        {topBonusEmployees.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="p-4 md:p-6">
                            <CardTitle>Special Category Breakdown</CardTitle>
                            <CardDescription>Distribution of transactions in special categories.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={{}} className="w-full h-[250px] md:h-[300px]">
                                <PieChart>
                                    <Tooltip content={<ChartTooltipContent nameKey="name" />} />
                                    <Pie
                                        data={specialCategoryData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={isMobile ? 30 : 50}
                                        outerRadius={isMobile ? 50 : 80}
                                        fill="#82ca9d"
                                        paddingAngle={5}
                                        dataKey="value"
                                        nameKey="name"
                                        labelLine={false}
                                        label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => renderCustomizedLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name: specialCategoryData[index].name })}
                                    >
                                        {specialCategoryData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
};
export default React.memo(AnalyzePageComponent);

    