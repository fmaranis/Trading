import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { SecureAppGate } from './auth/SecureAppGate';
import { PortfolioLab } from './components/PortfolioLab';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SecureAppGate>
      <div className="min-h-screen bg-[#0b0f19] text-slate-100">
        <div className="sticky top-0 z-50 border-b border-slate-800 bg-[#0b0f19]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <a href="/" className="inline-flex min-h-11 items-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-bold text-emerald-100 hover:bg-emerald-500/15" aria-label="Volver a la web principal">← Volver a la web principal</a>
            <span className="hidden text-xs font-semibold text-slate-500 sm:inline">Portfolio Lab · acceso privado</span>
          </div>
        </div>
        <div className="p-4 sm:p-6"><div className="mx-auto max-w-7xl"><aside className="mb-4 rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-300"><strong>Laboratorio de asignación experimental</strong><p className="mt-1">Utiliza métodos de asignación y backtest independientes de la decisión productiva. Sus resultados no representan una simulación del motor actual de Custodia ni autorizan operaciones. Para simular Custodia, vuelve a la web principal y abre Simulación.</p></aside><PortfolioLab /></div></div>
      </div>
    </SecureAppGate>
  </React.StrictMode>
);
