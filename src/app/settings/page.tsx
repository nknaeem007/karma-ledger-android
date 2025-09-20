

"use client";

import * as React from 'react';
import { useState, useEffect, useContext, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useGoogleLogin } from '@react-oauth/google';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Upload, Download, Clock, Save, Building, Mail, Phone, MapPin, PlusCircle, Trash2, Edit, Tag, icons, Search, AlertTriangle, Smartphone, Palette, LayoutTemplate, Shield, Database, Tags, Eye, KeyRound, HelpCircle, FileUp, LogOut, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Input } from '@/components/ui/input';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { AutoBackupSettings, CompanyDetails, TransactionCategory, NewCategoryData, PasswordSettings, ProtectedAction, StoredSlip, Reminder, Transaction } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import { Checkbox } from '@/components/ui/checkbox';
import { backupToDrive, BackupData } from '@/ai/flows/drive-backup';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { FcGoogle } from 'react-icons/fc';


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

const categoryColors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f97316',
    '#22c55e', '#14b8a6', '#0ea5e9', '#f59e0b',
    '#ef4444', '#64748b', '#7c3aed', '#d946ef'
];

const a4Templates = [
    { id: 'template1', name: 'Modern', preview: 'https://i.ibb.co/k5pT9r5/template-modern.png' },
    { id: 'template2', name: 'Classic', preview: 'https://i.ibb.co/SQ7bBjb/template-classic.png' },
    { id: 'template3', name: 'Minimal', preview: 'https://i.ibb.co/kQtY8pS/template-minimal.png' },
    { id: 'template4', name: 'Corporate', preview: 'https://i.ibb.co/tCg9z5g/template-corporate.png'},
];

const thermalTemplates = [
    { id: 'template5', name: 'Standard 80mm', preview: 'https://i.ibb.co/C0W2kC5/template-thermal.png' },
];

const DEFAULT_ICON = "/icon-192x192.png";

const iconNames = Object.keys(icons) as (keyof typeof icons)[];

const categorySchema = z.object({
    name: z.string().min(1, 'Category name is required.'),
    icon: z.string().min(1, 'Icon is required.'),
    color: z.string().optional(),
    hasCounter: z.boolean(),
});
type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryDialogProps {
    type: 'credit' | 'debit';
    category?: TransactionCategory;
    onSave: (data: NewCategoryData & { id?: string }) => void;
    children: React.ReactNode;
}

const IconPicker: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const SelectedIcon = icons[value as keyof typeof icons] || Tag;

    useEffect(() => {
        if (!isOpen) {
            setSearch('');
        }
    }, [isOpen]);

    const filteredIcons = React.useMemo(() => 
        iconNames.filter(name => name.toLowerCase().includes(search.toLowerCase()))
    , [search]);

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                 <Button variant="outline" type="button" className="w-full justify-start gap-2">
                    <div className="w-6 h-6 border rounded-sm flex items-center justify-center shrink-0">
                        <SelectedIcon className="h-4 w-4" />
                    </div>
                    <span>{value}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0">
                <div className="p-2 border-b">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search icons..."
                            className="pl-8 h-9"
                        />
                    </div>
                </div>
                <ScrollArea className="h-64">
                     <div className="grid grid-cols-5 gap-2 p-4">
                        {filteredIcons.map(iconName => {
                            const Icon = icons[iconName];
                            return (
                                <Button
                                    key={iconName}
                                    variant="outline"
                                    size="icon"
                                    type="button"
                                    className={cn("h-10 w-10", value === iconName && "ring-2 ring-primary")}
                                    onClick={() => {
                                        onChange(iconName);
                                        setIsOpen(false);
                                    }}
                                >
                                    <Icon className="h-4 w-4" />
                                </Button>
                            );
                        })}
                    </div>
                    {filteredIcons.length === 0 && (
                        <div className="text-center text-sm text-muted-foreground py-4">No icons found.</div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
};


const CategoryFormFields: React.FC<{ form: ReturnType<typeof useForm<CategoryFormValues>> }> = ({ form }) => (
    <div className="space-y-4">
        <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>Category Name</FormLabel>
                    <FormControl>
                        <Input {...field} placeholder="e.g. Salary, Advance" />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
        <div className="grid grid-cols-2 gap-4">
             <FormField
                control={form.control}
                name="icon"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Icon</FormLabel>
                        <FormControl>
                            <IconPicker value={field.value} onChange={field.onChange} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Color</FormLabel>
                        <FormControl>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" type="button" className="w-full justify-start gap-2">
                                        <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: field.value }}></div>
                                        <span>{field.value}</span>
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-2">
                                    <div className="grid grid-cols-4 gap-2">
                                        {categoryColors.map(color => (
                                            <Button
                                                key={color}
                                                variant="outline"
                                                size="icon"
                                                type="button"
                                                className="h-8 w-8"
                                                style={{ backgroundColor: color }}
                                                onClick={() => field.onChange(color)}
                                            >
                                                {field.value === color && <Check className="h-4 w-4 text-white" />}
                                            </Button>
                                        ))}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
        <FormField
            control={form.control}
            name="hasCounter"
            render={({ field }) => (
                <FormItem>
                    <div className="flex items-center space-x-2">
                        <Switch id="counter-switch" checked={field.value} onCheckedChange={field.onChange} />
                        <Label htmlFor="counter-switch">Enable Counter</Label>
                    </div>
                    <p className="text-xs text-muted-foreground pt-1">
                        Track installments for this category (e.g., for EMIs).
                    </p>
                </FormItem>
            )}
        />
    </div>
);


function CategoryDialog({ type, category, onSave, children }: CategoryDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    
    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: '',
            icon: 'Package',
            color: categoryColors[0],
            hasCounter: false,
        },
    });

    useEffect(() => {
        if (isOpen) {
            form.reset({
                name: category?.name || '',
                icon: category?.icon || 'Package',
                color: category?.color || categoryColors[0],
                hasCounter: category?.hasCounter || false,
            });
        }
    }, [isOpen, category, form]);

    const onSubmit = (data: CategoryFormValues) => {
        onSave({ ...data, id: category?.id });
        setIsOpen(false);
    };

    const title = `${category ? 'Edit' : 'Add'} ${type === 'credit' ? 'Credit' : 'Debit'} Category`;
    const description = "Define a category for your transactions.";
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="py-4">
                            <CategoryFormFields form={form} />
                        </div>
                        <DialogFooter>
                            <Button type="submit" className="w-full">Save Category</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

const navItems = [
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'company', label: 'Company', icon: Building },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'data', label: 'Data', icon: Database },
] as const;

type NavItem = typeof navItems[number]['id'];

const protectedActionOptions: { id: ProtectedAction, label: string }[] = [
    { id: 'deleteEmployee', label: 'Delete Employee' },
    { id: 'deleteTransaction', label: 'Delete Transaction' },
    { id: 'deleteSlip', label: 'Delete Payment Slip' },
    { id: 'clearDebit', label: 'Clear Debit Balance' },
    { id: 'changeSlipStatus', label: 'Change Slip Status' },
    { id: 'resetData', label: 'Reset All Data' },
];

type UserProfile = {
    email: string;
    name: string;
    picture: string;
};

export default function SettingsPage() {
    const { toast } = useToast();
    const { 
        employees,
        transactions,
        reminders,
        restoreData, 
        backupData, 
        creditCategories, 
        debitCategories, 
        addCategory, 
        updateCategory, 
        deleteCategory, 
        resetAllData,
        adminPassword,
        setAdminPassword,
        passwordSettings,
        setPasswordSettings,
    } = useContext(EmployeeContext);
    const { theme, setTheme } = useTheme();
    const [accentColor, setAccentColor] = useState('195 90% 50%');
    const [slipTemplate, setSlipTemplate] = useState('template1');
    const [appIcon, setAppIcon] = useState(DEFAULT_ICON);
    
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');

    const [activeTab, setActiveTab] = useState<NavItem>('appearance');
    const isMobile = useIsMobile();


    const [companyDetails, setCompanyDetails] = useState<CompanyDetails>({
        name: '',
        email: '',
        mobile1: '',
        mobile2: '',
        address: '',
        logo: '',
    });

    const [autoBackupSettings, setAutoBackupSettings] = useState<AutoBackupSettings>({
        enabled: false,
        frequency: 'weekly',
        time: '09:00',
    });
    
    const [localPasswordSettings, setLocalPasswordSettings] = useState<PasswordSettings>({
        protectedActions: [],
        securityQuestions: [{ question: '', answer: '' }],
    });
    
    // Google Auth State
    const [googleUser, setGoogleUser] = useState<UserProfile | null>(null);
    const [googleToken, setGoogleToken] = useState<string | null>(null);
    const [isBackupLoading, setIsBackupLoading] = useState(false);
    const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);

    const login = useGoogleLogin({
        flow: 'auth-code',
        scope: 'https://www.googleapis.com/auth/drive.file',
        onSuccess: async (tokenResponse) => {
          setGoogleToken(tokenResponse.code);
          const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          }).then(res => res.json());
          setGoogleUser(userInfo);
          localStorage.setItem('googleUser', JSON.stringify(userInfo));
          localStorage.setItem('googleToken', tokenResponse.code);
        },
        onError: errorResponse => {
            console.error('Google login error:', errorResponse);
            toast({
                variant: 'destructive',
                title: 'Google Sign-In Failed',
                description: 'Could not sign in with Google. Please try again.',
            });
        },
    });

    const handleLogout = () => {
        setGoogleUser(null);
        setGoogleToken(null);
        localStorage.removeItem('googleUser');
        localStorage.removeItem('googleToken');
        toast({ title: 'Signed Out', description: 'You have been signed out from Google.' });
    };

    const handleBackupToDrive = async () => {
        if (!googleToken) {
            toast({ variant: 'destructive', title: 'Not Signed In', description: 'Please sign in with Google first.' });
            return;
        }

        setIsBackupLoading(true);

        try {
            // 1. Gather all data for backup
            const slips: StoredSlip[] = JSON.parse(localStorage.getItem('paymentSlips') || '[]');
            const slipImages: Record<string, string> = {};
            slips.forEach(slip => {
                const parts = slip.imageData.split(',');
                if (parts.length > 1) {
                    slipImages[slip.id] = parts[1];
                }
            });

            const attachments: Record<string, string> = {};
            const allItems: (Transaction | Reminder)[] = [...transactions, ...reminders];
            allItems.forEach(item => {
                if (item.attachmentDataUrl && item.attachmentName) {
                    attachments[item.attachmentName] = item.attachmentDataUrl;
                }
            });

            const backupDataPayload: BackupData = {
                employees,
                transactions,
                categories: { credit: creditCategories, debit: debitCategories },
                reminders,
                slips,
                slipImages,
                attachments,
            };

            // 2. Call the Genkit flow
            const result = await backupToDrive({
                accessToken: googleToken,
                backupData: backupDataPayload
            });

            if (result.success) {
                const now = new Date().toISOString();
                setLastBackupTime(now);
                localStorage.setItem('lastDriveBackupTime', now);
                toast({ title: 'Backup Successful', description: 'Your data has been securely backed up to Google Drive.' });
            } else {
                throw new Error(result.error || 'Unknown backup error');
            }
        } catch (error: any) {
            console.error('Backup failed:', error);
            toast({
                variant: 'destructive',
                title: 'Backup Failed',
                description: 'Could not back up data to Google Drive. The token might have expired. Please try signing out and in again.',
            });
        } finally {
            setIsBackupLoading(false);
        }
    };


    useEffect(() => {
        setLocalPasswordSettings(passwordSettings);
    }, [passwordSettings]);


    useEffect(() => {
        const savedColor = localStorage.getItem('accentColor') || '195 90% 50%';
        setAccentColor(savedColor);
        const savedBackupSettings = localStorage.getItem('autoBackupSettings');
        if (savedBackupSettings) setAutoBackupSettings(JSON.parse(savedBackupSettings));
        const savedTemplate = localStorage.getItem('paymentSlipTemplate') || 'template1';
        setSlipTemplate(savedTemplate);
        const savedCompanyDetails = localStorage.getItem('companyDetails');
        if (savedCompanyDetails) setCompanyDetails(JSON.parse(savedCompanyDetails));
        const savedIcon = localStorage.getItem('pwa-icon-192');
        if (savedIcon) setAppIcon(savedIcon);
        else setAppIcon(DEFAULT_ICON);

        // Check for saved Google user session
        const savedUser = localStorage.getItem('googleUser');
        const savedToken = localStorage.getItem('googleToken');
        if (savedUser && savedToken) {
            setGoogleUser(JSON.parse(savedUser));
            setGoogleToken(savedToken);
        }
        const savedBackupTime = localStorage.getItem('lastDriveBackupTime');
        if (savedBackupTime) {
            setLastBackupTime(savedBackupTime);
        }

    }, []);
    
    useEffect(() => {
        const root = window.document.documentElement;
        root.style.setProperty('--primary', accentColor);
        root.style.setProperty('--accent', accentColor);
        root.style.setProperty('--ring', accentColor);

    }, [accentColor]);

    const handleAccentColorChange = (newColor: string) => {
        setAccentColor(newColor);
        localStorage.setItem('accentColor', newColor);
         toast({ title: 'Accent Color Updated', description: `The primary color has been changed.` });
    };

    const handleTemplateChange = (templateId: string) => {
        setSlipTemplate(templateId);
        localStorage.setItem('paymentSlipTemplate', templateId);
         toast({ title: 'Template Updated', description: `Payment slip template has been changed.`});
    };

    const handleCompanyDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCompanyDetails(prev => ({...prev, [name]: value}));
    };
    
    const saveCompanyDetails = () => {
        localStorage.setItem('companyDetails', JSON.stringify(companyDetails));
        toast({ title: 'Company Details Saved', description: 'Your company information has been updated.' });
    };

    const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setCompanyDetails(prev => ({...prev, logo: dataUrl}));
            };
            reader.readAsDataURL(file);
        } else {
            toast({ variant: 'destructive', title: 'Invalid File Type', description: 'Please upload a JPG or PNG file.' });
        }
    };
    
    const handleBackup = async () => {
        await backupData();
        toast({ title: "Backup Created", description: "Your data has been successfully backed up."});
    };

    const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const success = await restoreData(file);
        if (success) {
            toast({ title: 'Restore Successful', description: 'Your data has been restored and the page will reload.' });
        } else {
            toast({ variant: 'destructive', title: 'Restore Failed', description: 'Could not restore data from the backup file.' });
        }
        event.target.value = '';
    };

    const handleAutoBackupSettingsChange = <K extends keyof AutoBackupSettings>(key: K, value: AutoBackupSettings[K]) => {
        setAutoBackupSettings(prev => ({ ...prev, [key]: value }));
    };

    const saveAutoBackupSettings = () => {
        localStorage.setItem('autoBackupSettings', JSON.stringify(autoBackupSettings));
        toast({ title: 'Settings Saved', description: 'Automatic backup settings updated.' });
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
                     toast({ variant: 'destructive', title: 'Invalid Dimensions', description: 'Image must be exactly 192x192 pixels.' });
                     return;
                }

                localStorage.setItem('pwa-icon-192', dataUrl);
                setAppIcon(dataUrl);
                toast({ title: 'App Icon Updated', description: 'Reload the app to see changes.' });
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    };

    const handleSaveCategory = (type: 'credit' | 'debit') => (data: CategoryFormValues & {id?: string}) => {
        const { id, ...newValues } = data;
        const categoryData: NewCategoryData = { 
            name: newValues.name, 
            icon: newValues.icon as keyof typeof icons, 
            color: newValues.color,
            hasCounter: newValues.hasCounter,
        };
        
        if (id) { 
            updateCategory(type, { ...categoryData, id });
            toast({ title: 'Category Updated', description: `The "${data.name}" category has been saved.` });
        } else { 
            addCategory(type, categoryData);
            toast({ title: 'Category Added', description: `The "${data.name}" category has been created.` });
        }
    };

    const handleDeleteCategory = (type: 'credit' | 'debit', category: TransactionCategory) => {
        deleteCategory(type, category.id);
        toast({ title: 'Category Deleted', description: `The "${category.name}" category has been removed.` });
    };
    
    const handleResetDataConfirm = async () => {
        await resetAllData();
    };

    const handlePasswordSave = () => {
        if (adminPassword && currentPassword !== adminPassword) {
            toast({ variant: 'destructive', title: 'Incorrect Password', description: 'The current password you entered is incorrect.' });
            return;
        }
        if (newPassword !== confirmNewPassword) {
            toast({ variant: 'destructive', title: 'Passwords Do Not Match', description: 'The new password and confirmation do not match.' });
            return;
        }
        if (!newPassword) {
            toast({ variant: 'destructive', title: 'Password Required', description: 'New password cannot be empty.' });
            return;
        }
        setAdminPassword(newPassword);
        toast({ title: 'Password Updated', description: 'Your admin password has been successfully updated.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
    };

    const handlePasswordRemove = () => {
        if (adminPassword && currentPassword !== adminPassword) {
             toast({ variant: 'destructive', title: 'Incorrect Password', description: 'The current password you entered is incorrect.' });
            return;
        }
        setAdminPassword(null);
        toast({ title: 'Password Removed', description: 'Admin password protection has been disabled.' });
        setCurrentPassword('');
    };
    
    const handlePasswordSettingsSave = () => {
        const filledQuestions = localPasswordSettings.securityQuestions.filter(q => q.question && q.answer);
        if (adminPassword && filledQuestions.length < 1) {
            toast({ variant: 'destructive', title: 'Security Question Required', description: 'Please set up at least one security question and answer.' });
            return;
        }
        setPasswordSettings({ ...localPasswordSettings, securityQuestions: filledQuestions });
        toast({ title: 'Security Settings Saved', description: 'Your password protection settings have been updated.' });
    };

    const handleProtectedActionToggle = (actionId: ProtectedAction, checked: boolean) => {
        setLocalPasswordSettings(prev => {
            const newProtectedActions = checked
                ? [...prev.protectedActions, actionId]
                : prev.protectedActions.filter(id => id !== actionId);
            return { ...prev, protectedActions: newProtectedActions };
        });
    };

    const handleSecurityQuestionChange = (index: number, field: 'question' | 'answer', value: string) => {
        setLocalPasswordSettings(prev => {
            const newQuestions = [...prev.securityQuestions];
            newQuestions[index] = { ...newQuestions[index], [field]: value };
            return { ...prev, securityQuestions: newQuestions };
        });
    };

    const addSecurityQuestion = () => {
        setLocalPasswordSettings(prev => ({ ...prev, securityQuestions: [...prev.securityQuestions, { question: '', answer: '' }] }));
    };

    const removeSecurityQuestion = (index: number) => {
        setLocalPasswordSettings(prev => ({ ...prev, securityQuestions: prev.securityQuestions.filter((_, i) => i !== index) }));
    };


    const renderContent = () => {
        switch (activeTab) {
            case 'appearance':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Appearance</CardTitle>
                            <CardDescription>Customize the look and feel of the application.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label>Theme</Label>
                                <RadioGroup
                                    value={theme}
                                    onValueChange={setTheme}
                                    className="grid grid-cols-3 gap-4 pt-2"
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
                                                <Smartphone className="h-10 w-10 text-muted-foreground"/>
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
                                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2">
                                    {accentColors.map((color) => (
                                        <Button
                                            key={color.hsl}
                                            variant="outline"
                                            size="icon"
                                            className={cn("h-10 w-10 rounded-full", accentColor === color.hsl && 'border-4 border-primary/80')}
                                            style={{ backgroundColor: `hsl(${color.hsl})` }}
                                            onClick={() => handleAccentColorChange(color.hsl)}
                                        >
                                            {accentColor === color.hsl && <Check className="h-5 w-5 text-primary-foreground" />}
                                            <span className="sr-only">{color.name}</span>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                            
                             <div className="space-y-2">
                                <Label>App Icon</Label>
                                <div className="flex items-center gap-4">
                                    <Image 
                                        src={appIcon}
                                        alt="Current App Icon"
                                        width={64}
                                        height={64}
                                        className="rounded-lg shadow-md"
                                        unoptimized
                                    />
                                    <div className="flex-1 space-y-1">
                                        <p className="text-xs text-muted-foreground">Upload a 192x192 PNG image to use as the PWA icon.</p>
                                        <Button variant="outline" size="sm" asChild>
                                        <Label>
                                            <Upload className="mr-2 h-4 w-4" />
                                            Upload Icon
                                            <input type="file" accept="image/png" className="sr-only" onChange={handleIconUpload} />
                                        </Label>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                );
            case 'company':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Company Information</CardTitle>
                            <CardDescription>This information will be displayed on payment slips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Company Name</Label>
                                <Input id="name" name="name" value={companyDetails.name} onChange={handleCompanyDetailsChange} placeholder="Your Company Inc." />
                            </div>
                             <div className="space-y-2">
                                <Label>Company Logo</Label>
                                <div className="flex items-center gap-4">
                                    {companyDetails.logo ? (
                                        <Image src={companyDetails.logo} alt="Company Logo" width={64} height={64} className="rounded-lg bg-muted p-1" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center">
                                            <Building className="h-8 w-8 text-muted-foreground" />
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <p className="text-xs text-muted-foreground">Upload a JPG or PNG to use as company logo on payment slips.</p>
                                        <Button variant="outline" size="sm" asChild className="mt-2">
                                            <Label>
                                                <Upload className="mr-2 h-4 w-4" />
                                                Upload Logo
                                                <input type="file" accept="image/jpeg, image/png" className="sr-only" onChange={handleLogoUpload} />
                                            </Label>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email ID</Label>
                                    <Input id="email" name="email" type="email" value={companyDetails.email} onChange={handleCompanyDetailsChange} placeholder="contact@company.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="mobile1">Mobile Number 1</Label>
                                    <Input id="mobile1" name="mobile1" value={companyDetails.mobile1} onChange={handleCompanyDetailsChange} placeholder="e.g. +91 98765 43210" />
                                </div>
                             </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                );
            case 'templates':
                return (
                     <Card>
                        <CardHeader>
                            <CardTitle>Payment Slip Templates</CardTitle>
                            <CardDescription>Choose a template for generating slips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <h3 className="font-medium mb-2">A4 Page Templates</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {a4Templates.map((template) => (
                                        <div key={template.id} className="space-y-2">
                                            <Card 
                                                onClick={() => handleTemplateChange(template.id)}
                                                className={cn(
                                                    "cursor-pointer transition-all hover:shadow-lg",
                                                    slipTemplate === template.id && "ring-2 ring-primary ring-offset-2"
                                                )}
                                            >
                                                <CardContent className="p-0 aspect-[3/4] relative">
                                                    <Image 
                                                        src={template.preview} 
                                                        alt={`${template.name} Template Preview`} 
                                                        fill
                                                        className="rounded-t-lg object-cover"
                                                        data-ai-hint="payment slip"
                                                    />
                                                     {slipTemplate === template.id && (
                                                        <div className="absolute top-2 right-2 bg-primary rounded-full p-1.5 text-primary-foreground">
                                                            <Check className="h-4 w-4"/>
                                                        </div>
                                                    )}
                                                </CardContent>
                                                <CardFooter className="p-2">
                                                    <p className="text-sm font-medium text-center w-full">{template.name}</p>
                                                </CardFooter>
                                            </Card>
                                             <Dialog>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" size="sm" className="w-full">
                                                        <Eye className="mr-2 h-4 w-4" /> Preview
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="max-w-4xl h-[90vh]">
                                                    <DialogHeader>
                                                        <DialogTitle>{template.name} - Preview</DialogTitle>
                                                    </DialogHeader>
                                                    <ScrollArea className="h-full">
                                                        <Image src={template.preview} alt={`${template.name} Template Preview`} width={800} height={1130} className="w-full h-auto" />
                                                    </ScrollArea>
                                                </DialogContent>
                                            </Dialog>
                                        </div>
                                    ))}
                                </div>
                            </div>
                             <div>
                                <h3 className="font-medium mb-2">80mm Thermal Printer Templates</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                     {thermalTemplates.map((template) => (
                                        <div key={template.id} className="space-y-2">
                                            <Card 
                                                onClick={() => handleTemplateChange(template.id)}
                                                className={cn(
                                                    "cursor-pointer transition-all hover:shadow-lg",
                                                    slipTemplate === template.id && "ring-2 ring-primary ring-offset-2"
                                                )}
                                            >
                                                <CardContent className="p-0 aspect-[9/16] relative">
                                                    <Image 
                                                        src={template.preview} 
                                                        alt={`${template.name} Template Preview`} 
                                                        fill
                                                        className="rounded-t-lg object-contain p-2 bg-gray-100"
                                                        data-ai-hint="payment slip"
                                                    />
                                                     {slipTemplate === template.id && (
                                                        <div className="absolute top-2 right-2 bg-primary rounded-full p-1.5 text-primary-foreground">
                                                            <Check className="h-4 w-4"/>
                                                        </div>
                                                    )}
                                                </CardContent>
                                                <CardFooter className="p-2">
                                                    <p className="text-sm font-medium text-center w-full">{template.name}</p>
                                                </CardFooter>
                                            </Card>
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" size="sm" className="w-full">
                                                        <Eye className="mr-2 h-4 w-4" /> Preview
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="max-w-sm">
                                                    <DialogHeader>
                                                        <DialogTitle>{template.name} - Preview</DialogTitle>
                                                    </DialogHeader>
                                                    <div className="bg-gray-100 p-2 rounded-lg">
                                                        <Image src={template.preview} alt={`${template.name} Template Preview`} width={300} height={533} className="w-full h-auto" />
                                                    </div>
                                                </DialogContent>
                                            </Dialog>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                );
            case 'categories':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction Categories</CardTitle>
                            <CardDescription>Customize categories for credits and debits.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            { (['credit', 'debit'] as const).map(type => (
                                <div key={type} className="space-y-2">
                                     <div className="flex justify-between items-center">
                                        <h3 className="font-medium capitalize">{type} Categories</h3>
                                        <CategoryDialog type={type} onSave={handleSaveCategory(type)}>
                                            <Button variant="ghost" size="sm">
                                                <PlusCircle className="mr-2 h-4 w-4" />
                                                Add
                                            </Button>
                                        </CategoryDialog>
                                     </div>
                                     <div className="border rounded-lg p-2 space-y-1 min-h-[100px]">
                                        {(type === 'credit' ? creditCategories : debitCategories).map(cat => {
                                            const Icon = icons[cat.icon] || Tag;
                                            return (
                                                <div key={cat.id} className="flex items-center justify-between p-1 rounded-md hover:bg-muted/50 group">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-5 h-5 rounded-sm flex items-center justify-center" style={{ backgroundColor: cat.color ? `${cat.color}20` : 'transparent' }}>
                                                            <Icon className="h-4 w-4" style={{ color: cat.color }} />
                                                        </div>
                                                        <span className="text-sm">{cat.name}</span>
                                                    </div>
                                                    <div className="flex items-center opacity-0 group-hover:opacity-100">
                                                         <CategoryDialog type={type} category={cat} onSave={handleSaveCategory(type)}>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7">
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                         </CategoryDialog>
                                                        <PasswordPromptDialog
                                                          title="Delete Category?"
                                                          description={`Are you sure you want to delete the "${cat.name}" category? This action cannot be undone.`}
                                                          onConfirm={() => handleDeleteCategory(type, cat)}
                                                          action="deleteTransaction"
                                                        >
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </PasswordPromptDialog>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                     </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                );
            case 'security':
                 return (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><KeyRound/> Admin Password</CardTitle>
                                <CardDescription>Set or update a password to protect sensitive actions within the app.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    {adminPassword && (
                                        <div className="space-y-2">
                                            <Label htmlFor="currentPassword">Current Password</Label>
                                            <Input 
                                                id="currentPassword" 
                                                type="password" 
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                placeholder="Enter current password" 
                                            />
                                        </div>
                                    )}
                                    <div className="space-y-2">
                                        <Label htmlFor="newPassword">New Password</Label>
                                        <Input 
                                            id="newPassword" 
                                            type="password" 
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder={adminPassword ? "Enter new password" : "Enter password"} 
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                                        <Input 
                                            id="confirmNewPassword" 
                                            type="password"
                                            value={confirmNewPassword}
                                            onChange={(e) => setConfirmNewPassword(e.target.value)}
                                            placeholder="Confirm new password"
                                        />
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="flex-col sm:flex-row justify-between gap-2">
                                <Button onClick={handlePasswordSave}>
                                    <Save className="mr-2 h-4 w-4" />
                                    {adminPassword ? 'Update Password' : 'Set Password'}
                                </Button>
                                {adminPassword && (
                                    <PasswordPromptDialog
                                        title="Remove Password?"
                                        description="This will disable password protection for all actions."
                                        onConfirm={handlePasswordRemove}
                                        action={null}
                                    >
                                        <Button variant="destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Remove Password
                                        </Button>
                                    </PasswordPromptDialog>
                                )}
                            </CardFooter>
                        </Card>
                        {adminPassword && (
                             <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Shield /> Protected Actions</CardTitle>
                                    <CardDescription>Choose which actions require the admin password. If none are selected, the password will not be prompted.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {protectedActionOptions.map(item => (
                                            <div key={item.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50">
                                                <Checkbox
                                                    id={`pa-${item.id}`}
                                                    checked={localPasswordSettings.protectedActions.includes(item.id)}
                                                    onCheckedChange={(checked) => handleProtectedActionToggle(item.id, Boolean(checked))}
                                                />
                                                <Label htmlFor={`pa-${item.id}`} className="text-sm font-normal cursor-pointer">{item.label}</Label>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button onClick={handlePasswordSettingsSave}><Save className="mr-2 h-4 w-4" /> Save Protection Settings</Button>
                                </CardFooter>
                            </Card>
                        )}
                        {adminPassword && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><HelpCircle/> Security Questions</CardTitle>
                                    <CardDescription>Set up security questions to recover your password if you forget it.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                     {localPasswordSettings.securityQuestions.map((qa, index) => (
                                        <div key={index} className="space-y-2 border p-4 rounded-lg relative">
                                            <Label htmlFor={`question-${index}`}>Question {index + 1}</Label>
                                            <Input
                                                id={`question-${index}`}
                                                value={qa.question}
                                                onChange={(e) => handleSecurityQuestionChange(index, 'question', e.target.value)}
                                                placeholder="e.g., What is your mother's maiden name?"
                                            />
                                            <Label htmlFor={`answer-${index}`}>Answer {index + 1}</Label>
                                            <Input
                                                id={`answer-${index}`}
                                                type="password"
                                                value={qa.answer}
                                                onChange={(e) => handleSecurityQuestionChange(index, 'answer', e.target.value)}
                                                placeholder="Enter your answer"
                                            />
                                            {localPasswordSettings.securityQuestions.length > 1 && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="absolute top-2 right-2 h-7 w-7"
                                                    onClick={() => removeSecurityQuestion(index)}
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                    <Button variant="outline" size="sm" onClick={addSecurityQuestion}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Question
                                    </Button>
                                </CardContent>
                                <CardFooter>
                                     <Button onClick={handlePasswordSettingsSave}><Save className="mr-2 h-4 w-4" /> Save Security Questions</Button>
                                </CardFooter>
                            </Card>
                        )}
                    </div>
                 );
             case 'data':
                return (
                     <Card>
                        <CardHeader>
                            <CardTitle>Data Management</CardTitle>
                            <CardDescription>Manage backups and other data-related settings.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-4 p-4 border rounded-lg">
                                <h3 className="font-medium text-base">Google Drive Backup</h3>
                                {googleUser ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage src={googleUser.picture} alt={googleUser.name} />
                                                    <AvatarFallback>{googleUser.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="text-sm font-medium">{googleUser.name}</p>
                                                    <p className="text-xs text-muted-foreground">{googleUser.email}</p>
                                                </div>
                                            </div>
                                            <Button variant="ghost" size="sm" onClick={handleLogout}>
                                                <LogOut className="mr-2 h-4 w-4" />
                                                Sign Out
                                            </Button>
                                        </div>
                                        <Separator />
                                        {lastBackupTime && (
                                            <p className="text-sm text-muted-foreground">
                                                Last backup: {new Date(lastBackupTime).toLocaleString()}
                                            </p>
                                        )}
                                        <div className="flex gap-2">
                                             <Button onClick={handleBackupToDrive} disabled={isBackupLoading} className="w-full">
                                                {isBackupLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                                                {isBackupLoading ? 'Backing up...' : 'Backup to Drive'}
                                            </Button>
                                            <Button variant="outline" className="w-full" disabled>
                                                <Download className="mr-2 h-4 w-4" />
                                                Restore from Drive
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center text-center gap-3 p-4 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground">Sign in with Google to back up or restore your data from Google Drive.</p>
                                        <Button onClick={() => login()}>
                                            <FcGoogle className="mr-2 h-4 w-4" />
                                            Sign in with Google
                                        </Button>
                                    </div>
                                )}
                            </div>


                             <div className="space-y-2">
                                <Label>Manual Local Backup</Label>
                                <div className="flex gap-2">
                                    <Button onClick={handleBackup} className="w-full">
                                        <Download className="mr-2 h-4 w-4" />
                                        Backup Data
                                    </Button>
                                    <Button variant="outline" className="w-full" asChild>
                                    <Label>
                                        <Upload className="mr-2 h-4 w-4" />
                                        Restore Data
                                        <input type="file" accept=".zip" className="sr-only" onChange={handleRestore} />
                                    </Label>
                                    </Button>
                                </div>
                             </div>
                             <div className="space-y-2">
                                <Label>Automatic Local Backup</Label>
                                 <div className="space-y-4 p-4 border rounded-lg">
                                    <div className="flex items-center space-x-2">
                                        <Switch id="auto-backup-enabled" checked={autoBackupSettings.enabled} onCheckedChange={(checked) => handleAutoBackupSettingsChange('enabled', checked)} />
                                        <Label htmlFor="auto-backup-enabled">Enable Automatic Backups</Label>
                                    </div>

                                    {autoBackupSettings.enabled && (
                                        <div className="space-y-4">
                                            <div>
                                                <Label className="text-xs">Frequency</Label>
                                                <RadioGroup
                                                    value={autoBackupSettings.frequency}
                                                    onValueChange={(value: 'daily' | 'weekly' | 'monthly') => handleAutoBackupSettingsChange('frequency', value)}
                                                    className="flex space-x-4 pt-2"
                                                >
                                                    <div className="flex items-center space-x-2">
                                                        <RadioGroupItem value="daily" id="daily"/>
                                                        <Label htmlFor="daily" className="text-sm font-normal">Daily</Label>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <RadioGroupItem value="weekly" id="weekly"/>
                                                        <Label htmlFor="weekly" className="text-sm font-normal">Weekly</Label>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <RadioGroupItem value="monthly" id="monthly"/>
                                                        <Label htmlFor="monthly" className="text-sm font-normal">Monthly</Label>
                                                    </div>
                                                </RadioGroup>
                                            </div>
                                            <div>
                                                <Label htmlFor="backup-time" className="text-xs">Backup Time</Label>
                                                <div className="relative mt-1">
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
                                            <Button onClick={saveAutoBackupSettings} size="sm">
                                                <Save className="mr-2 h-4 w-4" />
                                                Save Schedule
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="border-t p-4 flex-col items-start gap-4">
                           <div className="space-y-2">
                                <Label className="flex items-center gap-2 text-destructive">
                                    <AlertTriangle className="h-4 w-4"/>
                                    Danger Zone
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    This action is irreversible. A local backup will be automatically downloaded before deleting data.
                                </p>
                                <PasswordPromptDialog
                                    title="Are you absolutely sure?"
                                    description="This will permanently delete all data, including employees, transactions, and settings. A backup will be automatically downloaded first. This action cannot be undone."
                                    onConfirm={handleResetDataConfirm}
                                    action="resetData"
                                >
                                    <Button variant="destructive" size="sm">
                                        Reset All Data
                                    </Button>
                                </PasswordPromptDialog>
                            </div>
                        </CardFooter>
                    </Card>
                );
            default:
                return null;
        }
    };


    if (isMobile) {
        return (
             <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                    <h1 className="text-xl font-bold font-headline">Settings</h1>
                </div>
                 <div className="grid grid-cols-[auto,1fr] gap-4 items-start">
                    <nav className="flex flex-col gap-1 sticky top-4">
                        {navItems.map(item => (
                            <Button
                                key={item.id}
                                variant={activeTab === item.id ? 'secondary' : 'ghost'}
                                size="icon"
                                onClick={() => setActiveTab(item.id)}
                                className="justify-center h-12 w-12"
                                aria-label={item.label}
                            >
                                <item.icon className="h-5 w-5" />
                            </Button>
                        ))}
                    </nav>
                    <div className="min-w-0">
                       {renderContent()}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold font-headline">Settings</h1>
                <p className="text-sm md:text-base text-muted-foreground">Manage your account and application settings.</p>
            </div>
            <div className="grid md:grid-cols-[200px_1fr] gap-6 md:gap-10 items-start">
                 <nav className="hidden md:flex flex-col gap-1 md:sticky md:top-4">
                    {navItems.map(item => (
                        <Button
                            key={item.id}
                            variant={activeTab === item.id ? 'secondary' : 'ghost'}
                            onClick={() => setActiveTab(item.id)}
                            className="justify-start gap-3 px-3 text-base h-10"
                        >
                            <item.icon className="h-4 w-4" />
                            {item.label}
                        </Button>
                    ))}
                </nav>
                <div>
                   {renderContent()}
                </div>
            </div>
        </div>
    );
}
