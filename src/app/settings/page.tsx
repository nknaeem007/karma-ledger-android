
"use client";

import { useState, useEffect, useContext } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Palette, Upload, Download, Clock, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';

const accentColors = [
  { name: 'Cyan', hsl: '195 90% 50%' },
  { name: 'Blue', hsl: '221 83% 53%' },
  { name: 'Green', hsl: '142 71% 45%' },
  { name: 'Orange', hsl: '25 95% 53%' },
  { name: 'Purple', hsl: '262 83% 58%' },
  { name: 'Red', hsl: '0 84% 60%' },
  { name: 'Yellow', hsl: '48 96% 53%' },
  { name: 'Pink', hsl: '340 82% 52%' },
];

export type AutoBackupSettings = {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
};

export default function SettingsPage() {
    const { toast } = useToast();
    const { employees, transactions, restoreData, backupData } = useContext(EmployeeContext);
    const [theme, setTheme] = useState('system');
    const [accentColor, setAccentColor] = useState('195 90% 50%');

    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings>({
        enabled: false,
        frequency: 'weekly',
        time: '09:00',
    });

    // Load saved settings from local storage on mount
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'system';
        const savedColor = localStorage.getItem('accentColor') || '195 90% 50%';
        setTheme(savedTheme);
        setAccentColor(savedColor);

        const savedBackupSettings = localStorage.getItem('autoBackupSettings');
        if (savedBackupSettings) {
            setAutoBackupSettings(JSON.parse(savedBackupSettings));
        }
    }, []);
    
    // Apply theme and accent color to the document
    useEffect(() => {
        const root = window.document.documentElement;
        
        if (theme === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            root.classList.remove('light', 'dark');
            root.classList.add(systemTheme);
        } else {
            root.classList.remove('light', 'dark');
            root.classList.add(theme);
        }

        root.style.setProperty('--primary', accentColor);
        root.style.setProperty('--accent', accentColor);
        root.style.setProperty('--ring', accentColor);

    }, [theme, accentColor]);

    const handleThemeChange = (newTheme: string) => {
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        toast({
            title: 'Theme Updated',
            description: `Switched to ${newTheme} theme.`,
        });
    };

    const handleAccentColorChange = (newColor: string) => {
        setAccentColor(newColor);
        localStorage.setItem('accentColor', newColor);
         toast({
            title: 'Accent Color Updated',
            description: `The primary color has been changed.`,
        });
    };

    const handleBackup = () => {
        backupData();
        toast({
            title: 'Backup Successful',
            description: 'Your data has been downloaded.',
        });
    };

    const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') {
                    throw new Error('Failed to read file');
                }
                const data = JSON.parse(text);

                if (data.employees && data.transactions) {
                    restoreData(data.employees, data.transactions);
                    toast({
                        title: 'Restore Successful',
                        description: 'Your data has been restored from the backup file.',
                    });
                } else {
                    throw new Error('Invalid backup file format.');
                }
            } catch (error) {
                console.error('Restore error:', error);
                toast({
                    variant: 'destructive',
                    title: 'Restore Failed',
                    description: (error as Error).message || 'Could not restore data from the selected file.',
                });
            }
        };
        reader.onerror = () => {
             toast({
                variant: 'destructive',
                title: 'Restore Failed',
                description: 'Could not read the selected file.',
            });
        };
        reader.readAsText(file);

        // Reset file input to allow restoring the same file again
        event.target.value = '';
    };

    const handleAutoBackupSettingsChange = <K extends keyof AutoBackupSettings>(key: K, value: AutoBackupSettings[K]) => {
        setAutoBackupSettings(prev => ({ ...prev, [key]: value }));
    };

    const saveAutoBackupSettings = () => {
        localStorage.setItem('autoBackupSettings', JSON.stringify(autoBackupSettings));
        toast({
            title: 'Settings Saved',
            description: 'Your automatic backup settings have been updated.',
        });
         // Optionally, you could trigger a check immediately in the context
        window.dispatchEvent(new Event('storage'));
    };

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your account, theme, and application settings.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>Customize the look and feel of the application.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label>Theme</Label>
                        <p className="text-sm text-muted-foreground">Select the theme for the application.</p>
                         <RadioGroup
                            value={theme}
                            onValueChange={handleThemeChange}
                            className="grid max-w-md grid-cols-3 gap-8 pt-2"
                            >
                            <Label className="[&:has([data-state=checked])>div]:border-primary">
                                <RadioGroupItem value="light" className="sr-only" />
                                <div className="items-center rounded-md border-2 border-muted p-1 hover:border-accent">
                                <div className="space-y-2 rounded-sm bg-[#ecedef] p-2">
                                    <div className="space-y-2 rounded-md bg-white p-2 shadow-sm">
                                    <div className="h-2 w-[80px] rounded-lg bg-[#ecedef]" />
                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                    </div>
                                    <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
                                    <div className="h-4 w-4 rounded-full bg-[#ecedef]" />
                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                    </div>
                                    <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
                                    <div className="h-4 w-4 rounded-full bg-[#ecedef]" />
                                    <div className="h-2 w-[100px] rounded-lg bg-[#ecedef]" />
                                    </div>
                                </div>
                                </div>
                                <span className="block w-full p-2 text-center font-normal">
                                Light
                                </span>
                            </Label>
                            <Label className="[&:has([data-state=checked])>div]:border-primary">
                                <RadioGroupItem value="dark" className="sr-only" />
                                <div className="items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground">
                                <div className="space-y-2 rounded-sm bg-slate-950 p-2">
                                    <div className="space-y-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                    <div className="h-2 w-[80px] rounded-lg bg-slate-400" />
                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                    </div>
                                    <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                    <div className="h-4 w-4 rounded-full bg-slate-400" />
                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                    </div>
                                    <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
                                    <div className="h-4 w-4 rounded-full bg-slate-400" />
                                    <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                    </div>
                                </div>
                                </div>
                                <span className="block w-full p-2 text-center font-normal">
                                Dark
                                </span>
                            </Label>
                             <Label className="[&:has([data-state=checked])>div]:border-primary">
                                <RadioGroupItem value="system" className="sr-only" />
                                <div className="items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground">
                                    <div className="flex h-full items-center justify-center p-6">
                                        <Palette className="h-10 w-10 text-muted-foreground"/>
                                    </div>
                                </div>
                                <span className="block w-full p-2 text-center font-normal">
                                System
                                </span>
                            </Label>
                        </RadioGroup>
                    </div>

                    <div className="space-y-2">
                        <Label>Accent Color</Label>
                        <p className="text-sm text-muted-foreground">Select the primary color for UI elements.</p>
                        <div className="grid grid-cols-4 md:grid-cols-8 gap-4 pt-2">
                            {accentColors.map((color) => (
                                <Button
                                    key={color.name}
                                    variant="outline"
                                    size="icon"
                                    className={cn("h-12 w-12 rounded-full", accentColor === color.hsl && 'border-4 border-primary/80')}
                                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                                    onClick={() => handleAccentColorChange(color.hsl)}
                                >
                                    {accentColor === color.hsl && <Check className="h-5 w-5 text-primary-foreground" />}
                                    <span className="sr-only">{color.name}</span>
                                </Button>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Manual Backup & Restore</CardTitle>
                    <CardDescription>Save your data to a file or restore it from a backup.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-4">
                    <Button onClick={handleBackup} className="w-full sm:w-auto">
                        <Download className="mr-2 h-4 w-4" />
                        Backup Data
                    </Button>
                    <Button variant="outline" className="w-full sm:w-auto" asChild>
                       <Label>
                         <Upload className="mr-2 h-4 w-4" />
                         Restore Data
                         <input type="file" accept=".json" className="sr-only" onChange={handleRestore} />
                       </Label>
                    </Button>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Automatic Backup</CardTitle>
                    <CardDescription>Schedule automatic backups to a local file.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center space-x-2">
                        <Switch id="auto-backup-enabled" checked={autoBackupSettings.enabled} onCheckedChange={(checked) => handleAutoBackupSettingsChange('enabled', checked)} />
                        <Label htmlFor="auto-backup-enabled">Enable Automatic Backups</Label>
                    </div>

                    {autoBackupSettings.enabled && (
                        <div className="space-y-4">
                             <div>
                                <Label>Frequency</Label>
                                <RadioGroup
                                    value={autoBackupSettings.frequency}
                                    onValueChange={(value: 'daily' | 'weekly' | 'monthly') => handleAutoBackupSettingsChange('frequency', value)}
                                    className="flex space-x-4 pt-2"
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="daily" id="daily"/>
                                        <Label htmlFor="daily">Daily</Label>
                                    </div>
                                     <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="weekly" id="weekly"/>
                                        <Label htmlFor="weekly">Weekly</Label>
                                    </div>
                                     <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="monthly" id="monthly"/>
                                        <Label htmlFor="monthly">Monthly</Label>
                                    </div>
                                </RadioGroup>
                            </div>
                            <div>
                                <Label htmlFor="backup-time">Backup Time</Label>
                                 <div className="relative mt-2">
                                     <Clock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                     <Input 
                                        id="backup-time" 
                                        type="time" 
                                        className="pl-8 w-32" 
                                        value={autoBackupSettings.time} 
                                        onChange={(e) => handleAutoBackupSettingsChange('time', e.target.value)}
                                    />
                                </div>
                            </div>
                            <Button onClick={saveAutoBackupSettings}>
                                <Save className="mr-2 h-4 w-4" />
                                Save Auto-Backup Settings
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

