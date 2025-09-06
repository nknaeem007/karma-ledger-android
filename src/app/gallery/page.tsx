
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
import { Search, FileDown, Eye, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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

export type StoredSlip = {
  id: string;
  imageData: string; // base64 data URI for the JPG
  data: PaymentSlipData;
  timestamp: string;
};

export default function GalleryPage() {
  const [slips, setSlips] = React.useState<StoredSlip[]>([]);
  const [filteredSlips, setFilteredSlips] = React.useState<StoredSlip[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSlips, setSelectedSlips] = React.useState<string[]>([]);
  const { toast } = useToast();

  React.useEffect(() => {
    loadSlips();
  }, []);

  const loadSlips = () => {
    const savedSlips = localStorage.getItem('paymentSlips');
    if (savedSlips) {
      const parsedSlips: StoredSlip[] = JSON.parse(savedSlips);
      parsedSlips.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setSlips(parsedSlips);
      setFilteredSlips(parsedSlips);
    }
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
    localStorage.setItem('paymentSlips', JSON.stringify(newSlips));
    setSlips(newSlips);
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Payment Slip Gallery</h1>
        <p className="text-muted-foreground">
          Browse, view, and download previously generated payment slips.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
            <CardTitle>Search Slips</CardTitle>
            <div className="flex w-full md:w-auto flex-col-reverse sm:flex-row gap-2 items-start sm:items-center">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2 p-4">
              {filteredSlips.map((slip, index) => (
                <Card key={slip.id} className={cn(
                    "overflow-hidden group relative transition-all",
                    selectedSlips.includes(slip.id) && "ring-2 ring-primary ring-offset-2"
                )}>
                   <div className="absolute top-1 right-1 z-10 bg-black/60 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center tabular-nums">
                        {slips.length - slips.findIndex(s => s.id === slip.id)}
                    </div>
                    <div className="absolute top-1 left-1 z-10">
                        <Checkbox
                            className="bg-white/70 backdrop-blur-sm border-slate-400 data-[state=checked]:bg-primary"
                            checked={selectedSlips.includes(slip.id)}
                            onCheckedChange={(checked) => handleSelectSlip(slip.id, Boolean(checked))}
                         />
                    </div>
                  <CardContent className="p-0 relative">
                    <Image
                      src={slip.imageData}
                      alt={`Payment slip for ${slip.data.employee.name}`}
                      width={400}
                      height={565}
                      className="object-cover w-full h-auto"
                      data-ai-hint="payment slip"
                    />
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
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
                      <Button
                        variant="secondary"
                        size="icon"
                        className="m-1"
                        onClick={() => handleDownloadPdf(slip)}
                      >
                        <FileDown className="h-5 w-5" />
                      </Button>
                    </div>
                  </CardContent>
                  <CardFooter className="p-3 bg-muted/50">
                    <div>
                      <p className="font-semibold truncate text-sm">{getDisplayName(slip.data.employee.name)}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(slip.timestamp), 'dd MMM, yyyy')}
                      </p>
                    </div>
                  </CardFooter>
                </Card>
              ))}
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
  );
}
