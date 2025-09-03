
"use client"

import { useState } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Shield, Key, FileUp, LogOut, Bell } from 'lucide-react';
import { Switch } from "@/components/ui/switch";
import { useToast } from '@/hooks/use-toast';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"


export default function SettingsPage() {
    noStore();
    const { toast } = useToast();

    // Account state
    const [name, setName] = useState('Admin User');
    const [email, setEmail] = useState('admin@example.com');
    
    // Security state
    const [twoFactor, setTwoFactor] = useState(false);

    // API Key State
    const [apiKey, setApiKey] = useState('');

    // Notifications state
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(false);

    const handleSaveChanges = () => {
        toast({ title: "Success", description: "Account information saved." });
    };
    
    const handleLogout = () => {
        toast({ title: "Logged Out", description: "You have been successfully logged out." });
    };

    const handleExportData = () => {
        toast({ title: "Exporting Data", description: "Your data is being exported and will be downloaded shortly." });
    };

    const generateApiKey = () => {
        const newKey = `sk_live_${[...Array(24)].map(() => Math.random().toString(36)[2]).join('')}`;
        setApiKey(newKey);
        toast({ title: "API Key Generated", description: "A new API key has been created." });
    };

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your account, theme, and application settings.</p>
            </div>
            
            <Accordion type="single" collapsible defaultValue="account" className="w-full">
              <AccordionItem value="account">
                <AccordionTrigger>
                   <div className="flex items-center gap-3">
                      <User className="h-5 w-5" />
                      <span className="font-semibold text-lg">Account</span>
                   </div>
                </AccordionTrigger>
                <AccordionContent>
                    <Card className="border-none shadow-none">
                      <CardHeader>
                        <CardDescription>Update your personal information and manage your account.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input id="name" value={name} onChange={e => setName(e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                        </div>
                      </CardContent>
                      <CardFooter className="border-t px-6 py-4 justify-between items-center">
                         <Button onClick={handleSaveChanges}>Save Changes</Button>
                         <Button variant="link" className="text-destructive" onClick={handleLogout}>
                            <LogOut className="mr-2 h-4 w-4"/> Log Out
                         </Button>
                      </CardFooter>
                    </Card>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="security">
                <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <Shield className="h-5 w-5" />
                      <span className="font-semibold text-lg">Data & Security</span>
                   </div>
                </AccordionTrigger>
                <AccordionContent>
                     <Card className="border-none shadow-none">
                        <CardHeader>
                            <CardDescription>Manage your data and enhance your account's security.</CardDescription>
                        </Header>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h4 className="font-medium">Two-Factor Authentication</h4>
                                    <p className="text-sm text-muted-foreground">Add an extra layer of security to your account.</p>
                                </div>
                                <Switch checked={twoFactor} onCheckedChange={setTwoFactor} aria-label="Toggle two-factor authentication" />
                            </div>
                             <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h4 className="font-medium">Backups</h4>
                                    <p className="text-sm text-muted-foreground">Export your data to a CSV file.</p>
                                </div>
                                <Button variant="outline" onClick={handleExportData}>
                                    <FileUp className="mr-2 h-4 w-4" /> Export Data
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </AccordionContent>
              </AccordionItem>

               <AccordionItem value="integrations">
                <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <Key className="h-5 w-5" />
                      <span className="font-semibold text-lg">Integrations & API</span>
                   </div>
                </AccordionTrigger>
                <AccordionContent>
                     <Card className="border-none shadow-none">
                        <CardHeader>
                            <CardDescription>Connect with third-party services and manage API keys.</CardDescription>
                        </Header>
                        <CardContent>
                            {apiKey ? (
                                <div className="flex items-center justify-between rounded-lg border p-3">
                                  <code className="text-sm font-mono truncate">{apiKey}</code>
                                  <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(apiKey).then(() => toast({title: "Copied!"}))}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg>
                                  </Button>
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <p>No active integrations.</p>
                                    <Button variant="link">Browse App Marketplace</Button>
                                </div>
                            )}
                        </CardContent>
                         <CardFooter className="border-t px-6 py-4">
                            <Button onClick={generateApiKey}>Generate New API Key</Button>                         </CardFooter>
                    </Card>
                </AccordionContent>
              </AccordionItem>

               <AccordionItem value="notifications">
                <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <Bell className="h-5 w-5" />
                      <span className="font-semibold text-lg">Notifications</span>
                   </div>
                </AccordionTrigger>
                <AccordionContent>
                     <Card className="border-none shadow-none">
                        <CardHeader>
                            <CardDescription>Manage how you receive notifications from the app.</CardDescription>
                        </Header>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h4 className="font-medium">Email Notifications</h4>
                                    <p className="text-sm text-muted-foreground">Receive updates and alerts via email.</p>
                                </div>
                                <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} aria-label="Toggle email notifications" />
                            </div>
                             <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h4 className="font-medium">Push Notifications</h4>
                                    <p className="text-sm text-muted-foreground">Get instant alerts on your devices.</p>
                                </div>
                                <Switch checked={pushNotifications} onCheckedChange={setPushNotifications} aria-label="Toggle push notifications" />
                            </div>
                        </CardContent>
                    </Card>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
        </div>
    );
}
