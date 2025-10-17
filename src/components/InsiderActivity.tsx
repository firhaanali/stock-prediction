import { Card } from './ui/card';
import { Users, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { InsiderData } from '../utils/insightSentryService';

interface InsiderActivityProps {
  data: InsiderData | null;
  loading?: boolean;
  stockName: string;
}

export function InsiderActivity({ data, loading, stockName }: InsiderActivityProps) {
  if (loading) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">Insider Activity</h3>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  if (!data || data.transactions.length === 0) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">Insider Activity</h3>
        </div>
        <p className="text-sm text-slate-600">No insider transactions available</p>
      </Card>
    );
  }

  const getActivityColor = (activity: string) => {
    if (activity === 'buying') return 'from-emerald-500 to-teal-600';
    if (activity === 'selling') return 'from-rose-500 to-red-600';
    return 'from-slate-500 to-gray-600';
  };

  const getActivityBadge = (activity: string) => {
    if (activity === 'buying') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (activity === 'selling') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const formatValue = (value: number) => {
    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(2)}B`;
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const formatShares = (shares: number) => {
    if (shares >= 1000000) return `${(shares / 1000000).toFixed(2)}M`;
    if (shares >= 1000) return `${(shares / 1000).toFixed(1)}K`;
    return shares.toLocaleString();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const totalBuyValue = data.transactions
    .filter(t => t.transactionType === 'buy')
    .reduce((sum, t) => sum + t.value, 0);

  const totalSellValue = data.transactions
    .filter(t => t.transactionType === 'sell')
    .reduce((sum, t) => sum + t.value, 0);

  return (
    <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      
      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-10 h-10 bg-gradient-to-br ${getActivityColor(data.summary.netActivity)} rounded-xl flex items-center justify-center shadow-lg`}>
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-slate-900">Insider Activity</h3>
              <p className="text-xs text-slate-600">{stockName} • Last 30 days</p>
            </div>
          </div>
          
          <div className={`px-4 py-2 rounded-xl border ${getActivityBadge(data.summary.netActivity)}`}>
            <span className="text-sm capitalize">Net {data.summary.netActivity}</span>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="glass-card bg-gradient-to-br from-emerald-50 to-teal-50/50 rounded-lg p-4 border-emerald-200/40">
            <div className="flex items-center gap-2 mb-2">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              <p className="text-xs text-slate-600 uppercase tracking-wider">Buys</p>
            </div>
            <p className="text-2xl text-emerald-700">{data.summary.totalBuys}</p>
            <p className="text-xs text-emerald-600 mt-1">{formatValue(totalBuyValue)}</p>
          </div>
          
          <div className="glass-card bg-gradient-to-br from-rose-50 to-red-50/50 rounded-lg p-4 border-rose-200/40">
            <div className="flex items-center gap-2 mb-2">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              <p className="text-xs text-slate-600 uppercase tracking-wider">Sells</p>
            </div>
            <p className="text-2xl text-rose-700">{data.summary.totalSells}</p>
            <p className="text-xs text-rose-600 mt-1">{formatValue(totalSellValue)}</p>
          </div>
        </div>

        {/* Trend Indicator */}
        <div className="glass-card bg-gradient-to-br from-indigo-50 to-purple-50/50 rounded-lg p-3 border-indigo-200/40 mb-4">
          <div className="flex items-center gap-2">
            {data.summary.netActivity === 'buying' ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : data.summary.netActivity === 'selling' ? (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            ) : (
              <div className="w-4 h-4" />
            )}
            <p className="text-sm text-slate-700">{data.summary.recentTrend}</p>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-2">
          <p className="text-xs text-slate-600 uppercase tracking-wider mb-2">Recent Transactions</p>
          
          {data.transactions.slice(0, 5).map((transaction, index) => (
            <div
              key={index}
              className="glass-card p-3 border-slate-200/40 hover:bg-white/80 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      transaction.transactionType === 'buy' 
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {transaction.transactionType === 'buy' ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900 truncate">{transaction.name}</p>
                      <p className="text-xs text-slate-600">{transaction.position}</p>
                    </div>
                  </div>
                </div>
                
                <div className="text-right flex-shrink-0">
                  <p className={`text-sm ${
                    transaction.transactionType === 'buy' ? 'text-emerald-700' : 'text-rose-700'
                  }`}>
                    {formatValue(transaction.value)}
                  </p>
                  <p className="text-xs text-slate-600">
                    {formatShares(transaction.shares)} shares
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(transaction.date)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Net Activity Bar */}
        <div className="mt-4 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Net Activity Value</span>
            <span className={`text-sm ${
              totalBuyValue > totalSellValue ? 'text-emerald-600' :
              totalSellValue > totalBuyValue ? 'text-rose-600' :
              'text-slate-600'
            }`}>
              {totalBuyValue > totalSellValue ? '+' : ''}{formatValue(totalBuyValue - totalSellValue)}
            </span>
          </div>
          
          <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="absolute inset-0 flex">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-teal-500"
                style={{ 
                  width: `${(totalBuyValue / (totalBuyValue + totalSellValue)) * 100}%`
                }}
              />
              <div 
                className="bg-gradient-to-r from-rose-500 to-red-500"
                style={{ 
                  width: `${(totalSellValue / (totalBuyValue + totalSellValue)) * 100}%`
                }}
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-emerald-600">
              {((totalBuyValue / (totalBuyValue + totalSellValue)) * 100).toFixed(0)}% Buy
            </span>
            <span className="text-xs text-rose-600">
              {((totalSellValue / (totalBuyValue + totalSellValue)) * 100).toFixed(0)}% Sell
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
