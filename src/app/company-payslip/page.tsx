

"use client";

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, IndianRupee, ArrowLeft, Download, Save, Copy, Pencil, LayoutTemplate, Eye, Loader2 } from 'lucide-react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { DatePicker } from '@/components/client/DatePicker';
import { format, parseISO } from 'date-fns';
import { cn, downloadFile } from '@/lib/utils';
import { useSettingsContext } from '@/context/SettingsContext';
import { StoredCompanyPayslip } from '@/lib/types';
import { useCompanyPayslipContext } from '@/context/CompanyPayslipContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import html2canvas from 'html2canvas';
import { CompanyPayslipTemplate } from '@/components/CompanyPayslipTemplate';

const earningItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required.'),
  hours: z.coerce.number().min(0, 'Hours must be non-negative.'),
  rate: z.coerce.number().min(0, 'Rate must be non-negative.'),
  total: z.coerce.number(),
});

const payslipSchema = z.object({
  clientName: z.string().min(1, 'Client name is required.'),
  payslipNo: z.string().optional(),
  payslipDate: z.date(),
  wagesFrom: z.date(),
  wagesTo: z.date(),
  earnings: z.array(earningItemSchema),
  deductions: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required.'),
    amount: z.coerce.number().min(0, 'Amount must be non-negative.'),
  })),
  template: z.string().optional(),
});

type EarningItem = z.infer<typeof earningItemSchema>;
type PayslipFormValues = z.infer<typeof payslipSchema>;

const allTemplates = [
    { id: 'modern', name: 'Modern', preview: '/templates/modern.png' },
    { id: 'classic', name: 'Classic', preview: '/templates/classic.png' },
    { id: 'minimalist', name: 'Minimalist', preview: '/templates/minimalist.png' },
    { id: 'corporate', name: 'Corporate', preview: '/templates/corporate.png'},
    { id: 'creative', name: 'Creative', preview: '/templates/creative.png'},
    { id: 'elegant', name: 'Elegant', preview: '/templates/elegant.png'},
];


const EarningItemDialog: React.FC<{
  item: Partial<EarningItem>;
  onSave: (data: EarningItem) => void;
  onClose: () => void;
}> = ({ item, onSave, onClose }) => {
  const [name, setName] = React.useState(item.name || '');
  const [hours, setHours] = React.useState<number | ''>(item.hours || '');
  const [rate, setRate] = React.useState<number | ''>(item.rate || '');
  const total = (Number(hours) || 0) * (Number(rate) || 0);

  const handleSave = () => {
    if (name) {
      onSave({ id: item.id || `earning-${Date.now()}`, name, hours: Number(hours) || 0, rate: Number(rate) || 0, total });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item.id ? 'Edit Earning' : 'Add Earning'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="earning-name">Name / Description</Label>
            <Input id="earning-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rizwan Welder" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="earning-hours">Total Hours</Label>
              <Input id="earning-hours" type="number" value={hours} onChange={(e) => setHours(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="earning-rate">Per Hour Rate</Label>
              <Input id="earning-rate" type="number" value={rate} onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0.00" />
            </div>
          </div>
          <Separator />
          <div className="flex justify-between items-center text-lg font-bold">
            <span>Total</span>
            <span>₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave}><Save className="mr-2 h-4 w-4" /> Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default function CompanyPayslipPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { getPayslip, savePayslip } = useCompanyPayslipContext();
    const { companyDetails } = useSettingsContext();
    
    const [isGenerating, setIsGenerating] = React.useState(false);
    const slipTemplateRef = React.useRef<HTMLDivElement>(null);
    const [slipToRender, setSlipToRender] = React.useState<StoredCompanyPayslip | null>(null);

    const [editingEarning, setEditingEarning] = React.useState<Partial<EarningItem> | null>(null);
    const [previewImageUrl, setPreviewImageUrl] = React.useState<string | null>(null);

    const editId = searchParams.get('id');
    const duplicateId = searchParams.get('duplicate');
    const payslipToEdit = React.useMemo(() => {
        const id = editId || duplicateId;
        return id ? getPayslip(id) : null;
    }, [editId, duplicateId, getPayslip]);

    const form = useForm<PayslipFormValues>({
        resolver: zodResolver(payslipSchema),
        defaultValues: {
            clientName: '',
            payslipNo: '',
            payslipDate: new Date(),
            wagesFrom: new Date(),
            wagesTo: new Date(),
            earnings: [],
            deductions: [],
            template: 'modern',
        },
    });

    React.useEffect(() => {
        if (payslipToEdit) {
            form.reset({
                ...payslipToEdit,
                payslipNo: duplicateId ? '' : (payslipToEdit.payslipNo || ''),
                payslipDate: parseISO(payslipToEdit.payslipDate),
                wagesFrom: parseISO(payslipToEdit.wagesFrom),
                wagesTo: parseISO(payslipToEdit.wagesTo),
            });
        }
    }, [payslipToEdit, form, duplicateId]);

    const { fields: earnings, append: appendEarning, update: updateEarning, remove: removeEarning } = useFieldArray({
        control: form.control,
        name: 'earnings',
    });

    const { fields: deductions, append: appendDeduction, remove: removeDeduction } = useFieldArray({
        control: form.control,
        name: 'deductions',
    });
  
    const watchedEarnings = form.watch('earnings');
    const watchedDeductions = form.watch('deductions');

    const grossPay = React.useMemo(() => watchedEarnings.reduce((sum, item) => sum + (item.total || 0), 0), [watchedEarnings]);
    const totalDeductions = React.useMemo(() => watchedDeductions.reduce((sum, item) => sum + (item.amount || 0), 0), [watchedDeductions]);
    const netPay = grossPay - totalDeductions;
    const selectedTemplate = form.watch('template');

    const handleSaveEarning = (data: EarningItem) => {
        const index = earnings.findIndex(item => item.id === data.id);
        if (index > -1) {
            updateEarning(index, data);
        } else {
            appendEarning(data);
        }
        setEditingEarning(null);
    };

    const generateImageData = async (slipData: StoredCompanyPayslip): Promise<string | null> => {
        setSlipToRender(slipData);
        await new Promise(resolve => setTimeout(resolve, 50));

        if (!slipTemplateRef.current) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not find slip template to render.' });
            return null;
        }

        try {
            const canvas = await html2canvas(slipTemplateRef.current, { scale: 2 });
            return canvas.toDataURL('image/jpeg', 0.9);
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Failed to generate image.' });
            return null;
        } finally {
            setSlipToRender(null);
        }
    };
    
    const handleSave = form.handleSubmit(async (data) => {
        setIsGenerating(true);
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt' | 'imageData'> = {
            ...data,
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay,
            totalDeductions,
            netPay,
            template: selectedTemplate,
        };
        
        const isUpdating = !!(editId && !duplicateId);
        const createdAt = (isUpdating && payslipToEdit) ? payslipToEdit.createdAt : new Date().toISOString();

        const imageData = await generateImageData({ ...payslipData, id: '', createdAt, imageData:'' });
        if (!imageData) {
            setIsGenerating(false);
            return;
        }
        
        const finalSlipData = { ...payslipData, imageData };
        const savedSlip = savePayslip(finalSlipData, isUpdating ? editId : undefined);
        
        toast({
            title: `Payslip ${isUpdating ? 'Updated' : 'Saved'}`,
            description: `The payslip for ${data.clientName} has been saved.`,
        });
        
        const response = await fetch(imageData);
        const blob = await response.blob();
        const filename = `kl-${format(new Date(), 'yyMMdd-HHmm')}-company-slip-${savedSlip.clientName}.jpg`;
        downloadFile(blob, filename);

        router.push('/company-payslips');
        setIsGenerating(false);
    });

    const handleDuplicate = form.handleSubmit(async (data) => {
        setIsGenerating(true);
        const payslipData: Omit<StoredCompanyPayslip, 'id' | 'createdAt' | 'imageData'> = {
            ...data,
            payslipNo: '',
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            grossPay, totalDeductions, netPay,
            template: selectedTemplate,
        };

        const imageData = await generateImageData({ ...payslipData, id: '', createdAt: new Date().toISOString(), imageData: '' });
        if (!imageData) {
            setIsGenerating(false);
            return;
        }
        
        const finalSlipData = { ...payslipData, imageData };
        const savedSlip = savePayslip(finalSlipData);
        
        toast({ title: 'Payslip Duplicated', description: `A new payslip for ${data.clientName} has been created.` });
        
        const response = await fetch(imageData);
        const blob = await response.blob();
        const filename = `kl-${format(new Date(), 'yyMMdd-HHmm')}-company-slip-${savedSlip.clientName}.jpg`;
        downloadFile(blob, filename);

        router.push('/company-payslips');
        setIsGenerating(false);
    });
    
    const handlePreview = form.handleSubmit(async (data) => {
        setIsGenerating(true);
        const slipData: StoredCompanyPayslip = {
            id: '', 
            createdAt: new Date().toISOString(),
            clientName: data.clientName,
            payslipNo: data.payslipNo,
            payslipDate: data.payslipDate.toISOString(),
            wagesFrom: data.wagesFrom.toISOString(),
            wagesTo: data.wagesTo.toISOString(),
            earnings: data.earnings,
            deductions: data.deductions,
            grossPay, totalDeductions, netPay,
            template: selectedTemplate,
            imageData: '',
        };
        const imageData = await generateImageData(slipData);
        if (imageData) {
            setPreviewImageUrl(imageData);
        }
        setIsGenerating(false);
    });
  
  return (
    <>
      <Card className="w-full max-w-4xl mx-auto">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => router.push('/company-payslips')}><ArrowLeft className="mr-2" /> Back</Button>
              <h2 className="text-lg font-semibold">{editId ? (duplicateId ? 'Duplicate Payslip' : 'Edit Company Payslip') : 'New Company Payslip'}</h2>
              <div className="flex items-center gap-2">
                  {(editId || duplicateId) && (
                      <Button type="button" variant="outline" size="sm" onClick={handleDuplicate} disabled={isGenerating}><Copy className="mr-2"/> Duplicate</Button>
                  )}
                  <Button type="button" size="sm" variant="outline" onClick={handlePreview} disabled={isGenerating}>
                    {isGenerating && previewImageUrl === null ? <Loader2 className="mr-2 animate-spin"/> : <Eye className="mr-2"/>} Preview
                  </Button>
                  <Button type="button" size="sm" onClick={handleSave} disabled={isGenerating}>
                    {isGenerating && previewImageUrl !== null ? <Loader2 className="mr-2 animate-spin"/> : <Save className="mr-2"/>} Save & Download
                  </Button>
                   <Controller
                      control={form.control}
                      name="template"
                      render={({ field }) => (
                           <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger className="w-auto h-9 text-xs">
                                <div className="flex items-center gap-2">
                                    <LayoutTemplate className="h-4 w-4" />
                                    <SelectValue placeholder="Template" />
                                </div>
                              </SelectTrigger>
                              <SelectContent>
                                {allTemplates.map(template => (
                                    <SelectItem key={template.id} value={template.id}>
                                        <div className="flex items-center gap-2">
                                             <div className="w-5 h-5 rounded-sm bg-muted flex items-center justify-center">
                                                <Image src={template.preview} alt={template.name} width={20} height={28} />
                                            </div>
                                            <span>{template.name}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                              </SelectContent>
                          </Select>
                      )}
                  />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
                 <Controller
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                         <div className="space-y-1.5">
                             <Label>Client Company Name</Label>
                            <Input 
                                {...field}
                                placeholder="Client Company Name" 
                                className="text-lg h-auto p-2" 
                            />
                         </div>
                    )}
                />

              <Card className="p-4 bg-muted/50">
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Payslip #</Label>
                       <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">#</span>
                          <Controller
                              control={form.control}
                              name="payslipNo"
                              render={({ field }) => (
                                <Input {...field} value={field.value || ''} placeholder="001" className="pl-6"/>
                              )}
                          />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Payslip Date</Label>
                      <Controller
                          control={form.control}
                          name="payslipDate"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="w-full justify-start"/>}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Wages From</Label>
                       <Controller
                          control={form.control}
                          name="wagesFrom"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="w-full justify-start"/>}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Wages To</Label>
                      <Controller
                          control={form.control}
                          name="wagesTo"
                          render={({ field }) => <DatePicker date={field.value} setDate={field.onChange} className="w-full justify-start"/>}
                      />
                    </div>
                </div>
              </Card>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2 px-1">Earnings</h3>
              <div className="space-y-1">
                {earnings.map((item, index) => (
                    <div key={item.id} className="flex items-center p-2 rounded-md hover:bg-muted/50">
                        <Button type="button" variant="ghost" className="flex-1 justify-between" onClick={() => setEditingEarning(item)}>
                            <span>{item.name}</span>
                            <span>₹{item.total.toLocaleString('en-IN')}</span>
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeEarning(index)}><Trash2 className="h-4 w-4"/></Button>
                    </div>
                ))}
                <Button type="button" variant="ghost" className="w-full justify-start text-primary" onClick={() => setEditingEarning({})}>
                    <Plus className="mr-2 h-4 w-4"/> Add Item
                </Button>
                <Separator />
                <div className="flex justify-between items-center p-2 font-bold">
                    <span>Gross Pay</span>
                    <span>₹{grossPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2 px-1">Deductions</h3>
              <div className="space-y-1">
                {deductions.map((item, index) => (
                  <div key={item.id} className="flex items-center p-2 group">
                    <Input {...form.register(`deductions.${index}.name`)} placeholder="Deduction name" className="border-0 shadow-none focus-visible:ring-0"/>
                    <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                        <Input type="number" {...form.register(`deductions.${index}.amount`)} placeholder="0.00" value={item.amount || ''} className="pl-8 text-right w-32 border-0 shadow-none focus-visible:ring-0" />
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive invisible group-hover:visible" onClick={() => removeDeduction(index)}><Trash2 className="h-4 w-4"/></Button>
                  </div>
                ))}
                <Button type="button" variant="ghost" className="w-full justify-start text-primary" onClick={() => appendDeduction({ id: `deduction-${Date.now()}`, name: '', amount: 0 })}>
                  <Plus className="mr-2 h-4 w-4" /> Add Item
                </Button>
                <Separator />
                <div className="flex justify-between items-center p-2 font-bold">
                  <span>Total Deductions</span>
                  <span className="text-red-600">-₹{totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

          </CardContent>
          <CardFooter className="p-4 bg-muted/80">
            <div className="flex justify-between items-center w-full text-xl font-bold">
                <span>Net Pay</span>
                <span>₹{netPay.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </CardFooter>
        </Card>
        {editingEarning && (
            <EarningItemDialog
            item={editingEarning}
            onSave={handleSaveEarning}
            onClose={() => setEditingEarning(null)}
            />
        )}
        <Dialog open={!!previewImageUrl} onOpenChange={() => setPreviewImageUrl(null)}>
            <DialogContent className="max-w-4xl h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Payslip Preview</DialogTitle>
                    <DialogDescription>
                    This is a preview of the payslip.
                    </DialogDescription>
                </DialogHeader>
                {previewImageUrl && (
                    <div className="relative w-full h-full">
                         <Image src={previewImageUrl} alt="Payslip Preview" fill className="object-contain" />
                    </div>
                )}
            </DialogContent>
        </Dialog>
         <div className="absolute left-[-9999px] top-[-9999px] w-[210mm]">
            {slipToRender && (
                <div ref={slipTemplateRef}>
                    <CompanyPayslipTemplate data={slipToRender} companyDetails={companyDetails} />
                </div>
            )}
        </div>
    </>
  );
}
