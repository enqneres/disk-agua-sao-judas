import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, X, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const InstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone || dismissed) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setDismissed(true);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <div className="bg-gradient-to-r from-[#06266F] via-[#0B3B91] to-[#0086C9] text-white rounded-2xl p-3.5 shadow-md shadow-sky-900/15 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5 text-sky-200" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold leading-tight">
            Instale o App Água São Judas
          </p>
          <p className="text-[11px] text-sky-100/90 leading-snug mt-0.5">
            Peça seu galão em 2 toques direto da tela inicial do celular.
          </p>
        </div>
        <button
          onClick={handleInstallClick}
          className="shrink-0 bg-white text-[#06266F] hover:bg-sky-50 active:scale-95 transition text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Instalar
        </button>
        <button
          onClick={() => setDismissed(true)}
          aria-label="Fechar aviso de instalação"
          className="text-white/70 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> PWA Instalável
                </span>
                <h3 className="font-display text-lg font-bold text-[#06266F] mt-2">
                  Como instalar na tela inicial
                </h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-2 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-3.5">
                <p className="font-bold text-[#06266F] text-xs uppercase tracking-wide mb-1.5">
                  No iPhone (Safari)
                </p>
                <ol className="space-y-1.5 text-xs leading-relaxed">
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#06266F] text-white font-bold flex items-center justify-center text-[10px] shrink-0">
                      1
                    </span>
                    <span>
                      Toque no botão <Share className="w-3.5 h-3.5 inline mx-0.5 text-sky-600" />{' '}
                      <strong>Compartilhar</strong> na barra inferior.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#06266F] text-white font-bold flex items-center justify-center text-[10px] shrink-0">
                      2
                    </span>
                    <span>
                      Escolha <PlusSquare className="w-3.5 h-3.5 inline mx-0.5 text-sky-600" />{' '}
                      <strong>Adicionar à Tela de Início</strong> e confirme.
                    </span>
                  </li>
                </ol>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5">
                <p className="font-bold text-[#06266F] text-xs uppercase tracking-wide mb-1.5">
                  No Android (Chrome)
                </p>
                <p className="text-xs leading-relaxed">
                  Toque no menu <strong>⋮</strong> no canto superior direito e selecione{' '}
                  <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full bg-[#06266F] hover:bg-[#08308A] text-white font-bold py-3 rounded-xl text-sm transition cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};
