import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function downloadFile(data: string | Blob, filename: string, mimeType?: string) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    
    // This part is crucial for some browsers like Firefox and mobile browsers
    document.body.appendChild(link);
    
    try {
        link.click();
    } catch (e) {
        console.error("Failed to programmatically click download link, trying to open in new window.", e);
        window.open(url, '_blank');
    }

    // Clean up the DOM
    document.body.removeChild(link);

    // It's good practice to revoke the object URL, but with a small delay 
    // to ensure the download has initiated, especially on mobile browsers.
    setTimeout(() => URL.revokeObjectURL(url), 100);

  } catch (error) {
    console.error("File download failed:", error);
    // As a final fallback, try to open the URL directly.
    // This might open in a new tab instead of downloading, but it's better than nothing.
    try {
        window.open(url, '_blank');
    } catch(e) {
        console.error("Failed to open file in new window as a fallback.", e);
    }
  }
}
