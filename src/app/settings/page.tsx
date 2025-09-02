import { unstable_noStore as noStore } from 'next/cache';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function SettingsPage() {
    noStore();
    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your application settings.</p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Under Construction</CardTitle>
                    <CardDescription>This page is currently under construction.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>More settings and options will be available here soon. You will be able to manage your account, theme, backups, security, and integrations.</p>
                </CardContent>
            </Card>
        </div>
    )
}
