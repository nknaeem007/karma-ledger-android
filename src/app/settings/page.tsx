
"use client";

import * as React from 'react';
import { useState, useEffect, useContext } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Upload, Download, Clock, Save, Building, Mail, Phone, MapPin, PlusCircle, Trash2, Edit, Tag, icons, Search, CaseSensitive, LockKeyhole, AlertTriangle, Smartphone, PenTool, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { EmployeeContext } from '@/context/EmployeeContext';
import { Input } from '@/components/ui/input';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { AutoBackupSettings, CompanyDetails, TransactionCategory, NewCategoryData, SecuritySettings, SecurityQuestion, ProtectedAction } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { Checkbox } from '@/components/ui/checkbox';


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

const slipTemplates = [
    { id: 'template1', name: 'Modern', format: 'a4' as const, preview: 'https://i.ibb.co/k5pT9r5/template-modern.png' },
    { id: 'template2', name: 'Classic', format: 'a4' as const, preview: 'https://i.ibb.co/SQ7bBjb/template-classic.png' },
    { id: 'template3', name: 'Minimal', format: 'a4' as const, preview: 'https://i.ibb.co/kQtY8pS/template-minimal.png' },
    { id: 'template4', name: 'Corporate', format: 'a4' as const, preview: 'https://i.ibb.co/Y0p0y9J/template-corporate.png' },
    { id: 'template5', name: 'Compact', format: 'thermal' as const, preview: 'https://i.ibb.co/hWg150G/template-compact.png' },
]

type PrintFormat = 'a4' | 'thermal';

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

const protectedActionsConfig: { id: ProtectedAction; label: string; description: string }[] = [
    { id: 'deleteEmployee', label: 'Delete Employee', description: 'Ask for password before deleting an employee.' },
    { id: 'deleteTransaction', label: 'Delete Transaction', description: 'Ask for password before deleting a transaction.' },
    { id: 'clearDebit', label: 'Clear Debits', description: 'Ask for password before settling an employee\'s debit balance.' },
    { id: 'changeSlipStatus', label: 'Change Slip Status', description: 'Ask for password before changing a payment slip\'s status.' },
    { id: 'deleteSlip', label: 'Delete Payment Slips', description: 'Ask for password before deleting payment slips.' },
    { id: 'resetData', label: 'Reset All Data', description: 'Ask for password before resetting all application data.' },
];

const securityQuestionsList = [
    "What was your first pet's name?",
    "What is your mother's maiden name?",
    "What was the name of your elementary school?",
    "In what city were you born?",
    "What is your favorite book?",
];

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

function ForgotPasswordDialog({ children }: { children: React.ReactNode }) {
    const { toast } = useToast();
    const { adminPassword, setAdminPassword, securityQuestions, setSecurityQuestions } = useContext(EmployeeContext);
    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(1); // 1: answer questions, 2: set new password
    const [answers, setAnswers] = useState<string[]>([]);
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');


    const handleVerifyAnswers = () => {
        if (answers.length !== securityQuestions.length) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please answer all questions.' });
            return;
        }

        const isCorrect = securityQuestions.every((q, i) => q.answer.toLowerCase() === answers[i]?.toLowerCase());
        
        if (isCorrect) {
            setStep(2);
            toast({ title: 'Success', description: 'Answers verified. You can now set a new password.' });
        } else {
            toast({ variant: 'destructive', title: 'Incorrect Answers', description: 'One or more answers are incorrect. Please try again.' });
        }
    };
    
    const handleResetPassword = () => {
         if (newPassword !== confirmNewPassword) {
            toast({ variant: 'destructive', title: 'Passwords Do Not Match', description: 'The new password and confirmation do not match.' });
            return;
        }
        if (!newPassword) {
            toast({ variant: 'destructive', title: 'Password Required', description: 'New password cannot be empty.' });
            return;
        }
        setAdminPassword(newPassword);
        toast({ title: 'Password Reset Successful', description: 'Your admin password has been updated.' });
        setIsOpen(false);
    };
    
    useEffect(() => {
        if(isOpen) {
            setStep(1);
            setAnswers(new Array(securityQuestions.length).fill(''));
            setNewPassword('');
            setConfirmNewPassword('');
        }
    }, [isOpen, securityQuestions]);

    if (securityQuestions.length === 0) {
        return (
            <AlertDialog>
                <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>No Security Questions Set</AlertDialogTitle>
                        <AlertDialogDescription>
                            You have not set up any security questions. Please set them up in the security settings to enable password recovery.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction>OK</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        )
    }

    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Forgot Password</DialogTitle>
                    <DialogDescription>
                       {step === 1 ? 'Answer your security questions to proceed.' : 'Set your new admin password.'}
                    </DialogDescription>
                </DialogHeader>
                {step === 1 ? (
                    <div className="space-y-4 py-4">
                        {securityQuestions.map((q, i) => (
                             <div key={i} className="space-y-2">
                                <Label htmlFor={`answer-${i}`}>{q.question}</Label>
                                <Input 
                                    id={`answer-${i}`}
                                    type="text"
                                    value={answers[i]}
                                    onChange={(e) => {
                                        const newAnswers = [...answers];
                                        newAnswers[i] = e.target.value;
                                        setAnswers(newAnswers);
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="newPasswordReset">New Password</Label>
                            <Input 
                                id="newPasswordReset" 
                                type="password" 
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirmNewPasswordReset">Confirm New Password</Label>
                            <Input 
                                id="confirmNewPasswordReset" 
                                type="password"
                                value={confirmNewPassword}
                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                            />
                        </div>
                    </div>
                )}
                <DialogFooter>
                    {step === 1 ? (
                        <Button onClick={handleVerifyAnswers}>Verify Answers</Button>
                    ) : (
                         <Button onClick={handleResetPassword}>Reset Password</Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function SettingsPage() {
    const { toast } = useToast();
    const { 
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
        securitySettings,
        setSecuritySettings,
        securityQuestions,
        setSecurityQuestions,
    } = useContext(EmployeeContext);
    const { theme, setTheme } = useTheme();
    const [accentColor, setAccentColor] = useState('195 90% 50%');
    const [slipTemplate, setSlipTemplate] = useState('template1');
    const [printFormat, setPrintFormat] = useState<PrintFormat>('a4');
    const [appIcon, setAppIcon] = useState(DEFAULT_ICON);
    const [fontSize, setFontSize] = useState(16);
    const [stylusMode, setStylusMode] = useState(false);
    
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    
    const [localSecurityQuestions, setLocalSecurityQuestions] = useState<SecurityQuestion[]>([]);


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

    useEffect(() => {
        const savedColor = localStorage.getItem('accentColor') || '195 90% 50%';
        setAccentColor(savedColor);
        const savedBackupSettings = localStorage.getItem('autoBackupSettings');
        if (savedBackupSettings) setAutoBackupSettings(JSON.parse(savedBackupSettings));
        const savedTemplate = localStorage.getItem('paymentSlipTemplate') || 'template1';
        setSlipTemplate(savedTemplate);
        const templateDetails = slipTemplates.find(t => t.id === savedTemplate);
        setPrintFormat(templateDetails?.format || 'a4');
        const savedCompanyDetails = localStorage.getItem('companyDetails');
        if (savedCompanyDetails) setCompanyDetails(JSON.parse(savedCompanyDetails));
        const savedIcon = localStorage.getItem('pwa-icon-192');
        if (savedIcon) setAppIcon(savedIcon);
        else setAppIcon(DEFAULT_ICON);
        const savedFontSize = localStorage.getItem('fontSize');
        if (savedFontSize) {
            setFontSize(parseInt(savedFontSize, 10));
        }
        const savedStylusMode = localStorage.getItem('stylusMode') === 'true';
        setStylusMode(savedStylusMode);
    }, []);

     useEffect(() => {
        setLocalSecurityQuestions(securityQuestions);
    }, [securityQuestions]);
    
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

    const handleFontSizeChange = (value: number[]) => {
        const newSize = value[0];
        setFontSize(newSize);
        document.documentElement.style.fontSize = `${newSize}px`;
        localStorage.setItem('fontSize', String(newSize));
    };

    const handleStylusModeChange = (checked: boolean) => {
        setStylusMode(checked);
        localStorage.setItem('stylusMode', String(checked));
        window.dispatchEvent(new Event('storage'));
        toast({
            title: 'Stylus Mode Updated',
            description: `Signature pad will now ${checked ? 'only accept stylus input' : 'accept all inputs'}.`,
        });
    };

    const handleTemplateChange = (templateId: string) => {
        setSlipTemplate(templateId);
        localStorage.setItem('paymentSlipTemplate', templateId);
         toast({ title: 'Template Updated', description: `Payment slips will now use the "${slipTemplates.find(t => t.id === templateId)?.name}" template.`});
    };

    const handlePrintFormatChange = (format: PrintFormat) => {
        setPrintFormat(format);
        const firstTemplateOfFormat = slipTemplates.find(t => t.format === format);
        if (firstTemplateOfFormat) handleTemplateChange(firstTemplateOfFormat.id);
    }

    const handleCompanyDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCompanyDetails(prev => ({...prev, [name]: value}));
    };
    
    const saveCompanyDetails = () => {
        localStorage.setItem('companyDetails', JSON.stringify(companyDetails));
        toast({ title: 'Company Details Saved', description: 'Your company information has been updated.' });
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

    const handleProtectedActionChange = (action: ProtectedAction, checked: boolean) => {
        setSecuritySettings(prev => ({...prev, [action]: checked }));
        toast({ title: 'Security Setting Updated' });
    };

    const handleAddSecurityQuestion = () => {
        if (localSecurityQuestions.length < 3) {
            setLocalSecurityQuestions([...localSecurityQuestions, { question: '', answer: '' }]);
        }
    };

    const handleRemoveSecurityQuestion = (index: number) => {
        setLocalSecurityQuestions(localSecurityQuestions.filter((_, i) => i !== index));
    };

    const handleSecurityQuestionChange = (index: number, field: 'question' | 'answer', value: string) => {
        const newQuestions = [...localSecurityQuestions];
        newQuestions[index][field] = value;
        setLocalSecurityQuestions(newQuestions);
    };

    const saveSecurityQuestions = () => {
        if (localSecurityQuestions.some(q => !q.question || !q.answer)) {
             toast({ variant: 'destructive', title: 'Incomplete Questions', description: 'Please fill out all parts of each security question.' });
            return;
        }
        setSecurityQuestions(localSecurityQuestions);
        toast({ title: 'Security Questions Saved' });
    };

    const filteredTemplates = slipTemplates.filter(t => t.format === printFormat);

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your account, theme, and application settings.</p>
            </div>

            <Tabs defaultValue="appearance" className="w-full">
                <ScrollArea className="w-full whitespace-nowrap">
                    <TabsList className="inline-flex w-auto mb-2">
                        <TabsTrigger value="appearance">Appearance</TabsTrigger>
                        <TabsTrigger value="company">Company</TabsTrigger>
                        <TabsTrigger value="categories">Categories</TabsTrigger>
                        <TabsTrigger value="data">Data</TabsTrigger>
                        <TabsTrigger value="security">Security</TabsTrigger>
                    </TabsList>
                </ScrollArea>
                <TabsContent value="appearance">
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
                                    className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2"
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
                                     <Label className="[&:has([data-state=checked])>div]:border-primary col-span-2 sm:col-span-1">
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
                                <Label>Font Size</Label>
                                <div className="p-2 border rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <CaseSensitive className="h-4 w-4 text-muted-foreground" />
                                        <Slider
                                            value={[fontSize]}
                                            onValueChange={handleFontSizeChange}
                                            max={20}
                                            min={12}
                                            step={1}
                                        />
                                        <CaseSensitive className="h-6 w-6 text-muted-foreground" />
                                    </div>
                                    <div className="text-center text-sm text-muted-foreground mt-2">
                                        Base size: {fontSize}px
                                    </div>
                                </div>
                            </div>
                             <div className="space-y-2">
                                <Label>App Icon</Label>
                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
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
                            <div className="space-y-2">
                                <Label>Stylus Input</Label>
                                <div className="p-4 border rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                                    <div className='flex items-center gap-3'>
                                        <PenTool className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="font-medium">Stylus Only Mode</p>
                                            <p className="text-xs text-muted-foreground">Force signatures to be drawn only with a stylus pen.</p>
                                        </div>
                                    </div>
                                    <Switch
                                        checked={stylusMode}
                                        onCheckedChange={handleStylusModeChange}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="company">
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
                    <Card className="mt-8">
                        <CardHeader>
                            <CardTitle>Payment Slip Templates</CardTitle>
                            <CardDescription>Choose a template for generating slips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                             <div className="space-y-2">
                                <Label>Print Format</Label>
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
                                <RadioGroup
                                    value={slipTemplate}
                                    onValueChange={handleTemplateChange}
                                    className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2"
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
                 </TabsContent>
                 <TabsContent value="categories">
                     <Card>
                        <CardHeader>
                            <CardTitle>Transaction Categories</CardTitle>
                            <CardDescription>Customize categories for credits and debits.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid sm:grid-cols-2 gap-6">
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
                 </TabsContent>
                 <TabsContent value="data">
                     <Card>
                        <CardHeader>
                            <CardTitle>Data Management</CardTitle>
                            <CardDescription>Manage backups and other data-related settings.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label>Manual Backup & Restore</Label>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <Button onClick={handleBackup} className="w-full sm:w-auto">
                                        <Download className="mr-2 h-4 w-4" />
                                        Backup
                                    </Button>
                                    <Button variant="outline" className="w-full sm:w-auto" asChild>
                                    <Label>
                                        <Upload className="mr-2 h-4 w-4" />
                                        Restore
                                        <input type="file" accept=".zip" className="sr-only" onChange={handleRestore} />
                                    </Label>
                                    </Button>
                                </div>
                             </div>
                             <div className="space-y-2">
                                <Label>Automatic Backup</Label>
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
                                    This action is irreversible. A backup will be automatically downloaded before deleting data.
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
                 </TabsContent>
                 <TabsContent value="security">
                    <Card>
                        <CardHeader>
                            <CardTitle>Admin Password</CardTitle>
                            <CardDescription>Set a password to protect sensitive actions.</CardDescription>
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
                        <CardFooter className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                            <Button onClick={handlePasswordSave}>
                                <Save className="mr-2 h-4 w-4" />
                                {adminPassword ? 'Update Password' : 'Set Password'}
                            </Button>
                            <div className="flex gap-2">
                                {adminPassword && (
                                     <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Remove Password
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Remove Password?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Enter your current password to remove admin password protection. This will make sensitive actions accessible to anyone.
                                                </AlertDialogDescription>
                                                <div className="space-y-2 pt-2">
                                                    <Label htmlFor="currentPasswordRemove">Current Password</Label>
                                                    <Input 
                                                        id="currentPasswordRemove" 
                                                        type="password" 
                                                        value={currentPassword}
                                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                                        placeholder="Enter current password" 
                                                    />
                                                </div>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={handlePasswordRemove}>Remove</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}
                                 <ForgotPasswordDialog>
                                    <Button variant="link">
                                        Forgot Password?
                                    </Button>
                                </ForgotPasswordDialog>
                            </div>
                        </CardFooter>
                    </Card>

                    {adminPassword && (
                        <Card className="mt-8">
                            <CardHeader>
                                <CardTitle>Protected Actions</CardTitle>
                                <CardDescription>Choose which actions require the admin password.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-1">
                                {protectedActionsConfig.map(item => (
                                    <div key={item.id} className="flex items-center justify-between p-3 border-b last:border-b-0 -mx-6 px-6">
                                         <div>
                                            <Label htmlFor={item.id} className="font-medium">{item.label}</Label>
                                            <p className="text-xs text-muted-foreground">{item.description}</p>
                                         </div>
                                        <Checkbox
                                            id={item.id}
                                            checked={securitySettings[item.id] ?? false}
                                            onCheckedChange={(checked) => handleProtectedActionChange(item.id, !!checked)}
                                        />
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                    
                     <Card className="mt-8">
                        <CardHeader>
                            <CardTitle>Security Questions</CardTitle>
                            <CardDescription>Set up security questions to recover your password if you forget it. You must set at least one.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {localSecurityQuestions.map((sq, index) => (
                                <div key={index} className="space-y-2 p-3 border rounded-lg relative">
                                    <div className="space-y-2">
                                        <Label htmlFor={`question-${index}`}>Question {index + 1}</Label>
                                        <select
                                            id={`question-${index}`}
                                            value={sq.question}
                                            onChange={(e) => handleSecurityQuestionChange(index, 'question', e.target.value)}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-sm ring-offset-background"
                                        >
                                            <option value="" disabled>Select a question</option>
                                            {securityQuestionsList.map(q => <option key={q} value={q}>{q}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`answer-${index}`}>Answer</Label>
                                        <Input
                                            id={`answer-${index}`}
                                            type="password"
                                            value={sq.answer}
                                            onChange={(e) => handleSecurityQuestionChange(index, 'answer', e.target.value)}
                                            placeholder="Your secret answer"
                                        />
                                    </div>
                                    <Button variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleRemoveSecurityQuestion(index)}>
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                </div>
                            ))}
                            {localSecurityQuestions.length < 3 && (
                                <Button variant="outline" onClick={handleAddSecurityQuestion}>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Question
                                </Button>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button onClick={saveSecurityQuestions}>
                                <Save className="mr-2 h-4 w-4"/>
                                Save Security Questions
                            </Button>
                        </CardFooter>
                    </Card>
                 </TabsContent>
            </Tabs>
        </div>
    );
}

    