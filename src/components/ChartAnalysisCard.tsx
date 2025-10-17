import { useState, useRef } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Upload, Eye, Sparkles, X, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import { analyzeChart } from '../utils/backendService';
import { toast } from 'sonner@2.0.3';

export function ChartAnalysisCard() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Ukuran file terlalu besar. Maksimal 10MB');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      toast.error('Silakan upload gambar terlebih dahulu');
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    try {
      const analysis = await analyzeChart(selectedImage);
      setResult(analysis);
      toast.success('Analisis selesai!');
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Gagal menganalisis gambar. Pastikan backend sudah berjalan.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="glass-card p-6 shadow-xl border-slate-200/40 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative">
        <div className="flex items-center gap-3 mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-emerald-600 rounded-xl blur-md opacity-60 pointer-events-none" />
            <div className="relative w-10 h-10 bg-gradient-to-br from-cyan-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
              <Eye className="w-5 h-5 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-primary-heading">Analisis Chart dari Gambar</h2>
            <p className="text-sm text-secondary-body">CNN Vision Model - Pattern Recognition</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {!selectedImage ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center cursor-pointer hover:border-cyan-400 hover:bg-gradient-to-br hover:from-cyan-50 hover:to-emerald-50 dark:hover:from-cyan-900/30 dark:hover:to-emerald-900/30 transition-all group"
          >
            <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-secondary-body mb-1">Upload gambar chart saham</p>
            <p className="text-xs text-muted-body">PNG, JPG, atau screenshot hingga 10MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
        ) : (
          <div className="relative">
            <img
              src={selectedImage}
              alt="Chart"
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
            />
            <button
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {selectedImage && !result && (
          <Button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                Menganalisis dengan AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Analisis dengan CNN
              </>
            )}
          </Button>
        )}

        {result && (
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/30 dark:to-blue-900/30 rounded-lg border border-cyan-200 dark:border-cyan-800">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary-body">Rekomendasi</span>
                  <Badge variant="outline" className="text-xs">
                    AI Confidence: {Math.round(result.confidence * 100)}%
                  </Badge>
                </div>
                <Badge
                  variant={result.recommendation === 'BUY' ? 'default' : result.recommendation === 'SELL' ? 'destructive' : 'secondary'}
                  className={`${
                    result.recommendation === 'BUY' ? 'bg-green-600' :
                    result.recommendation === 'SELL' ? 'bg-red-600' :
                    'bg-gray-600'
                  }`}
                >
                  {result.recommendation === 'BUY' && <TrendingUp className="w-3 h-3 mr-1" />}
                  {result.recommendation === 'SELL' && <TrendingDown className="w-3 h-3 mr-1" />}
                  {result.recommendation === 'HOLD' && <AlertCircle className="w-3 h-3 mr-1" />}
                  {result.recommendation}
                </Badge>
              </div>

              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-3">
                <div 
                  className="bg-cyan-600 dark:bg-cyan-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${result.confidence * 100}%` }}
                />
              </div>
              
              {result.analysis && (
                <div className="space-y-2 pt-2 border-t border-cyan-200 dark:border-cyan-800">
                  <div className="flex justify-between">
                    <span className="text-sm text-secondary-body">Trend</span>
                    <span className="text-sm text-primary-heading">{result.analysis.trend}</span>
                  </div>
                  {result.analysis.trend_confidence && (
                    <div className="flex justify-between">
                      <span className="text-sm text-secondary-body">Trend Confidence</span>
                      <span className="text-sm text-primary-heading">{Math.round(result.analysis.trend_confidence * 100)}%</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm text-secondary-body">Support Level</span>
                    <span className="text-sm text-green-600 dark:text-green-400">Rp {result.analysis.support_level?.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-secondary-body">Resistance Level</span>
                    <span className="text-sm text-red-600 dark:text-red-400">Rp {result.analysis.resistance_level?.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              )}
            </div>

            {result.patterns && result.patterns.length > 0 && (
              <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-gray-700">
                <p className="text-sm text-secondary-body mb-3">Pola Terdeteksi:</p>
                <div className="space-y-2">
                  {result.patterns.map((pattern: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          pattern.type === 'bullish' ? 'bg-green-500 dark:bg-green-400' :
                          pattern.type === 'bearish' ? 'bg-red-500 dark:bg-red-400' :
                          'bg-gray-500 dark:bg-gray-400'
                        }`} />
                        <span className="text-sm text-primary-heading">{pattern.name}</span>
                      </div>
                      <span className="text-xs text-secondary-body">
                        {Math.round(pattern.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.analysis?.cv_features && (
              <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                <p className="text-xs text-secondary-body mb-2">Computer Vision Analysis:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-secondary-body">Bullish Candles</span>
                    <span className="text-green-600 dark:text-green-400">{Math.round(result.analysis.cv_features.green_ratio * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-body">Bearish Candles</span>
                    <span className="text-red-600 dark:text-red-400">{Math.round(result.analysis.cv_features.red_ratio * 100)}%</span>
                  </div>
                  {result.analysis.cv_features.upward_lines > 0 && (
                    <div className="flex justify-between">
                      <span className="text-secondary-body">Upward Lines</span>
                      <span className="text-primary-heading">{result.analysis.cv_features.upward_lines}</span>
                    </div>
                  )}
                  {result.analysis.cv_features.downward_lines > 0 && (
                    <div className="flex justify-between">
                      <span className="text-secondary-body">Downward Lines</span>
                      <span className="text-primary-heading">{result.analysis.cv_features.downward_lines}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
