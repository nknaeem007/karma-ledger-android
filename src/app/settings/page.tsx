
"use client"

import { useState, useEffect } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Paintbrush, User, Shield, Key, FileUp, Palette, Smartphone, Laptop, LogOut, Bell, Check, Copy } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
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

    // Theme state
    const [theme, setTheme] = useState('dark');
    const [accentColor, setAccentColor] = useState('195 90% 50%');
    
    // Security state
    const [twoFactor, setTwoFactor] = useState(false);

    // API Key State
    const [apiKey, setApiKey] = useState('');

    // Notifications state
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(false);

    // Load theme from localStorage on initial render
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        const savedColor = localStorage.getItem('accentColor') || '195 90% 50%';
        setTheme(savedTheme);
        setAccentColor(savedColor);
    }, []);

    // Apply theme and accent color when they change
    useEffect(() => {
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    useEffect(() => {
        document.documentElement.style.setProperty('--primary', accentColor);
        document.documentElement.style.setProperty('--accent', accentColor);
        document.documentElement.style.setProperty('--ring', accentColor);
        localStorage.setItem('accentColor', accentColor);
    }, [accentColor]);


    const handleSaveChanges = () => {
        toast({ title: "Success", description: "Account information saved." });
    };
    
    const handleLogout = () => {
        toast({ title: "Logged Out", description: "You have been successfully logged out." });
    };
    
    const handleApplyTheme = () => {
        toast({ title: "Theme Applied", description: "Your new theme settings have been saved." });
    };

    const handleExportData = () => {
        toast({ title: "Exporting Data", description: "Your data is being exported and will be downloaded shortly." });
    };

    const generateApiKey = () => {
        const newKey = `sk_live_${[...Array(24)].map(() => Math.random().toString(36)[2]).join('')}`;
        setApiKey(newKey);
        toast({ title: "API Key Generated", description: "A new API key has been created." });
    };

    const copyApiKey = () => {
        if (!apiKey) return;
        navigator.clipboard.writeText(apiKey);
        toast({ title: "Copied!", description: "API key copied to clipboard." });
    };

    const accentColors = [
      { name: 'Cyan', value: '195 90% 50%' },
      { name: 'Red', value: '0 72% 51%' },
      { name: 'Green', value: '142 71% 45%' },
      { name: 'Yellow', value: '38 92% 50%' },
      { name: 'Blue', value: '221 83% 53%'},
    ];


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

              <AccordionItem value="theme">
                 <AccordionTrigger>
                   <div className="flex items-center gap-3">
                      <Palette className="h-5 w-5" />
                      <span className="font-semibold text-lg">Theme</span>
                   </div>
                </AccordionTrigger>
                <AccordionContent>
                   <Card className="border-none shadow-none">
                     <CardHeader>
                        <CardDescription>Customize the look and feel of your application.</CardDescription>
                     </CardHeader>
                     <CardContent className="space-y-4">
                       <div className="flex items-center justify-between rounded-lg border p-4">
                          <div>
                            <h4 className="font-medium">Appearance</h4>
                            <p className="text-sm text-muted-foreground">Select your preferred theme.</p>
                          </div>
                           <div className="flex items-center gap-2">
                              <Button variant={theme === 'light' ? 'default' : 'outline'} size="icon" aria-label="Light theme" onClick={() => setTheme('light')}>
                                 <Laptop className="h-5 w-5" />
                              </Button>
                              <Button variant={theme === 'dark' ? 'default' : 'outline'} size="icon" aria-label="Dark theme" onClick={() => setTheme('dark')}>
                                 <Smartphone className="h-5 w-5" />
                              </Button>
                           </div>
                       </div>
                        <div className="space-y-2">
                           <Label>Accent Color</Label>
                           <div className="flex gap-2 pt-2">
                            {accentColors.map(color => (
                                <Button key={color.name} variant="outline" className="h-8 w-8 rounded-full p-0" style={{backgroundColor: `hsl(${color.value})`}} onClick={() => setAccentColor(color.value)}>
                                  {accentColor === color.value && <Check className="h-4 w-4 text-white" />}
                                </Button>
                            ))}
                           </div>
                        </div>
                     </CardContent>
                     <CardFooter className="border-t px-6 py-4">
                        <Button onClick={handleApplyTheme}>Apply Theme</Button>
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
                        </CardHeader>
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
                        </CardHeader>
                        <CardContent>
                            {apiKey ? (
                                <div className="flex items-center justify-between rounded-lg border p-3">
                                  <code className="text-sm font-mono truncate">{apiKey}</code>
                                  <Button variant="ghost" size="icon" onClick={copyApiKey}>
                                    <Copy className="h-4 w-4" />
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
                            <Button onClick={generateApiKey}>Generate New API Key</Button>
                         </CardFooter>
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
                        </CardHeader>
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
    )
}

    