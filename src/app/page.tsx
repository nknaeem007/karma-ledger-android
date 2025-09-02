import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import {
  Plus,
  ArrowUpRight,
  Users,
  FileText,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const transactions = [
  {
    name: 'Ramesh Kumar',
    avatar: 'https://picsum.photos/100/100?random=1',
    initials: 'RK',
    type: 'Credit',
    amount: 2500,
    date: '2023-10-25',
    note: 'Weekly Salary',
  },
  {
    name: 'Suresh Singh',
    avatar: 'https://picsum.photos/100/100?random=2',
    initials: 'SS',
    type: 'Debit',
    amount: 500,
    date: '2023-10-24',
    note: 'Advance Payment',
  },
  {
    name: 'Priya Sharma',
    avatar: 'https://picsum.photos/100/100?random=3',
    initials: 'PS',
    type: 'Credit',
    amount: 3000,
    date: '2023-10-23',
    note: 'Project Bonus',
  },
  {
    name: 'Amit Patel',
    avatar: 'https://picsum.photos/100/100?random=4',
    initials: 'AP',
    type: 'Credit',
    amount: 2500,
    date: '2023-10-22',
    note: 'Weekly Salary',
  },
    {
    name: 'Ramesh Kumar',
    avatar: 'https://picsum.photos/100/100?random=1',
    initials: 'RK',
    type: 'Debit',
    amount: 200,
    date: '2023-10-21',
    note: 'Expense Claim',
  },
];

export default function DashboardPage() {
  noStore();
  return (
    <div className="relative flex flex-col gap-4 pb-16">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">42</div>
            <p className="text-xs text-muted-foreground">+2 since last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
            <span className="text-lg font-bold text-muted-foreground">₹</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,25,430.50</div>
            <p className="text-xs text-muted-foreground">+18.2% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Advances Given</CardTitle>
             <span className="text-lg font-bold text-muted-foreground">₹</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15,200.00</div>
            <p className="text-xs text-muted-foreground">-5.1% from last month</p>
          </CardContent>
        </Card>
         <Card className="bg-primary text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle>All Employees</CardTitle>
            <CardDescription className="text-primary-foreground/80">View, manage, and search all employees.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" asChild className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                <Link href="/employees">
                View All
                <ArrowUpRight className="h-4 w-4 ml-2" />
                </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>A list of recent financial transactions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="week">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 mb-4">
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="year">Year</TabsTrigger>
              <TabsTrigger value="custom">Custom</TabsTrigger>
            </TabsList>
            <TabsContent value="week">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-center">Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="hidden sm:table-cell">Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={transaction.avatar} alt={transaction.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{transaction.initials}</AvatarFallback>
                          </Avatar>
                          <div className="font-medium">{transaction.name}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={transaction.type === 'Credit' ? 'secondary' : 'destructive'}>
                          {transaction.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">₹{transaction.amount.toLocaleString('en-IN')}</TableCell>
                      <TableCell className="hidden md:table-cell">{transaction.date}</TableCell>
                      <TableCell className="hidden sm:table-cell">{transaction.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

       <div className="fixed bottom-6 right-6 z-40">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="rounded-full w-14 h-14 shadow-lg" size="icon">
              <Plus className="h-6 w-6" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="mb-2">
            <DropdownMenuItem>
              <Users className="mr-2 h-4 w-4" />
              <span>Add Employee</span>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <FileText className="mr-2 h-4 w-4" />
              <span>New Payment Slip</span>
            </DropdownMenuItem>
             <DropdownMenuItem>
              <WalletIcon className="mr-2 h-4 w-4" />
              <span>New Transaction</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
