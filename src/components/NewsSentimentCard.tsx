import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { 
  TrendingUp, 
  TrendingDown, 
  Newspaper,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Minus
} from 'lucide-react';
import { 
  getCachedSentimentAnalysis, 
  type SentimentAnalysis,
  type NewsArticle 
} from '../utils/newsScraperService';

interface NewsSentimentCardProps {
  symbol: string;
}

export function NewsSentimentCard({ symbol }: NewsSentimentCardProps) {
  const [sentiment, setSentiment] = useState<SentimentAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    loadSentiment();
  }, [symbol]);

  const loadSentiment = async () => {
    setLoading(true);
    try {
      const analysis = await getCachedSentimentAnalysis(symbol);
      setSentiment(analysis);
    } catch (error) {
      console.error('Failed to load sentiment:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSentimentColor = (overall: SentimentAnalysis['overall']) => {
    switch (overall) {
      case 'very-positive':
        return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20';
      case 'positive':
        return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20';
      case 'neutral':
        return 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50';
      case 'negative':
        return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
      case 'very-negative':
        return 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20';
      default:
        return 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50';
    }
  };

  const getSentimentIcon = (sentiment: NewsArticle['sentiment']) => {
    switch (sentiment) {
      case 'positive':
        return <ThumbsUp className="w-4 h-4 text-green-500" />;
      case 'negative':
        return <ThumbsDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-slate-400" />;
    }
  };

  const getImpactBadge = (level: NewsArticle['impactLevel']) => {
    switch (level) {
      case 'high':
        return <Badge variant="destructive" className="text-xs">High Impact</Badge>;
      case 'medium':
        return <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-800">Medium</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">Low Impact</Badge>;
    }
  };

  const getEventBadge = (eventType?: NewsArticle['eventType']) => {
    if (!eventType || eventType === 'general') return null;
    
    const colors = {
      earnings: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
      merger: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
      acquisition: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
      dividend: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
      scandal: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
      regulatory: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
      expansion: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    };

    return (
      <Badge variant="secondary" className={`text-xs ${colors[eventType] || ''}`}>
        {eventType.charAt(0).toUpperCase() + eventType.slice(1)}
      </Badge>
    );
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <Card className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
            <Newspaper className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">News & Sentiment</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">Loading analysis...</p>
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  if (!sentiment) {
    return (
      <Card className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
            <Newspaper className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">News & Sentiment</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">No data available</p>
          </div>
        </div>
      </Card>
    );
  }

  const displayedNews = showAll ? sentiment.recentNews : sentiment.recentNews.slice(0, 5);

  return (
    <Card className="glass-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
            <Newspaper className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">News & Sentiment Analysis</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {sentiment.newsCount.positive + sentiment.newsCount.negative + sentiment.newsCount.neutral} recent articles analyzed
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadSentiment}
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      {/* Overall Sentiment */}
      <div className="mb-6 p-4 rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-800/50">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Overall Sentiment</span>
          <Badge className={getSentimentColor(sentiment.overall)}>
            {sentiment.overall.replace('-', ' ').toUpperCase()}
          </Badge>
        </div>
        
        {/* Sentiment Score Bar */}
        <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div 
            className={`absolute top-0 left-0 h-full transition-all ${
              sentiment.score > 0 ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 
              sentiment.score < 0 ? 'bg-gradient-to-r from-red-500 to-rose-500' :
              'bg-slate-400'
            }`}
            style={{ width: `${Math.abs(sentiment.score) * 50 + 50}%` }}
          />
        </div>
        
        {/* Sentiment Breakdown */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <ThumbsUp className="w-3 h-3 text-green-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Positive</span>
            </div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{sentiment.newsCount.positive}</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Minus className="w-3 h-3 text-slate-400" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Neutral</span>
            </div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{sentiment.newsCount.neutral}</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <ThumbsDown className="w-3 h-3 text-red-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Negative</span>
            </div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{sentiment.newsCount.negative}</p>
          </div>
        </div>

        {/* Impact Score */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700 dark:text-slate-300">Market Impact Score</span>
            <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
              {sentiment.impactScore}/100
            </span>
          </div>
        </div>
      </div>

      {/* Major Events */}
      {sentiment.majorEvents.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Major Events
          </h4>
          <div className="space-y-2">
            {sentiment.majorEvents.map((event, i) => (
              <div key={i} className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                <div className="flex items-start gap-3">
                  {getSentimentIcon(event.sentiment)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 mb-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                        {event.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {getEventBadge(event.eventType)}
                      {getImpactBadge(event.impactLevel)}
                      <span className="text-xs text-slate-500">{event.source}</span>
                      <span className="text-xs text-slate-400">• {formatTimeAgo(event.publishedAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent News */}
      <div>
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Recent News</h4>
        <div className="space-y-3">
          {displayedNews.map((news, i) => (
            <div 
              key={news.id} 
              className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
            >
              <div className="flex items-start gap-3">
                {getSentimentIcon(news.sentiment)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2 line-clamp-2">
                    {news.title}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {getEventBadge(news.eventType)}
                    <span className="text-xs text-slate-500">{news.source}</span>
                    <span className="text-xs text-slate-400">• {formatTimeAgo(news.publishedAt)}</span>
                  </div>
                </div>
                <a 
                  href={news.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ExternalLink className="w-4 h-4 text-slate-400 hover:text-indigo-600" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {sentiment.recentNews.length > 5 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            className="w-full mt-4"
          >
            {showAll ? 'Show Less' : `Show All (${sentiment.recentNews.length})`}
          </Button>
        )}
      </div>

      {/* Prediction Impact */}
      <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
        <div className="flex gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
          <AlertTriangle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
              Impact on Predictions
            </p>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              {sentiment.score > 0.2 
                ? '🔼 Positive sentiment may boost short-term predictions by up to 5%'
                : sentiment.score < -0.2 
                ? '🔽 Negative sentiment may reduce predictions by up to 5%'
                : '➡️ Neutral sentiment has minimal impact on predictions'}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
