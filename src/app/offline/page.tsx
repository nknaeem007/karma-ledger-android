
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center">
      <WifiOff className="h-24 w-24 text-muted-foreground mb-4" />
      <h1 className="text-4xl font-bold font-headline mb-2">You are offline</h1>
      <p className="text-muted-foreground">
        It seems you've lost your internet connection. This page can't be displayed right now.
      </p>
      <p className="text-muted-foreground mt-2">
        Please check your connection and try again.
      </p>
    </div>
  );
}
