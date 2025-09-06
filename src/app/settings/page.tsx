
"use client";

import { useState, useEffect, useContext } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Palette, Upload, Download, Clock, Save, FileText, Building, Mail, Phone, MapPin, Printer, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';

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

const slipTemplates = [
    { id: 'template1', name: 'Modern', format: 'a4' as const, preview: 'https://placehold.co/210x297/DDEFFD/1E88E5?text=Modern' },
    { id: 'template2', name: 'Classic', format: 'a4' as const, preview: 'https://placehold.co/210x297/F3E5F5/8E24AA?text=Classic' },
    { id: 'template3', name: 'Minimal', format: 'a4' as const, preview: 'https://placehold.co/210x297/E8F5E9/43A047?text=Minimal' },
    { id: 'template4', name: 'Corporate', format: 'a4' as const, preview: 'https://placehold.co/210x297/E3F2FD/1976D2?text=Corporate' },
    { id: 'template5', name: 'Compact', format: 'thermal' as const, preview: 'https://placehold.co/150x210/FFF3E0/FB8C00?text=Compact' },
]

export type AutoBackupSettings = {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
};

export type CompanyDetails = {
    name: string;
    email: string;
    mobile1: string;
    mobile2: string;
    address: string;
}

type PrintFormat = 'a4' | 'thermal';

const DEFAULT_ICON = "/icon-192x192.png";

export default function SettingsPage() {
    const { toast } = useToast();
    const { restoreData, backupData } = useContext(EmployeeContext);
    const { theme, setTheme } = useTheme();
    const [accentColor, setAccentColor] = useState('195 90% 50%');
    const [slipTemplate, setSlipTemplate] = useState('template1');
    const [printFormat, setPrintFormat] = useState<PrintFormat>('a4');
    const [appIcon, setAppIcon] = useState(DEFAULT_ICON);

    const [companyDetails, setCompanyDetails] = useState<CompanyDetails>({
        name: '',
        email: '',
        mobile1: '',
        mobile2: '',
        address: '',
    });

    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings>({
        enabled: false,
        frequency: 'weekly',
        time: '09:00',
    });

    // Load saved settings from local storage on mount
    useEffect(() => {
        const savedColor = localStorage.getItem('accentColor') || '195 90% 50%';
        setAccentColor(savedColor);

        const savedBackupSettings = localStorage.getItem('autoBackupSettings');
        if (savedBackupSettings) {
            setAutoBackupSettings(JSON.parse(savedBackupSettings));
        }

        const savedTemplate = localStorage.getItem('paymentSlipTemplate') || 'template1';
        setSlipTemplate(savedTemplate);

        const templateDetails = slipTemplates.find(t => t.id === savedTemplate);
        setPrintFormat(templateDetails?.format || 'a4');


        const savedCompanyDetails = localStorage.getItem('companyDetails');
        if (savedCompanyDetails) {
            setCompanyDetails(JSON.parse(savedCompanyDetails));
        }

        const savedIcon = localStorage.getItem('pwa-icon-192');
        if (savedIcon) {
            setAppIcon(savedIcon);
        } else {
            // If no custom icon, maybe generate a default one based on theme
            // For now, we just use the placeholder.
            setAppIcon(DEFAULT_ICON);
        }

    }, []);
    
    // Apply accent color to the document
    useEffect(() => {
        const root = window.document.documentElement;
        root.style.setProperty('--primary', accentColor);
        root.style.setProperty('--accent', accentColor);
        root.style.setProperty('--ring', accentColor);

    }, [accentColor]);

    const handleAccentColorChange = (newColor: string) => {
        setAccentColor(newColor);
        localStorage.setItem('accentColor', newColor);
         toast({
            title: 'Accent Color Updated',
            description: `The primary color has been changed.`,
        });
    };

    const handleTemplateChange = (templateId: string) => {
        setSlipTemplate(templateId);
        localStorage.setItem('paymentSlipTemplate', templateId);
         toast({
            title: 'Template Updated',
            description: `Payment slips will now use the "${slipTemplates.find(t => t.id === templateId)?.name}" template.`,
        });
    };

    const handlePrintFormatChange = (format: PrintFormat) => {
        setPrintFormat(format);
        // Automatically select the first template of the chosen format
        const firstTemplateOfFormat = slipTemplates.find(t => t.format === format);
        if (firstTemplateOfFormat) {
            handleTemplateChange(firstTemplateOfFormat.id);
        }
    }

    const handleCompanyDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCompanyDetails(prev => ({...prev, [name]: value}));
    };
    
    const saveCompanyDetails = () => {
        localStorage.setItem('companyDetails', JSON.stringify(companyDetails));
        toast({
            title: 'Company Details Saved',
            description: 'Your company information has been updated.',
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

    const handleIconUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.type !== 'image/png') {
            toast({ variant: 'destructive', title: 'Invalid File Type', description: 'Please upload a PNG file.' });
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            
            const img = new window.Image();
            img.onload = () => {
                if (img.width !== 192 || img.height !== 192) {
                     // For simplicity, we can try to resize it.
                    const canvas = document.createElement('canvas');
                    canvas.width = 192;
                    canvas.height = 192;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        toast({ variant: 'destructive', title: 'Image Error', description: 'Could not process the image.' });
                        return;
                    }
                    ctx.drawImage(img, 0, 0, 192, 192);
                    const resizedDataUrl = canvas.toDataURL('image/png');
                    
                    localStorage.setItem('pwa-icon-192', resizedDataUrl);
                    setAppIcon(resizedDataUrl);
                    toast({ title: 'App Icon Updated', description: 'Icon was resized to 192x192. Reload the app to see changes.' });
                    window.location.reload();


                } else {
                    localStorage.setItem('pwa-icon-192', dataUrl);
                    setAppIcon(dataUrl);
                    toast({ title: 'App Icon Updated', description: 'The app icon has been changed. You may need to reinstall the PWA to see the change.' });
                    // Trigger a reload or a re-render of the layout to update the manifest link
                     window.location.reload();
                }
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    };

    const filteredTemplates = slipTemplates.filter(t => t.format === printFormat);

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your account, theme, and application settings.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Company Information</CardTitle>
                    <CardDescription>This information will be displayed on your payment slips.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Company Name</Label>
                        <Input id="name" name="name" value={companyDetails.name} onChange={handleCompanyDetailsChange} placeholder="Your Company Inc." />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email ID</Label>
                            <Input id="email" name="email" type="email" value={companyDetails.email} onChange={handleCompanyDetailsChange} placeholder="contact@company.com" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="mobile1">Mobile Number 1</Label>
                            <Input id="mobile1" name="mobile1" value={companyDetails.mobile1} onChange={handleCompanyDetailsChange} placeholder="e.g. +91 98765 43210" />
                        </div>
                     </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                             <Label htmlFor="mobile2">Mobile Number 2</Label>
                             <Input id="mobile2" name="mobile2" value={companyDetails.mobile2} onChange={handleCompanyDetailsChange} placeholder="Optional secondary number" />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="address">Company Address</Label>
                        <Textarea id="address" name="address" value={companyDetails.address} onChange={handleCompanyDetailsChange} placeholder="123 Business Rd, Suite 456, City, State, 789012" />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={saveCompanyDetails}>
                        <Save className="mr-2 h-4 w-4" />
                        Save Company Details
                    </Button>
                </CardFooter>
            </Card>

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
                            onValueChange={setTheme}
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
                    <CardTitle>App Icon</CardTitle>
                    <CardDescription>Customize the icon for the Progressive Web App (PWA).</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-center gap-6">
                    <Image 
                        src={appIcon}
                        alt="Current App Icon"
                        width={96}
                        height={96}
                        className="rounded-xl shadow-md"
                        unoptimized // Required for data URLs
                    />
                    <div className="flex-1 space-y-2">
                        <p className="text-sm text-muted-foreground">Upload a 192x192 PNG image to use as the app icon on your home screen.</p>
                         <Button variant="outline" asChild>
                           <Label>
                             <Upload className="mr-2 h-4 w-4" />
                             Upload Icon
                             <input type="file" accept="image/png" className="sr-only" onChange={handleIconUpload} />
                           </Label>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Payment Slip Templates</CardTitle>
                    <CardDescription>Choose a template for generating and printing payment slips.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="space-y-2">
                        <Label>Print Format</Label>
                        <p className="text-sm text-muted-foreground">Choose the paper size for printing.</p>
                        <RadioGroup
                            value={printFormat}
                            onValueChange={(value) => handlePrintFormatChange(value as PrintFormat)}
                            className="flex space-x-4 pt-2"
                        >
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="a4" id="a4"/>
                                <Label htmlFor="a4">A4 Page</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="thermal" id="thermal"/>
                                <Label htmlFor="thermal">80mm Thermal</Label>
                            </div>
                        </RadioGroup>
                    </div>
                    <div className="space-y-2">
                        <Label>Template Style</Label>
                        <p className="text-sm text-muted-foreground">Select a template for the chosen format.</p>
                        <RadioGroup
                            value={slipTemplate}
                            onValueChange={handleTemplateChange}
                            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 pt-2"
                        >
                            {filteredTemplates.map((template) => (
                                <Label 
                                    key={template.id} 
                                    htmlFor={template.id}
                                    className="block cursor-pointer rounded-lg border-2 border-muted bg-popover p-2 hover:border-accent has-[[data-state=checked]]:border-primary"
                                >
                                    <RadioGroupItem value={template.id} id={template.id} className="sr-only" />
                                    <Image 
                                        src={template.preview} 
                                        alt={`${template.name} Template Preview`} 
                                        width={150} 
                                        height={210}
                                        className="rounded-md object-cover"
                                        data-ai-hint="payment slip"
                                    />
                                    <span className="mt-2 block text-center text-sm font-medium">{template.name}</span>
                                </Label>
                            ))}
                        </RadioGroup>
                         {filteredTemplates.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground bg-muted/50 rounded-lg">
                                No templates available for this format.
                            </div>
                        )}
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

