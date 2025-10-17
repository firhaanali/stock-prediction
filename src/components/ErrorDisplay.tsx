import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';

interface ErrorDisplayProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  onBack?: () => void;
  showHomeButton?: boolean;
}

export function ErrorDisplay({ 
  title = 'Terjadi Kesalahan', 
  message, 
  onRetry, 
  onBack,
  showHomeButton = false 
}: ErrorDisplayProps) {
  return (
    <div className="max-w-[1400px] mx-auto px-6 py-8">
      <Card className="glass-card p-8 border-slate-200/40">
        <div className="flex flex-col items-center text-center space-y-6">
          {/* Error Icon */}
          <div className="w-20 h-20 rounded-full bg-rose-100 dark:bg-rose-950/30 flex items-center justify-center">
            <AlertCircle className="w-10 h-10 text-rose-600 dark:text-rose-400" />
          </div>
          
          {/* Error Title */}
          <div>
            <h2 className="text-2xl text-primary-heading mb-2">{title}</h2>
            <p className="text-secondary-body max-w-md mx-auto">{message}</p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {onRetry && (
              <Button 
                onClick={onRetry} 
                className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Coba Lagi
              </Button>
            )}
            
            {onBack && (
              <Button onClick={onBack} variant="outline">
                Kembali
              </Button>
            )}
            
            {showHomeButton && (
              <Button onClick={() => window.location.reload()} variant="ghost">
                <Home className="w-4 h-4 mr-2" />
                Ke Dashboard
              </Button>
            )}
          </div>
          
          {/* Help Text */}
          <p className="text-sm text-muted-body">
            Jika masalah berlanjut, silakan hubungi support atau coba lagi nanti.
          </p>
        </div>
      </Card>
    </div>
  );
}
