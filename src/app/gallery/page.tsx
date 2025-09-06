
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
import { Search, FileDown, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import Image from 'next/image';
import type { PaymentSlipData } from '@/components/PaymentSlipTemplate';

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

  React.useEffect(() => {
    const savedSlips = localStorage.getItem('paymentSlips');
    if (savedSlips) {
      const parsedSlips: StoredSlip[] = JSON.parse(savedSlips);
      // Sort by most recent first
      parsedSlips.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setSlips(parsedSlips);
      setFilteredSlips(parsedSlips);
    }
  }, []);

  React.useEffect(() => {
    const results = slips.filter(slip =>
      slip.data.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      slip.data.payPeriod.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredSlips(results);
  }, [searchTerm, slips]);

  const handleDownloadPdf = (imageData: string, fileName: string) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const img = new window.Image();
    img.src = imageData;
    img.onload = () => {
      const imgProps = pdf.getImageProperties(img);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(img, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${fileName}.pdf`);
    };
  };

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
          <div className="flex justify-between items-center">
            <CardTitle>Search Slips</CardTitle>
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by employee or pay period..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredSlips.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2">
              {filteredSlips.map((slip, index) => (
                <Card key={slip.id} className="overflow-hidden group relative">
                   <div className="absolute top-1 right-1 z-10 bg-black/60 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center tabular-nums">
                        {filteredSlips.length - index}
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
                        onClick={() => handleDownloadPdf(slip.imageData, `payment-slip-${slip.data.employee.name.replace(/ /g, '-')}-${slip.data.payPeriod}`)}
                      >
                        <FileDown className="h-5 w-5" />
                      </Button>
                    </div>
                  </CardContent>
                  <CardFooter className="p-3 bg-muted/50">
                    <div>
                      <p className="font-semibold truncate text-sm">{slip.data.employee.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {slip.data.payPeriod}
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

    