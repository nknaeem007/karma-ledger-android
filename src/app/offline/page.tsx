
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-800">
      <WifiOff className="w-24 h-24 text-gray-400 mb-4" />
      <h1 className="text-4xl font-bold mb-2">You are offline</h1>
      <p className="text-lg text-gray-600">
        Please check your internet connection and try again.
      </p>
    </div>
  );
}
