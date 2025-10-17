export interface CalendarEvent {
  id: string;
  stockCode: string;
  stockName: string;
  type: 'earnings' | 'dividend' | 'ipo' | 'corporate-action' | 'economic';
  title: string;
  description: string;
  date: string;
  status: 'upcoming' | 'today' | 'past';
  importance: 'high' | 'medium' | 'low';
  data?: {
    dividendAmount?: number;
    dividendYield?: number;
    earningsEstimate?: number;
    ipoPrice?: number;
    ipoShares?: number;
  };
}

// Generate mock calendar events (in production, this would come from API)
export function generateCalendarEvents(): CalendarEvent[] {
  const today = new Date();
  const events: CalendarEvent[] = [];
  
  // Earnings Reports
  const earningsStocks = [
    { code: 'BBCA', name: 'Bank Central Asia', date: 7, estimate: 1250 },
    { code: 'BBRI', name: 'Bank Rakyat Indonesia', date: 14, estimate: 850 },
    { code: 'TLKM', name: 'Telkom Indonesia', date: 21, estimate: 420 },
    { code: 'ASII', name: 'Astra International', date: 28, estimate: 680 },
    { code: 'UNVR', name: 'Unilever Indonesia', date: -3, estimate: 520 },
    { code: 'BMRI', name: 'Bank Mandiri', date: -7, estimate: 750 }
  ];
  
  earningsStocks.forEach((stock, idx) => {
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + stock.date);
    
    events.push({
      id: `earnings_${idx}`,
      stockCode: stock.code,
      stockName: stock.name,
      type: 'earnings',
      title: `Earnings Report Q4 2024`,
      description: `${stock.name} akan mengumumkan hasil keuangan Q4 2024. Estimasi EPS: Rp ${stock.estimate}`,
      date: eventDate.toISOString(),
      status: stock.date < 0 ? 'past' : stock.date === 0 ? 'today' : 'upcoming',
      importance: 'high',
      data: { earningsEstimate: stock.estimate }
    });
  });
  
  // Dividend Announcements
  const dividendStocks = [
    { code: 'BBCA', name: 'Bank Central Asia', date: 10, amount: 285, yield: 2.89 },
    { code: 'UNVR', name: 'Unilever Indonesia', date: 15, amount: 180, yield: 3.42 },
    { code: 'HMSP', name: 'HM Sampoerna', date: 20, amount: 125, yield: 12.5 },
    { code: 'ICBP', name: 'Indofood CBP', date: 25, amount: 95, yield: 1.85 },
    { code: 'KLBF', name: 'Kalbe Farma', date: -5, amount: 35, yield: 2.33 }
  ];
  
  dividendStocks.forEach((stock, idx) => {
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + stock.date);
    
    events.push({
      id: `dividend_${idx}`,
      stockCode: stock.code,
      stockName: stock.name,
      type: 'dividend',
      title: `Pembagian Dividen`,
      description: `Dividen tunai ${stock.name}: Rp ${stock.amount}/saham (Yield ${stock.yield}%)`,
      date: eventDate.toISOString(),
      status: stock.date < 0 ? 'past' : stock.date === 0 ? 'today' : 'upcoming',
      importance: 'high',
      data: { 
        dividendAmount: stock.amount,
        dividendYield: stock.yield
      }
    });
  });
  
  // IPO Events
  const ipoEvents = [
    { code: 'MTPS', name: 'Meta Epsi Tbk', date: 5, price: 250, shares: 500000000 },
    { code: 'SMKM', name: 'SMK Indonesia', date: 12, price: 180, shares: 300000000 },
    { code: 'KICI', name: 'Kioson Komersial', date: 18, price: 320, shares: 450000000 },
    { code: 'NETV', name: 'Net Visi Media', date: -2, price: 150, shares: 250000000 }
  ];
  
  ipoEvents.forEach((stock, idx) => {
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + stock.date);
    
    events.push({
      id: `ipo_${idx}`,
      stockCode: stock.code,
      stockName: stock.name,
      type: 'ipo',
      title: `IPO - Initial Public Offering`,
      description: `${stock.name} melakukan IPO dengan harga Rp ${stock.price}/saham`,
      date: eventDate.toISOString(),
      status: stock.date < 0 ? 'past' : stock.date === 0 ? 'today' : 'upcoming',
      importance: 'high',
      data: {
        ipoPrice: stock.price,
        ipoShares: stock.shares
      }
    });
  });
  
  // Corporate Actions
  const corporateActions = [
    { code: 'BBRI', name: 'Bank Rakyat Indonesia', date: 8, action: 'Stock Split 1:5' },
    { code: 'GOTO', name: 'GoTo Gojek Tokopedia', date: 16, action: 'Rights Issue' },
    { code: 'BUKA', name: 'Bukalapak.com', date: 22, action: 'Buyback Program' },
    { code: 'ASII', name: 'Astra International', date: -4, action: 'Merger Anak Usaha' }
  ];
  
  corporateActions.forEach((stock, idx) => {
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + stock.date);
    
    events.push({
      id: `corporate_${idx}`,
      stockCode: stock.code,
      stockName: stock.name,
      type: 'corporate-action',
      title: stock.action,
      description: `${stock.name}: ${stock.action}`,
      date: eventDate.toISOString(),
      status: stock.date < 0 ? 'past' : stock.date === 0 ? 'today' : 'upcoming',
      importance: 'medium'
    });
  });
  
  // Economic Indicators
  const economicEvents = [
    { date: 3, title: 'Bank Indonesia Interest Rate Decision', desc: 'Pengumuman suku bunga acuan BI' },
    { date: 11, title: 'Indonesia Inflation Rate', desc: 'Data inflasi bulanan Indonesia' },
    { date: 17, title: 'Indonesia GDP Growth', desc: 'Pertumbuhan ekonomi Q4 2024' },
    { date: 24, title: 'Indonesia Trade Balance', desc: 'Neraca perdagangan Indonesia' },
    { date: -1, title: 'US Federal Reserve Decision', desc: 'Keputusan suku bunga The Fed' }
  ];
  
  economicEvents.forEach((event, idx) => {
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + event.date);
    
    events.push({
      id: `economic_${idx}`,
      stockCode: 'MARKET',
      stockName: 'Market-Wide',
      type: 'economic',
      title: event.title,
      description: event.desc,
      date: eventDate.toISOString(),
      status: event.date < 0 ? 'past' : event.date === 0 ? 'today' : 'upcoming',
      importance: 'high'
    });
  });
  
  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function filterEventsByType(events: CalendarEvent[], type?: CalendarEvent['type']): CalendarEvent[] {
  if (!type) return events;
  return events.filter(e => e.type === type);
}

export function filterEventsByStatus(events: CalendarEvent[], status?: CalendarEvent['status']): CalendarEvent[] {
  if (!status) return events;
  return events.filter(e => e.status === status);
}

export function filterEventsByStock(events: CalendarEvent[], stockCode?: string): CalendarEvent[] {
  if (!stockCode || stockCode === 'all') return events;
  return events.filter(e => e.stockCode === stockCode);
}

export function getUpcomingEvents(events: CalendarEvent[], days: number = 7): CalendarEvent[] {
  const today = new Date();
  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + days);
  
  return events.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= today && eventDate <= futureDate && e.status === 'upcoming';
  });
}

export function getTodayEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(e => e.status === 'today');
}

export function formatEventDate(dateString: string): string {
  const date = new Date(dateString);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  // Check if today
  if (date.toDateString() === today.toDateString()) {
    return 'Hari Ini';
  }
  
  // Check if tomorrow
  if (date.toDateString() === tomorrow.toDateString()) {
    return 'Besok';
  }
  
  // Check if within this week
  const diffTime = date.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays >= 0 && diffDays <= 7) {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return days[date.getDay()];
  }
  
  // Format as date
  const options: Intl.DateTimeFormatOptions = { 
    day: 'numeric', 
    month: 'short', 
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined 
  };
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

export function getEventTypeIcon(type: CalendarEvent['type']): string {
  const icons = {
    'earnings': '📊',
    'dividend': '💰',
    'ipo': '🚀',
    'corporate-action': '🏢',
    'economic': '🌍'
  };
  return icons[type];
}

export function getEventTypeLabel(type: CalendarEvent['type']): string {
  const labels = {
    'earnings': 'Laporan Keuangan',
    'dividend': 'Dividen',
    'ipo': 'IPO',
    'corporate-action': 'Corporate Action',
    'economic': 'Ekonomi'
  };
  return labels[type];
}
