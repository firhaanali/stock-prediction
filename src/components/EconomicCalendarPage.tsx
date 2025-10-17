import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Filter, TrendingUp, DollarSign, Rocket, Building, Globe } from 'lucide-react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  generateCalendarEvents,
  filterEventsByType,
  filterEventsByStatus,
  filterEventsByStock,
  getUpcomingEvents,
  getTodayEvents,
  formatEventDate,
  getEventTypeIcon,
  getEventTypeLabel,
  type CalendarEvent
} from '../utils/calendarService';
import { formatIDR } from '../utils/stockService';

export function EconomicCalendarPage({ onStockClick }: { onStockClick?: (stockCode: string) => void }) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<CalendarEvent[]>([]);
  const [filterType, setFilterType] = useState<CalendarEvent['type'] | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<CalendarEvent['status'] | 'all'>('all');
  const [selectedStock, setSelectedStock] = useState<string>('all');

  useEffect(() => {
    const allEvents = generateCalendarEvents();
    setEvents(allEvents);
    setFilteredEvents(allEvents);
  }, []);

  useEffect(() => {
    let filtered = [...events];

    // Filter by type
    if (filterType !== 'all') {
      filtered = filterEventsByType(filtered, filterType);
    }

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filterEventsByStatus(filtered, filterStatus);
    }

    // Filter by stock
    if (selectedStock !== 'all') {
      filtered = filterEventsByStock(filtered, selectedStock);
    }

    setFilteredEvents(filtered);
  }, [events, filterType, filterStatus, selectedStock]);

  const todayEvents = getTodayEvents(events);
  const upcomingEvents = getUpcomingEvents(events, 7);

  const getEventIcon = (type: CalendarEvent['type']) => {
    const icons = {
      'earnings': <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
      'dividend': <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      'ipo': <Rocket className="w-5 h-5 text-purple-600 dark:text-purple-400" />,
      'corporate-action': <Building className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      'economic': <Globe className="w-5 h-5 text-amber-600 dark:text-amber-400" />
    };
    return icons[type];
  };

  const getEventColor = (type: CalendarEvent['type']) => {
    const colors = {
      'earnings': 'border-l-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20',
      'dividend': 'border-l-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20',
      'ipo': 'border-l-purple-500 bg-purple-50/50 dark:bg-purple-950/20',
      'corporate-action': 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20',
      'economic': 'border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20'
    };
    return colors[type];
  };

  const getImportanceBadge = (importance: CalendarEvent['importance']) => {
    if (importance === 'high') return <Badge className="bg-rose-500">High</Badge>;
    if (importance === 'medium') return <Badge variant="secondary">Medium</Badge>;
    return <Badge variant="outline">Low</Badge>;
  };

  const uniqueStocks = Array.from(new Set(events.map(e => e.stockCode))).sort();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Header */}
        <Card className="glass-card p-6 mb-6 border-slate-200/40 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl blur-md opacity-60" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <CalendarIcon className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-primary-heading text-2xl">Economic Calendar</h1>
                <p className="text-secondary-body text-sm mt-1">
                  Pantau jadwal earnings, dividen, IPO, dan corporate actions
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card className="glass-card p-4 border-slate-200/40 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setFilterType('all')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-slate-500 to-slate-600 flex items-center justify-center">
                <CalendarIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-body">Total</p>
                <p className="text-xl text-primary-heading">{events.length}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setFilterType('earnings')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-body">Earnings</p>
                <p className="text-xl text-primary-heading">{filterEventsByType(events, 'earnings').length}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setFilterType('dividend')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-body">Dividen</p>
                <p className="text-xl text-primary-heading">{filterEventsByType(events, 'dividend').length}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setFilterType('ipo')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-body">IPO</p>
                <p className="text-xl text-primary-heading">{filterEventsByType(events, 'ipo').length}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setFilterType('economic')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
                <Globe className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-body">Ekonomi</p>
                <p className="text-xl text-primary-heading">{filterEventsByType(events, 'economic').length}</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today & Upcoming Highlights */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="glass-card p-5 border-slate-200/40">
              <h3 className="text-primary-heading mb-4 flex items-center gap-2">
                <span className="text-2xl">📅</span>
                Hari Ini ({todayEvents.length})
              </h3>
              <div className="space-y-3">
                {todayEvents.length === 0 ? (
                  <p className="text-sm text-secondary-body text-center py-4">Tidak ada event hari ini</p>
                ) : (
                  todayEvents.map(event => (
                    <div
                      key={event.id}
                      className={`p-3 rounded-lg border-l-4 ${getEventColor(event.type)} cursor-pointer hover:shadow-md transition-shadow`}
                      onClick={() => event.stockCode !== 'MARKET' && onStockClick?.(event.stockCode)}
                    >
                      <div className="flex items-start gap-2">
                        {getEventIcon(event.type)}
                        <div className="flex-1">
                          <p className="text-sm text-primary-heading mb-1">{event.stockCode}</p>
                          <p className="text-xs text-secondary-body">{event.title}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="glass-card p-5 border-slate-200/40">
              <h3 className="text-primary-heading mb-4 flex items-center gap-2">
                <span className="text-2xl">⏰</span>
                7 Hari Ke Depan ({upcomingEvents.length})
              </h3>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {upcomingEvents.map(event => (
                  <div
                    key={event.id}
                    className={`p-3 rounded-lg border-l-4 ${getEventColor(event.type)} cursor-pointer hover:shadow-md transition-shadow`}
                    onClick={() => event.stockCode !== 'MARKET' && onStockClick?.(event.stockCode)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-start gap-2 flex-1">
                        {getEventIcon(event.type)}
                        <div>
                          <p className="text-sm text-primary-heading">{event.stockCode}</p>
                          <p className="text-xs text-secondary-body">{event.title}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">{formatEventDate(event.date)}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* All Events */}
          <div className="lg:col-span-2">
            <Card className="glass-card p-5 border-slate-200/40">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-primary-heading">Semua Event</h3>
                <div className="flex items-center gap-2">
                  <Select value={filterType} onValueChange={(val: any) => setFilterType(val)}>
                    <SelectTrigger className="w-[150px] h-9">
                      <SelectValue placeholder="Tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Tipe</SelectItem>
                      <SelectItem value="earnings">Earnings</SelectItem>
                      <SelectItem value="dividend">Dividen</SelectItem>
                      <SelectItem value="ipo">IPO</SelectItem>
                      <SelectItem value="corporate-action">Corporate Action</SelectItem>
                      <SelectItem value="economic">Ekonomi</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterStatus} onValueChange={(val: any) => setFilterStatus(val)}>
                    <SelectTrigger className="w-[130px] h-9">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua</SelectItem>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="today">Hari Ini</SelectItem>
                      <SelectItem value="past">Past</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3 max-h-[700px] overflow-y-auto">
                {filteredEvents.map(event => (
                  <div
                    key={event.id}
                    className={`p-4 rounded-lg border-l-4 ${getEventColor(event.type)} cursor-pointer hover:shadow-md transition-all`}
                    onClick={() => event.stockCode !== 'MARKET' && onStockClick?.(event.stockCode)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        {getEventIcon(event.type)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-primary-heading">{event.stockCode}</p>
                            <Badge variant="secondary" className="text-xs">{getEventTypeLabel(event.type)}</Badge>
                            {getImportanceBadge(event.importance)}
                          </div>
                          <p className="text-sm text-secondary-body mb-1">{event.stockName}</p>
                          <p className="text-primary-body mb-2">{event.title}</p>
                          <p className="text-sm text-secondary-body">{event.description}</p>
                          
                          {/* Event specific data */}
                          {event.data && (
                            <div className="mt-3 p-2 rounded bg-slate-50 dark:bg-slate-800/30 text-xs space-y-1">
                              {event.data.dividendAmount && (
                                <p className="text-emerald-600 dark:text-emerald-400">
                                  💰 Dividen: {formatIDR(event.data.dividendAmount)}/saham ({event.data.dividendYield}%)
                                </p>
                              )}
                              {event.data.earningsEstimate && (
                                <p className="text-indigo-600 dark:text-indigo-400">
                                  📊 Estimasi EPS: {formatIDR(event.data.earningsEstimate)}
                                </p>
                              )}
                              {event.data.ipoPrice && (
                                <p className="text-purple-600 dark:text-purple-400">
                                  🚀 IPO Price: {formatIDR(event.data.ipoPrice)} • Shares: {(event.data.ipoShares! / 1000000).toFixed(0)}M
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-primary-heading mb-1">{formatEventDate(event.date)}</p>
                        <p className="text-xs text-muted-body">
                          {new Date(event.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {filteredEvents.length === 0 && (
                  <div className="text-center py-12">
                    <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                    <p className="text-secondary-body">Tidak ada event yang memenuhi filter</p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
