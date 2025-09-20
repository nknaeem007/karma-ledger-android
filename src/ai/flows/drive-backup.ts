'use server';
/**
 * @fileOverview A flow for backing up application data to Google Drive.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import JSZip from 'jszip';

const BackupToDriveInputSchema = z.object({
  accessToken: z.string().describe('Google OAuth access token.'),
  backupData: z.any().describe('The application data to be backed up.'),
});
export type BackupToDriveInput = z.infer<typeof BackupToDriveInputSchema>;

const BackupToDriveOutputSchema = z.object({
  fileId: z.string().describe('The ID of the created file in Google Drive.'),
  fileName: z.string().describe('The name of the created file.'),
});
export type BackupToDriveOutput = z.infer<typeof BackupToDriveOutputSchema>;

export async function backupToDrive(
  input: BackupToDriveInput
): Promise<BackupToDriveOutput> {
  return backupToDriveFlow(input);
}

const backupToDriveFlow = ai.defineFlow(
  {
    name: 'backupToDriveFlow',
    inputSchema: BackupToDriveInputSchema,
    outputSchema: BackupToDriveOutputSchema,
  },
  async ({ accessToken, backupData }) => {
    const zip = new JSZip();

    // Add main data (employees, transactions, categories, reminders)
    zip.file('data.json', JSON.stringify(backupData.main, null, 2));

    // Add slips metadata and images
    if (backupData.slips && backupData.slips.length > 0) {
      const slipMetadata = backupData.slips.map(
        ({ imageData, ...meta }: any) => meta
      );
      zip.file('slips.json', JSON.stringify(slipMetadata, null, 2));
      const slipsFolder = zip.folder('slips');
      if (slipsFolder) {
        backupData.slips.forEach((slip: any) => {
          if (slip.imageData) {
            const imageData = slip.imageData.split(',')[1];
            slipsFolder.file(`${slip.id}.jpg`, imageData, { base64: true });
          }
        });
      }
    }

    const attachmentsFolder = zip.folder('attachments');
    if (attachmentsFolder) {
        // Add transaction attachments
        backupData.main.transactions?.forEach((transaction: any) => {
            if (transaction.attachmentDataUrl && transaction.attachmentName) {
                const fileData = transaction.attachmentDataUrl.split(',')[1];
                attachmentsFolder.file(`transaction-${transaction.id}-${transaction.attachmentName}`, fileData, { base64: true });
            }
        });

        // Add reminder attachments
        backupData.main.reminders?.forEach((reminder: any) => {
            if (reminder.attachmentDataUrl && reminder.attachmentName) {
                const fileData = reminder.attachmentDataUrl.split(',')[1];
                attachmentsFolder.file(`reminder-${reminder.id}-${reminder.attachmentName}`, fileData, { base64: true });
            }
        });
    }


    const zipBlob = await zip.generateAsync({ type: 'blob' });

    const date = new Date().toISOString().split('T')[0];
    const fileName = `karma-ledger-backup-${date}.zip`;

    const metadata = {
      name: fileName,
      parents: ['appDataFolder'],
    };

    const form = new FormData();
    form.append(
      'metadata',
      new Blob([JSON.stringify(metadata)], { type: 'application/json' })
    );
    form.append('file', zipBlob, fileName);

    const response = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: form,
      }
    );

    if (!response.ok) {
      const errorBody = await response.json();
      throw new Error(
        `Google Drive API error: ${response.status} ${
          response.statusText
        } - ${JSON.stringify(errorBody)}`
      );
    }

    const result = await response.json();

    return {
      fileId: result.id,
      fileName: result.name,
    };
  }
);
