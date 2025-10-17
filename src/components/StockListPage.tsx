import { StockListCard } from './StockListCard';

interface StockListPageProps {
  onStockClick?: (stockCode: string) => void;
}

export function StockListPage({ onStockClick }: StockListPageProps) {
  return (
    <div className="max-w-[1400px] mx-auto px-6 py-8">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl blur-md opacity-60 pointer-events-none" />
            <div className="relative w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
          <div>
            <h1 className="text-primary-heading">Daftar Saham Indonesia</h1>
            <p className="text-sm text-secondary-body mt-1">
              300+ saham terpopuler di Bursa Efek Indonesia (BEI) dengan data real-time
            </p>
          </div>
        </div>
      </div>
      
      <StockListCard onStockClick={onStockClick} />
    </div>
  );
}
