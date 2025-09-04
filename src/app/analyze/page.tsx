
"use client";

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, Sector } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EmployeeContext } from '@/context/EmployeeContext';
import { useTheme } from 'next-themes';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { format, startOfMonth, subMonths } from 'date-fns';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const renderActiveShape = (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="text-sm">
        {payload.name}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 6}
        outerRadius={outerRadius + 10}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="hsl(var(--foreground))" className="text-xs">{`₹${value.toLocaleString()}`}</text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="hsl(var(--muted-foreground))" className="text-xs">
        {`(${(percent * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};


export default function AnalyzePage() {
    const { transactions, employees } = React.useContext(EmployeeContext);
    const [activeIndex, setActiveIndex] = React.useState(0);
    const { theme } = useTheme();

    const onPieEnter = (_: any, index: number) => {
        setActiveIndex(index);
    };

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
                    name: employee?.name || 'Unknown',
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
    
    const chartConfig: ChartConfig = {
        Credit: {
            label: 'Credit',
            color: 'hsl(var(--chart-2))',
        },
        Debit: {
            label: 'Debit',
            color: 'hsl(var(--chart-5))',
        }
    } satisfies ChartConfig;
    
    const pieChartLabelColor = theme === 'dark' ? '#fff' : '#000';

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-3xl font-bold font-headline">Analysis</h1>
                <p className="text-muted-foreground">Visual insights into your financial data.</p>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Monthly Credit vs Debit</CardTitle>
                    <CardDescription>Comparison of total credits and debits over the last 6 months.</CardDescription>
                </CardHeader>
                <CardContent>
                   <ChartContainer config={chartConfig} className="w-full h-[300px]">
                        <BarChart data={monthlyData}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{fontSize: 12}} />
                            <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `₹${Number(value)/1000}k`} tick={{fontSize: 12}} />
                            <Tooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="dot" />}
                            />
                            <Legend />
                            <Bar dataKey="Credit" fill="var(--color-Credit)" radius={4} />
                            <Bar dataKey="Debit" fill="var(--color-Debit)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Top 6 Employee Debits</CardTitle>
                        <CardDescription>Employees with the highest outstanding debit balance.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={{}} className="w-full h-[300px]">
                            <PieChart>
                                <Pie
                                    activeIndex={activeIndex}
                                    activeShape={renderActiveShape}
                                    data={employeeDebitData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                    onMouseEnter={onPieEnter}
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
                    <CardHeader>
                        <CardTitle>Top 6 Employee Transaction Volume</CardTitle>
                        <CardDescription>Employees with the most transactions.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={{}} className="w-full h-[300px]">
                             <BarChart data={employeeTransactionVolume} layout="vertical" margin={{ left: 20 }}>
                                <CartesianGrid horizontal={false} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={100} tick={{fontSize: 12}} />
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
