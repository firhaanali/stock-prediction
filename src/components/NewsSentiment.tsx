import { Card } from './ui/card';
import { Newspaper, TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';
import type { NewsSentimentData } from '../utils/insightSentryService';

interface NewsSentimentProps {
  data: NewsSentimentData | null;
  loading?: boolean;
  stockName: string;
}

export function NewsSentiment({ data, loading, stockName }: NewsSentimentProps) {
  if (loading) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Newspaper className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">News Sentiment</h3>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Newspaper className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">News Sentiment</h3>
        </div>
        <p className="text-sm text-slate-600">No news data available</p>
      </Card>
    );
  }

  const getSentimentColor = (sentiment: string) => {
    if (sentiment === 'positive') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (sentiment === 'negative') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getSentimentIcon = (sentiment: string) => {
    if (sentiment === 'positive') return <TrendingUp className="w-4 h-4" />;
    if (sentiment === 'negative') return <TrendingDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  const getOverallColor = () => {
    if (data.overall === 'positive') return 'from-emerald-500 to-teal-600';
    if (data.overall === 'negative') return 'from-rose-500 to-red-600';
    return 'from-slate-500 to-gray-600';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric' });
  };

  return (
    <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      
      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-10 h-10 bg-gradient-to-br ${getOverallColor()} rounded-xl flex items-center justify-center shadow-lg`}>
              <Newspaper className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-slate-900">News Sentiment</h3>
              <p className="text-xs text-slate-600">{stockName} • Last 24 hours</p>
            </div>
          </div>
          
          <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${getSentimentColor(data.overall)}`}>
            {getSentimentIcon(data.overall)}
            <span className="capitalize">{data.overall}</span>
          </div>
        </div>

        {/* Sentiment Summary */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="glass-card bg-gradient-to-br from-emerald-50 to-teal-50/50 rounded-lg p-3 border-emerald-200/40">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <p className="text-xs text-slate-600">Positive</p>
            </div>
            <p className="text-xl text-emerald-700">{data.summary.positive}</p>
          </div>
          
          <div className="glass-card bg-gradient-to-br from-slate-50 to-gray-50/50 rounded-lg p-3 border-slate-200/40">
            <div className="flex items-center gap-2 mb-1">
              <Minus className="w-4 h-4 text-slate-600" />
              <p className="text-xs text-slate-600">Neutral</p>
            </div>
            <p className="text-xl text-slate-700">{data.summary.neutral}</p>
          </div>
          
          <div className="glass-card bg-gradient-to-br from-rose-50 to-red-50/50 rounded-lg p-3 border-rose-200/40">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="w-4 h-4 text-rose-600" />
              <p className="text-xs text-slate-600">Negative</p>
            </div>
            <p className="text-xl text-rose-700">{data.summary.negative}</p>
          </div>
        </div>

        {/* News Articles */}
        <div className="space-y-2">
          <p className="text-xs text-slate-600 uppercase tracking-wider mb-2">Recent Articles</p>
          
          {data.articles.slice(0, 5).map((article, index) => (
            <a
              key={index}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block glass-card glass-card-hover p-3 border-slate-200/40 group/article"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      article.sentiment === 'positive' ? 'bg-emerald-500' :
                      article.sentiment === 'negative' ? 'bg-rose-500' :
                      'bg-slate-400'
                    }`} />
                    <span className="text-xs text-slate-500">{article.source}</span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">{formatDate(article.publishedAt)}</span>
                  </div>
                  
                  <p className="text-sm text-slate-900 line-clamp-2 group-hover/article:text-indigo-600 transition-colors">
                    {article.title}
                  </p>
                  
                  {article.summary && (
                    <p className="text-xs text-slate-600 line-clamp-1 mt-1">
                      {article.summary}
                    </p>
                  )}
                </div>
                
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover/article:text-indigo-600 transition-colors flex-shrink-0 mt-1" />
              </div>
            </a>
          ))}
        </div>

        {/* Sentiment Score */}
        <div className="mt-4 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">Overall Sentiment Score</span>
            <div className="flex items-center gap-2">
              <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all ${
                    data.score > 0 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' :
                    data.score < 0 ? 'bg-gradient-to-r from-rose-500 to-red-500' :
                    'bg-slate-400'
                  }`}
                  style={{ 
                    width: `${Math.abs(data.score) * 100}%`,
                    marginLeft: data.score < 0 ? `${(1 - Math.abs(data.score)) * 100}%` : '0'
                  }}
                />
              </div>
              <span className={`text-sm ${
                data.score > 0 ? 'text-emerald-600' :
                data.score < 0 ? 'text-rose-600' :
                'text-slate-600'
              }`}>
                {data.score > 0 ? '+' : ''}{(data.score * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
