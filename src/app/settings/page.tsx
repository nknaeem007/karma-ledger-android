
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Users, Check, Upload, Download, Clock, Save, Building, PlusCircle, Trash2, Edit, Tag, icons, Search, AlertTriangle, Smartphone, Palette, LayoutTemplate, Shield, Database, Tags, Eye, KeyRound, HelpCircle, FileUp, LogOut, Loader2, LogIn, Text, Wifi } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { AutoBackupSettings, CompanyDetails, TransactionCategory, NewCategoryData, PasswordSettings, ProtectedAction, ClientCompany } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from '@/hooks/use-is-mobile';
import { Checkbox } from '@/components/ui/checkbox';
import { ClientOnly } from '@/components/client/ClientOnly';
import { useSettingsContext } from '@/context/SettingsContext';
import { useAppComponent } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { Slider } from '@/components/ui/slider';
import { format } from 'date-fns';


export const dynamic = 'force-dynamic';

const themes = [
  { name: 'Default', id: 'default', primary: 'hsl(195 90% 50%)', background: 'hsl(0 0% 100%)', card: 'hsl(0 0% 100%)' },
  { name: 'Ocean', id: 'ocean', primary: 'hsl(221 83% 53%)', background: 'hsl(210 40% 98%)', card: 'hsl(210 40% 100%)' },
  { name: 'Forest', id: 'forest', primary: 'hsl(142 71% 35%)', background: 'hsl(40 33% 97%)', card: 'hsl(40 33% 100%)' },
  { name: 'Sunset', id: 'sunset', primary: 'hsl(350 85% 60%)', background: 'hsl(20 50% 98%)', card: 'hsl(20 50% 100%)' },
  { name: 'Mint', id: 'mint', primary: 'hsl(160 70% 40%)', background: 'hsl(150 40% 98%)', card: 'hsl(150 40% 100%)' },
  { name: 'Desert', id: 'desert', primary: 'hsl(25 85% 55%)', background: 'hsl(35 70% 97%)', card: 'hsl(35 70% 100%)' },
  { name: 'Ruby', id: 'ruby', primary: 'hsl(0 75% 55%)', background: 'hsl(0 0% 98%)', card: 'hsl(0 0% 100%)' },
];


const categoryColors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f97316',
    '#22c55e', '#14b8a6', '#0ea5e9', '#f59e0b',
    '#ef4444', '#64748b', '#7c3aed', '#d946ef'
];

const a4Templates = [
    { id: 'template1', name: 'Modern', preview: 'https://i.ibb.co/k5pT9r5/template-modern.png' },
    { id: 'template2', name: 'Classic', preview: 'https://i.ibb.co/VvZc2dC/template-classic-new.png' },
    { id: 'template3', name: 'Minimal', preview: 'https://i.ibb.co/kQtY8pS/template-minimal.png' },
    { id: 'template4', name: 'Corporate', preview: 'https://i.ibb.co/tCg9z5g/template-corporate.png'},
    { id: 'template6', name: 'Streamline', preview: 'https://i.ibb.co/gDFsPFF/template-streamline.png'},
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
    isSpecial: z.boolean().optional(),
    hasCounter: z.boolean().optional(),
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


const CategoryFormFields: React.FC<{ form: ReturnType<typeof useForm<CategoryFormValues>>; type: 'credit' | 'debit' }> = ({ form, type }) => (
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
            name="isSpecial"
            render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                        <FormLabel>Mark as Special</FormLabel>
                        <DialogDescription>
                            Track this category in the Special Report.
                        </DialogDescription>
                    </div>
                    <FormControl>
                         <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                        />
                    </FormControl>
                </FormItem>
            )}
        />
        {type === 'debit' && (
            <FormField
                control={form.control}
                name="hasCounter"
                render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Enable Counter</FormLabel>
                            <DialogDescription>
                                Count instances of this category per employee.
                            </DialogDescription>
                        </div>
                        <FormControl>
                            <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                            />
                        </FormControl>
                    </FormItem>
                )}
            />
        )}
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
            isSpecial: false,
            hasCounter: false,
        },
    });

    useEffect(() => {
        if (isOpen) {
            form.reset({
                name: category?.name || '',
                icon: category?.icon || 'Package',
                color: category?.color || categoryColors[0],
                isSpecial: category?.isSpecial || false,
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
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="py-4">
                            <CategoryFormFields form={form} type={type} />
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
    { id: 'company', label: 'My Company', icon: Building },
    { id: 'companies', label: 'Client Companies', icon: Users },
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
    { id: 'removeAdminPassword', label: 'Remove Admin Password'},
];

const parseBackupDate = (filename: string): string => {
    const match = filename.match(/kl-.*(\d{6})-(\d{4})\.zip/);
    if (!match) return "Invalid backup file";
    const datePart = match[1];
    const timePart = match[2];
    const year = `20${datePart.substring(0, 2)}`;
    const month = datePart.substring(2, 4);
    const day = datePart.substring(4, 6);
    const hour = timePart.substring(0, 2);
    const minute = timePart.substring(2, 4);
    try {
        const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:00`);
        return format(date, 'd MMMM, p');
    } catch {
        return "Invalid date in filename";
    }
};

export default function SettingsPage() {
    const { toast } = useToast();
    const {
        backupData,
        restoreData,
        resetAllData,
    } = useAppComponent();
    const {
        creditCategories, 
        debitCategories, 
        addCategory, 
        updateCategory, 
        deleteCategory,
        adminPassword,
        setAdminPassword,
        passwordSettings,
        setPasswordSettings,
        autoBackupSettings,
        setAutoBackupSettings,
        appIcon,
        setAppIcon,
        appTheme,
        setAppTheme,
        clientCompanies,
        addClientCompany,
        updateClientCompany,
        deleteClientCompany,
    } = useSettingsContext();

    const { theme, setTheme } = useTheme();
    const { paymentSlipTemplate, setPaymentSlipTemplate } = usePaymentSlipContext();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    
    const [newClientCompanyName, setNewClientCompanyName] = useState('');
    const [editingClientCompany, setEditingClientCompany] = useState<ClientCompany | null>(null);

    const [activeTab, setActiveTab] = useState<NavItem>('appearance');

    const [localPasswordSettings, setLocalPasswordSettings] = useState<PasswordSettings>(passwordSettings);
    
     const [companyDetails, setLocalCompanyDetails] = useState<CompanyDetails>(useSettingsContext().companyDetails);
    const { setCompanyDetails: setGlobalCompanyDetails } = useSettingsContext();
    
    const [fontSize, setFontSize] = useState(16);
    
    const [localAutoBackupSettings, setLocalAutoBackupSettings] = useState<AutoBackupSettings>(autoBackupSettings);
    
    const [isDataLoading, setIsDataLoading] = useState(false);
    
    const [restoreFile, setRestoreFile] = useState<File | null>(null);


    useEffect(() => {
        setLocalPasswordSettings(passwordSettings);
    }, [passwordSettings]);
    
    useEffect(() => {
        setLocalAutoBackupSettings(autoBackupSettings);
    }, [autoBackupSettings]);

    useEffect(() => {
        const savedFontSize = localStorage.getItem('fontSize');
        if (savedFontSize) {
            setFontSize(parseInt(savedFontSize, 10));
        }
    }, []);

    const handleFontSizeChange = (value: number[]) => {
        const newSize = value[0];
        setFontSize(newSize);
        document.documentElement.style.fontSize = `${newSize}px`;
        localStorage.setItem('fontSize', String(newSize));
    };
    
    const handleModeChange = (newMode: string) => {
        setTheme(newMode);
    };

    const handleThemeChange = (newTheme: string) => {
        setAppTheme(newTheme);
    }

    const handleTemplateChange = (templateId: string) => {
        setPaymentSlipTemplate(templateId);
        toast({ title: 'Template Updated', description: `Payment slip template has been changed.`});
    };

    const handleCompanyDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setLocalCompanyDetails(prev => ({...prev, [name]: value}));
    };
    
    const handleCompanyDetailsSave = () => {
        setGlobalCompanyDetails(companyDetails);
        toast({ title: 'Company Details Saved', description: 'Your company information has been updated.' });
    };
    
    const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setLocalCompanyDetails(prev => ({...prev, [name]: dataUrl}));
                toast({ title: 'Company Logo Updated', description: 'Click Save to apply your new logo.' });
            };
            reader.readAsDataURL(file);
        } else {
            toast({ variant: 'destructive', title: 'Invalid File Type', description: 'Please upload a JPG or PNG file.' });
        }
    };
    
    const handleLocalBackup = async () => {
        setIsDataLoading(true);
        try {
            await backupData(false);
            toast({ title: "Backup Created", description: "Your data has been successfully backed up."});
        } catch (e) {
            toast({ variant: 'destructive', title: 'Backup Failed', description: 'Could not create backup.' });
        } finally {
            setIsDataLoading(false);
        }
    };

    const handleRestoreConfirm = async () => {
        if (!restoreFile) return;
        
        setIsDataLoading(true);
        setRestoreFile(null);
        try {
            const success = await restoreData(restoreFile);
            if (success) {
                toast({ title: 'Restore Successful', description: 'Your data has been restored and the page will reload.' });
                setTimeout(() => window.location.reload(), 2000);
            } else {
                toast({ variant: 'destructive', title: 'Restore Failed', description: 'The backup file might be invalid or corrupted.' });
            }
        } catch(e) {
             toast({ variant: 'destructive', title: 'Restore Failed', description: 'An error occurred during restore.' });
        } finally {
            setIsDataLoading(false);
        }
    };
    
    const handleRestoreFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setRestoreFile(file);
        }
         event.target.value = '';
    }
    
    const handleAutoBackupSettingsSave = () => {
        setAutoBackupSettings(localAutoBackupSettings);
        toast({ title: 'Auto-backup settings saved.' });
    };

    const handleAutoBackupSettingsChange = <K extends keyof AutoBackupSettings>(key: K, value: AutoBackupSettings[K]) => {
        setLocalAutoBackupSettings(prev => ({ ...prev, [key]: value }));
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
            isSpecial: newValues.isSpecial,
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
        setIsDataLoading(true);
        try {
            await resetAllData();
            toast({ title: 'Data Reset Successful', description: 'All application data has been cleared.' });
        } catch(e) {
             toast({ variant: 'destructive', title: 'Reset Failed', description: 'Could not reset data.' });
        } finally {
            setIsDataLoading(false);
        }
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

    const handleAutoLockToggle = (checked: boolean) => {
        setPasswordSettings({ ...passwordSettings, autoLockDebit: checked });
        toast({
            title: 'Setting Updated',
            description: `Auto-lock debit has been ${checked ? 'enabled' : 'disabled'}.`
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

    const handleAddClientCompany = () => {
        if (!newClientCompanyName.trim()) return;
        addClientCompany(newClientCompanyName.trim());
        setNewClientCompanyName('');
    };

    const handleUpdateClientCompany = () => {
        if (!editingClientCompany || !editingClientCompany.name.trim()) return;
        updateClientCompany(editingClientCompany.id, editingClientCompany.name.trim());
        setEditingClientCompany(null);
    };

    const renderContent = (tab: NavItem) => {
        switch (tab) {
            case 'appearance':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Appearance</CardTitle>
                            <CardDescription>Customize the look and feel of the application.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                             <div className="space-y-2">
                                <Label>Color Mode</Label>
                                <RadioGroup
                                    value={theme}
                                    onValueChange={handleModeChange}
                                    className="flex gap-2"
                                >
                                   <Label className="flex items-center gap-2 border rounded-md p-2 cursor-pointer has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:checked]:border-primary">
                                        <RadioGroupItem value="light" /> Light
                                    </Label>
                                     <Label className="flex items-center gap-2 border rounded-md p-2 cursor-pointer has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:checked]:border-primary">
                                        <RadioGroupItem value="dark" /> Dark
                                    </Label>
                                     <Label className="flex items-center gap-2 border rounded-md p-2 cursor-pointer has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:checked]:border-primary">
                                        <RadioGroupItem value="system" /> System
                                    </Label>
                                </RadioGroup>
                            </div>
                            <div className="space-y-4">
                                <Label>Theme</Label>
                                <RadioGroup
                                    value={appTheme}
                                    onValueChange={handleThemeChange}
                                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 md:gap-4 pt-2"
                                >
                                    {themes.map((t) => (
                                        <Label key={t.id} className="[&:has([data-state=checked])>div]:border-primary cursor-pointer">
                                            <RadioGroupItem value={t.id} className="sr-only" />
                                            <div className="items-center rounded-md border-2 border-muted p-1 hover:border-accent">
                                                <div className="flex items-center gap-2 rounded-sm p-2" style={{backgroundColor: t.background}}>
                                                    <div className="h-4 w-4 rounded-full" style={{backgroundColor: t.primary}}/>
                                                    <div className="h-2 flex-1 rounded-lg" style={{backgroundColor: t.card}}/>
                                                </div>
                                            </div>
                                            <span className="block w-full p-2 text-center font-normal text-sm">{t.name}</span>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                             <div className="space-y-4">
                                <Label>Font Size</Label>
                                <div className="flex items-center gap-4">
                                    <Text className="h-5 w-5" />
                                    <Slider
                                        value={[fontSize]}
                                        onValueChange={handleFontSizeChange}
                                        min={12}
                                        max={20}
                                        step={1}
                                        className="flex-1"
                                    />
                                    <span className="text-sm font-medium w-8 text-center">{fontSize}px</span>
                                </div>
                            </div>
                            
                             <div className="space-y-2">
                                <Label>App Icon</Label>
                                <div className="flex items-center gap-4">
                                    <Image 
                                        src={appIcon || DEFAULT_ICON}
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
                            <CardTitle>My Company Details</CardTitle>
                            <CardDescription>This information will appear on payment slips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 border rounded-md flex items-center justify-center bg-muted/50">
                                    {companyDetails.logo ? (
                                        <Image src={companyDetails.logo} alt="Company Logo" width={96} height={96} className="object-contain" />
                                    ) : (
                                        <Building className="w-10 h-10 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="flex-1 space-y-2">
                                    <h3 className="text-sm font-medium">Company Logo</h3>
                                    <p className="text-xs text-muted-foreground">Upload a JPG or PNG file. Recommended size: 200x200 pixels.</p>
                                     <Button asChild variant="outline" size="sm">
                                        <Label>
                                            <Upload className="mr-2 h-4 w-4" />
                                            Upload Logo
                                            <input type="file" accept="image/jpeg, image/png" className="sr-only" onChange={handleLogoUpload}/>
                                        </Label>
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="companyName">Company Name</Label>
                                <Input id="companyName" name="name" value={companyDetails.name} onChange={handleCompanyDetailsChange} placeholder="Your Company LLC" />
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input id="email" name="email" type="email" value={companyDetails.email} onChange={handleCompanyDetailsChange} placeholder="contact@company.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="mobile1">Mobile 1</Label>
                                    <Input id="mobile1" name="mobile1" value={companyDetails.mobile1} onChange={handleCompanyDetailsChange} placeholder="Primary contact number" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <div className="space-y-2">
                                    <Label htmlFor="mobile2">Mobile 2</Label>
                                    <Input id="mobile2" name="mobile2" value={companyDetails.mobile2} onChange={handleCompanyDetailsChange} placeholder="Secondary contact number" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="address">Address</Label>
                                <Textarea id="address" name="address" value={companyDetails.address} onChange={handleCompanyDetailsChange} placeholder="123 Business Rd, Suite 100, City, State 12345" />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button onClick={handleCompanyDetailsSave}>
                                <Save className="mr-2 h-4 w-4" />
                                Save Company Details
                            </Button>
                        </CardFooter>
                    </Card>
                );
            case 'companies':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Client Companies</CardTitle>
                            <CardDescription>Manage the list of companies you work with.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input 
                                    placeholder="New company name..."
                                    value={newClientCompanyName}
                                    onChange={(e) => setNewClientCompanyName(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddClientCompany()}
                                />
                                <Button onClick={handleAddClientCompany}><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                            </div>
                            <ScrollArea className="h-72 border rounded-md">
                                {clientCompanies.map(company => (
                                    <div key={company.id} className="flex items-center p-2 border-b">
                                        {editingClientCompany?.id === company.id ? (
                                            <Input 
                                                value={editingClientCompany.name}
                                                onChange={(e) => setEditingClientCompany({...editingClientCompany, name: e.target.value})}
                                                onBlur={handleUpdateClientCompany}
                                                onKeyDown={(e) => e.key === 'Enter' && handleUpdateClientCompany()}
                                                autoFocus
                                                className="h-8"
                                            />
                                        ) : (
                                            <p className="flex-1 font-medium text-sm">{company.name}</p>
                                        )}
                                        
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingClientCompany(company)}>
                                            <Edit className="h-4 w-4"/>
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                                    <Trash2 className="h-4 w-4"/>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Delete "{company.name}"?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will remove the company from the list. It will not affect existing employee data.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => deleteClientCompany(company.id)}>Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                ))}
                                {clientCompanies.length === 0 && (
                                    <p className="p-4 text-center text-muted-foreground">No companies added yet.</p>
                                )}
                            </ScrollArea>
                        </CardContent>
                    </Card>
                );
            case 'templates':
                 return (
                     <Card>
                        <CardHeader>
                            <CardTitle>Payment Slip Templates</CardTitle>
                            <CardDescription>Choose the layout for generated payment slips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <h3 className="font-medium mb-2 text-sm text-muted-foreground">A4 Templates</h3>
                                <RadioGroup value={paymentSlipTemplate} onValueChange={handleTemplateChange} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                    {a4Templates.map(template => (
                                        <Label key={template.id} className="cursor-pointer">
                                            <RadioGroupItem value={template.id} className="sr-only" />
                                            <div className={cn("rounded-lg border-2 bg-muted p-1 hover:border-primary", paymentSlipTemplate === template.id && "border-primary")}>
                                                <Image src={template.preview} alt={template.name} width={150} height={212} className="rounded-md w-full" />
                                            </div>
                                            <p className="text-center mt-1 text-xs font-medium">{template.name}</p>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                            <div>
                                <h3 className="font-medium mb-2 text-sm text-muted-foreground">Thermal Printer (80mm)</h3>
                                <RadioGroup value={paymentSlipTemplate} onValueChange={handleTemplateChange} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                    {thermalTemplates.map(template => (
                                         <Label key={template.id} className="cursor-pointer">
                                            <RadioGroupItem value={template.id} className="sr-only" />
                                            <div className={cn("rounded-lg border-2 bg-muted p-1 hover:border-primary", paymentSlipTemplate === template.id && "border-primary")}>
                                                <Image src={template.preview} alt={template.name} width={150} height={212} className="rounded-md w-full object-contain aspect-[3/4]" />
                                            </div>
                                            <p className="text-center mt-1 text-xs font-medium">{template.name}</p>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                        </CardContent>
                    </Card>
                );
            case 'categories':
                 return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Card>
                            <CardHeader className="p-2 sm:p-3">
                                <div className="flex justify-between items-center">
                                    <CardTitle className="text-sm sm:text-base">Credit Categories</CardTitle>
                                    <CategoryDialog type="credit" onSave={handleSaveCategory('credit')}>
                                        <Button size="sm" variant="outline"><PlusCircle className="mr-1 h-3 w-3"/>Add</Button>
                                    </CategoryDialog>
                                </div>
                            </CardHeader>
                            <CardContent className="p-1 sm:p-2 space-y-1">
                                {creditCategories.map(cat => {
                                    const Icon = icons[cat.icon];
                                    return (
                                        <div key={cat.id} className="flex items-center p-1 border rounded-md">
                                            <div className="w-6 h-6 rounded-md flex items-center justify-center mr-2" style={{backgroundColor: `${cat.color}20`}}>
                                                {Icon && <Icon className="h-3 w-3" style={{color: cat.color}}/>}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-xs truncate">{cat.name}</p>
                                                <div className="flex gap-1">
                                                    {cat.isSpecial && <Badge variant="outline" className="text-[9px] px-1 py-0 leading-tight">Special</Badge>}
                                                </div>
                                            </div>
                                            <CategoryDialog type="credit" category={cat} onSave={handleSaveCategory('credit')}>
                                                <Button variant="ghost" size="icon" className="h-6 w-6"><Edit className="h-3 w-3"/></Button>
                                            </CategoryDialog>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"><Trash2 className="h-3 w-3"/></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Delete "{cat.name}"?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete the category.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteCategory('credit', cat)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="p-2 sm:p-3">
                                <div className="flex justify-between items-center">
                                    <CardTitle className="text-sm sm:text-base">Debit Categories</CardTitle>
                                     <CategoryDialog type="debit" onSave={handleSaveCategory('debit')}>
                                        <Button size="sm" variant="outline"><PlusCircle className="mr-1 h-3 w-3"/>Add</Button>
                                    </CategoryDialog>
                                </div>
                            </CardHeader>
                            <CardContent className="p-1 sm:p-2 space-y-1">
                                {debitCategories.map(cat => {
                                    const Icon = icons[cat.icon];
                                    return (
                                        <div key={cat.id} className="flex items-center p-1 border rounded-md">
                                            <div className="w-6 h-6 rounded-md flex items-center justify-center mr-2" style={{backgroundColor: `${cat.color}20`}}>
                                                {Icon && <Icon className="h-3 w-3" style={{color: cat.color}}/>}
                                            </div>
                                             <div className="flex-1 min-w-0">
                                                <p className="font-medium text-xs truncate">{cat.name}</p>
                                                 <div className="flex gap-1">
                                                    {cat.isSpecial && <Badge variant="outline" className="text-[9px] px-1 py-0 leading-tight">Special</Badge>}
                                                    {cat.hasCounter && <Badge variant="outline" className="text-[9px] px-1 py-0 leading-tight">Counter</Badge>}
                                                </div>
                                            </div>
                                            <CategoryDialog type="debit" category={cat} onSave={handleSaveCategory('debit')}>
                                                <Button variant="ghost" size="icon" className="h-6 w-6"><Edit className="h-3 w-3"/></Button>
                                            </CategoryDialog>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"><Trash2 className="h-3 w-3"/></Button>
                                                </AlertDialogTrigger>
                                                 <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Delete "{cat.name}"?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete the category.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteCategory('debit', cat)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    </div>
                );
            case 'security':
                return (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Admin Password</CardTitle>
                                <CardDescription>Set or change your password for protected actions.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {adminPassword && (
                                    <div className="space-y-2">
                                        <Label htmlFor="current-password">Current Password</Label>
                                        <Input id="current-password" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
                                    </div>
                                )}
                                <div className="space-y-2">
                                    <Label htmlFor="new-password">New Password</Label>
                                    <Input id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                                    <Input id="confirm-new-password" type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
                                </div>
                            </CardContent>
                            <CardFooter className="flex flex-col sm:flex-row gap-2">
                                <Button onClick={handlePasswordSave}><Save className="mr-2 h-4 w-4"/>{adminPassword ? 'Change Password' : 'Set Password'}</Button>
                                {adminPassword && (
                                    <PasswordPromptDialog
                                        title="Remove Password?"
                                        description="This will disable password protection for all actions. Are you sure?"
                                        onConfirm={handlePasswordRemove}
                                        action="removeAdminPassword"
                                    >
                                        <Button variant="destructive">Remove Password</Button>
                                    </PasswordPromptDialog>
                                )}
                            </CardFooter>
                        </Card>

                        {adminPassword && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Password Protection Settings</CardTitle>
                                    <CardDescription>Choose which actions require a password. This is only active when an admin password is set.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div className="space-y-0.5">
                                            <Label>Auto-Lock Debit on Negative Payslip</Label>
                                            <p className="text-[0.8rem] text-muted-foreground">
                                                Automatically lock an employee's debit when their payslip has a negative balance.
                                            </p>
                                        </div>
                                        <Switch
                                            checked={passwordSettings.autoLockDebit}
                                            onCheckedChange={handleAutoLockToggle}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="font-medium">Protected Actions</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {protectedActionOptions.map(action => (
                                                <div key={action.id} className="flex items-center space-x-2">
                                                    <Checkbox 
                                                        id={`action-${action.id}`}
                                                        checked={localPasswordSettings.protectedActions.includes(action.id)}
                                                        onCheckedChange={(checked) => handleProtectedActionToggle(action.id, !!checked)}
                                                    />
                                                    <label htmlFor={`action-${action.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                                        {action.label}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2 pt-4 border-t">
                                        <h4 className="font-medium">Security Questions (for password recovery)</h4>
                                        {localPasswordSettings.securityQuestions.map((sq, index) => (
                                            <div key={index} className="space-y-2 p-3 border rounded-lg relative">
                                                <div className="space-y-1">
                                                    <Label htmlFor={`sq-q-${index}`}>Question {index + 1}</Label>
                                                    <Input id={`sq-q-${index}`} value={sq.question} onChange={e => handleSecurityQuestionChange(index, 'question', e.target.value)} />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label htmlFor={`sq-a-${index}`}>Answer {index + 1}</Label>
                                                    <Input id={`sq-a-${index}`} value={sq.answer} onChange={(e) => handleSecurityQuestionChange(index, 'answer', e.target.value)} />
                                                </div>
                                                {localPasswordSettings.securityQuestions.length > 1 && (
                                                    <Button variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => removeSecurityQuestion(index)}>
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                        <Button variant="outline" size="sm" onClick={addSecurityQuestion}><PlusCircle className="mr-2 h-4 w-4"/>Add Question</Button>
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button onClick={handlePasswordSettingsSave}><Save className="mr-2 h-4 w-4"/>Save Security Settings</Button>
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
                            <CardDescription>Manage your application data backups and restores.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="p-4 border rounded-lg space-y-4">
                                <h3 className="font-medium">Manual Backup & Restore</h3>
                                 <div className="flex flex-col sm:flex-row gap-2">
                                    <Button onClick={handleLocalBackup} disabled={isDataLoading} className="w-full sm:w-auto">
                                        {isDataLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Download className="mr-2 h-4 w-4"/>}
                                        Backup All Data
                                    </Button>
                                    <Button asChild variant="outline" className="w-full sm:w-auto" disabled={isDataLoading}>
                                        <Label className={cn(isDataLoading && "cursor-not-allowed opacity-50")}>
                                            {isDataLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="mr-2 h-4 w-4" />}
                                            Restore from Backup
                                            <input type="file" accept=".zip" className="sr-only" onChange={handleRestoreFileSelect} disabled={isDataLoading}/>
                                        </Label>
                                    </Button>
                                </div>
                            </div>

                            <div className="p-4 border rounded-lg space-y-4">
                                <div className="space-y-2">
                                    <h3 className="font-medium">Automatic Backups</h3>
                                    <div className="flex items-center space-x-2">
                                        <Switch
                                            id="auto-backup-enabled"
                                            checked={localAutoBackupSettings.enabled}
                                            onCheckedChange={(checked) => handleAutoBackupSettingsChange('enabled', checked)}
                                        />
                                        <Label htmlFor="auto-backup-enabled">Enable automatic backups</Label>
                                    </div>
                                    {localAutoBackupSettings.lastBackup ? (
                                         <p className="text-sm text-muted-foreground">
                                            Last backup: <span className="font-medium text-foreground">{format(new Date(localAutoBackupSettings.lastBackup), "d MMMM, p")}</span>
                                        </p>
                                    ) : (
                                      <p className="text-xs text-muted-foreground">
                                          No automatic backup has been created yet.
                                      </p>  
                                    )}
                                </div>
                                {localAutoBackupSettings.enabled && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                                        <div className="space-y-2">
                                            <Label htmlFor="backup-frequency">Frequency</Label>
                                            <Select
                                                value={localAutoBackupSettings.frequency}
                                                onValueChange={(value) => handleAutoBackupSettingsChange('frequency', value as 'daily' | 'weekly' | 'monthly')}
                                            >
                                                <SelectTrigger id="backup-frequency">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="daily">Daily</SelectItem>
                                                    <SelectItem value="weekly">Weekly</SelectItem>
                                                    <SelectItem value="monthly">Monthly</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="backup-time">Time</Label>
                                            <div className="flex items-center gap-2">
                                                <Input
                                                    id="backup-time"
                                                    type="time"
                                                    value={localAutoBackupSettings.time}
                                                    onChange={(e) => handleAutoBackupSettingsChange('time', e.target.value)}
                                                />
                                                <span className="text-sm text-muted-foreground">({localAutoBackupSettings.frequency})</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                         <CardFooter>
                            <Button onClick={handleAutoBackupSettingsSave}>
                                <Save className="mr-2 h-4 w-4" />
                                Save Backup Settings
                            </Button>
                        </CardFooter>
                         <CardHeader>
                            <CardTitle className="text-base text-destructive flex items-center gap-2">
                                <AlertTriangle/> Danger Zone
                            </CardTitle>
                         </CardHeader>
                         <CardContent>
                            <CardDescription>This action is irreversible. Please proceed with caution.</CardDescription>
                         </CardContent>
                        <CardFooter>
                             <PasswordPromptDialog
                                title="Are you absolutely sure?"
                                description="This will delete all employees, transactions, and settings. It will create a backup first. This action cannot be undone."
                                onConfirm={handleResetDataConfirm}
                                action="resetData"
                            >
                                <Button variant="destructive" disabled={isDataLoading}>
                                     {isDataLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Trash2 className="mr-2 h-4 w-4"/>}
                                    Reset All Data
                                </Button>
                            </PasswordPromptDialog>
                        </CardFooter>
                    </Card>
                );
            default:
                return null;
        }
    };
    
    return (
        <div className="grid grid-cols-[auto_1fr] gap-4">
            <nav className="flex flex-col items-center gap-1 p-1 bg-muted/50 rounded-lg sticky top-4 h-fit">
                {navItems.map((item) => (
                    <TooltipProvider key={item.id}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn(
                                        "rounded-lg justify-center w-10 h-10 transition-colors",
                                        activeTab === item.id && "bg-primary text-primary-foreground animate-glow"
                                    )}
                                    onClick={() => setActiveTab(item.id)}
                                >
                                    <item.icon className="h-5 w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                <p>{item.label}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                ))}
            </nav>
            <div className="min-w-0">
                 {isDataLoading && (
                    <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    </div>
                )}

                <AlertDialog open={!!restoreFile} onOpenChange={(open) => !open && setRestoreFile(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Confirm Restore</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to restore from this backup file? All current data will be overwritten.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        {restoreFile && (
                            <div className="mt-4 bg-muted p-3 rounded-md text-foreground">
                                <div className="font-medium">{restoreFile?.name}</div>
                                <div className="text-sm text-muted-foreground">Backup Date: {restoreFile ? parseBackupDate(restoreFile.name) : 'N/A'}</div>
                            </div>
                        )}
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleRestoreConfirm}>Restore</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <div key={activeTab} className="animate-in fade-in zoom-in-95 duration-300">
                    {renderContent(activeTab)}
                </div>
            </div>
        </div>
    );
}
