
"use client";

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, FileDown, Eye, Trash2, CheckCircle2, AlertCircle, XCircle, Hourglass, MoreVertical, Share2, Signature, Filter, Flag, ChevronDown, Building, Group, Grid, List } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import Image from 'next/image';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { cn, downloadFile } from '@/lib/utils';
import { format } from 'date-fns';
import type { StoredSlip, SlipStatus, PaymentSlipData } from '@/lib/types';
import { SignatureDialog } from '@/components/SignatureDialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';
import { usePaymentSlipContext } from '@/context/PaymentSlipContext';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


const statusConfig: { [key in SlipStatus]: { icon: React.ElementType, color: string, label: string } } = {
    Paid: { icon: CheckCircle2, color: 'bg-green-500/80', label: 'Paid' },
    Pending: { icon: Hourglass, color: 'bg-yellow-500/80', label: 'Pending' },
    Minus: { icon: XCircle, color: 'bg-red-500/80', label: 'Minus' },
    'Partially Paid': { icon: AlertCircle, color: 'bg-blue-500/80', label: 'Partially Paid' },
    Hold: { icon: Flag, color: 'bg-orange-500/80', label: 'Hold' },
};


export default function GalleryPage() {
  const { paymentSlips: slips, updateSlips } = usePaymentSlipContext();
  const [filteredSlips, setFilteredSlips] = React.useState<StoredSlip[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSlips, setSelectedSlips] = React.useState<string[]>([]);
  const { toast } = useToast();

  const [isShareSupported, setIsShareSupported] = React.useState(false);
  const [signatureRequest, setSignatureRequest] = React.useState<{slip: StoredSlip, targetStatus: SlipStatus} | null>(null);

  const watermarkRef = React.useRef<HTMLDivElement>(null);
  const [slipForWatermark, setSlipForWatermark] = React.useState<{data: PaymentSlipData, id: string, signatureData: string, remark?: string, timestamp: string, status: SlipStatus} | null>(null);

  const [statusFilter, setStatusFilter] = React.useState<SlipStatus | 'all'>('all');
  const [companyFilter, setCompanyFilter] = React.useState<string>('all');
  const [groupFilter, setGroupFilter] = React.useState<string>('all');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');


  React.useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
      setIsShareSupported(true);
    }
  }, []);

  const handleSignatureSave = (slipId: string, signatureData: string, remark?: string, timestamp?: string) => {
      const slipToUpdate = slips.find(s => s.id === slipId);
      if (!slipToUpdate || !timestamp || !signatureRequest) return;
      
      const newStatus = signatureRequest.targetStatus;

      // Pass the original data, not the slip object which might contain an old image
      setSlipForWatermark({ data: slipToUpdate.data, id: slipToUpdate.id, signatureData, remark, timestamp, status: newStatus });

      setSignatureRequest(null);
  };

  // Effect to generate watermarked image
  React.useEffect(() => {
    const generateWatermarkedImage = async () => {
      if (slipForWatermark && watermarkRef.current) {
        try {
            const canvas = await html2canvas(watermarkRef.current, {
                scale: 2,
                allowTaint: true,
                useCORS: true,
                backgroundColor: 'white',
            });
            const newImageData = canvas.toDataURL('image/jpeg', 0.9);
            
            const { id, data, signatureData, remark, timestamp, status } = slipForWatermark;
            
            const updatedSlips = slips.map(s =>
                s.id === id ? { ...s, data, imageData: newImageData, signatureData, status, remark, signatureTimestamp: timestamp } : s
            );
            updateSlips(updatedSlips);

            toast({
                title: `Slip Marked as ${status}`,
                description: `The payment slip for ${data.employee.name} has been updated.`,
            });
        } catch (error) {
            console.error("Error generating watermarked image:", error);
            toast({
                variant: 'destructive',
                title: 'Watermark Failed',
                description: 'Could not add signature to the image.',
            });
        } finally {
            setSlipForWatermark(null);
        }
      }
    };
    
    // Add a short delay to ensure the DOM is ready for capture
    if(slipForWatermark) {
        const timer = setTimeout(generateWatermarkedImage, 100);
        return () => clearTimeout(timer);
    }
  }, [slipForWatermark, slips, toast, updateSlips]);

  const handleChangeStatus = (slipId: string, newStatus: SlipStatus) => {
    const slipToUpdate = slips.find(s => s.id === slipId);
    if (!slipToUpdate) return;
    
    // Always require signature for Paid or Partially Paid, regardless of current state
    if (newStatus === 'Paid' || newStatus === 'Partially Paid') {
        setSignatureRequest({slip: slipToUpdate, targetStatus: newStatus});
        return;
    }
    
    // For other status changes (e.g., to Hold), use password protection logic
    const updatedSlips = slips.map(s => s.id === slipId ? { ...s, status: newStatus } : s);
    updateSlips(updatedSlips);
    toast({
        title: 'Status Updated',
        description: `Slip status changed to ${newStatus}.`,
    });
  }

  const uniqueCompanies = React.useMemo(() => {
    const companies = new Set<string>();
    slips.forEach(slip => {
        if (slip.data.employee.company) {
            companies.add(slip.data.employee.company);
        }
    });
    return Array.from(companies);
  }, [slips]);
  
  const uniqueGroups = React.useMemo(() => {
    const groups = new Set<string>();
    slips.forEach(slip => {
        if (slip.data.employee.group) {
            groups.add(slip.data.employee.group);
        }
    });
    return Array.from(groups);
  }, [slips]);

  React.useEffect(() => {
    const sortedSlips = [...slips].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const results = sortedSlips.filter(slip => {
        const searchTermMatch = slip.data.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            slip.data.payPeriod.toLowerCase().includes(searchTerm.toLowerCase());
        
        const statusMatch = statusFilter === 'all' || slip.status === statusFilter;
        
        const companyMatch = companyFilter === 'all' || slip.data.employee.company === companyFilter;
        
        const groupMatch = groupFilter === 'all' || slip.data.employee.group === groupFilter;

        return searchTermMatch && statusMatch && companyMatch && groupMatch;
    });
    setFilteredSlips(results);
    // Deselect slips that are no longer visible
    setSelectedSlips(prev => prev.filter(id => results.some(s => s.id === id)));
  }, [searchTerm, slips, statusFilter, companyFilter, groupFilter]);

  const handleDownloadPdf = async (slip: StoredSlip) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const img = new window.Image();
    img.src = slip.imageData;
    
    img.onload = async () => {
      const imgProps = pdf.getImageProperties(img);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(img, 'JPEG', 0, 0, pdfWidth, pdfHeight);
  
      if (slip.signatureData) {
        pdf.setFontSize(8);
        if (slip.signatureTimestamp) {
            pdf.text(`Signed on: ${format(new Date(slip.signatureTimestamp), 'dd/MM/yyyy, hh:mm a')}`, 15,  pdf.internal.pageSize.getHeight() - 15);
        }
        if (slip.remark) {
          pdf.text(`Remark: ${slip.remark}`, 15, pdf.internal.pageSize.getHeight() - 10);
        }
      }
      
      const generationDate = slip.data.generationDate ? new Date(slip.data.generationDate) : new Date(slip.timestamp);
      const filename = `kl-${format(generationDate, 'yyMMdd-HHmm')}-slip-${slip.data.employee.name.replace(/\s/g, '-')}.pdf`;
      const pdfBlob = pdf.output('blob');
      downloadFile(pdfBlob, filename);
    };
  };

  const handleShare = async (slip: StoredSlip) => {
    if (!isShareSupported) {
      toast({
        variant: 'destructive',
        title: 'Sharing Not Supported',
        description: 'Your browser does not support the Web Share API.',
      });
      return;
    }
    
    try {
      const response = await fetch(slip.imageData);
      const blob = await response.blob();
      const file = new File([blob], `payment-slip-${slip.data.employee.name}.jpg`, { type: 'image/jpeg' });
  
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Payment Slip',
          text: `Here is the payment slip for ${slip.data.employee.name}.`,
          files: [file],
        });
      } else {
        toast({
          variant: "destructive",
          title: "File Sharing Not Supported",
          description: "Your browser does not support sharing files directly.",
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // User cancelled the share operation, do nothing.
      } else {
        console.error('Share failed:', error);
        toast({
          variant: 'destructive',
          title: 'Sharing Failed',
          description: 'Could not share the payment slip image.',
        });
      }
    }
  };


  const handleSelectSlip = (id: string, checked: boolean) => {
    setSelectedSlips(prev =>
      checked ? [...prev, id] : prev.filter(selectedId => selectedId !== id)
    );
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSlips(filteredSlips.map(s => s.id));
    } else {
      setSelectedSlips([]);
    }
  };
  
  const handleBulkDelete = () => {
    const newSlips = slips.filter(slip => !selectedSlips.includes(slip.id));
    updateSlips(newSlips);
    setSelectedSlips([]);
    toast({
        title: 'Slips Deleted',
        description: `${selectedSlips.length} payment slip(s) have been removed.`,
    });
  };

  const isAllFilteredSelected = filteredSlips.length > 0 && selectedSlips.length === filteredSlips.length;
  
  const getDisplayName = (name: string) => {
    const parts = name.split(' ');
    return parts[0];
  }
  
  const slipActions = (slip: StoredSlip) => (
    <>
        <Dialog>
            <DialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                    <Eye className="mr-2 h-4 w-4" />
                    <span>View Slip</span>
                </DropdownMenuItem>
            </DialogTrigger>
            <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Payment Slip Preview</DialogTitle>
                </DialogHeader>
                <ScrollArea className="flex-1">
                    <div className="pr-6">
                        <Image
                            src={slip.imageData}
                            alt={`Payment slip for ${slip.data.employee.name}`}
                            width={800}
                            height={1130}
                            className="w-full h-auto rounded-lg"
                        />
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
        {slip.signatureData && (
             <Dialog>
                <DialogTrigger asChild>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Signature className="mr-2 h-4 w-4" />
                        <span>Show Signature</span>
                    </DropdownMenuItem>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Payment Signature</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="p-2 bg-muted rounded-lg border">
                            <Image src={slip.signatureData} alt="Signature" width={400} height={200} className="w-full h-auto rounded" />
                        </div>
                        <div className="space-y-2">
                            {slip.signatureTimestamp && (
                                <div>
                                    <p className="text-xs font-semibold text-muted-foreground">TIMESTAMP</p>
                                    <p className="text-sm">{format(new Date(slip.signatureTimestamp), 'dd MMMM, yyyy - hh:mm a')}</p>
                                </div>
                            )}
                            {slip.remark && (
                                <div>
                                    <p className="text-xs font-semibold text-muted-foreground">REMARK</p>
                                    <p className="text-sm bg-muted/50 p-2 rounded-md">{slip.remark}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        )}
        <DropdownMenuItem onSelect={() => handleDownloadPdf(slip)}>
            <FileDown className="mr-2 h-4 w-4" />
            <span>Download PDF</span>
        </DropdownMenuItem>
        {isShareSupported && (
          <DropdownMenuItem onSelect={() => handleShare(slip)}>
              <Share2 className="mr-2 h-4 w-4" />
              <span>Share</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator/>
        {Object.keys(statusConfig).map(status => {
            if (slip.status === status) return null;
            const Icon = statusConfig[status as SlipStatus].icon;
            const promptAction = 'changeSlipStatus';
            const isPaymentAction = status === 'Paid' || status === 'Partially Paid';
            
            if(isPaymentAction) {
               return (
                   <DropdownMenuItem key={status} onSelect={() => handleChangeStatus(slip.id, status as SlipStatus)}>
                        <Icon className="mr-2 h-4 w-4" />
                        <span>Mark as {statusConfig[status as SlipStatus].label}</span>
                    </DropdownMenuItem>
               )
            }

            return (
                <PasswordPromptDialog
                    key={status}
                    title="Confirm Status Change"
                    description={`Are you sure you want to change the status to "${status}"?`}
                    onConfirm={() => handleChangeStatus(slip.id, status as SlipStatus)}
                    action={promptAction}
                >
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Icon className="mr-2 h-4 w-4" />
                        <span>Mark as {statusConfig[status as SlipStatus].label}</span>
                    </DropdownMenuItem>
                </PasswordPromptDialog>
            )
        })}
    </>
  );

  return (
    <>
    <div className="flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold font-headline">Payment Slip Gallery</h1>
        <p className="text-xs md:text-sm text-muted-foreground">
          Browse, view, and download previously generated payment slips.
        </p>
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex flex-col md:flex-row gap-2 justify-between items-center">
            <div className="flex w-full md:max-w-md border rounded-lg overflow-hidden">
                 <div className="relative flex-grow">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search..."
                        className="pl-8 border-0 rounded-r-none focus-visible:ring-0"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-auto rounded-none border-l px-2">
                            <Filter className="h-4 w-4" />
                            <ChevronDown className="ml-1 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                            <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={statusFilter} onValueChange={(v) => setStatusFilter(v as SlipStatus | 'all')}>
                                <DropdownMenuRadioItem value="all">All Statuses</DropdownMenuRadioItem>
                                {Object.entries(statusConfig).map(([status, config]) => (
                                    <DropdownMenuRadioItem key={status} value={status}>{config.label}</DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" className="h-auto border-l rounded-none px-2">
                            <Building className="h-4 w-4" />
                             <ChevronDown className="ml-1 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                       <ScrollArea className="max-h-72">
                        <DropdownMenuLabel>Filter by Company</DropdownMenuLabel>
                        <DropdownMenuRadioGroup value={companyFilter} onValueChange={setCompanyFilter}>
                            <DropdownMenuRadioItem value="all">All Companies</DropdownMenuRadioItem>
                            {uniqueCompanies.map(company => (
                                <DropdownMenuRadioItem key={company} value={company}>{company}</DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                        </ScrollArea>
                    </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" className="h-auto rounded-l-none border-l px-2">
                            <Group className="h-4 w-4" />
                            <ChevronDown className="ml-1 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuLabel>Filter by Group</DropdownMenuLabel>
                        <DropdownMenuRadioGroup value={groupFilter} onValueChange={setGroupFilter}>
                            <DropdownMenuRadioItem value="all">All Groups</DropdownMenuRadioItem>
                            {uniqueGroups.map(group => (
                                <DropdownMenuRadioItem key={group} value={group}>{group}</DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div className="flex gap-2">
              <div className="inline-flex items-center rounded-md bg-muted p-1 text-muted-foreground">
                    <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('grid')} className="h-7 px-2"><Grid className="h-4 w-4"/></Button>
                    <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="h-7 px-2"><List className="h-4 w-4"/></Button>
              </div>
              <PasswordPromptDialog
                  title="Are you absolutely sure?"
                  description={`This action cannot be undone. This will permanently delete ${selectedSlips.length} payment slip(s).`}
                  onConfirm={handleBulkDelete}
                  action="deleteSlip"
              >
                  <Button variant="destructive" disabled={selectedSlips.length === 0} className="shrink-0">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete ({selectedSlips.length})
                  </Button>
              </PasswordPromptDialog>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {slips.length > 0 && (
             <div className="flex items-center gap-2 px-4 py-2 border-y">
                <Checkbox
                    id="select-all"
                    checked={isAllFilteredSelected}
                    onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                />
                <label htmlFor="select-all" className="text-sm font-medium">
                    {isAllFilteredSelected ? 'Deselect All' : `Select All (${filteredSlips.length})`}
                </label>
            </div>
          )}

          {filteredSlips.length > 0 ? (
            viewMode === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 p-2 sm:gap-4 sm:p-4">
                  {filteredSlips.map((slip) => {
                    const StatusIcon = statusConfig[slip.status]?.icon || Hourglass;
                    const statusColor = statusConfig[slip.status]?.color || 'bg-gray-500/80';
                    const statusLabel = statusConfig[slip.status]?.label || 'Unknown';

                    return (
                      <Card key={slip.id} className={cn(
                          "overflow-hidden group relative transition-all flex flex-col",
                          selectedSlips.includes(slip.id) && "ring-2 ring-primary ring-offset-2"
                      )}>
                        <div className="absolute top-1 left-1 z-10">
                              <Checkbox
                                  className="bg-white/70 backdrop-blur-sm border-slate-400 data-[state=checked]:bg-primary"
                                  checked={selectedSlips.includes(slip.id)}
                                  onCheckedChange={(checked) => handleSelectSlip(slip.id, Boolean(checked))}
                              />
                          </div>
                          <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                   <Button variant="ghost" size="icon" className="absolute top-0 right-0 z-10 h-8 w-8 bg-black/30 hover:bg-black/70 text-white hover:text-white">
                                        <MoreVertical className="h-4 w-4" />
                                   </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    {slipActions(slip)}
                                </DropdownMenuContent>
                            </DropdownMenu>

                        <CardContent className="p-0 relative flex-grow aspect-[3/4]">
                          <Image
                            src={slip.imageData}
                            alt={`Payment slip for ${slip.data.employee.name}`}
                            fill
                            className="object-cover"
                            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                            data-ai-hint="payment slip"
                          />
                           <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                             <div className="mb-4">
                                <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="secondary" size="icon" className="m-1 h-9 w-9">
                                    <Eye className="h-4 w-4" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
                                    <DialogHeader>
                                    <DialogTitle>Payment Slip Preview</DialogTitle>
                                    </DialogHeader>
                                    <ScrollArea className="flex-1">
                                    <div className="pr-6">
                                        <Image
                                            src={slip.imageData}
                                            alt={`Payment slip for ${slip.data.employee.name}`}
                                            width={800}
                                            height={1130}
                                            className="w-full h-auto rounded-lg"
                                        />
                                        </div>
                                    </ScrollArea>
                                </DialogContent>
                                </Dialog>
                                <Button variant="secondary" size="icon" className="m-1 h-9 w-9" onClick={() => handleDownloadPdf(slip)}>
                                <FileDown className="h-4 w-4" />
                                </Button>
                             </div>
                          </div>

                           <div className={cn(
                              "absolute bottom-12 left-0 right-0 p-2 transform -rotate-12",
                              "bg-black/10 backdrop-blur-sm"
                            )}>
                                <div className={cn(
                                    "flex items-center justify-center gap-1.5 text-white font-bold text-xs sm:text-sm uppercase tracking-wider p-1 rounded-md",
                                    statusColor
                                )}>
                                    <StatusIcon className="h-3 w-3 sm:h-4 sm:w-4"/>
                                    <span>{statusLabel}</span>
                                </div>
                            </div>

                        </CardContent>
                        <CardFooter className="p-2 bg-muted/50 flex flex-col items-start gap-0.5">
                            <p className="font-semibold truncate text-sm">{slip.data.employee.name}</p>
                            <p className="text-xs text-muted-foreground">
                                {format(new Date(slip.timestamp), 'dd MMM, yy, hh:mm a')}
                            </p>
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
            ) : (
                <div className="divide-y">
                    {filteredSlips.map((slip) => {
                        const StatusIcon = statusConfig[slip.status]?.icon || Hourglass;
                        const statusColor = statusConfig[slip.status]?.color || 'bg-gray-500/80';
                        const statusLabel = statusConfig[slip.status]?.label || 'Unknown';
                        return (
                            <div key={slip.id} className="flex items-center p-2 gap-2">
                                <Checkbox
                                    className="h-5 w-5"
                                    checked={selectedSlips.includes(slip.id)}
                                    onCheckedChange={(checked) => handleSelectSlip(slip.id, Boolean(checked))}
                                />
                                <Avatar className="h-10 w-10 border">
                                    <AvatarImage src={slip.data.employee.avatarDataUrl || slip.data.employee.avatar} />
                                    <AvatarFallback>{slip.data.employee.initials}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <p className="font-medium text-sm">{slip.data.employee.name}</p>
                                    <p className="text-xs text-muted-foreground">{slip.data.payPeriod}</p>
                                </div>
                                <div className="hidden sm:block">
                                    <p className="text-xs text-muted-foreground">Net Pay</p>
                                    <p className={cn("font-mono font-semibold", slip.data.totals.net < 0 ? "text-red-500" : "text-green-600")}>
                                        ₹{slip.data.totals.net.toLocaleString('en-IN')}
                                    </p>
                                </div>
                                <div className={cn(
                                    "flex items-center gap-1.5 text-white font-bold text-xs uppercase tracking-wider p-1.5 rounded-md w-28 justify-center",
                                    statusColor
                                )}>
                                    <StatusIcon className="h-3 w-3"/>
                                    <span>{statusLabel}</span>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        {slipActions(slip)}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    })}
                </div>
            )
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <p>No payment slips found.</p>
              {slips.length > 0 && <p className="text-sm">Try adjusting your search or filters.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>

     {signatureRequest && (
            <SignatureDialog
                open={!!signatureRequest}
                onOpenChange={(isOpen) => !isOpen && setSignatureRequest(null)}
                onSave={handleSignatureSave}
                employeeId={signatureRequest.slip.id}
                title={`Confirm ${signatureRequest.targetStatus}`}
                description={`Please ask ${signatureRequest.slip.data.employee.name} to sign to confirm receipt of payment.`}
            />
        )}
    {slipForWatermark && (
        <div className="absolute left-[-9999px] top-[-9999px] w-[210mm] h-[297mm]">
            <div ref={watermarkRef} className="h-full w-full relative">
                 <PaymentSlipTemplate 
                    data={{...slipForWatermark.data, signatureData: slipForWatermark.signatureData, remark: slipForWatermark.remark, timestamp: slipForWatermark.timestamp}} 
                    templateId="template1" 
                />
            </div>
        </div>
    )}
    </>
  );
}
