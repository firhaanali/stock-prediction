import { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, CheckCircle2, Clock, AlertCircle, BellRing } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { 
  getAllAlerts, 
  addAlert, 
  deleteAlert, 
  getAlertStats,
  requestNotificationPermission,
  type PriceAlert 
} from '../utils/alertService';
import { INDONESIAN_STOCKS, formatIDR } from '../utils/stockService';
import { getStockQuote } from '../utils/backendService';
import { toast } from 'sonner@2.0.3';
import { StockSelector } from './StockSelector';

export function PriceAlertsPage({ onStockClick }: { onStockClick?: (stockCode: string) => void }) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'triggered'>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  
  // New alert form
  const [selectedStock, setSelectedStock] = useState('');
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [targetPrice, setTargetPrice] = useState('');
  const [note, setNote] = useState('');
  const [currentPrice, setCurrentPrice] = useState<number>(0);

  const stats = getAlertStats();

  useEffect(() => {
    loadAlerts();
    checkNotificationPermission();
  }, []);

  useEffect(() => {
    if (selectedStock) {
      fetchCurrentPrice();
    }
  }, [selectedStock]);

  const loadAlerts = () => {
    setAlerts(getAllAlerts());
  };

  const checkNotificationPermission = async () => {
    if ('Notification' in window) {
      setNotificationEnabled(Notification.permission === 'granted');
    }
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationEnabled(granted);
    if (granted) {
      toast.success('Notifikasi browser diaktifkan');
    } else {
      toast.error('Notifikasi browser ditolak');
    }
  };

  const fetchCurrentPrice = async () => {
    try {
      const quote = await getStockQuote(selectedStock + '.JK');
      setCurrentPrice(quote.price);
    } catch (error) {
      console.error('Failed to fetch current price:', error);
    }
  };

  const handleAddAlert = async () => {
    if (!selectedStock || !targetPrice) {
      toast.error('Lengkapi semua field');
      return;
    }

    const stock = INDONESIAN_STOCKS.find(s => s.symbol === selectedStock);
    if (!stock) {
      toast.error('Saham tidak ditemukan');
      return;
    }

    const newAlert = addAlert({
      stockCode: selectedStock,
      stockName: stock.name,
      condition,
      targetPrice: Number(targetPrice),
      currentPrice,
      note
    });

    setAlerts(getAllAlerts());
    setIsAddDialogOpen(false);
    resetForm();
    toast.success(`Alert untuk ${selectedStock} ditambahkan`);
  };

  const handleDeleteAlert = (alertId: string) => {
    deleteAlert(alertId);
    setAlerts(getAllAlerts());
    toast.success('Alert dihapus');
  };

  const resetForm = () => {
    setSelectedStock('');
    setCondition('above');
    setTargetPrice('');
    setNote('');
    setCurrentPrice(0);
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filterStatus === 'all') return true;
    return alert.status === filterStatus;
  });

  const getStatusIcon = (status: PriceAlert['status']) => {
    if (status === 'active') return <Clock className="w-4 h-4 text-blue-500" />;
    if (status === 'triggered') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    return <AlertCircle className="w-4 h-4 text-slate-400" />;
  };

  const getStatusBadge = (status: PriceAlert['status']) => {
    if (status === 'active') return <Badge variant="secondary">Aktif</Badge>;
    if (status === 'triggered') return <Badge className="bg-emerald-500">Triggered</Badge>;
    return <Badge variant="outline">Expired</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Header */}
        <Card className="glass-card p-6 mb-6 border-slate-200/40 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl blur-md opacity-60 animate-pulse-slow" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Bell className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-primary-heading text-2xl">Price Alerts</h1>
                <p className="text-secondary-body text-sm mt-1">
                  Kelola alert harga saham dan dapatkan notifikasi real-time
                </p>
              </div>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Alert
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Tambah Price Alert</DialogTitle>
                  <DialogDescription>
                    Buat notifikasi otomatis ketika harga saham mencapai target tertentu
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Saham</Label>
                    <StockSelector
                      selectedStock={selectedStock}
                      onStockChange={setSelectedStock}
                      placeholder="Pilih saham..."
                    />
                  </div>

                  {selectedStock && currentPrice > 0 && (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <p className="text-xs text-secondary-body mb-1">Harga Saat Ini</p>
                      <p className="text-lg text-primary-heading">{formatIDR(currentPrice)}</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Kondisi</Label>
                    <Select value={condition} onValueChange={(val: 'above' | 'below') => setCondition(val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="above">Naik di atas</SelectItem>
                        <SelectItem value="below">Turun di bawah</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Target Harga (Rp)</Label>
                    <Input
                      type="number"
                      placeholder="5000"
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(e.target.value)}
                      step="25"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Catatan (Opsional)</Label>
                    <Input
                      placeholder="Take profit / Stop loss..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>

                  <Button onClick={handleAddAlert} className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Alert
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="glass-card p-4 border-slate-200/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-secondary-body">Total Alert</p>
                <p className="text-2xl text-primary-heading mt-1">{stats.total}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Bell className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-secondary-body">Aktif</p>
                <p className="text-2xl text-primary-heading mt-1">{stats.active}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-secondary-body">Triggered</p>
                <p className="text-2xl text-primary-heading mt-1">{stats.triggered}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>

          <Card className="glass-card p-4 border-slate-200/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-secondary-body">Notifikasi</p>
                <Button
                  onClick={enableNotifications}
                  size="sm"
                  variant={notificationEnabled ? "default" : "outline"}
                  className="mt-2"
                >
                  <BellRing className="w-3 h-3 mr-1" />
                  {notificationEnabled ? 'Aktif' : 'Aktifkan'}
                </Button>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <BellRing className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>
        </div>

        {/* Alerts List */}
        <Card className="glass-card p-6 border-slate-200/40">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-primary-heading">Daftar Alert</h3>
            <Select value={filterStatus} onValueChange={(val: any) => setFilterStatus(val)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="triggered">Triggered</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            {filteredAlerts.length === 0 ? (
              <div className="text-center py-12">
                <Bell className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                <p className="text-secondary-body mb-2">Belum ada alert</p>
                <Button onClick={() => setIsAddDialogOpen(true)} variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Alert Pertama
                </Button>
              </div>
            ) : (
              filteredAlerts.map(alert => (
                <div
                  key={alert.id}
                  className="glass-card glass-card-hover p-4 border-slate-200/40 rounded-xl"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {getStatusIcon(alert.status)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <button
                            onClick={() => onStockClick?.(alert.stockCode)}
                            className="text-primary-heading hover:text-primary transition-colors"
                          >
                            {alert.stockCode}
                          </button>
                          {getStatusBadge(alert.status)}
                        </div>
                        <p className="text-sm text-secondary-body mb-2">{alert.stockName}</p>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-secondary-body">
                            {alert.condition === 'above' ? '📈 Naik di atas' : '📉 Turun di bawah'}
                          </span>
                          <span className="text-primary-heading">
                            {formatIDR(alert.targetPrice)}
                          </span>
                        </div>
                        {alert.note && (
                          <p className="text-xs text-muted-body mt-2 italic">💭 {alert.note}</p>
                        )}
                        <p className="text-xs text-muted-body mt-2">
                          Dibuat: {new Date(alert.createdAt).toLocaleDateString('id-ID')}
                          {alert.triggeredAt && ` • Triggered: ${new Date(alert.triggeredAt).toLocaleDateString('id-ID')}`}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleDeleteAlert(alert.id)}
                      size="sm"
                      variant="ghost"
                      className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
