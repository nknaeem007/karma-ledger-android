
"use client";

import * as React from 'react';
import { useState, useEffect, useContext } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Upload, Download, Clock, Save, Building, Mail, Phone, MapPin, PlusCircle, Trash2, Edit, Tag, icons, Search, AlertTriangle, Smartphone, Palette, LayoutTemplate, Shield, Database, Tags, Eye, KeyRound, HelpCircle, FileUp, LogOut, Loader2, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';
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
    } = useSettingsContext();

    const { theme, setTheme, systemTheme, resolvedTheme } = useTheme();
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

    const renderContent = () => {
        // This is the correct way to determine which radio button should be checked.
        // It accounts for when 'system' is the theme, and what the system theme resolves to.
        const displayTheme = theme === 'system' ? 'system' : resolvedTheme;

        return (
            <Card>
                <CardHeader>
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>Customize the look and feel of the application.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label>Color Mode</Label>
                        <ClientOnly>
                            <RadioGroup
                                value={displayTheme}
                                onValueChange={setTheme}
                                className="grid grid-cols-2 sm:grid-cols-3 gap-2 md:gap-4 pt-2"
                            >
                                <Label className="[&:has([data-state=checked])>div]:border-primary cursor-pointer">
                                    <RadioGroupItem value="light" className="sr-only" />
                                    <div className="items-center rounded-md border-2 border-muted p-1 hover:border-accent">
                                        <div className="space-y-2 rounded-sm bg-[#ecedef] p-2">
                                            <div className="h-2 w-[80px] rounded-lg bg-slate-400" />
                                            <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                        </div>
                                    </div>
                                    <span className="block w-full p-2 text-center font-normal">Light</span>
                                </Label>
                                <Label className="[&:has([data-state=checked])>div]:border-primary cursor-pointer">
                                    <RadioGroupItem value="dark" className="sr-only" />
                                    <div className="items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground">
                                        <div className="space-y-2 rounded-sm bg-slate-950 p-2">
                                            <div className="h-2 w-[80px] rounded-lg bg-slate-400" />
                                            <div className="h-2 w-[100px] rounded-lg bg-slate-400" />
                                        </div>
                                    </div>
                                    <span className="block w-full p-2 text-center font-normal">Dark</span>
                                </Label>
                                <Label className="[&:has([data-state=checked])>div]:border-primary cursor-pointer">
                                    <RadioGroupItem value="system" className="sr-only" />
                                    <div className="items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground">
                                        <div className="flex h-full items-center justify-center py-2">
                                            <Smartphone className="h-6 w-6 text-muted-foreground"/>
                                        </div>
                                    </div>
                                    <span className="block w-full p-2 text-center font-normal">System</span>
                                </Label>
                            </RadioGroup>
                        </ClientOnly>
                    </div>

                    <div className="space-y-2">
                        <Label>Theme</Label>
                        <RadioGroup
                            value={appTheme}
                            onValueChange={handleThemeChange}
                            className="grid grid-cols-2 sm:grid-cols-3 gap-2 md:gap-4 pt-2"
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
                                    <span className="block w-full p-2 text-center font-normal">{t.name}</span>
                                </Label>
                            ))}
                        </RadioGroup>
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
                                    activeTab === item.id && "bg-primary/10 text-primary animate-neon-glow"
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

    