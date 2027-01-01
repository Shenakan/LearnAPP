import React from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { STORAGE_KEY } from '../lib/storage.js';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado en la interfaz.',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleEmergencyExport = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) || '{}';
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'neural-os-emergency-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Sin acceso a localStorage
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] bg-[#070B12] text-slate-100 flex items-center justify-center p-4 hud-bg-grid">
        <div className="hud-chamfer w-full max-w-md border border-[#FF6B6B]/55 bg-[#0F1726]/95 p-6 shadow-glow-coral space-y-5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF8787]">
            <AlertTriangle className="h-4 w-4 text-[#FF6B6B]" />
            <span>SYSTEM_FAULT // RECUPERACIÓN HUD</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">Algo salió mal en la vista</h1>
            <p className="text-xs leading-relaxed text-slate-300">
              Tus datos guardados en <code className="font-mono text-[#9BF8FF]">localStorage</code>{' '}
              no se perdieron. Puedes recargar la aplicación o descargar un respaldo de emergencia.
            </p>
            <div className="hud-chamfer-xs border border-white/10 bg-[#070B12] px-3 py-2 font-mono text-[11px] text-[#FFB6B6] break-words">
              {this.state.errorMessage}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="hud-chamfer-sm flex min-h-[46px] items-center justify-center gap-2 bg-gradient-to-r from-[#A855F7] to-[#7C3AED] px-4 py-2.5 font-mono text-xs font-bold uppercase text-white shadow-glow-violet transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Recargar</span>
            </button>
            <button
              type="button"
              onClick={this.handleEmergencyExport}
              className="hud-chamfer-sm flex min-h-[46px] items-center justify-center gap-2 border border-[#00F0FF]/45 bg-[#00F0FF]/10 px-4 py-2.5 font-mono text-xs font-semibold text-[#9BF8FF] transition hover:bg-[#00F0FF]/20"
            >
              <Download className="h-4 w-4" />
              <span>Respaldo JSON</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
