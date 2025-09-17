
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
import { Search, FileDown, Eye, Trash2, CheckCircle2, AlertCircle, XCircle, Hourglass, MoreVertical, Share2, Signature } from 'lucide-react';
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
} from "@/components/ui/dropdown-menu";
import Image from 'next/image';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { StoredSlip, SlipStatus, PaymentSlipData } from '@/lib/types';
import { SignatureDialog } from '@/components/SignatureDialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { PaymentSlipTemplate } from '@/components/PaymentSlipTemplate';


const statusConfig: { [key in SlipStatus]: { icon: React.ElementType, color: string, label: string } } = {
    Paid: { icon: CheckCircle2, color: 'bg-green-500/80', label: 'Paid' },
    Pending: { icon: Hourglass, color: 'bg-yellow-500/80', label: 'Pending' },
    Hold: { icon: XCircle, color: 'bg-red-500/80', label: 'On Hold' },
    'Partially Paid': { icon: AlertCircle, color: 'bg-blue-500/80', label: 'Partially Paid' },
};

const WhatsAppIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="lucide lucide-message-circle"
  >
    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.38 1.28 4.81L2.02 22l5.3-1.39c1.37.74 2.93 1.18 4.59 1.18h.01c5.46 0 9.91-4.45 9.91-9.91s-4.45-9.91-9.91-9.91zM17.22 15.2c-.21.12-.75.37-1.02.43-.27.06-1.03.18-1.5-.15-.47-.33-.78-.75-1.12-1.24s-.54-.82-.54-1.58c0-.75.3-1.18.52-1.38.22-.2.48-.27.68-.27.19 0 .38.01.54.04.16.03.24.04.38.3.14.26.21.57.21.57s.03.08.03.18c0 .1-.04.25-.08.34-.04.09-.09.13-.19.23-.1.1-.18.2-.27.3-.1.1-.18.2-.27.3-.08.08-.17.16-.17.26s.16.32.24.4c.08.08.35.48.79.88.44.4.82.59 1.02.73.2.14.3.22.4.24.1.02.26.02.39-.02.13-.04.75-.37.89-.44s.23-.11.35-.11c.12 0 .26.06.39.19.13.13.5.59.58.68.08.09.13.15.15.25.02.1.02.43-.02.56-.04.13-1.03.95-1.22 1.11z"/>
  </svg>
);


export default function GalleryPage() {
  const [slips, setSlips] = React.useState<StoredSlip[]>([]);
  const [filteredSlips, setFilteredSlips] = React.useState<StoredSlip[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSlips, setSelectedSlips] = React.useState<string[]>([]);
  const { toast } = useToast();

  const [statusChangeRequest, setStatusChangeRequest] = React.useState<{slipId: string, newStatus: SlipStatus} | null>(null);
  const [isShareSupported, setIsShareSupported] = React.useState(false);
  const [signatureRequest, setSignatureRequest] = React.useState<StoredSlip | null>(null);

  const [slipForWatermark, setSlipForWatermark] = React.useState<{data: PaymentSlipData, id: string, signatureData: string, remark?: string, timestamp: string} | null>(null);
  const watermarkRef = React.useRef<HTMLDivElement>(null);


  React.useEffect(() => {
    loadSlips();
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
      setIsShareSupported(true);
    }
  }, []);

  const loadSlips = () => {
    const savedSlips = localStorage.getItem('paymentSlips');
    if (savedSlips) {
      const parsedSlips: StoredSlip[] = JSON.parse(savedSlips);
      // Ensure all slips have a status
      const slipsWithStatus = parsedSlips.map(s => ({ ...s, status: s.status || 'Pending' }));
      slipsWithStatus.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setSlips(slipsWithStatus);
      setFilteredSlips(slipsWithStatus);
    }
  };
  
  const updateSlipsInStorage = (updatedSlips: StoredSlip[]) => {
      localStorage.setItem('paymentSlips', JSON.stringify(updatedSlips));
      setSlips(updatedSlips);
      // Also update the filtered slips to reflect the change immediately
      const results = updatedSlips.filter(slip =>
        slip.data.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        slip.data.payPeriod.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredSlips(results);
  }
  
  const proceedWithStatusChange = () => {
    if (!statusChangeRequest) return;
    
    const { slipId, newStatus } = statusChangeRequest;

    const slipToUpdate = slips.find(s => s.id === slipId);
    if (!slipToUpdate) return;

    const updatedSlips = slips.map(s => s.id === slipId ? { ...s, status: newStatus } : s);
    updateSlipsInStorage(updatedSlips);
    toast({
        title: 'Status Updated',
        description: `Slip status changed to ${newStatus}.`,
    });
    setStatusChangeRequest(null);
  };

  const handleSignatureSave = (slipId: string, signatureData: string, remark?: string, timestamp?: string) => {
      const slipToUpdate = slips.find(s => s.id === slipId);
      if (!slipToUpdate || !timestamp) return;

      // Pass the original data, not the slip object which might contain an old image
      setSlipForWatermark({ data: slipToUpdate.data, id: slipToUpdate.id, signatureData, remark, timestamp });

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
            
            const { id, data, signatureData, remark, timestamp } = slipForWatermark;
            
            const updatedSlips = slips.map(s =>
                s.id === id ? { ...s, data, imageData: newImageData, signatureData, status: 'Paid' as SlipStatus, remark, signatureTimestamp: timestamp } : s
            );
            updateSlipsInStorage(updatedSlips);

            toast({
                title: 'Slip Signed & Paid',
                description: `The payment slip for ${data.employee.name} has been updated with a signature.`,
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
  }, [slipForWatermark, slips, toast]);

  const handleChangeStatus = (slipId: string, newStatus: SlipStatus) => {
    const slipToUpdate = slips.find(s => s.id === slipId);
    if (!slipToUpdate) return;
    
    const isDowngrade = (slipToUpdate.status === 'Paid' || slipToUpdate.status === 'Partially Paid') && (newStatus === 'Pending' || newStatus === 'Hold');

    if (isDowngrade) {
        setStatusChangeRequest({ slipId, newStatus });
        return;
    }
    
    if (newStatus === 'Paid' && (slipToUpdate.status === 'Partially Paid' || !slipToUpdate.signatureData)) {
        setSignatureRequest(slipToUpdate);
        return;
    }
    
    // For other direct changes (e.g., Pending -> Hold)
    const updatedSlips = slips.map(s => s.id === slipId ? { ...s, status: newStatus } : s);
    updateSlipsInStorage(updatedSlips);
    toast({
        title: 'Status Updated',
        description: `Slip status changed to ${newStatus}.`,
    });
  }

  React.useEffect(() => {
    const results = slips.filter(slip =>
      slip.data.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      slip.data.payPeriod.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredSlips(results);
    // Deselect slips that are no longer visible
    setSelectedSlips(prev => prev.filter(id => results.some(s => s.id === id)));
  }, [searchTerm, slips]);

  const handleDownloadPdf = (slip: StoredSlip) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const img = new window.Image();
    img.src = slip.imageData;
    img.onload = () => {
      const imgProps = pdf.getImageProperties(img);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(img, 'JPEG', 0, 0, pdfWidth, pdfHeight);

      // The signature is already part of the image, so we don't need to add it again.
      // But we can add the text details at the bottom if they exist, for clarity in the PDF.
      if (slip.signatureData) {
        pdf.setFontSize(8);
        if (slip.signatureTimestamp) {
            pdf.text(
              `Signed on: ${format(new Date(slip.signatureTimestamp), 'dd/MM/yyyy, hh:mm a')}`,
              15,  pdf.internal.pageSize.getHeight() - 15
            );
        }
        if (slip.remark) {
          pdf.text(`Remark: ${slip.remark}`, 15, pdf.internal.pageSize.getHeight() - 10);
        }
      }
      
      const generationDate = slip.data.generationDate ? new Date(slip.data.generationDate) : new Date(slip.timestamp);
      const formattedDate = format(generationDate, 'dd,MMM,yy');
      const fileName = `payment-slip-${slip.data.employee.name.replace(/ /g, '-')}-${formattedDate}.pdf`;
      pdf.save(fileName);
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
        const generationDate = slip.data.generationDate ? new Date(slip.data.generationDate) : new Date(slip.timestamp);
        const formattedDate = format(generationDate, 'dd,MMM,yy');
        const fileName = `payment-slip-${slip.data.employee.name.replace(/ /g, '-')}-${formattedDate}.jpg`;
        
        const file = new File([blob], fileName, { type: 'image/jpeg' });

        await navigator.share({
            title: 'Payment Slip',
            text: `Payment slip for ${slip.data.employee.name} for ${slip.data.payPeriod}`,
            files: [file],
        });
    } catch (error) {
        if (error instanceof Error && (error.name === 'AbortError' || error.name === 'NotAllowedError')) {
            // Do nothing, user canceled share.
        } else {
             console.error('Error sharing:', error);
            toast({
                variant: 'destructive',
                title: 'Sharing Failed',
                description: 'Could not share the payment slip. This may be due to browser limitations or other issues.',
            });
        }
    }
  };

  const handleWhatsAppShare = async (slip: StoredSlip) => {
    const { employee, payPeriod, totals } = slip.data;
    const message = `Payment Slip for ${employee.name}
Pay Period: ${payPeriod}
Net Pay: ₹${totals.net.toLocaleString('en-IN')}

Please see attached slip image for full details.
`;
    const encodedMessage = encodeURIComponent(message);
    
    try {
        const response = await fetch(slip.imageData);
        const blob = await response.blob();
        const file = new File([blob], `payment-slip.jpg`, { type: 'image/jpeg' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
             await navigator.share({
                files: [file],
                text: message,
                title: `Payment Slip for ${employee.name}`,
             });
        } else {
            throw new Error("Web Share API doesn't support files in this browser.");
        }
    } catch (err) {
        console.warn("Falling back to text-only WhatsApp share:", err);
        window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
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
    updateSlipsInStorage(newSlips);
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

  return (
    <>
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold font-headline">Payment Slip Gallery</h1>
        <p className="text-xs text-muted-foreground">
          Browse, view, and download previously generated payment slips.
        </p>
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex flex-col md:flex-row gap-2 justify-between md:items-center">
            <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Search by employee or pay period..."
                className="pl-8 h-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            </div>
              <AlertDialog>
              <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={selectedSlips.length === 0}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete ({selectedSlips.length})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete {selectedSlips.length} payment slip(s).
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleBulkDelete}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 p-2 sm:gap-4 sm:p-4">
              {filteredSlips.map((slip) => {
                const StatusIcon = statusConfig[slip.status].icon;
                const statusColor = statusConfig[slip.status].color;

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
                                <DropdownMenuItem onSelect={() => handleWhatsAppShare(slip)}>
                                    <WhatsAppIcon />
                                    <span className="ml-2">Share to WhatsApp</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator/>
                                {Object.keys(statusConfig).map(status => {
                                    if (slip.status === status) return null;
                                    const Icon = statusConfig[status as SlipStatus].icon;
                                    return (
                                        <DropdownMenuItem key={status} onSelect={() => handleChangeStatus(slip.id, status as SlipStatus)}>
                                            <Icon className="mr-2 h-4 w-4" />
                                            <span>Mark as {statusConfig[status as SlipStatus].label}</span>
                                        </DropdownMenuItem>
                                    )
                                })}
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
                       <div className="absolute inset-0 bg-black/60 flex items-center justify-center pt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                         <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="secondary" size="icon" className="m-1 h-8 w-8 sm:h-9 sm:w-9">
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
                        <Button variant="secondary" size="icon" className="m-1 h-8 w-8 sm:h-9 sm:w-9" onClick={() => handleDownloadPdf(slip)}>
                           <FileDown className="h-4 w-4" />
                        </Button>
                         {!slip.signatureData && slip.status !== 'Paid' && (
                             <Button variant="secondary" size="icon" className="m-1 h-8 w-8 sm:h-9 sm:w-9" onClick={() => handleChangeStatus(slip.id, 'Paid')}>
                               <Signature className="h-4 w-4" />
                            </Button>
                         )}
                      </div>

                       <div className={cn(
                          "absolute bottom-0 left-0 right-0 p-2 transform -rotate-12",
                          "bg-black/10 backdrop-blur-sm"
                        )}>
                            <div className={cn(
                                "flex items-center justify-center gap-1.5 text-white font-bold text-xs sm:text-sm uppercase tracking-wider p-1 rounded-md",
                                statusColor
                            )}>
                                <StatusIcon className="h-3 w-3 sm:h-4 sm:w-4"/>
                                <span>{statusConfig[slip.status].label}</span>
                            </div>
                        </div>

                    </CardContent>
                    <CardFooter className="p-2 bg-muted/50 flex flex-col items-start gap-0.5">
                        <p className="font-semibold truncate text-sm">{slip.data.employee.name}</p>
                        <p className="text-xs text-muted-foreground">
                            {format(new Date(slip.timestamp), 'dd MMM, yy')}
                        </p>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <p>No payment slips found.</p>
              {slips.length > 0 && <p className="text-sm">Try adjusting your search term.</p>}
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
                employeeId={signatureRequest.id}
                title="Confirm Payment"
                description={`Please ask ${signatureRequest.data.employee.name} to sign to confirm receipt of payment.`}
            />
        )}
    {slipForWatermark && (
        <div className="absolute left-[-9999px] top-[-9999px] w-[210mm] h-[297mm]">
            <div ref={watermarkRef} className="h-full w-full relative">
                 <PaymentSlipTemplate 
                    data={{...slipForWatermark.data, signatureData: slipForWatermark.signatureData, remark: slipForWatermark.remark, signatureTimestamp: slipForWatermark.timestamp}} 
                    templateId="template1" 
                />
            </div>
        </div>
    )}
    </>
  );
}

