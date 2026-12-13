// ============================================================================
// frontend/src/components/common/PwaInstallBanner.jsx
// Rôle : Bannière mobile d'installation PWA (Android/Chrome via
//        beforeinstallprompt + iOS/Safari via guide Partager -> Écran d'accueil).
//        - Visible uniquement sur mobile (< 768px) tant que l'app n'est pas installée
//        - Réapparaît à chaque rechargement de page tant que l'app n'est pas installée
//        - S'adapte automatiquement au-dessus de la bottom bar sur /app/*
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Share, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://')
  );
}

function checkIsIos() {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

const PwaInstallBanner = () => {
  const { lang } = useLanguage();
  const { pathname } = useLocation();
  const isEn = lang === 'en';

  const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());
  const [isIos] = useState(() => checkIsIos());
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isInstalled) return;

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isInstalled]);

  // Ne rien afficher si déjà installée, fermée pour cet affichage, ou navigateur non éligible
  const canShowAndroid = Boolean(deferredPrompt);
  const canShowIos = isIos && !canShowAndroid;

  if (isInstalled || dismissed || (!canShowAndroid && !canShowIos)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  // Sur /app/*, on place la bannière au-dessus de la bottom bar mobile (h-16 = 64px)
  const bottomClass = pathname.startsWith('/app') ? 'bottom-20' : 'bottom-4';

  return (
    <div
      className={`md:hidden fixed inset-x-3 ${bottomClass} z-50`}
      role="dialog"
      aria-label={isEn ? 'Install Nero Compta' : 'Installer Nero Compta'}
    >
      <div
        className="rounded-2xl border p-3.5 flex items-center gap-3"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div
          className="w-11 h-11 rounded-xl border p-1.5 flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'var(--surface-2)',
            borderColor: 'var(--border)',
          }}
        >
          <img
            src="/logo-nero.png"
            alt="Nero Compta"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight truncate" style={{ color: 'var(--text)' }}>
            {isEn ? 'Install Nero Compta' : 'Installer Nero Compta'}
          </p>
          {canShowAndroid ? (
            <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Quick access from your home screen, full-screen experience.'
                : 'Accès direct depuis votre écran d’accueil, en plein écran.'}
            </p>
          ) : (
            <p className="text-xs mt-0.5 leading-snug flex items-center gap-1 flex-wrap" style={{ color: 'var(--text-2)' }}>
              {isEn ? (
                <>
                  <span>Tap</span>
                  <Share className="w-3.5 h-3.5 inline shrink-0" style={{ color: 'var(--accent-text)' }} />
                  <span>then &ldquo;Add to Home Screen&rdquo;.</span>
                </>
              ) : (
                <>
                  <span>Appuyez sur</span>
                  <Share className="w-3.5 h-3.5 inline shrink-0" style={{ color: 'var(--accent-text)' }} />
                  <span>puis « Sur l’écran d’accueil ».</span>
                </>
              )}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canShowAndroid && (
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="nc-btn nc-btn-primary h-9 px-3 text-xs gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{installing ? '...' : isEn ? 'Install' : 'Installer'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={isEn ? 'Close' : 'Fermer'}
            className="p-1.5 rounded-lg transition hover:opacity-80"
            style={{ color: 'var(--text-3)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PwaInstallBanner;