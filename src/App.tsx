import React, { useMemo, useState } from 'react';
import { Smartphone, Store, CheckCircle2 } from 'lucide-react';
import { AppProvider, useAppStore } from './store/AppContext';
import { CustomerView } from './components/customer/CustomerView';
import { AdminView } from './components/admin/AdminView';

type AppMode = 'customer' | 'admin';

const PrototypeShell: React.FC = () => {
  const { orders, toast } = useAppStore();

  const [mode, setMode] = useState<AppMode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('modo') === 'admin' ? 'admin' : 'customer';
  });

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'novo').length,
    [orders]
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Prototype Mode Switcher Bar */}
      <div className="sticky top-0 z-40 bg-[#041A4D] text-white border-b border-white/10 px-3 py-2">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-block w-2 h-2 rounded-full bg-sky-400 shrink-0" />
            <span className="text-[11px] font-bold text-sky-200 truncate">
              Protótipo Interativo · Opção B
            </span>
          </div>

          <div className="flex items-center bg-white/10 p-0.5 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('customer')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'customer'
                  ? 'bg-white text-[#06266F] shadow-xs'
                  : 'text-sky-100 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>App Cliente</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('admin')}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'admin'
                  ? 'bg-white text-[#06266F] shadow-xs'
                  : 'text-sky-100 hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Painel Loja</span>
              {newOrdersCount > 0 && (
                <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C81E1E] text-white text-[10px] font-extrabold flex items-center justify-center animate-pulse">
                  {newOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {mode === 'customer' ? <CustomerView /> : <AdminView />}
      </main>

      {/* Global Toast */}
      {toast && (
        <div className="fixed top-14 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="bg-[#06266F] text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl border border-sky-400/30 flex items-center gap-2 animate-sheet">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <PrototypeShell />
    </AppProvider>
  );
}

export default App;
