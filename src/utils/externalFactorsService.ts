// External Factors Service - Macro Economic & Market Data for Enhanced Predictions

export interface MacroEconomicData {
  biRate: number; // Bank Indonesia Rate (%)
  biRateTrend: 'up' | 'down' | 'stable';
  inflationRate: number; // Inflation YoY (%)
  inflationTrend: 'up' | 'down' | 'stable';
  gdpGrowth: number; // GDP Growth YoY (%)
  gdpTrend: 'up' | 'down' | 'stable';
  usdIdr: number; // USD/IDR Exchange Rate
  usdIdrChange: number; // Change (%)
  lastUpdated: string;
}

export interface GlobalMarketData {
  sp500: {
    value: number;
    change: number;
    changePercent: number;
    trend: 'bullish' | 'bearish' | 'neutral';
  };
  nasdaq: {
    value: number;
    change: number;
    changePercent: number;
    trend: 'bullish' | 'bearish' | 'neutral';
  };
  nikkei: {
    value: number;
    change: number;
    changePercent: number;
    trend: 'bullish' | 'bearish' | 'neutral';
  };
  oilPrice: {
    value: number; // Brent Crude USD/barrel
    change: number;
    changePercent: number;
    impact: 'positive' | 'negative' | 'neutral';
  };
  goldPrice: {
    value: number; // USD/oz
    change: number;
    changePercent: number;
    impact: 'positive' | 'negative' | 'neutral';
  };
}

export interface MarketSentimentData {
  ihsgIndex: number;
  ihsgChange: number;
  ihsgChangePercent: number;
  totalVolume: number; // Total market volume
  advanceDeclineRatio: number; // Stocks advancing vs declining
  marketBreadth: 'strong' | 'moderate' | 'weak';
  volatilityIndex: number; // Market volatility (0-100)
  sentiment: 'very-bullish' | 'bullish' | 'neutral' | 'bearish' | 'very-bearish';
  foreignFlow: {
    net: number; // Net foreign buying/selling (billion IDR)
    trend: 'buying' | 'selling' | 'neutral';
  };
}

export interface SectorPerformance {
  sector: string;
  performance: number; // % change
  relativeStrength: number; // vs market (0-100)
  trend: 'outperforming' | 'inline' | 'underperforming';
  momentum: 'strong' | 'moderate' | 'weak';
}

export interface ExternalFactorsAnalysis {
  macro: MacroEconomicData;
  global: GlobalMarketData;
  sentiment: MarketSentimentData;
  sectors: SectorPerformance[];
  overallScore: number; // Composite score (0-100)
  marketRegime: 'bull' | 'bear' | 'sideways' | 'volatile';
  riskLevel: 'low' | 'medium' | 'high' | 'extreme';
  recommendation: string;
  keyFactors: string[];
  lastUpdated: string;
}

// Mock data - In production, fetch from real APIs
export function getMacroEconomicData(): MacroEconomicData {
  return {
    biRate: 6.00,
    biRateTrend: 'stable',
    inflationRate: 2.61,
    inflationTrend: 'down',
    gdpGrowth: 5.05,
    gdpTrend: 'up',
    usdIdr: 15850,
    usdIdrChange: -0.25,
    lastUpdated: new Date().toISOString()
  };
}

export function getGlobalMarketData(): GlobalMarketData {
  return {
    sp500: {
      value: 4783.45,
      change: 23.87,
      changePercent: 0.50,
      trend: 'bullish'
    },
    nasdaq: {
      value: 15050.33,
      change: 85.34,
      changePercent: 0.57,
      trend: 'bullish'
    },
    nikkei: {
      value: 33464.17,
      change: -142.32,
      changePercent: -0.42,
      trend: 'neutral'
    },
    oilPrice: {
      value: 82.45,
      change: 1.23,
      changePercent: 1.51,
      impact: 'negative' // Higher oil = negative for most Indonesian stocks
    },
    goldPrice: {
      value: 2045.50,
      change: 12.30,
      changePercent: 0.61,
      impact: 'neutral'
    }
  };
}

export function getMarketSentimentData(): MarketSentimentData {
  return {
    ihsgIndex: 7255.48,
    ihsgChange: 45.23,
    ihsgChangePercent: 0.63,
    totalVolume: 18500000000,
    advanceDeclineRatio: 1.85, // 185 stocks up, 100 stocks down
    marketBreadth: 'strong',
    volatilityIndex: 24.5, // Low volatility
    sentiment: 'bullish',
    foreignFlow: {
      net: 523.5, // Net buying 523.5 billion IDR
      trend: 'buying'
    }
  };
}

export function getSectorPerformance(): SectorPerformance[] {
  return [
    {
      sector: 'Banking',
      performance: 1.85,
      relativeStrength: 78,
      trend: 'outperforming',
      momentum: 'strong'
    },
    {
      sector: 'Technology',
      performance: 2.34,
      relativeStrength: 85,
      trend: 'outperforming',
      momentum: 'strong'
    },
    {
      sector: 'Consumer Goods',
      performance: 0.45,
      relativeStrength: 55,
      trend: 'inline',
      momentum: 'moderate'
    },
    {
      sector: 'Mining',
      performance: -0.78,
      relativeStrength: 42,
      trend: 'underperforming',
      momentum: 'weak'
    },
    {
      sector: 'Telecommunication',
      performance: 0.92,
      relativeStrength: 62,
      trend: 'inline',
      momentum: 'moderate'
    },
    {
      sector: 'Property',
      performance: -1.23,
      relativeStrength: 35,
      trend: 'underperforming',
      momentum: 'weak'
    },
    {
      sector: 'Energy',
      performance: -0.56,
      relativeStrength: 48,
      trend: 'underperforming',
      momentum: 'weak'
    },
    {
      sector: 'Healthcare',
      performance: 1.12,
      relativeStrength: 68,
      trend: 'outperforming',
      momentum: 'moderate'
    }
  ];
}

export function calculateOverallScore(
  macro: MacroEconomicData,
  global: GlobalMarketData,
  sentiment: MarketSentimentData
): number {
  let score = 50; // Start at neutral
  
  // Macro factors (30% weight)
  if (macro.biRateTrend === 'down') score += 5;
  if (macro.biRateTrend === 'up') score -= 5;
  if (macro.inflationTrend === 'down') score += 5;
  if (macro.inflationTrend === 'up') score -= 5;
  if (macro.gdpGrowth > 5.0) score += 10;
  if (macro.usdIdrChange < 0) score += 5; // Rupiah strengthening
  if (macro.usdIdrChange > 0) score -= 5;
  
  // Global markets (30% weight)
  if (global.sp500.trend === 'bullish') score += 8;
  if (global.sp500.trend === 'bearish') score -= 8;
  if (global.nasdaq.trend === 'bullish') score += 7;
  if (global.nasdaq.trend === 'bearish') score -= 7;
  if (global.oilPrice.impact === 'positive') score += 5;
  if (global.oilPrice.impact === 'negative') score -= 5;
  
  // Market sentiment (40% weight)
  if (sentiment.sentiment === 'very-bullish') score += 15;
  if (sentiment.sentiment === 'bullish') score += 10;
  if (sentiment.sentiment === 'bearish') score -= 10;
  if (sentiment.sentiment === 'very-bearish') score -= 15;
  if (sentiment.foreignFlow.trend === 'buying') score += 8;
  if (sentiment.foreignFlow.trend === 'selling') score -= 8;
  if (sentiment.marketBreadth === 'strong') score += 7;
  if (sentiment.marketBreadth === 'weak') score -= 7;
  
  return Math.max(0, Math.min(100, score));
}

export function determineMarketRegime(
  sentiment: MarketSentimentData,
  global: GlobalMarketData
): 'bull' | 'bear' | 'sideways' | 'volatile' {
  if (sentiment.volatilityIndex > 40) return 'volatile';
  
  const bullishCount = [
    sentiment.sentiment === 'bullish' || sentiment.sentiment === 'very-bullish',
    global.sp500.trend === 'bullish',
    sentiment.foreignFlow.trend === 'buying',
    sentiment.ihsgChangePercent > 0
  ].filter(Boolean).length;
  
  if (bullishCount >= 3) return 'bull';
  if (bullishCount <= 1) return 'bear';
  return 'sideways';
}

export function calculateRiskLevel(
  sentiment: MarketSentimentData,
  global: GlobalMarketData
): 'low' | 'medium' | 'high' | 'extreme' {
  let riskScore = 0;
  
  if (sentiment.volatilityIndex > 50) riskScore += 3;
  else if (sentiment.volatilityIndex > 35) riskScore += 2;
  else if (sentiment.volatilityIndex > 25) riskScore += 1;
  
  if (sentiment.sentiment === 'very-bearish') riskScore += 3;
  if (global.sp500.trend === 'bearish') riskScore += 2;
  if (sentiment.foreignFlow.trend === 'selling') riskScore += 2;
  
  if (riskScore >= 7) return 'extreme';
  if (riskScore >= 5) return 'high';
  if (riskScore >= 3) return 'medium';
  return 'low';
}

export function generateRecommendation(
  overallScore: number,
  marketRegime: string,
  riskLevel: string
): string {
  if (overallScore >= 70 && riskLevel === 'low') {
    return 'Kondisi market sangat favorable. Pertimbangkan untuk menambah posisi dengan risk management yang baik.';
  } else if (overallScore >= 60) {
    return 'Kondisi market cukup positif. Selektif dalam memilih saham dengan fundamental kuat.';
  } else if (overallScore >= 50) {
    return 'Kondisi market neutral. Tunggu konfirmasi lebih lanjut sebelum masuk posisi baru.';
  } else if (overallScore >= 40) {
    return 'Kondisi market cenderung negatif. Pertimbangkan untuk mengurangi exposure dan fokus pada defensive stocks.';
  } else {
    return 'Kondisi market sangat bearish. Prioritaskan capital preservation dan hindari entry baru.';
  }
}

export function identifyKeyFactors(
  macro: MacroEconomicData,
  global: GlobalMarketData,
  sentiment: MarketSentimentData,
  sectors: SectorPerformance[]
): string[] {
  const factors: string[] = [];
  
  // Macro factors
  if (macro.biRateTrend === 'down') {
    factors.push('✅ BI Rate stabil/turun - supportive untuk ekuitas');
  } else if (macro.biRateTrend === 'up') {
    factors.push('⚠️ BI Rate naik - pressure pada valuasi saham');
  }
  
  if (macro.gdpGrowth > 5.0) {
    factors.push(`✅ GDP growth kuat (${macro.gdpGrowth}%) - ekonomi ekspansif`);
  }
  
  if (Math.abs(macro.usdIdrChange) > 0.5) {
    if (macro.usdIdrChange < 0) {
      factors.push('✅ Rupiah menguat - positif untuk market');
    } else {
      factors.push('⚠️ Rupiah melemah - risk-off sentiment');
    }
  }
  
  // Global markets
  if (global.sp500.trend === 'bullish') {
    factors.push('✅ S&P 500 bullish - positive global sentiment');
  } else if (global.sp500.trend === 'bearish') {
    factors.push('⚠️ S&P 500 bearish - risk-off global');
  }
  
  if (Math.abs(global.oilPrice.changePercent) > 2) {
    if (global.oilPrice.changePercent > 0) {
      factors.push('⚠️ Harga minyak naik - pressure pada consumer stocks');
    } else {
      factors.push('✅ Harga minyak turun - positif untuk consumer');
    }
  }
  
  // Market sentiment
  if (sentiment.foreignFlow.trend === 'buying') {
    factors.push(`✅ Foreign buying Rp ${sentiment.foreignFlow.net.toFixed(1)}T - strong inflow`);
  } else if (sentiment.foreignFlow.trend === 'selling') {
    factors.push(`⚠️ Foreign selling Rp ${Math.abs(sentiment.foreignFlow.net).toFixed(1)}T - weak sentiment`);
  }
  
  if (sentiment.marketBreadth === 'strong') {
    factors.push('✅ Market breadth kuat - rally broad-based');
  } else if (sentiment.marketBreadth === 'weak') {
    factors.push('⚠️ Market breadth lemah - rally terbatas');
  }
  
  // Sector rotation
  const outperformingSectors = sectors
    .filter(s => s.trend === 'outperforming')
    .sort((a, b) => b.performance - a.performance)
    .slice(0, 2);
  
  if (outperformingSectors.length > 0) {
    factors.push(`📈 Sector leaders: ${outperformingSectors.map(s => s.sector).join(', ')}`);
  }
  
  return factors;
}

export async function getExternalFactorsAnalysis(): Promise<ExternalFactorsAnalysis> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const macro = getMacroEconomicData();
  const global = getGlobalMarketData();
  const sentiment = getMarketSentimentData();
  const sectors = getSectorPerformance();
  
  const overallScore = calculateOverallScore(macro, global, sentiment);
  const marketRegime = determineMarketRegime(sentiment, global);
  const riskLevel = calculateRiskLevel(sentiment, global);
  const recommendation = generateRecommendation(overallScore, marketRegime, riskLevel);
  const keyFactors = identifyKeyFactors(macro, global, sentiment, sectors);
  
  return {
    macro,
    global,
    sentiment,
    sectors,
    overallScore,
    marketRegime,
    riskLevel,
    recommendation,
    keyFactors,
    lastUpdated: new Date().toISOString()
  };
}

// Helper function to get impact color
export function getImpactColor(impact: 'positive' | 'negative' | 'neutral'): string {
  if (impact === 'positive') return 'text-emerald-600 dark:text-emerald-400';
  if (impact === 'negative') return 'text-rose-600 dark:text-rose-400';
  return 'text-slate-600 dark:text-slate-400';
}

// Helper function to get trend color
export function getTrendColor(trend: 'up' | 'down' | 'stable'): string {
  if (trend === 'up') return 'text-emerald-600 dark:text-emerald-400';
  if (trend === 'down') return 'text-rose-600 dark:text-rose-400';
  return 'text-slate-600 dark:text-slate-400';
}

// Helper function to format large numbers
export function formatLargeNumber(num: number): string {
  if (num >= 1000000000) return (num / 1000000000).toFixed(2) + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(2) + 'K';
  return num.toFixed(2);
}
