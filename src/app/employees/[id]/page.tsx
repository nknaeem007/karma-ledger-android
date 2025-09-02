import { unstable_noStore as noStore } from 'next/cache';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function EmployeeDetailPage({ params }: { params: { id: string } }) {
    noStore();
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
                <Avatar className="h-24 w-24">
                    <AvatarImage src={`https://picsum.photos/200?random=${params.id}`} alt="Employee" data-ai-hint="person portrait"/>
                    <AvatarFallback>EMP</AvatarFallback>
                </Avatar>
                <div>
                    <h1 className="text-3xl font-bold font-headline">Employee Profile</h1>
                    <p className="text-muted-foreground">Details for employee ID: {params.id}</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Under Construction</CardTitle>
                    <CardDescription>This page is currently under construction.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>The full employee profile with transactions, payment slips, and documents will be displayed here.</p>
                </CardContent>
            </Card>
        </div>
    )
}
