'use server';
/**
 * @fileOverview A Genkit flow for backing up application data to Google Drive.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Note: JSZip might not be tree-shaken if not used, but it's small.
// If JSZip is needed, ensure it's listed in package.json
// For this flow, we will pass the zipped data directly.

const BackupToDriveInputSchema = z.object({
  accessToken: z.string().describe('The Google OAuth2 access token.'),
  fileName: z.string().describe('The name of the backup file.'),
  zipDataUri: z
    .string()
    .describe('The Base64 encoded data URI of the zip file.'),
});
export type BackupToDriveInput = z.infer<typeof BackupToDriveInputSchema>;

const BackupToDriveOutputSchema = z.object({
  success: z.boolean(),
  fileId: z.string().optional(),
  error: z.string().optional(),
});
export type BackupToDriveOutput = z.infer<typeof BackupToDriveOutputSchema>;

// This is the main exported function that the client will call.
export async function backupToDrive(
  input: BackupToDriveInput
): Promise<BackupToDriveOutput> {
  return backupToDriveFlow(input);
}

// Helper function to convert Data URI to Blob
function dataURItoBlob(dataURI: string) {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}


const backupToDriveFlow = ai.defineFlow(
  {
    name: 'backupToDriveFlow',
    inputSchema: BackupToDriveInputSchema,
    outputSchema: BackupToDriveOutputSchema,
  },
  async (input) => {
    try {
      const zipBlob = dataURItoBlob(input.zipDataUri);

      const metadata = {
        name: input.fileName,
        mimeType: 'application/zip',
      };

      const form = new FormData();
      form.append(
        'metadata',
        new Blob([JSON.stringify(metadata)], { type: 'application/json' })
      );
      form.append('file', zipBlob);

      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${input.accessToken}`,
          },
          body: form,
        }
      );
      
      if (!response.ok) {
        const errorBody = await response.json();
        console.error('Google Drive API Error:', errorBody);
        throw new Error(`Google Drive API error: ${errorBody.error.message}`);
      }

      const responseBody = await response.json();
      return { success: true, fileId: responseBody.id };

    } catch (e: any) {
       console.error("Backup to Drive flow failed:", e);
       return {
         success: false,
         error: e.message || 'An unknown error occurred during backup.',
       };
    }
  }
);
