
"use client";

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  sendAdvancePaymentSms,
  type SendAdvancePaymentSmsOutput
} from '@/ai/flows/personalized-sms-notifications';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, MessageSquareText } from 'lucide-react';
import React from 'react';

const formSchema = z.object({
  employeeName: z.string().min(2, { message: 'Employee name must be at least 2 characters.' }),
  advanceAmount: z.coerce.number().positive({ message: 'Advance amount must be positive.' }),
  paymentDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Please enter a valid date.' }),
  phoneNumber: z.string().min(10, { message: 'Please enter a valid phone number.' }),
});

const SendSmsPage = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SendAdvancePaymentSmsOutput | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeName: '',
      advanceAmount: 0,
      paymentDate: new Date().toISOString().split('T')[0],
      phoneNumber: '',
    },
  });

  const onSubmit = useCallback(async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setResult(null);
    try {
      const output = await sendAdvancePaymentSms(values);
      setResult(output);
      if (output.success) {
        toast({
          title: 'SMS Sent Successfully',
          description: `Message sent to ${values.employeeName}.`,
        });
      } else {
        throw new Error('SMS sending failed.');
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to generate or send SMS. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  return (
    <Card>
        <CardHeader>
            <CardTitle className="text-3xl font-bold font-headline">Send SMS Notification</CardTitle>
            <CardDescription className="text-muted-foreground">
            Send a personalized SMS to an employee about their advance payment.
            </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-8">
            <Card>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                <CardHeader>
                    <CardTitle>Advance Payment Details</CardTitle>
                    <CardDescription>
                    Fill in the details below to generate and send an SMS.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <FormField
                    control={form.control}
                    name="employeeName"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Employee Name</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Ramesh Kumar" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="advanceAmount"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Advance Amount (₹)</FormLabel>
                        <FormControl>
                            <Input type="number" placeholder="e.g. 500" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="paymentDate"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Payment Date</FormLabel>
                        <FormControl>
                            <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                            <Input type="tel" placeholder="e.g. 9876543210" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isLoading} className="w-full">
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="mr-2 h-4 w-4" />
                    )}
                    Generate & Send SMS
                    </Button>
                </CardFooter>
                </form>
            </Form>
            </Card>

            <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>Generated Message</CardTitle>
                <CardDescription>
                This is the message that will be sent to the employee.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex items-center justify-center bg-muted/50 rounded-lg p-4">
                {isLoading ? (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span>Generating message...</span>
                    </div>
                ) : result ? (
                <div className="text-center space-y-4">
                    <div className="p-4 bg-background rounded-lg shadow-sm">
                        <p className="text-sm">{result.smsMessage}</p>
                    </div>
                    <p className={`text-sm font-medium ${result.success ? 'text-foreground' : 'text-destructive'}`}>
                        Status: {result.success ? 'Sent Successfully' : 'Failed to Send'}
                    </p>
                </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <MessageSquareText className="h-10 w-10" />
                        <p>Your generated SMS will appear here.</p>
                    </div>
                )}
            </CardContent>
            </Card>
        </CardContent>
    </Card>
  );
}

export default React.memo(SendSmsPage);
