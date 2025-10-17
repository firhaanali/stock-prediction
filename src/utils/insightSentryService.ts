// InsightSentry API Service via RapidAPI
// For news sentiment, insider data, and fundamentals

const RAPIDAPI_KEY = 'c8b473b7femsh47271c9da989ef0p168864jsn30c6c7380a66';
const RAPIDAPI_HOST = 'insightsentry.p.rapidapi.com';

export interface NewsArticle {
  title: string;
  source: string;
  url: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  publishedAt: string;
  summary?: string;
}

export interface InsiderTransaction {
  name: string;
  position: string;
  transactionType: 'buy' | 'sell';
  shares: number;
  price: number;
  value: number;
  date: string;
}

export interface NewsSentimentData {
  overall: 'positive' | 'negative' | 'neutral';
  score: number;
  articles: NewsArticle[];
  summary: {
    positive: number;
    negative: number;
    neutral: number;
  };
}

export interface InsiderData {
  transactions: InsiderTransaction[];
  summary: {
    totalBuys: number;
    totalSells: number;
    netActivity: 'buying' | 'selling' | 'neutral';
    recentTrend: string;
  };
}

export interface FundamentalsData {
  news?: NewsSentimentData;
  insiders?: InsiderData;
  analystRating?: {
    rating: 'buy' | 'hold' | 'sell';
    targetPrice: number;
    consensus: string;
  };
}

// Convert Indonesian stock code to international format
function convertStockSymbol(symbol: string): string {
  // Remove .JK suffix if present
  const cleanSymbol = symbol.replace('.JK', '').replace('.JKT', '');
  
  // Map Indonesian stocks to US equivalents for demo
  const symbolMap: Record<string, string> = {
    'BBCA': 'NASDAQ:AAPL',
    'BBRI': 'NASDAQ:MSFT',
    'TLKM': 'NASDAQ:GOOGL',
    'ASII': 'NASDAQ:TSLA',
    'UNVR': 'NYSE:PG',
    'GOTO': 'NYSE:UBER',
    'BMRI': 'NYSE:JPM',
    'GGRM': 'NYSE:PM',
  };

  return symbolMap[cleanSymbol] || 'NASDAQ:AAPL';
}

async function fetchFromInsightSentry(endpoint: string): Promise<any> {
  const url = `https://${RAPIDAPI_HOST}${endpoint}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-rapidapi-key': RAPIDAPI_KEY,
      'x-rapidapi-host': RAPIDAPI_HOST,
    },
  });

  if (!response.ok) {
    throw new Error(`InsightSentry API error: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchFundamentals(symbol: string): Promise<FundamentalsData | null> {
  try {
    const convertedSymbol = convertStockSymbol(symbol);
    const data = await fetchFromInsightSentry(`/v2/symbols/${convertedSymbol}/fundamentals`);
    
    // Parse news sentiment
    const news = parseNewsSentiment(data);
    
    // Parse insider data
    const insiders = parseInsiderData(data);
    
    return {
      news,
      insiders,
    };
  } catch (error) {
    console.error('Failed to fetch fundamentals:', error);
    return null;
  }
}

function parseNewsSentiment(data: any): NewsSentimentData | undefined {
  // Parse news sentiment from API response
  // Structure depends on actual API response
  if (!data.news) return undefined;

  const articles: NewsArticle[] = (data.news.articles || []).map((article: any) => ({
    title: article.title || 'Untitled',
    source: article.source || 'Unknown',
    url: article.url || '#',
    sentiment: article.sentiment || 'neutral',
    score: article.sentimentScore || 0,
    publishedAt: article.publishedAt || new Date().toISOString(),
    summary: article.summary,
  }));

  const positive = articles.filter(a => a.sentiment === 'positive').length;
  const negative = articles.filter(a => a.sentiment === 'negative').length;
  const neutral = articles.filter(a => a.sentiment === 'neutral').length;

  const totalScore = articles.reduce((sum, a) => sum + a.score, 0);
  const avgScore = articles.length > 0 ? totalScore / articles.length : 0;

  return {
    overall: avgScore > 0.2 ? 'positive' : avgScore < -0.2 ? 'negative' : 'neutral',
    score: avgScore,
    articles,
    summary: {
      positive,
      negative,
      neutral,
    },
  };
}

function parseInsiderData(data: any): InsiderData | undefined {
  // Parse insider data from API response
  if (!data.insiders) return undefined;

  const transactions: InsiderTransaction[] = (data.insiders.transactions || []).map((tx: any) => ({
    name: tx.name || 'Unknown',
    position: tx.position || 'Executive',
    transactionType: tx.type === 'purchase' || tx.type === 'buy' ? 'buy' : 'sell',
    shares: tx.shares || 0,
    price: tx.price || 0,
    value: tx.value || 0,
    date: tx.date || new Date().toISOString(),
  }));

  const totalBuys = transactions.filter(t => t.transactionType === 'buy').length;
  const totalSells = transactions.filter(t => t.transactionType === 'sell').length;

  return {
    transactions,
    summary: {
      totalBuys,
      totalSells,
      netActivity: totalBuys > totalSells ? 'buying' : totalSells > totalBuys ? 'selling' : 'neutral',
      recentTrend: totalBuys > totalSells ? 'Insiders are accumulating' : 'Insiders are distributing',
    },
  };
}

// Generate mock news sentiment for demo
export function generateMockNewsSentiment(stockName: string): NewsSentimentData {
  const sentiments: ('positive' | 'negative' | 'neutral')[] = ['positive', 'positive', 'neutral', 'positive', 'negative'];
  const sources = ['Reuters', 'Bloomberg', 'CNBC', 'MarketWatch', 'Yahoo Finance'];
  
  const articles: NewsArticle[] = sentiments.map((sentiment, i) => {
    const scores = { positive: 0.6, negative: -0.4, neutral: 0 };
    return {
      title: generateNewsTitle(stockName, sentiment, i),
      source: sources[i],
      url: '#',
      sentiment,
      score: scores[sentiment] + (Math.random() - 0.5) * 0.2,
      publishedAt: new Date(Date.now() - i * 3600000 * 2).toISOString(),
      summary: `Analysis of ${stockName} market performance and future outlook.`,
    };
  });

  const positive = articles.filter(a => a.sentiment === 'positive').length;
  const negative = articles.filter(a => a.sentiment === 'negative').length;
  const neutral = articles.filter(a => a.sentiment === 'neutral').length;

  const totalScore = articles.reduce((sum, a) => sum + a.score, 0);
  const avgScore = totalScore / articles.length;

  return {
    overall: avgScore > 0.15 ? 'positive' : avgScore < -0.15 ? 'negative' : 'neutral',
    score: avgScore,
    articles,
    summary: {
      positive,
      negative,
      neutral,
    },
  };
}

function generateNewsTitle(stockName: string, sentiment: string, index: number): string {
  const positiveTitles = [
    `${stockName} Exceeds Quarterly Expectations`,
    `Analysts Upgrade ${stockName} Rating`,
    `${stockName} Announces Strategic Partnership`,
    `Strong Growth Forecast for ${stockName}`,
  ];
  
  const negativeTitles = [
    `${stockName} Faces Market Headwinds`,
    `Concerns Over ${stockName} Valuation`,
    `${stockName} Misses Revenue Targets`,
  ];
  
  const neutralTitles = [
    `${stockName} Market Analysis and Outlook`,
    `What to Expect from ${stockName} This Quarter`,
    `${stockName} Trading Update`,
  ];

  if (sentiment === 'positive') return positiveTitles[index % positiveTitles.length];
  if (sentiment === 'negative') return negativeTitles[index % negativeTitles.length];
  return neutralTitles[index % neutralTitles.length];
}

// Generate mock insider data for demo
export function generateMockInsiderData(stockName: string): InsiderData {
  const names = ['John Smith', 'Sarah Johnson', 'Michael Brown', 'Emily Davis', 'David Wilson'];
  const positions = ['CEO', 'CFO', 'Director', 'COO', 'VP Operations'];
  
  const transactions: InsiderTransaction[] = [];
  
  for (let i = 0; i < 5; i++) {
    const isBuy = Math.random() > 0.4; // 60% buy, 40% sell
    const shares = Math.floor(Math.random() * 50000) + 5000;
    const price = 100 + Math.random() * 50;
    
    transactions.push({
      name: names[i],
      position: positions[i],
      transactionType: isBuy ? 'buy' : 'sell',
      shares,
      price,
      value: shares * price,
      date: new Date(Date.now() - i * 86400000 * 3).toISOString(),
    });
  }

  const totalBuys = transactions.filter(t => t.transactionType === 'buy').length;
  const totalSells = transactions.filter(t => t.transactionType === 'sell').length;

  return {
    transactions,
    summary: {
      totalBuys,
      totalSells,
      netActivity: totalBuys > totalSells ? 'buying' : totalSells > totalBuys ? 'selling' : 'neutral',
      recentTrend: totalBuys > totalSells 
        ? 'Insiders are accumulating shares, showing confidence' 
        : 'Insiders are reducing positions',
    },
  };
}
