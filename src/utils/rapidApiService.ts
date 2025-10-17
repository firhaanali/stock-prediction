/**
 * RapidAPI Service - Real News Integration
 * Using Real-time News Data API for Indonesian stock news
 */

const RAPIDAPI_KEY = 'c8b473b7femsh47271c9da989ef0p168864jsn30c6c7380a66';
const RAPIDAPI_HOST_NEWS = 'real-time-news-data.p.rapidapi.com';
const RAPIDAPI_HOST_CNBC = 'cnbc.p.rapidapi.com';

/**
 * Feature flag: Disable API calls to save credits
 * Set to false to use mock data only
 * Default: true (enabled)
 */
const getEnableRealNewsApi = (): boolean => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      return import.meta.env.VITE_ENABLE_REAL_NEWS !== 'false';
    }
  } catch (e) {
    console.warn('Unable to access environment variables, using default (enabled)');
  }
  return true; // Default to enabled
};

const ENABLE_REAL_NEWS_API = getEnableRealNewsApi();

interface RapidApiNewsArticle {
  title: string;
  link: string;
  source: string;
  published_datetime_utc: string;
  snippet?: string;
  photo_url?: string;
  publisher?: {
    title: string;
    site: string;
  };
}

interface RapidApiNewsResponse {
  status: string;
  data: RapidApiNewsArticle[];
  total_count?: number;
}

/**
 * Get stock company name from symbol
 */
function getCompanyName(symbol: string): string {
  const stockMap: Record<string, string> = {
    // Banking
    'BBCA.JK': 'Bank Central Asia BCA',
    'BBRI.JK': 'Bank Rakyat Indonesia BRI',
    'BMRI.JK': 'Bank Mandiri',
    'BBNI.JK': 'Bank Negara Indonesia BNI',
    'BBTN.JK': 'Bank Tabungan Negara BTN',
    'BRIS.JK': 'Bank Syariah Indonesia BSI',
    
    // Telco
    'TLKM.JK': 'Telkom Indonesia',
    'EXCL.JK': 'XL Axiata',
    'ISAT.JK': 'Indosat Ooredoo',
    
    // Consumer
    'UNVR.JK': 'Unilever Indonesia',
    'ICBP.JK': 'Indofood CBP',
    'INDF.JK': 'Indofood Sukses Makmur',
    'MYOR.JK': 'Mayora Indah',
    'ULTJ.JK': 'Ultra Jaya',
    
    // Energy
    'ASII.JK': 'Astra International',
    'UNTR.JK': 'United Tractors',
    'ADRO.JK': 'Adaro Energy',
    'PTBA.JK': 'Bukit Asam',
    'ITMG.JK': 'Indo Tambangraya Megah',
    
    // Property
    'BSDE.JK': 'Bumi Serpong Damai BSD',
    'PWON.JK': 'Pakuwon Jati',
    'SMRA.JK': 'Summarecon Agung',
    'CTRA.JK': 'Ciputra Development',
    
    // Tech
    'GOTO.JK': 'GoTo Gojek Tokopedia',
    'BUKA.JK': 'Bukalapak',
    'EMTK.JK': 'Elang Mahkota Teknologi',
    
    // Retail
    'ACES.JK': 'Ace Hardware Indonesia',
    'ERAA.JK': 'Erajaya Swasembada',
    'MAPI.JK': 'Mitra Adiperkasa',
    
    // Mining
    'ANTM.JK': 'Aneka Tambang',
    'INCO.JK': 'Vale Indonesia',
    'TINS.JK': 'Timah',
    
    // Cement
    'SMGR.JK': 'Semen Indonesia',
    'INTP.JK': 'Indocement Tunggal Prakarsa',
    'WSBP.JK': 'Waskita Beton Precast',
  };

  return stockMap[symbol] || symbol.replace('.JK', '');
}

/**
 * Fetch real-time news for Indonesian stocks
 * OPTIMIZED: Single query to save API credits
 */
export async function fetchRealTimeNews(
  symbol: string,
  limit: number = 10
): Promise<RapidApiNewsArticle[]> {
  try {
    const companyName = getCompanyName(symbol);
    
    // Use SINGLE optimized query to save API credits
    // Format: "Company Name Indonesia" works best for Indonesian stocks
    const query = `${companyName} Indonesia stock`;
    
    const allArticles: RapidApiNewsArticle[] = [];

    // Try English first (better coverage for Indonesian stocks)
    try {
      const enNews = await fetchNewsByQuery(query, 'en', 'ID', limit);
      allArticles.push(...enNews);
    } catch (err: any) {
      console.warn(`⚠️ English query failed for "${query}" - will try fallback:`, err);
    }

    // Only try Indonesian if we got NO results
    if (allArticles.length === 0) {
      try {
        const idNews = await fetchNewsByQuery(query, 'id', 'ID', limit);
        allArticles.push(...idNews);
      } catch (err: any) {
        console.warn(`⚠️ Indonesian query failed for "${query}" - using mock data:`, err);
      }
    }

    // Remove duplicates based on title
    const uniqueArticles = Array.from(
      new Map(allArticles.map(article => [article.title, article])).values()
    );

    return uniqueArticles.slice(0, limit);
  } catch (error) {
    console.error('Failed to fetch real-time news:', error);
    return [];
  }
}

/**
 * Fetch news by specific query
 */
async function fetchNewsByQuery(
  query: string,
  lang: string = 'id',
  country: string = 'ID',
  limit: number = 5
): Promise<RapidApiNewsArticle[]> {
  try {
    const params = new URLSearchParams({
      query,
      limit: limit.toString(),
      time_published: '7d', // Last 7 days
      country,
      lang,
    });

    const url = `https://${RAPIDAPI_HOST_NEWS}/search?${params}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST_NEWS,
      },
    });

    // Handle rate limit and forbidden errors gracefully
    if (response.status === 429) {
      console.warn(`⚠️ RapidAPI Rate Limit exceeded (429) - falling back to mock data`);
      return [];
    }

    if (response.status === 403) {
      console.warn(`⚠️ RapidAPI Forbidden (403) - API key may be invalid or quota exceeded - falling back to mock data`);
      return [];
    }

    if (!response.ok) {
      console.warn(`⚠️ RapidAPI responded with status ${response.status} - falling back to mock data`);
      return [];
    }

    const data: RapidApiNewsResponse = await response.json();

    if (data.status === 'OK' && data.data && Array.isArray(data.data)) {
      return data.data;
    }

    return [];
  } catch (error) {
    // Silent fallback - don't throw errors, just return empty array
    console.warn(`⚠️ RapidAPI error for query "${query}" - using mock data:`, error instanceof Error ? error.message : error);
    return [];
  }
}

/**
 * Fetch CNBC data for global market indicators
 */
export async function fetchCNBCSymbol(symbol: string): Promise<any> {
  try {
    const url = `https://${RAPIDAPI_HOST_CNBC}/symbols/translate?symbol=${symbol}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST_CNBC,
      },
    });

    if (!response.ok) {
      throw new Error(`CNBC API responded with status ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Failed to fetch CNBC data for ${symbol}:`, error);
    return null;
  }
}

/**
 * Get news for multiple stocks (batch)
 */
export async function fetchBatchNews(
  symbols: string[],
  limitPerStock: number = 5
): Promise<Record<string, RapidApiNewsArticle[]>> {
  const results: Record<string, RapidApiNewsArticle[]> = {};

  // Fetch in parallel but limit concurrency
  const batchSize = 3;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const promises = batch.map(async symbol => {
      const news = await fetchRealTimeNews(symbol, limitPerStock);
      return { symbol, news };
    });

    const batchResults = await Promise.all(promises);
    batchResults.forEach(({ symbol, news }) => {
      results[symbol] = news;
    });

    // Rate limiting: wait 1 second between batches
    if (i + batchSize < symbols.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}

/**
 * Test API connection
 */
export async function testRapidApiConnection(): Promise<{
  newsApi: boolean;
  cnbcApi: boolean;
  message: string;
}> {
  try {
    // Test News API
    let newsWorking = false;
    try {
      const newsTest = await fetchNewsByQuery('Indonesia economy', 'en', 'ID', 1);
      newsWorking = newsTest.length > 0;
    } catch (err) {
      console.error('News API test failed:', err);
    }

    // Test CNBC API
    let cnbcWorking = false;
    try {
      const cnbcTest = await fetchCNBCSymbol('SPY');
      cnbcWorking = !!cnbcTest;
    } catch (err) {
      console.error('CNBC API test failed:', err);
    }

    return {
      newsApi: newsWorking,
      cnbcApi: cnbcWorking,
      message: `News API: ${newsWorking ? '✅' : '❌'}, CNBC API: ${cnbcWorking ? '✅' : '❌'}`,
    };
  } catch (error) {
    return {
      newsApi: false,
      cnbcApi: false,
      message: `API test failed: ${error}`,
    };
  }
}

/**
 * Cache for news data (30 minutes - longer to save API credits)
 */
const newsCache = new Map<string, { data: RapidApiNewsArticle[]; timestamp: number }>();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes (increased from 5)

/**
 * Rate limiting tracker
 */
let lastApiCall = 0;
const MIN_CALL_INTERVAL = 2000; // 2 seconds between calls

export async function getCachedNews(
  symbol: string,
  limit: number = 10
): Promise<RapidApiNewsArticle[]> {
  // Check feature flag first
  if (!ENABLE_REAL_NEWS_API) {
    console.log(`ℹ️ Real news API disabled via feature flag`);
    return [];
  }

  const cacheKey = `${symbol}-${limit}`;
  const cached = newsCache.get(cacheKey);

  // Return cached data if available
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`📰 Using cached news for ${symbol} (${cached.data.length} articles)`);
    return cached.data;
  }

  // Rate limiting: wait if called too recently
  const timeSinceLastCall = Date.now() - lastApiCall;
  if (timeSinceLastCall < MIN_CALL_INTERVAL) {
    const waitTime = MIN_CALL_INTERVAL - timeSinceLastCall;
    console.log(`⏳ Rate limiting: waiting ${waitTime}ms before API call`);
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }

  try {
    lastApiCall = Date.now();
    const news = await fetchRealTimeNews(symbol, limit);
    
    if (news.length > 0) {
      newsCache.set(cacheKey, { data: news, timestamp: Date.now() });
      console.log(`✅ Fetched ${news.length} real news articles for ${symbol}`);
    } else {
      // Cache empty result to avoid immediate retry
      newsCache.set(cacheKey, { data: [], timestamp: Date.now() });
      console.log(`ℹ️ No news found for ${symbol}`);
    }
    
    return news;
  } catch (error: any) {
    // If rate limited, return cached data even if expired
    if (error.message?.includes('429') && cached) {
      console.warn(`⚠️ Rate limited - using expired cache for ${symbol}`);
      return cached.data;
    }
    
    // If forbidden, disable further calls for this symbol
    if (error.message?.includes('403')) {
      console.error(`❌ API access forbidden - please check your RapidAPI key and subscription`);
      // Cache empty result to avoid retry
      newsCache.set(cacheKey, { data: [], timestamp: Date.now() });
      return [];
    }
    
    throw error;
  }
}
