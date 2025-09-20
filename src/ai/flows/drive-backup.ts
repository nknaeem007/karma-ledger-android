'use server';
/**
 * @fileOverview Handles backing up and restoring application data to Google Drive.
 *
 * - backupToDrive - A flow that creates a zip archive of all app data and uploads it to Google Drive.
 * - BackupToDriveInput - The input schema for the backupToDrive flow.
 * - BackupToDriveOutput - The output schema for the backupToDrive flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import JSZip from 'jszip';

export const BackupDataSchema = z.object({
  employees: z.array(z.any()),
  transactions: z.array(z.any()),
  categories: z.object({
    credit: z.array(z.any()),
    debit: z.array(z.any()),
  }),
  reminders: z.array(z.any()),
  slips: z.array(z.any()),
  slipImages: z.record(z.string()).describe("A record of slip IDs to their base64 image data."),
  attachments: z.record(z.string()).describe("A record of attachment IDs to their base64 data."),
});
export type BackupData = z.infer<typeof BackupDataSchema>;

export const BackupToDriveInputSchema = z.object({
  accessToken: z.string().describe('The Google OAuth2 access token for the user.'),
  backupData: BackupDataSchema,
});
export type BackupToDriveInput = z.infer<typeof BackupToDriveInputSchema>;

export const BackupToDriveOutputSchema = z.object({
  success: z.boolean(),
  fileId: z.string().optional(),
  error: z.string().optional(),
});
export type BackupToDriveOutput = z.infer<typeof BackupToDriveOutputSchema>;

async function createZipArchive(backupData: BackupData): Promise<Buffer> {
  const zip = new JSZip();

  const { slips, slipImages, attachments, ...coreData } = backupData;

  // Add core data as data.json
  zip.file("data.json", JSON.stringify(coreData, null, 2));

  // Add payment slips metadata and images
  if (slips && slips.length > 0) {
    const slipMetadata = slips.map(({ imageData, ...meta }) => meta);
    zip.file("slips.json", JSON.stringify(slipMetadata, null, 2));
    
    const slipsFolder = zip.folder("slips");
    if (slipsFolder) {
        for (const slipId in slipImages) {
            const imageData = slipImages[slipId];
            slipsFolder.file(`${slipId}.jpg`, imageData, { base64: true });
        }
    }
  }

  // Add attachments
  if (attachments && Object.keys(attachments).length > 0) {
      const attachmentsFolder = zip.folder("attachments");
      if (attachmentsFolder) {
          for (const attachmentId in attachments) {
              const fileData = attachments[attachmentId];
              const [header, data] = fileData.split(',');
              const mime = header.match(/:(.*?);/)?.[1];
              const extension = mime?.split('/')[1] || 'bin';
              attachmentsFolder.file(`${attachmentId}.${extension}`, data, { base64: true });
          }
      }
  }

  return zip.generateAsync({ type: 'nodebuffer' });
}

export async function backupToDrive(input: BackupToDriveInput): Promise<BackupToDriveOutput> {
  return backupToDriveFlow(input);
}

const backupToDriveFlow = ai.defineFlow(
  {
    name: 'backupToDriveFlow',
    inputSchema: BackupToDriveInputSchema,
    outputSchema: BackupToDriveOutputSchema,
  },
  async ({ accessToken, backupData }) => {
    try {
      const zipBuffer = await createZipArchive(backupData);
      
      const form = new FormData();
      const metadata = {
        name: `karma-ledger-backup-${new Date().toISOString()}.zip`,
        mimeType: 'application/zip',
        parents: ['appDataFolder']
      };

      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([zipBuffer], { type: 'application/zip' }));

      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: form,
      });

      if (!response.ok) {
        const errorBody = await response.json();
        console.error("Google Drive API Error:", errorBody);
        throw new Error(errorBody.error?.message || 'Failed to upload to Google Drive.');
      }

      const result = await response.json();
      return { success: true, fileId: result.id };
    } catch (e: any) {
      console.error('Backup flow error:', e);
      return { success: false, error: e.message || 'An unknown error occurred.' };
    }
  }
);
