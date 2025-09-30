
"use client";

import * as React from 'react';
import { useState, useEffect, useContext } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Upload, Download, Clock, Save, Building, Mail, Phone, MapPin, PlusCircle, Trash2, Edit, Tag, icons, Search, AlertTriangle, Smartphone, Palette, LayoutTemplate, Shield, Database, Tags, Eye, KeyRound, HelpCircle, FileUp, LogOut, Loader2, LogIn } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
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
import type { AutoBackupSettings, CompanyDetails, TransactionCategory, NewCategoryData, PasswordSettings, ProtectedAction } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import { Checkbox } from '@/components/ui/checkbox';
import { ClientOnly } from '@/components/client/ClientOnly';
import { useSettingsContext } from '@/context/SettingsContext';
import { useAppComponent } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

const themes = [
  { name: 'Default', id: 'default', primary: 'hsl(195 90% 50%)', background: 'hsl(0 0% 100%)', card: 'hsl(0 0% 100%)' },
  { name: 'Ocean', id: 'ocean', primary: 'hsl(221 83% 53%)', background: 'hsl(210 40% 98%)', card: 'hsl(210 40% 100%)' },
  { name: 'Forest', id: 'forest', primary: 'hsl(142 71% 35%)', background: 'hsl(40 33% 97%)', card: 'hsl(40 33% 100%)' },
  { name: 'Sunset', id: 'sunset', primary: 'hsl(350 85% 60%)', background: 'hsl(20 50% 98%)', card: 'hsl(20 50% 100%)' },
  { name: 'Mint', id: 'mint', primary: 'hsl(160 70% 40%)', background: 'hsl(150 40% 98%)', card: 'hsl(150 40% 100%)' },
  { name: 'Desert', id: 'desert', primary: 'hsl(25 85% 55%)', background: 'hsl(35 70% 97%)', card: 'hsl(35 70% 100%)' },
  { name: 'Ruby', id: 'ruby', primary: 'hsl(0 75% 55%)', background: 'hsl(0 0% 98%)', card: 'hsl(0 0% 100%)' },
  { name: 'Glass', id: 'glass', primary: 'hsl(260 85% 65%)', background: 'hsl(220 20% 10%)', card: 'hsl(220 15% 50% / 0.1)' },
  { name: 'Transparent', id: 'transparent', primary: 'hsl(260 85% 60%)', background: 'transparent', card: 'hsl(0 0% 100% / 0.6)' },
  { name: '3D', id: 'theme-3d', primary: 'hsl(225 70% 55%)', background: 'hsl(220 20% 94%)', card: 'hsl(220 20% 94%)' },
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
    hasCounter: z.boolean().optional(),
    isSpecial: z.boolean().optional(),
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
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                        <FormLabel>Enable installment counter</FormLabel>
                        <DialogDescription>
                            Use for EMI or loan payments with serial numbers.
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
            isSpecial: false,
        },
    });

    useEffect(() => {
        if (isOpen) {
            form.reset({
                name: category?.name || '',
                icon: category?.icon || 'Package',
                color: category?.color || categoryColors[0],
                hasCounter: category?.hasCounter || false,
                isSpecial: category?.isSpecial || false,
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
        appTheme,
        setAppTheme,
        paymentSlipTemplate,
        setPaymentSlipTemplate,
        companyDetails,
        setCompanyDetails,
        autoBackupSettings,
        setAutoBackupSettings,
        appIcon,
        setAppIcon,
        neonEffectEnabled,
        setNeonEffectEnabled,
    } = useSettingsContext();

    const { theme, setTheme, resolvedTheme } = useTheme();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');

    const [activeTab, setActiveTab] = useState<NavItem>('appearance');
    const isMobile = useIsMobile();

    const [localPasswordSettings, setLocalPasswordSettings] = useState<PasswordSettings>(passwordSettings);
    
    useEffect(() => {
        setLocalPasswordSettings(passwordSettings);
    }, [passwordSettings]);
    
    const handleThemeChange = (newTheme: string) => {
        setAppTheme(newTheme);
        toast({ title: 'Theme Updated', description: `Switched to the ${themes.find(t => t.id === newTheme)?.name} theme.` });
    };

    const handleColorModeChange = (value: 'light' | 'dark' | 'system') => {
        setAppTheme('default');
        setTheme(value);
    }

    const handleTemplateChange = (templateId: string) => {
        setPaymentSlipTemplate(templateId);
        toast({ title: 'Template Updated', description: `Payment slip template has been changed.`});
    };

    const handleCompanyDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (!companyDetails) return;
        const { name, value } = e.target;
        setCompanyDetails({...companyDetails, [name]: value});
    };
    
    const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                if (!companyDetails) return;
                setCompanyDetails({...companyDetails, logo: dataUrl});
                toast({ title: 'Company Logo Updated', description: 'Your company logo has been changed.' });
            };
            reader.readAsDataURL(file);
        } else {
            toast({ variant: 'destructive', title: 'Invalid File Type', description: 'Please upload a JPG or PNG file.' });
        }
    };
    
    const handleLocalBackup = async () => {
        await backupData();
        toast({ title: "Backup Created", description: "Your data has been successfully backed up."});
    };

    const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const success = await restoreData(file);
        if (success) {
            toast({ title: 'Restore Successful', description: 'Your data has been restored and the page will reload.' });
            setTimeout(() => window.location.reload(), 2000);
        } else {
            toast({ variant: 'destructive', title: 'Restore Failed', description: 'Could not restore data from the backup file.' });
        }
        event.target.value = '';
    };

    const handleAutoBackupSettingsChange = <K extends keyof AutoBackupSettings>(key: K, value: AutoBackupSettings[K]) => {
        setAutoBackupSettings({ ...autoBackupSettings, [key]: value });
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
            hasCounter: newValues.hasCounter,
            isSpecial: newValues.isSpecial,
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
    
    let displayTheme: 'light' | 'dark' | 'system' = 'system';
    const customThemes = themes.map(t => t.id).filter(t => t !== 'default');
    if (customThemes.includes(appTheme)) {
        displayTheme = resolvedTheme as 'light' | 'dark';
    } else {
        displayTheme = theme as 'light' | 'dark' | 'system';
    }
    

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
                                <div className="flex items-center justify-between">
                                    <Label>Color Mode</Label>
                                    <RadioGroup
                                        value={displayTheme}
                                        onValueChange={(v) => handleColorModeChange(v as 'light' | 'dark' | 'system')}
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
                                <Label>Effects</Label>
                                <div className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                    <div className="space-y-0.5">
                                        <h3 className="font-medium">Neon Glow Effect</h3>
                                        <p className="text-sm text-muted-foreground">Apply a glowing effect to primary elements.</p>
                                    </div>
                                    <Switch
                                        checked={neonEffectEnabled}
                                        onCheckedChange={setNeonEffectEnabled}
                                    />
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
                            <CardTitle>Company Details</CardTitle>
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
                                <h3 className="text-lg font-medium mb-2">A4 Templates</h3>
                                <RadioGroup value={paymentSlipTemplate} onValueChange={handleTemplateChange} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {a4Templates.map(template => (
                                        <Label key={template.id} className="cursor-pointer">
                                            <RadioGroupItem value={template.id} className="sr-only" />
                                            <div className={cn("rounded-lg border-2 bg-muted p-2 hover:border-primary", paymentSlipTemplate === template.id && "border-primary")}>
                                                <Image src={template.preview} alt={template.name} width={400} height={565} className="rounded-md w-full" />
                                            </div>
                                            <p className="text-center mt-2 text-sm font-medium">{template.name}</p>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                            <div>
                                <h3 className="text-lg font-medium mb-2">Thermal Printer (80mm)</h3>
                                <RadioGroup value={paymentSlipTemplate} onValueChange={handleTemplateChange} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {thermalTemplates.map(template => (
                                         <Label key={template.id} className="cursor-pointer">
                                            <RadioGroupItem value={template.id} className="sr-only" />
                                            <div className={cn("rounded-lg border-2 bg-muted p-2 hover:border-primary", paymentSlipTemplate === template.id && "border-primary")}>
                                                <Image src={template.preview} alt={template.name} width={400} height={565} className="rounded-md w-full object-contain aspect-[3/4]" />
                                            </div>
                                            <p className="text-center mt-2 text-sm font-medium">{template.name}</p>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                        </CardContent>
                    </Card>
                );
            case 'categories':
                 return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-center">
                                    <CardTitle>Credit Categories</CardTitle>
                                    <CategoryDialog type="credit" onSave={handleSaveCategory('credit')}>
                                        <Button size="sm" variant="outline"><PlusCircle className="mr-2 h-4 w-4"/>Add</Button>
                                    </CategoryDialog>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {creditCategories.map(cat => {
                                        const Icon = icons[cat.icon];
                                        return (
                                            <div key={cat.id} className="flex items-center p-2 border rounded-md">
                                                <div className="w-8 h-8 rounded-md flex items-center justify-center mr-3" style={{backgroundColor: `${cat.color}20`}}>
                                                    {Icon && <Icon className="h-5 w-5" style={{color: cat.color}}/>}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-medium">{cat.name}</p>
                                                    <div className="flex gap-2">
                                                        {cat.hasCounter && <Badge variant="outline" className="text-xs">Counter</Badge>}
                                                        {cat.isSpecial && <Badge variant="outline" className="text-xs">Special</Badge>}
                                                    </div>
                                                </div>
                                                <CategoryDialog type="credit" category={cat} onSave={handleSaveCategory('credit')}>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4"/></Button>
                                                </CategoryDialog>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4"/></Button>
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
                                </div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <div className="flex justify-between items-center">
                                    <CardTitle>Debit Categories</CardTitle>
                                     <CategoryDialog type="debit" onSave={handleSaveCategory('debit')}>
                                        <Button size="sm" variant="outline"><PlusCircle className="mr-2 h-4 w-4"/>Add</Button>
                                    </CategoryDialog>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {debitCategories.map(cat => {
                                        const Icon = icons[cat.icon];
                                        return (
                                            <div key={cat.id} className="flex items-center p-2 border rounded-md">
                                                <div className="w-8 h-8 rounded-md flex items-center justify-center mr-3" style={{backgroundColor: `${cat.color}20`}}>
                                                    {Icon && <Icon className="h-5 w-5" style={{color: cat.color}}/>}
                                                </div>
                                                 <div className="flex-1">
                                                    <p className="font-medium">{cat.name}</p>
                                                    <div className="flex gap-2">
                                                        {cat.hasCounter && <Badge variant="outline" className="text-xs">Counter</Badge>}
                                                        {cat.isSpecial && <Badge variant="outline" className="text-xs">Special</Badge>}
                                                    </div>
                                                </div>
                                                <CategoryDialog type="debit" category={cat} onSave={handleSaveCategory('debit')}>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4"/></Button>
                                                </CategoryDialog>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4"/></Button>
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
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                 );
            case 'security':
                return (
                    <Card>
                        <CardHeader>
                            <CardTitle>Security</CardTitle>
                            <CardDescription>Manage your admin password and protected actions.</CardDescription>
                        </CardHeader>
                         <CardContent className="space-y-6">
                            <Card className="bg-muted/30">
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
                                <CardFooter className="flex justify-between">
                                    <Button onClick={handlePasswordSave}><Save className="mr-2 h-4 w-4"/>{adminPassword ? 'Change Password' : 'Set Password'}</Button>
                                    {adminPassword && (
                                        <PasswordPromptDialog
                                            title="Remove Password?"
                                            description="This will disable password protection for all actions. Are you sure?"
                                            onConfirm={handlePasswordRemove}
                                            action={null}
                                        >
                                            <Button variant="destructive">Remove Password</Button>
                                        </PasswordPromptDialog>
                                    )}
                                </CardFooter>
                            </Card>

                             {adminPassword && (
                                <Card className="bg-muted/30">
                                    <CardHeader>
                                        <CardTitle className="text-base">Password Protection Settings</CardTitle>
                                        <CardDescription>Choose which actions require a password.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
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
                                                        <Input id={`sq-a-${index}`} value={sq.answer} onChange={e => handleSecurityQuestionChange(index, 'answer', e.target.value)} />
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
                        </CardContent>
                    </Card>
                );
            case 'data':
                return (
                     <Card>
                        <CardHeader>
                            <CardTitle>Data Management</CardTitle>
                            <CardDescription>Manage your application data backups and resets.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <Card className="bg-muted/30">
                                <CardHeader>
                                    <CardTitle className="text-base">Local Backup & Restore</CardTitle>
                                    <CardDescription>Save all your data to a file or restore from one.</CardDescription>
                                </CardHeader>
                                <CardContent className="flex flex-col sm:flex-row gap-4">
                                     <Button onClick={handleLocalBackup} className="w-full sm:w-auto">
                                        <Download className="mr-2 h-4 w-4"/>
                                        Backup Data
                                    </Button>
                                    <Button asChild variant="outline" className="w-full sm:w-auto">
                                        <Label>
                                            <Upload className="mr-2 h-4 w-4" />
                                            Restore from Backup
                                            <input type="file" accept=".zip" className="sr-only" onChange={handleRestore}/>
                                        </Label>
                                    </Button>
                                </CardContent>
                            </Card>
                             <Card className="border-destructive">
                                <CardHeader>
                                    <CardTitle className="text-base text-destructive flex items-center gap-2">
                                        <AlertTriangle/> Danger Zone
                                    </CardTitle>
                                    <CardDescription>These actions are irreversible. Please proceed with caution.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                     <PasswordPromptDialog
                                        title="Are you absolutely sure?"
                                        description="This will delete all employees, transactions, and settings. It will create a backup first. This action cannot be undone."
                                        onConfirm={handleResetDataConfirm}
                                        action="resetData"
                                    >
                                        <Button variant="destructive">
                                            <Trash2 className="mr-2 h-4 w-4"/>
                                            Reset All Data
                                        </Button>
                                    </PasswordPromptDialog>
                                </CardContent>
                            </Card>
                        </CardContent>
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
                                className={cn(
                                    "justify-center h-12 w-12",
                                    activeTab === item.id && "bg-primary/10 text-primary"
                                )}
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
        <Card>
            <CardHeader>
                <CardTitle className="text-2xl md:text-3xl font-bold font-headline">Settings</CardTitle>
                <CardDescription className="text-sm md:text-base text-muted-foreground">Manage your account and application settings.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr] gap-6 items-start">
                    <nav className="hidden md:flex flex-col gap-1 md:sticky md:top-4">
                        {navItems.map(item => (
                            <Button
                                key={item.id}
                                variant={activeTab === item.id ? 'secondary' : 'ghost'}
                                onClick={() => setActiveTab(item.id)}
                                className={cn(
                                    "justify-start gap-3 px-3 text-base h-10",
                                    activeTab === item.id && "bg-primary/10 text-primary"
                                )}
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
            </CardContent>
        </Card>
    );
}

    
