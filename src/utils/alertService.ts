export interface PriceAlert {
  id: string;
  stockCode: string;
  stockName: string;
  condition: 'above' | 'below';
  targetPrice: number;
  currentPrice: number;
  createdAt: string;
  status: 'active' | 'triggered' | 'expired';
  triggeredAt?: string;
  note?: string;
}

const ALERTS_STORAGE_KEY = 'stockvision_price_alerts';

export function getAllAlerts(): PriceAlert[] {
  try {
    const stored = localStorage.getItem(ALERTS_STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch (error) {
    console.error('Failed to load alerts:', error);
    return [];
  }
}

export function addAlert(alert: Omit<PriceAlert, 'id' | 'createdAt' | 'status'>): PriceAlert {
  const newAlert: PriceAlert = {
    ...alert,
    id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    createdAt: new Date().toISOString(),
    status: 'active'
  };
  
  const alerts = getAllAlerts();
  alerts.push(newAlert);
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  
  return newAlert;
}

export function deleteAlert(alertId: string): void {
  const alerts = getAllAlerts();
  const filtered = alerts.filter(a => a.id !== alertId);
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(filtered));
}

export function updateAlertStatus(alertId: string, status: 'triggered' | 'expired', triggeredAt?: string): void {
  const alerts = getAllAlerts();
  const updated = alerts.map(alert => {
    if (alert.id === alertId) {
      return { ...alert, status, triggeredAt: triggeredAt || new Date().toISOString() };
    }
    return alert;
  });
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(updated));
}

export function checkAlerts(stockCode: string, currentPrice: number): PriceAlert[] {
  const alerts = getAllAlerts();
  const triggered: PriceAlert[] = [];
  
  const updated = alerts.map(alert => {
    if (alert.stockCode === stockCode && alert.status === 'active') {
      const shouldTrigger = 
        (alert.condition === 'above' && currentPrice >= alert.targetPrice) ||
        (alert.condition === 'below' && currentPrice <= alert.targetPrice);
      
      if (shouldTrigger) {
        const triggeredAlert = { 
          ...alert, 
          status: 'triggered' as const, 
          currentPrice,
          triggeredAt: new Date().toISOString() 
        };
        triggered.push(triggeredAlert);
        return triggeredAlert;
      }
    }
    return alert;
  });
  
  if (triggered.length > 0) {
    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(updated));
  }
  
  return triggered;
}

export function getActiveAlertsForStock(stockCode: string): PriceAlert[] {
  return getAllAlerts().filter(a => a.stockCode === stockCode && a.status === 'active');
}

export function getAlertStats() {
  const alerts = getAllAlerts();
  return {
    total: alerts.length,
    active: alerts.filter(a => a.status === 'active').length,
    triggered: alerts.filter(a => a.status === 'triggered').length,
    expired: alerts.filter(a => a.status === 'expired').length
  };
}

// Request browser notification permission
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.log('Browser does not support notifications');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
}

// Send browser notification
export function sendNotification(alert: PriceAlert): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }
  
  const title = `🔔 Alert: ${alert.stockCode}`;
  const body = `Price ${alert.condition === 'above' ? 'reached' : 'dropped to'} ${formatIDR(alert.targetPrice)}! Current: ${formatIDR(alert.currentPrice)}`;
  
  const notification = new Notification(title, {
    body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: alert.id,
    requireInteraction: true
  });
  
  notification.onclick = () => {
    window.focus();
    notification.close();
  };
}

function formatIDR(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
