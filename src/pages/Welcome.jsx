// ============================================================================
// frontend/src/pages/Welcome.jsx (V2.2)
// Rôle : Découverte guidée interactive (/welcome) après l'onboarding.
//        - 5 onglets cliquables (Tableau de bord, Ventes, Coffre-fort, Nira IA, Exports)
//        - Sur chaque onglet, le composant PhoneMockup affiche la vraie page
//          mobile correspondante de l'application (avec micro-interactions).
//        - Navigation clavier (Flèches gauche/droite, Entrée), auto-play doux
//          avec pause au survol, 100 % bilingue FR/EN et Clair/Sombre.
// ============================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet,
  CheckCircle2,
  MessageCircle,
  Pause,
  Play,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import PhoneMockup from '../components/common/PhoneMockup';

const AUTOPLAY_MS = 8500;

const Welcome = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLanguage } = useLanguage();

  const isEn = lang === 'en';
  const currency = user?.currency || 'FCFA';
  const firstName = user?.username || (isEn ? 'there' : 'à vous');

  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  const tabs = [
    {
      id: 'dashboard',
      screen: 'dashboard',
      icon: TrendingUp,
      tabLabel: isEn ? '1. Dashboard' : '1. Tableau de bord',
      tag: isEn ? 'EXACT ACCOUNTING' : 'COMPTABILITÉ EXACTE',
      title: isEn
        ? 'Your real net profit, down to the last franc.'
        : 'Votre vrai bénéfice net, au franc près.',
      subtitle: isEn
        ? 'Switch between current month, a specific month or global view. Every client payment, provider cost and expense is consolidated automatically.'
        : 'Basculez entre mois en cours, mois précis ou vue globale. Chaque encaissement, coût fournisseur et dépense est consolidé automatiquement.',
      bullets: isEn
        ? [
            'Live split by payment channel (MTN MoMo, Orange Money, Cash)',
            'Interactive charts synchronized with the selected period',
            'Direct WhatsApp follow-up right from the daily urgency block',
          ]
        : [
            'Ventilation automatique par canal (MTN MoMo, Orange Money, Espèces)',
            'Graphiques synchronisés avec le mois choisi ou la vue globale',
            'Relance WhatsApp directe depuis le bloc des urgences du jour',
          ],
      phoneCaption: isEn
        ? 'Mobile view — Financial Cockpit & Expirations'
        : 'Aperçu mobile — Cockpit financier & Urgences',
    },
    {
      id: 'sales',
      screen: 'sales',
      icon: MessageCircle,
      tabLabel: isEn ? '2. Sales' : '2. Ventes',
      tag: isEn ? 'SALES & WHATSAPP' : 'VENTES & WHATSAPP',
      title: isEn
        ? 'Clients organized by service & account, follow-ups in 1 tap.'
        : 'Clients classés par service & compte, relances en 1 clic.',
      subtitle: isEn
        ? 'No clutter: active clients are grouped cleanly under each account and sorted by urgency. Send credentials or reminders using your own templates.'
        : 'Zéro désordre : vos clients actifs sont classés sous chaque compte par ordre d’urgence. Envoyez les accès ou relancez avec vos modèles WhatsApp.',
      bullets: isEn
        ? [
            'Clear Service → Account → Clients view (with optional By Client mode)',
            '1-click WhatsApp delivery, expiration reminder & unpaid follow-up',
            'Instant client migration from one screen to another active account',
          ]
        : [
            'Vue hiérarchique Service → Compte → Clients (ou Par client au choix)',
            'Livraison d’accès, rappel d’expiration et relance impayé en 1 clic',
            'Migration instantanée d’un client vers un autre écran actif',
          ],
      phoneCaption: isEn
        ? 'Interactive preview — Tap "WA" inside the phone'
        : 'Aperçu interactif — Touchez « WA » dans le téléphone',
    },
    {
      id: 'vault',
      screen: 'vault',
      icon: ShieldCheck,
      tabLabel: isEn ? '3. Vault' : '3. Coffre-fort',
      tag: isEn ? 'AES-256 VAULT' : 'COFFRE-FORT AES-256',
      title: isEn
        ? 'Your provider accounts, encrypted and under control.'
        : 'Vos comptes fournisseurs, chiffrés et sous contrôle.',
      subtitle: isEn
        ? 'Passwords, Gmail logins and virtual cards are encrypted server-side with AES-256-GCM. Track screen capacity and real profitability per account.'
        : 'Mots de passe, accès Gmail et cartes virtuelles sont chiffrés côté serveur en AES-256-GCM. Suivez la charge par écran et la rentabilité réelle.',
      bullets: isEn
        ? [
            'Tap the eye icon on the phone to test on-demand decryption',
            '1-click renewal or batch renewal for all due provider accounts',
            'Universal Trash Bin to safely restore any deleted item',
          ]
        : [
            "Touchez l'icône œil sur le téléphone pour tester le déchiffrement",
            'Renouvellement 1-clic ou groupé pour vos comptes à échéance',
            'Corbeille universelle pour restaurer tout élément supprimé',
          ],
      phoneCaption: isEn
        ? 'Interactive preview — Tap the eye icon to reveal secrets'
        : "Aperçu interactif — Touchez l'œil pour déchiffrer",
    },
    {
      id: 'nira',
      screen: 'nira',
      icon: Sparkles,
      tabLabel: isEn ? '4. Nira AI' : '4. Nira IA',
      tag: isEn ? 'NIRA AI COPILOT' : 'ASSISTANTE IA NIRA',
      title: isEn
        ? 'Nira analyzes your live numbers, never your secrets.'
        : 'Nira analyse vos chiffres réels, jamais vos secrets.',
      subtitle: isEn
        ? 'Ask Nira who to follow up with today, which accounts lose money, or how your month is performing — in French or English.'
        : 'Demandez à Nira qui relancer aujourd’hui, quels comptes perdent de l’argent ou votre bilan du mois — en français comme en anglais.',
      bullets: isEn
        ? [
            '100% grounded on exact SQL metrics from your database',
            'Zero passwords or encrypted vault data ever leave your server',
            'Clickable navigation shortcuts directly inside every answer',
          ]
        : [
            '100 % basée sur vos chiffres exacts calculés en base de données',
            'Aucun mot de passe ni secret chiffré n’est transmis à l’IA',
            'Raccourcis cliquables vers les bons écrans dans chaque réponse',
          ],
      phoneCaption: isEn
        ? 'Mobile view — Nira Copilot live analysis'
        : 'Aperçu mobile — Analyse en direct par Nira IA',
    },
    {
      id: 'reports',
      screen: 'reports',
      icon: FileSpreadsheet,
      tabLabel: isEn ? '5. Exports' : '5. Exports',
      tag: isEn ? 'REPORTS & ALERTS' : 'EXPORTS & ALERTES',
      title: isEn
        ? 'Formatted Excel reports & daily Telegram alerts.'
        : 'Rapports Excel designés & alertes Telegram.',
      subtitle: isEn
        ? 'Export a formatted 5-sheet Excel workbook anytime, and receive your daily priority summary straight on Telegram every morning.'
        : 'Exportez un classeur Excel 5 onglets mis en page à tout moment, et recevez votre résumé d’urgences chaque matin sur Telegram.',
      bullets: isEn
        ? [
            '5 formatted Excel tabs: Summary, Sales, Accounts, Expenses, Clients',
            'Instant or scheduled daily Telegram briefings for expirations & unpaid dues',
            'Everything synced between your phone and computer',
          ]
        : [
            '5 onglets Excel formatés : Synthèse, Ventes, Comptes, Dépenses, Clients',
            'Bilan Telegram instantané ou automatique chaque matin à 8h',
            'Synchronisé en temps réel entre votre téléphone et votre ordinateur',
          ],
      phoneCaption: isEn
        ? 'Interactive preview — Tap "Download .xlsx" inside the phone'
        : 'Aperçu interactif — Touchez « Télécharger .xlsx »',
    },
  ];

  const total = tabs.length;
  const current = tabs[step];

  const goNext = useCallback(() => {
    if (step < total - 1) setStep((s) => s + 1);
    else navigate('/app');
  }, [step, total, navigate]);

  const goPrev = useCallback(() => {
    if (step > 0) setStep((s) => s - 1);
  }, [step]);

  // Auto-play doux (mis en pause au survol ou clic manuel)
  useEffect(() => {
    if (paused || step === total - 1) return undefined;
    const timer = setTimeout(() => setStep((s) => Math.min(total - 1, s + 1)), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [step, paused, total]);

  // Navigation clavier
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'Enter' && step === total - 1) navigate('/app');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, step, total, navigate]);

  const handleSelectTab = (idx) => {
    setStep(idx);
    setPaused(true);
  };

  return (
    <div className="min-h-screen relative flex flex-col overflow-x-hidden">
      <div className="nc-grid-backdrop" aria-hidden="true" />

      {/* ====================================================================
          BARRE SUPÉRIEURE
         ==================================================================== */}
      <header
        className="relative z-20 border-b backdrop-blur-md"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#090B0A] border border-[#232A25] p-1.5 flex items-center justify-center shrink-0">
              <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm sm:text-base truncate">
                {isEn ? `Welcome, ${firstName}` : `Bienvenue, ${firstName}`}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'Guided product tour — 5 key screens' : 'Découverte guidée — 5 écrans clés'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play tour' : 'Pause tour'}
              className="nc-btn nc-btn-ghost px-2.5 text-xs"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
              className="nc-btn nc-btn-ghost px-2.5 text-xs nc-mono font-bold"
            >
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="nc-btn nc-btn-ghost px-2.5"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/app')}
              className="nc-btn nc-btn-secondary text-xs h-9 px-3"
            >
              {isEn ? 'Skip' : 'Passer'}
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          CONTENU PRINCIPAL : ONGLETS + TEXTE À GAUCHE + TÉLÉPHONE À DROITE
         ==================================================================== */}
      <main
        className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-4 md:px-6 py-8 md:py-12 flex flex-col justify-center"
        onMouseEnter={() => setPaused(true)}
      >
        {/* Barre des 5 onglets cliquables */}
        <div className="mb-8 md:mb-10 overflow-x-auto pb-1">
          <div className="inline-flex sm:grid sm:grid-cols-5 gap-2 min-w-full">
            {tabs.map((tab, idx) => {
              const Icon = tab.icon;
              const isActive = idx === step;
              const isDone = idx < step;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(idx)}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition whitespace-nowrap"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                          borderColor: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'var(--surface)',
                          color: isDone ? 'var(--text)' : 'var(--text-3)',
                          borderColor: 'var(--border)',
                        }
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.tabLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scène principale : Explication détaillée + Téléphone synchronisé */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Colonne gauche : Détails de l'onglet actif */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2.5">
              <span
                className="text-[11px] font-bold nc-mono px-2.5 py-1 rounded-full border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--border)',
                }}
              >
                {current.tag}
              </span>
              <span className="text-xs nc-mono" style={{ color: 'var(--text-3)' }}>
                {step + 1} / {total}
              </span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-[1.12] tracking-tight">
              {current.title}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed max-w-xl" style={{ color: 'var(--text-2)' }}>
              {current.subtitle}
            </p>

            <ul className="space-y-3 pt-1">
              {current.bullets.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-3 p-3 rounded-xl border text-sm"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--accent-text)' }}
                  />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {/* Barre de navigation Précédent / Suivant / Ouvrir mon espace */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={goPrev}
                disabled={step === 0}
                className="nc-btn nc-btn-secondary h-11 px-4 text-sm disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                {isEn ? 'Previous' : 'Précédent'}
              </button>

              <div className="flex items-center gap-1.5">
                {tabs.map((tab, idx) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-label={tab.tabLabel}
                    onClick={() => handleSelectTab(idx)}
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: idx === step ? '24px' : '8px',
                      backgroundColor: idx === step ? 'var(--accent)' : 'var(--border)',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                className="nc-btn nc-btn-primary h-11 px-5 text-sm"
              >
                {step === total - 1
                  ? isEn
                    ? 'Open my workspace'
                    : 'Ouvrir mon espace'
                  : isEn
                    ? 'Next'
                    : 'Suivant'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Colonne droite : Téléphone synchronisé avec l'onglet actif */}
          <div className="lg:col-span-5 flex flex-col items-center space-y-3">
            <PhoneMockup
              key={current.screen}
              screen={current.screen}
              lang={lang}
              currency={currency}
              interactive
            />
            <p className="text-xs text-center font-medium" style={{ color: 'var(--text-3)' }}>
              {current.phoneCaption}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Welcome;