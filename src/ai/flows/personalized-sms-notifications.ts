'use server';

/**
 * @fileOverview Sends personalized SMS notifications to employees with advance payment details.
 *
 * - sendAdvancePaymentSms - A function that sends SMS notifications to employees.
 * - SendAdvancePaymentSmsInput - The input type for the sendAdvancePaymentSms function.
 * - SendAdvancePaymentSmsOutput - The return type for the sendAdvancePaymentSms function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SendAdvancePaymentSmsInputSchema = z.object({
  employeeName: z.string().describe('The name of the employee.'),
  advanceAmount: z.number().describe('The amount of the advance payment.'),
  paymentDate: z.string().describe('The date of the payment.'),
  phoneNumber: z.string().describe('The phone number of the employee.'),
});
export type SendAdvancePaymentSmsInput = z.infer<typeof SendAdvancePaymentSmsInputSchema>;

const SendAdvancePaymentSmsOutputSchema = z.object({
  smsMessage: z.string().describe('The personalized SMS message sent to the employee.'),
  success: z.boolean().describe('Indicates whether the SMS was sent successfully.'),
});
export type SendAdvancePaymentSmsOutput = z.infer<typeof SendAdvancePaymentSmsOutputSchema>;

async function sendSms(phoneNumber: string, message: string): Promise<boolean> {
  // TODO: Implement the actual SMS sending logic here using a service like Twilio or a SMS gateway.
  // For now, we'll simulate sending the SMS and log the message.
  console.log(`Sending SMS to ${phoneNumber}: ${message}`);
  return true;
}

export async function sendAdvancePaymentSms(input: SendAdvancePaymentSmsInput): Promise<SendAdvancePaymentSmsOutput> {
  return sendAdvancePaymentSmsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'advancePaymentSmsPrompt',
  input: {schema: SendAdvancePaymentSmsInputSchema},
  output: {schema: SendAdvancePaymentSmsOutputSchema},
  prompt: `Compose a personalized SMS notification to {{{employeeName}}} regarding their advance payment.
    The advance amount is ₹{{{advanceAmount}}}, and the payment date is {{{paymentDate}}}.
    Keep the message concise and professional.
    Include a greeting and a closing.
    Ensure the message is no more than 160 characters.

    Example:
    Dear {{{employeeName}}},
    Your advance payment of ₹{{{advanceAmount}}} has been processed on {{{paymentDate}}}.
    Thank you.
  `,
});

const sendAdvancePaymentSmsFlow = ai.defineFlow(
  {
    name: 'sendAdvancePaymentSmsFlow',
    inputSchema: SendAdvancePaymentSmsInputSchema,
    outputSchema: SendAdvancePaymentSmsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    const smsSent = await sendSms(input.phoneNumber, output!.smsMessage);
    return {
      smsMessage: output!.smsMessage,
      success: smsSent,
    };
  }
);
