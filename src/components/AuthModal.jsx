import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import { HudCard } from './HudPrimitives.jsx';

export function AuthModal({ isOpen, onClose, onSignIn, onSignUp, onNotify }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setErrorMsg('Ingresa un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await onSignIn(trimmedEmail, password);
        onNotify('Sesión iniciada — sincronizando con la nube', 'cyan');
        onClose();
      } else {
        const res = await onSignUp(trimmedEmail, password);
        if (res?.session) {
          onNotify('Cuenta creada y sincronizada', 'cyan');
          onClose();
        } else {
          setSuccessMsg(
            'Cuenta creada. Revisa tu correo electrónico para confirmar la cuenta y luego inicia sesión.',
          );
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Error de autenticación. Verifica tus datos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04070C]/75 backdrop-blur-[8px] animate-hud-fade-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md">
        <HudCard
          variant="violet"
          label="AUTH_GATEWAY // SUPABASE"
          statusTag="TLS ENCRYPTED"
          innerClassName="p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="auth-modal-title" className="text-xl font-bold text-white">
                {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Sincroniza tu ruta, notas y sesiones entre computadora y celular.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-white/15 bg-white/[0.04] text-slate-300 transition hover:border-[#00F0FF]/50 hover:text-white"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs login / registro */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`hud-chamfer-xs flex min-h-[42px] items-center justify-center gap-1.5 border font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
                mode === 'login'
                  ? 'border-[#00F0FF]/65 bg-[#00F0FF]/15 text-[#9BF8FF]'
                  : 'border-white/10 bg-[#070B12]/60 text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Ingresar</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`hud-chamfer-xs flex min-h-[42px] items-center justify-center gap-1.5 border font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
                mode === 'signup'
                  ? 'border-[#A855F7]/75 bg-[#A855F7]/20 text-[#E2C6FF]'
                  : 'border-white/10 bg-[#070B12]/60 text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Registro</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="hud-auth-email"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00F0FF]/70" />
                <input
                  id="hud-auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="hud-chamfer-xs min-h-[46px] w-full border border-[#00F0FF]/25 bg-[#070B12]/90 pl-10 pr-3.5 text-base sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00F0FF]/70 focus:outline-none focus:ring-1 focus:ring-[#00F0FF]/40"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="hud-auth-password"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400"
              >
                Contraseña
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A855F7]/80" />
                <input
                  id="hud-auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="hud-chamfer-xs min-h-[46px] w-full border border-[#00F0FF]/25 bg-[#070B12]/90 pl-10 pr-3.5 text-base sm:text-sm text-white placeholder:text-slate-500 focus:border-[#A855F7]/70 focus:outline-none focus:ring-1 focus:ring-[#A855F7]/40"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="hud-chamfer-xs flex items-start gap-2 border border-[#FF6B6B]/50 bg-[#FF6B6B]/10 p-3 text-xs text-[#FFB6B6]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#FF6B6B]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="hud-chamfer-xs flex items-start gap-2 border border-[#00F0FF]/45 bg-[#00F0FF]/10 p-3 text-xs text-[#9BF8FF]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#00F0FF]" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="hud-chamfer-sm flex w-full min-h-[48px] items-center justify-center gap-2 bg-gradient-to-r from-[#A855F7] to-[#7C3AED] px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white shadow-glow-violet transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Conectar a la nube</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Crear cuenta</span>
                </>
              )}
            </button>
          </form>
        </HudCard>
      </div>
    </div>
  );
}
