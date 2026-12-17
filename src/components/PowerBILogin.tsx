'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { LogIn, CheckCircle, Shield, Loader2 } from 'lucide-react';

interface Props {
  onLoginStatusChange: (loggedIn: boolean) => void;
  firstSlideUrl?: string;
}

const PBI_URL = 'https://app.powerbi.com';
const SESSION_TIMEOUT_MS = 10 * 60 * 60 * 1000; // 10 horas
const SESSION_CHECK_MS = 60 * 1000; // verifica a cada 1 min

export default function PowerBILogin({ onLoginStatusChange, firstSlideUrl }: Props) {
  const [status, setStatus] = useState<'unknown' | 'checking' | 'logged_in' | 'logged_out'>('unknown');
  const [loginWindow, setLoginWindow] = useState<Window | null>(null);
  const onLoginStatusChangeRef = useRef(onLoginStatusChange);
  onLoginStatusChangeRef.current = onLoginStatusChange;

  useEffect(() => {
    if (!loginWindow) return;
    const timer = setInterval(() => {
      if (loginWindow.closed) {
        setLoginWindow(null);
        setStatus('logged_out');
      }
    }, 500);
    return () => clearInterval(timer);
  }, [loginWindow]);

  useEffect(() => {
    const lastLogin = localStorage.getItem('pbi-login-time');
    if (lastLogin) {
      const elapsed = Date.now() - parseInt(lastLogin);
      if (elapsed < SESSION_TIMEOUT_MS) {
        setStatus('logged_in');
        onLoginStatusChangeRef.current(true);
      }
    }

    // Verifica periodicamente se a sessão ainda é válida.
    const checker = setInterval(() => {
      const stored = localStorage.getItem('pbi-login-time');
      if (!stored) {
        setStatus((prev) => (prev === 'logged_in' ? 'logged_out' : prev));
        return;
      }
      const elapsed = Date.now() - parseInt(stored);
      if (elapsed >= SESSION_TIMEOUT_MS) {
        localStorage.removeItem('pbi-login-time');
        setStatus('logged_out');
        onLoginStatusChangeRef.current(false);
      }
    }, SESSION_CHECK_MS);

    return () => clearInterval(checker);
  }, []);

  const handleLogin = useCallback(() => {
    const width = 600;
    const height = 700;
    const left = window.screenX + (window.innerWidth - width) / 2;
    const top = window.screenY + (window.innerHeight - height) / 2;
    const win = window.open(firstSlideUrl || PBI_URL, 'pbi-login', `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes`);
    if (win) { setLoginWindow(win); setStatus('checking'); }
    else { alert('Popup bloqueado! Permita popups.'); }
  }, [firstSlideUrl]);

  const handleMarkLoggedIn = useCallback(() => {
    setStatus('logged_in');
    onLoginStatusChangeRef.current(true);
    localStorage.setItem('pbi-login-time', Date.now().toString());
  }, []);

  const handleLogout = useCallback(() => {
    setStatus('logged_out');
    onLoginStatusChangeRef.current(false);
    localStorage.removeItem('pbi-login-time');
  }, []);

  return (
    <div className={`rounded-[0.7rem] border p-[0.8rem] transition-colors ${
      status === 'logged_in' ? 'bg-green-900/10 border-green-700/30' : 'bg-orange-900/10 border-orange-700/30'
    }`}>
      <div className="flex items-center justify-between gap-[0.5rem]">
        <div className="flex items-center gap-[0.6rem]">
          <div className={`w-[2.2rem] h-[2.2rem] rounded-[0.5rem] flex items-center justify-center ${
            status === 'logged_in' ? 'bg-green-500/20' : status === 'checking' ? 'bg-yellow-500/20' : 'bg-orange-500/20'
          }`}>
            {status === 'logged_in' && <CheckCircle size={18} className="text-green-400" />}
            {status === 'checking' && <Loader2 size={18} className="text-yellow-400 animate-spin" />}
            {(status === 'unknown' || status === 'logged_out') && <Shield size={18} className="text-orange-400" />}
          </div>
          <div>
            <p className={`text-[0.8rem] font-medium ${
              status === 'logged_in' ? 'text-green-400' : status === 'checking' ? 'text-yellow-400' : 'text-orange-400'
            }`}>
              {status === 'logged_in' ? 'Logado no Power BI' : status === 'checking' ? 'Fazendo login...' : 'Não logado'}
            </p>
            <p className="text-[0.65rem] text-gray-500">
              {status === 'logged_in' ? 'Sessão ativa' : status === 'checking' ? 'Faça login na janela' : 'Login necessário'}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          {status === 'logged_in' ? (
            <button onClick={handleLogout} className="text-[0.7rem] text-gray-500 hover:text-red-400 px-[0.5rem] py-[0.3rem] rounded transition-colors">Resetar</button>
          ) : status === 'checking' ? (
            <button onClick={handleMarkLoggedIn} className="text-[0.8rem] text-yellow-400 hover:text-yellow-300 px-[0.8rem] py-[0.5rem] rounded-[0.5rem] border border-yellow-500/30 font-medium transition-colors">Já loguei ✓</button>
          ) : (
            <button onClick={handleLogin} className="flex items-center gap-[0.4rem] text-[0.8rem] text-orange-400 hover:text-orange-300 px-[0.8rem] py-[0.5rem] rounded-[0.5rem] border border-orange-500/30 hover:bg-orange-500/10 font-medium transition-colors">
              <LogIn size={16} /> Fazer Login
            </button>
          )}
        </div>
      </div>

      {(status === 'unknown' || status === 'logged_out') && (
        <div className="mt-[0.5rem] pt-[0.5rem] border-t border-orange-700/20">
          <p className="text-[0.65rem] text-gray-500 leading-relaxed">
            Clique <strong className="text-gray-400">&quot;Fazer Login&quot;</strong> → login na janela → feche → pronto
          </p>
        </div>
      )}

      {status === 'checking' && (
        <div className="mt-[0.5rem] pt-[0.5rem] border-t border-yellow-700/20">
          <p className="text-[0.65rem] text-gray-500">Faça login na janela e clique &quot;Já loguei ✓&quot;</p>
        </div>
      )}
    </div>
  );
}
