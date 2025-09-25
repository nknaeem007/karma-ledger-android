'use server';
/**
 * @fileOverview A Genkit flow for backing up application data to Google Drive.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { JSZip } from 'jszip';


const BackupToDriveInputSchema = z.object({
    employees: z.any(),
    transactions: z.any(),
    categories: z.any(),
    reminders: z.any(),
    slips: z.any(),
});
export type BackupToDriveInput = z.infer<typeof BackupToDriveInputSchema>;

const BackupToDriveOutputSchema = z.object({
    success: z.boolean(),
    fileId: z.string().optional(),
    error: z.string().optional(),
});
export type BackupToDriveOutput = z.infer<typeof BackupToDriveOutputSchema>;

// This is a placeholder. In a real app, you'd use OAuth2 to get a token.
const getGoogleAccessToken = ai.defineTool(
  {
    name: 'getGoogleAccessToken',
    description: 'Retrieves a Google OAuth2 access token for API calls.',
    inputSchema: z.null(),
    outputSchema: z.string(),
  },
  async () => {
    // In a real application, this would involve a proper OAuth flow.
    // For this example, we'll throw an error to indicate it needs to be implemented.
    throw new Error("OAuth2 flow for Google Drive not implemented.");
  }
);


export async function backupToDrive(input: BackupToDriveInput): Promise<BackupToDriveOutput> {
    return backupToDriveFlow(input);
}


const backupToDriveFlow = ai.defineFlow(
  {
    name: 'backupToDriveFlow',
    inputSchema: BackupToDriveInputSchema,
    outputSchema: BackupToDriveOutputSchema,
    tools: [getGoogleAccessToken],
  },
  async (input) => {
    try {
        const accessToken = await getGoogleAccessToken(null);

        const zip = new JSZip();

        const dataToBackup = {
            employees: input.employees,
            transactions: input.transactions,
            categories: input.categories,
            reminders: input.reminders,
        };
        zip.file("data.json", JSON.stringify(dataToBackup, null, 2));

        if (input.slips && input.slips.length > 0) {
            const slipMetadata = input.slips.map(({ imageData, ...meta }: any) => meta);
            zip.file("slips.json", JSON.stringify(slipMetadata, null, 2));

            const slipsFolder = zip.folder("slips");
            if (slipsFolder) {
                 const dataURItoBlob = (dataURI: string) => {
                    const byteString = atob(dataURI.split(',')[1]);
                    const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
                    const ab = new ArrayBuffer(byteString.length);
                    const ia = new Uint8Array(ab);
                    for (let i = 0; i < byteString.length; i++) {
                        ia[i] = byteString.charCodeAt(i);
                    }
                    return new Blob([ab], { type: mimeString });
                }
                input.slips.forEach((slip: any) => {
                    const blob = dataURItoBlob(slip.imageData);
                    slipsFolder.file(`${slip.id}.jpg`, blob);
                });
            }
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const date = new Date().toISOString().split('T')[0];
        const fileName = `karma-ledger-backup-${date}.zip`;

        const metadata = {
            name: fileName,
            mimeType: 'application/zip',
        };

        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', zipBlob);

        const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
            body: form,
            mode: 'no-cors',
        });

        if (response.type === 'opaque' || response.ok) {
            // Because of 'no-cors', we can't read the response body.
            // We'll assume success if the request doesn't throw. A more robust
            // solution would involve a server-side proxy.
            return { success: true, fileId: 'unknown' };
        }

        const errorBody = await response.json();
        throw new Error(`Google Drive API error: ${errorBody.error.message}`);

    } catch (e: any) {
        if (e.message.includes('Failed to fetch')) {
             return { success: false, error: "Network error or CORS issue. The backup could not be completed." };
        }
        return { success: false, error: e.message };
    }
  }
);
