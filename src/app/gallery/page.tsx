
"use client";

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { jsPDF } from 'jspdf';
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
import { Search, FileDown, Eye, Trash2, CheckCircle2, AlertCircle, XCircle, Hourglass, MoreVertical, Edit, Signature, Share2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import Image from 'next/image';
import type { PaymentSlipData } from '@/components/PaymentSlipTemplate';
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
import { SignatureDialog } from '@/components/SignatureDialog';
import { Badge } from '@/components/ui/badge';
import { AdminPinDialog } from '@/components/AdminPinDialog';


export type SlipStatus = 'Paid' | 'Pending' | 'Hold' | 'Partially Paid';

export type StoredSlip = {
  id: string;
  imageData: string; // base64 data URI for the JPG
  data: PaymentSlipData;
  timestamp: string;
  status: SlipStatus;
  signed?: boolean;
  signatureData?: string; // Will store the signature-only image
  signatureTimestamp?: string;
  remark?: string;
};

const statusConfig: { [key in SlipStatus]: { icon: React.ElementType, color: string, label: string } } = {
    Paid: { icon: CheckCircle2, color: 'bg-green-500/80', label: 'Paid' },
    Pending: { icon: Hourglass, color: 'bg-yellow-500/80', label: 'Pending' },
    Hold: { icon: XCircle, color: 'bg-red-500/80', label: 'On Hold' },
    'Partially Paid': { icon: AlertCircle, color: 'bg-blue-500/80', label: 'Partially Paid' },
};


export default function GalleryPage() {
  const [slips, setSlips] = React.useState<StoredSlip[]>([]);
  const [filteredSlips, setFilteredSlips] = React.useState<StoredSlip[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSlips, setSelectedSlips] = React.useState<string[]>([]);
  const { toast } = useToast();

  const [signatureRequest, setSignatureRequest] = React.useState<{slip: StoredSlip, newStatus: SlipStatus} | null>(null);
  const [isPinDialogOpen, setIsPinDialogOpen] = React.useState(false);
  const [statusChangeRequest, setStatusChangeRequest] = React.useState<{slipId: string, newStatus: SlipStatus} | null>(null);
  const [isShareSupported, setIsShareSupported] = React.useState(false);


  React.useEffect(() => {
    loadSlips();
    if (typeof navigator !== 'undefined' && navigator.share) {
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
  
  const proceedWithStatusChange = (slipId: string, newStatus: SlipStatus) => {
    const slipToUpdate = slips.find(s => s.id === slipId);
    if (!slipToUpdate) return;

    if ((newStatus === 'Paid' || newStatus === 'Partially Paid') && !slipToUpdate.signed) {
        setSignatureRequest({ slip: slipToUpdate, newStatus });
    } else {
        const updatedSlips = slips.map(s => s.id === slipId ? { ...s, status: newStatus } : s);
        updateSlipsInStorage(updatedSlips);
        toast({
            title: 'Status Updated',
            description: `Slip status changed to ${newStatus}.`,
        });
    }
  };

  const handleChangeStatus = (slipId: string, newStatus: SlipStatus) => {
    const slipToUpdate = slips.find(s => s.id === slipId);
    if (!slipToUpdate) return;
    
    if (slipToUpdate.status === 'Paid' || slipToUpdate.status === 'Partially Paid') {
        setStatusChangeRequest({ slipId, newStatus });
        setIsPinDialogOpen(true);
    } else {
        proceedWithStatusChange(slipId, newStatus);
    }
  }

  const handlePinConfirmed = () => {
    if (statusChangeRequest) {
        proceedWithStatusChange(statusChangeRequest.slipId, statusChangeRequest.newStatus);
        setStatusChangeRequest(null);
    }
  };


  const handleSignatureComplete = (slipId: string, newStatus: SlipStatus, signedImageData: string, signatureOnlyData: string, remark: string) => {
    const updatedSlips = slips.map(s => 
        s.id === slipId 
        ? { ...s, status: newStatus, imageData: signedImageData, signed: true, signatureData: signatureOnlyData, signatureTimestamp: new Date().toISOString(), remark } 
        : s
    );
    updateSlipsInStorage(updatedSlips);
    toast({
        title: 'Status Updated',
        description: `Slip for ${signatureRequest?.slip.data.employee.name} marked as ${newStatus} with signature.`,
    });
    setSignatureRequest(null);
  };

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
            toast({
                title: 'Share Canceled',
                description: 'The share action was canceled or permission was denied.',
            });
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Payment Slip Gallery</h1>
        <p className="text-muted-foreground">
          Browse, view, and download previously generated payment slips.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
            <CardTitle>Search Slips</CardTitle>
            <div className="flex w-full md:w-auto flex-col sm:flex-row gap-2 items-center">
                <div className="relative w-full md:max-w-sm">
                <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by employee or pay period..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                </div>
                 <AlertDialog>
                  <AlertDialogTrigger asChild>
                     <Button variant="destructive" disabled={selectedSlips.length === 0}>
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
          </div>
        </CardHeader>
        <CardContent>
          {slips.length > 0 && (
             <div className="flex items-center gap-2 p-4 border-b">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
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
                                    <DialogContent className="max-w-3xl">
                                        <DialogHeader>
                                            <DialogTitle>Payment Slip Preview</DialogTitle>
                                        </DialogHeader>
                                        <Image
                                            src={slip.imageData}
                                            alt={`Payment slip for ${slip.data.employee.name}`}
                                            width={800}
                                            height={1130}
                                            className="w-full h-auto rounded-lg"
                                        />
                                    </DialogContent>
                                </Dialog>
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
                                    const Icon = statusConfig[status as SlipStatus].icon;
                                    return (
                                        <DropdownMenuItem key={status} onSelect={() => handleChangeStatus(slip.id, status as SlipStatus)}>
                                            <Icon className="mr-2 h-4 w-4" />
                                            <span>Mark as {statusConfig[status as SlipStatus].label}</span>
                                        </DropdownMenuItem>
                                    )
                                })}
                                {slip.signed && slip.signatureData && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <Dialog>
                                          <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Edit className="mr-2 h-4 w-4" />
                                                <span>View Signature</span>
                                            </DropdownMenuItem>
                                           </DialogTrigger>
                                           <DialogContent>
                                                <DialogHeader>
                                                  <DialogTitle>Signature for {slip.data.employee.name}</DialogTitle>
                                                  {slip.signatureTimestamp && (
                                                    <DialogDescription>
                                                        Signed on: {format(new Date(slip.signatureTimestamp), 'dd MMM, yyyy, hh:mm a')}
                                                    </DialogDescription>
                                                  )}
                                                </DialogHeader>
                                                <div className="flex flex-col gap-4 justify-center items-center p-4 bg-white rounded-lg">
                                                    <Image
                                                        src={slip.signatureData}
                                                        alt={`Signature for ${slip.data.employee.name}`}
                                                        width={400}
                                                        height={200}
                                                        className="h-auto rounded-lg"
                                                      />
                                                    {slip.remark && (
                                                      <div className="w-full p-3 bg-gray-100 rounded-md">
                                                        <p className="text-sm font-medium">Remark:</p>
                                                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{slip.remark}</p>
                                                      </div>
                                                    )}
                                                </div>
                                              </DialogContent>
                                        </Dialog>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>

                    <CardContent className="p-0 relative flex-grow">
                      <Image
                        src={slip.imageData}
                        alt={`Payment slip for ${slip.data.employee.name}`}
                        width={400}
                        height={565}
                        className="object-cover w-full h-full"
                        data-ai-hint="payment slip"
                      />
                       <div className="absolute inset-0 bg-black/60 flex items-start justify-center pt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                         <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="secondary" size="icon" className="m-1">
                              <Eye className="h-5 w-5" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-3xl">
                            <DialogHeader>
                              <DialogTitle>Payment Slip Preview</DialogTitle>
                            </DialogHeader>
                            <Image
                                src={slip.imageData}
                                alt={`Payment slip for ${slip.data.employee.name}`}
                                width={800}
                                height={1130}
                                className="w-full h-auto rounded-lg"
                              />
                          </DialogContent>
                        </Dialog>
                        <Button variant="secondary" size="icon" className="m-1" onClick={() => handleDownloadPdf(slip)}>
                           <FileDown className="h-5 w-5" />
                        </Button>
                      </div>

                       <div className={cn(
                          "absolute bottom-0 left-0 right-0 p-4 flex items-center justify-center transform -rotate-12",
                          "bg-black/10 backdrop-blur-sm"
                        )}>
                            <div className={cn(
                                "flex items-center gap-2 text-white font-bold text-lg uppercase tracking-wider p-2 rounded-md",
                                statusColor
                            )}>
                                <StatusIcon className="h-6 w-6"/>
                                <span>{statusConfig[slip.status].label}</span>
                            </div>
                        </div>

                    </CardContent>
                    <CardFooter className="p-2 bg-muted/50 flex-col items-start">
                        <div className="flex items-center justify-between w-full">
                           <p className="font-semibold truncate text-sm">{slip.data.employee.name}</p>
                           <p className="text-xs text-muted-foreground whitespace-nowrap">
                               {format(new Date(slip.timestamp), 'dd MMM, yy')}
                           </p>
                        </div>
                         {slip.signed && (
                          <Badge variant="secondary" className="px-2 py-0.5 mt-1">
                             <Signature className="h-3 w-3 mr-1" />
                             Signed
                          </Badge>
                         )}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <p>No payment slips found.</p>
              {slips.length > 0 && <p>Try adjusting your search term.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>

    {signatureRequest && (
        <SignatureDialog
            isOpen={!!signatureRequest}
            onClose={() => setSignatureRequest(null)}
            slip={signatureRequest.slip}
            newStatus={signatureRequest.newStatus}
            onConfirm={handleSignatureComplete}
        />
    )}

    {isPinDialogOpen && (
        <AdminPinDialog
            open={isPinDialogOpen}
            onOpenChange={setIsPinDialogOpen}
            onConfirm={handlePinConfirmed}
        />
    )}
    </>
  );
}
