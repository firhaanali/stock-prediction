import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface MarketStatus {
  isOpen: boolean;
  nextOpen?: string;
}

export function MarketStatus() {
  const [status, setStatus] = useState<MarketStatus>({ isOpen: false });

  useEffect(() => {
    const checkMarketStatus = () => {
      const now = new Date();
      const jakartaTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
      const hours = jakartaTime.getHours();
      const minutes = jakartaTime.getMinutes();
      const day = jakartaTime.getDay();

      // Market is open Monday-Friday, 09:00-16:00 Jakarta time
      const isWeekday = day >= 1 && day <= 5;
      const timeInMinutes = hours * 60 + minutes;
      const marketOpen = timeInMinutes >= 540 && timeInMinutes < 960; // 09:00-16:00

      setStatus({
        isOpen: isWeekday && marketOpen,
        nextOpen: !isWeekday || timeInMinutes >= 960 ? 'Mon 09:00' : 'Today 09:00'
      });
    };

    checkMarketStatus();
    const interval = setInterval(checkMarketStatus, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-3 px-3.5 py-2 bg-gradient-to-r from-slate-100/80 to-slate-50/80 dark:from-slate-800/80 dark:to-slate-700/80 rounded-lg border border-slate-200/60 dark:border-slate-600/60 shadow-sm">
      <div className={`w-2 h-2 rounded-full ${status.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400 dark:bg-slate-500'}`} />
      <div className="flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 text-secondary-body" />
        <span className="text-sm text-primary-body">
          {status.isOpen ? 'Market Open' : 'Market Closed'}
        </span>
      </div>
      {!status.isOpen && status.nextOpen && (
        <span className="text-xs text-muted-body hidden lg:inline">
          • Next: {status.nextOpen}
        </span>
      )}
    </div>
  );
}
