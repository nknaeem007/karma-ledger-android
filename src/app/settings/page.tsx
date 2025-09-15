

"use client";

import { useState, useEffect, useContext } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Check, Palette, Upload, Download, Clock, Save, FileText, Building, Mail, Phone, MapPin, Printer, Smartphone, PlusCircle, Trash2, Edit, Tag, icons, Icon as LucideIcon, Pipette, Search, CaseSensitive, LockKeyhole, AlertTriangle, PenTool } from 'lucide-react';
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
import { AdminPinDialog } from '@/components/AdminPinDialog';
import type { AutoBackupSettings, CompanyDetails, TransactionCategory, NewCategoryData } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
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
    { id: 'template1', name: 'Modern', format: 'a4' as const, preview: 'https://placehold.co/210x297/DDEFFD/1E88E5?text=Modern' },
    { id: 'template2', name: 'Classic', format: 'a4' as const, preview: 'https://placehold.co/210x297/F3E5F5/8E24AA?text=Classic' },
    { id: 'template3', name: 'Minimal', format: 'a4' as const, preview: 'https://placehold.co/210x297/E8F5E9/43A047?text=Minimal' },
    { id: 'template4', name: 'Corporate', format: 'a4' as const, preview: 'https://placehold.co/210x297/E3F2FD/1976D2?text=Corporate' },
    { id: 'template5', name: 'Compact', format: 'thermal' as const, preview: 'https://placehold.co/150x210/FFF3E0/FB8C00?text=Compact' },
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
    onSave: (data: CategoryFormValues & { id?: string }) => void;
    children: React.ReactNode;
}


const IconPicker: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
    const [search, setSearch] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    
    useEffect(() => {
        if (!isOpen) {
            setSearch('');
        }
    }, [isOpen]);
    
    const SelectedIcon = icons[value as keyof typeof icons] || Tag;
    const filteredIcons = iconNames.filter(name => name.toLowerCase().includes(search.toLowerCase()));

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start gap-2">
                    <SelectedIcon className="h-5 w-5" />
                    <span>{value}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-2">
                 <div className="flex items-center border-b px-3 mb-2">
                    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search icons..."
                        className="flex h-10 w-full rounded-md border-none bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                </div>
                <ScrollArea className="h-64" style={{ touchAction: 'auto' }}>
                     <div className="grid grid-cols-5 gap-2 p-2">
                        {filteredIcons.map(iconName => {
                            const Icon = icons[iconName];
                            return (
                                <Button
                                    key={iconName}
                                    variant="outline"
                                    size="icon"
                                    className={cn("h-10 w-10", value === iconName && "ring-2 ring-primary")}
                                    onClick={() => {
                                        onChange(iconName);
                                        setIsOpen(false);
                                    }}
                                >
                                    <Icon className="h-5 w-5" />
                                </Button>
                            );
                        })}
                    </div>
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
};


function CategoryDialog({ type, category, onSave, children }: CategoryDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    
    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: category?.name || '',
            icon: category?.icon || 'Package',
            color: category?.color || '',
            hasCounter: category?.hasCounter || false,
        },
    });

    useEffect(() => {
        if(isOpen) {
            form.reset({
                name: category?.name || '',
                icon: category?.icon || 'Package',
                color: category?.color || categoryColors[0],
                hasCounter: category?.hasCounter || false,
            })
        }
    }, [isOpen, category, form]);

    const onSubmit = (data: CategoryFormValues) => {
        onSave({ ...data, id: category?.id });
        setIsOpen(false);
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{category ? 'Edit' : 'Add'} {type === 'credit' ? 'Credit' : 'Debit'} Category</DialogTitle>
                    <DialogDescription>Define a category for your transactions.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                                                    <Button variant="outline" className="w-full justify-start gap-2">
                                                        <div className="w-4 h-4 rounded-full border" style={{backgroundColor: field.value}}></div>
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
                                                                className="h-8 w-8"
                                                                style={{backgroundColor: color}}
                                                                onClick={() => field.onChange(color)}
                                                            >
                                                                {field.value === color && <Check className="h-4 w-4 text-white"/>}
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
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                                <FormControl>
                                    <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                    <FormLabel>
                                    Enable Counter
                                    </FormLabel>
                                    <DialogDescription>
                                        Track installments for this category (e.g., for EMIs).
                                    </DialogDescription>
                                </div>
                                </FormItem>
                            )}
                            />
                         <DialogFooter>
                            <Button type="submit">Save Category</Button>
                         </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export default function SettingsPage() {
    const { toast } = useToast();
    const { restoreData, backupData, creditCategories, debitCategories, addCategory, updateCategory, deleteCategory, resetAllData } = useContext(EmployeeContext);
    const { theme, setTheme } = useTheme();
    const [accentColor, setAccentColor] = useState('195 90% 50%');
    const [slipTemplate, setSlipTemplate] = useState('template1');
    const [printFormat, setPrintFormat] = useState<PrintFormat>('a4');
    const [appIcon, setAppIcon] = useState(DEFAULT_ICON);
    const [fontSize, setFontSize] = useState(16);
    const [adminPin, setAdminPin] = useState('');
    const [isPinDialogOpenForReset, setIsPinDialogOpenForReset] = useState(false);
    const [stylusMode, setStylusMode] = useState(false);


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
        const savedPin = localStorage.getItem('adminPin');
        if (savedPin) setAdminPin(savedPin);
        const savedStylusMode = localStorage.getItem('stylusMode') === 'true';
        setStylusMode(savedStylusMode);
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

    const handleFontSizeChange = (value: number[]) => {
        const newSize = value[0];
        setFontSize(newSize);
        document.documentElement.style.fontSize = `${newSize}px`;
        localStorage.setItem('fontSize', String(newSize));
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
    
    const handleSavePin = () => {
        if (adminPin.length === 4 && /^\d{4}$/.test(adminPin)) {
            localStorage.setItem('adminPin', adminPin);
            toast({ title: 'Admin PIN Saved', description: 'Your new PIN has been set.' });
        } else {
            toast({ variant: 'destructive', title: 'Invalid PIN', description: 'PIN must be exactly 4 digits.' });
        }
    };

    const handleStylusModeChange = (checked: boolean) => {
        setStylusMode(checked);
        localStorage.setItem('stylusMode', String(checked));
        toast({ title: 'Signature Mode Updated', description: `Stylus Pen Mode is now ${checked ? 'ON' : 'OFF'}.` });
         window.dispatchEvent(new Event('storage'));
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
            toast({ title: 'Restore Successful', description: 'Your data has been restored.' });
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
                const canvas = document.createElement('canvas');
                canvas.width = 192;
                canvas.height = 192;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    toast({ variant: 'destructive', title: 'Image Error', description: 'Could not process image.' });
                    return;
                }
                ctx.drawImage(img, 0, 0, 192, 192);
                const resizedDataUrl = canvas.toDataURL('image/png');
                
                localStorage.setItem('pwa-icon-192', resizedDataUrl);
                setAppIcon(resizedDataUrl);
                toast({ title: 'App Icon Updated', description: 'Reload the app to see changes.' });
                window.location.reload();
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
        
        if (id) { // Update
            updateCategory(type, { ...categoryData, id });
            toast({ title: 'Category Updated', description: `The "${data.name}" category has been saved.` });
        } else { // Add
            addCategory(type, categoryData);
            toast({ title: 'Category Added', description: `The "${data.name}" category has been created.` });
        }
    };

    const handleDeleteCategory = (type: 'credit' | 'debit', categoryId: string) => {
        deleteCategory(type, categoryId);
        toast({ title: 'Category Deleted', description: `The category has been removed.` });
    };
    
    const handleResetDataConfirm = async () => {
        await resetAllData();
        toast({
            title: 'Data Reset',
            description: 'A backup has been automatically downloaded, and all application data has been cleared.'
        });
    };

    const filteredTemplates = slipTemplates.filter(t => t.format === printFormat);

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Settings</h1>
                <p className="text-muted-foreground">Manage your account, theme, and application settings.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-8">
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
                                    className="grid max-w-md grid-cols-3 gap-4 pt-2"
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
                                <div className="grid grid-cols-4 md:grid-cols-8 gap-2 pt-2">
                                    {accentColors.map((color) => (
                                        <Button
                                            key={color.name}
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
                                <Label>Icon This pop up window make touch scrolable</Label>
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

                    <Card>
                        <CardHeader>
                            <CardTitle>Signature Pad</CardTitle>
                            <CardDescription>Configure the behavior of the signature pad.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="flex items-center space-x-2">
                                <Switch id="stylus-mode" checked={stylusMode} onCheckedChange={handleStylusModeChange} />
                                <Label htmlFor="stylus-mode" className="flex flex-col gap-1">
                                    <span>Stylus Pen Mode</span>
                                     <span className="text-xs font-normal text-muted-foreground">For palm rejection, accepts pen input only.</span>
                                </Label>
                            </div>
                        </CardContent>
                    </Card>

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
                                                <div key={cat.id} className="flex items-center justify-between p-1 rounded-md hover:bg-muted/50">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-5 h-5 rounded-sm flex items-center justify-center" style={{ backgroundColor: cat.color ? `${cat.color}20` : 'transparent' }}>
                                                            <Icon className="h-4 w-4" style={{ color: cat.color }} />
                                                        </div>
                                                        <span className="text-sm">{cat.name}</span>
                                                    </div>
                                                    <div className="flex items-center">
                                                         <CategoryDialog type={type} category={cat} onSave={handleSaveCategory(type)}>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7">
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                         </CategoryDialog>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteCategory(type, cat.id)}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                     </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Security</CardTitle>
                            <CardDescription>Manage security settings for the application.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-2">
                                <Label htmlFor="admin-pin">Admin PIN</Label>
                                <p className="text-sm text-muted-foreground">Set a 4-digit PIN to protect sensitive actions.</p>
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <LockKeyhole className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            id="admin-pin"
                                            type="password"
                                            maxLength={4}
                                            value={adminPin}
                                            onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, ''))}
                                            placeholder="Enter 4-digit PIN"
                                            className="pl-8"
                                        />
                                    </div>
                                    <Button onClick={handleSavePin} size="sm">
                                        <Save className="mr-2 h-4 w-4" />
                                        Save
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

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

                     <Card>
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

                     <Card>
                        <CardHeader>
                            <CardTitle>Data Management</CardTitle>
                            <CardDescription>Save your data to a file or restore it from a backup.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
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
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                         <Button variant="destructive" size="sm">
                                            Reset All Data
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete all data, including employees, transactions, and settings. A backup will be automatically downloaded first. This action cannot be undone.
                                            </Description>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => setIsPinDialogOpenForReset(true)}>
                                                I understand, reset everything
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </CardFooter>
                    </Card>
                </div>
            </div>
             {isPinDialogOpenForReset && (
                <AdminPinDialog
                    open={isPinDialogOpenForReset}
                    onOpenChange={setIsPinDialogOpenForReset}
                    onConfirm={handleResetDataConfirm}
                />
            )}
        </div>
    );
}
