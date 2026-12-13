// ============================================================================
// frontend/src/pages/Landing.jsx (V2.2)
// Rôle : Page d'accueil éditoriale publique de Nero Compta (vitrine SaaS).
//        - Hero éditorial avec présentation smartphone (PhoneMockup) + badges
//        - Sections structurées : Le constat, Comment ça marche (4 étapes),
//          Fonctionnalités illustrées sur téléphone, FAQ accordéon, CTA final
//        - 100 % bilingue FR/EN et compatible mode Clair / Sombre
// ============================================================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Play,
  ShieldCheck,
  Wallet,
  Sun,
  Moon,
  CheckCircle2,
  ChevronDown,
  AlertTriangle,
  Clock,
  KeyRound,
  MessageCircle,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import PhoneMockup from '../components/common/PhoneMockup';

const Landing = () => {
  const { user, loginDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const isEn = lang === 'en';
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const heroBadges = isEn
    ? ['Exact net margin', '1-click WhatsApp', 'AES-256 Vault', 'Mobile-ready PWA']
    : ['Marge nette exacte', 'Relance WhatsApp 1-clic', 'Coffre-fort AES-256', 'Mobile & PWA'];

  const painPoints = [
    {
      icon: AlertTriangle,
      title: isEn ? 'Spreadsheets break as you grow' : 'Les tableurs cassent vite',
      desc: isEn
        ? 'Mixing renewals, partial payments and provider costs in Excel hides your real net profit and creates silent calculation mistakes.'
        : 'Mélanger renouvellements, avances partielles et coûts fournisseurs dans Excel masque votre vraie marge nette et multiplie les erreurs.',
    },
    {
      icon: Clock,
      title: isEn ? 'Forgotten renewals cost cash' : 'Les oublis de relance coûtent cher',
      desc: isEn
        ? 'Without clear expiration tracking and an unpaid ledger, expired clients keep using screens while balances remain uncollected.'
        : "Sans suivi clair des expirations ni onglet d'impayés, des clients expirés restent sur vos écrans et des soldes ne sont jamais recouvrés.",
    },
    {
      icon: KeyRound,
      title: isEn ? 'Credentials scattered in plain text' : 'Des mots de passe en clair partout',
      desc: isEn
        ? 'Keeping Netflix, Gmail and virtual card details inside phone notes or WhatsApp drafts exposes your entire inventory.'
        : 'Stocker vos accès fournisseurs, mots de passe Gmail et cartes virtuelles dans des notes téléphone expose tout votre inventaire.',
    },
  ];

  const steps = [
    {
      num: '1',
      title: isEn ? 'Add your services & accounts' : 'Configurez vos services & comptes',
      desc: isEn
        ? 'Create shared services (Netflix, Prime, Crunchyroll…) with screens and PINs, or direct accountless services (data bundles).'
        : 'Créez vos services partagés (Netflix, Prime, Crunchyroll…) avec écrans et PIN, ou vos services directs sans compte (forfaits data).',
    },
    {
      num: '2',
      title: isEn ? 'Record each sale in 10 seconds' : 'Enregistrez chaque vente en 10 s',
      desc: isEn
        ? 'Pick the client, screen, duration and payment channel (MTN MoMo, Orange Money, Cash). Partial payments are tracked automatically.'
        : 'Choisissez le client, l’écran, la durée et le canal (MTN MoMo, Orange Money, Cash). Les paiements partiels sont suivis automatiquement.',
    },
    {
      num: '3',
      title: isEn ? 'Deliver & follow up on WhatsApp' : 'Livrez et relancez sur WhatsApp',
      desc: isEn
        ? 'Send formatted credentials, expiration reminders or unpaid notices in one tap using your own customizable message templates.'
        : 'Envoyez les accès formatés, rappels d’expiration ou relances d’impayés en un clic grâce à vos propres modèles personnalisés.',
    },
    {
      num: '4',
      title: isEn ? 'Pilot your real net profit' : 'Pilotez votre vraie marge nette',
      desc: isEn
        ? 'Monitor monthly or global cash flow, spot unprofitable accounts early, export Excel reports and receive daily Telegram briefings.'
        : 'Suivez vos flux par mois ou en vue globale, repérez les comptes déficitaires, exportez en Excel et recevez vos alertes Telegram.',
    },
  ];

  const featureShowcases = [
    {
      screen: 'sales',
      tag: isEn ? 'SALES & WHATSAPP' : 'VENTES & WHATSAPP',
      icon: MessageCircle,
      title: isEn
        ? 'Clients neatly organized by service and account.'
        : 'Vos clients classés par service et par compte.',
      desc: isEn
        ? 'No more messy lists. Instantly see who is active on each account, who expires tomorrow, and trigger a personalized WhatsApp follow-up in one click.'
        : 'Fini les listes en vrac. Voyez immédiatement qui est actif sur chaque compte, qui expire demain, et lancez une relance WhatsApp personnalisée en un clic.',
      bullets: isEn
        ? [
            'Smart hierarchy: Service → Account → Clients sorted by urgency',
            '1-click WhatsApp delivery, expiration reminder & unpaid follow-up',
            'Instant migration of a client from one screen to another',
          ]
        : [
            'Classement clair : Service → Compte → Clients triés par urgence',
            'Livraison d’accès, rappel d’expiration et relance impayé en 1 clic',
            'Migration instantanée d’un client vers un autre écran actif',
          ],
    },
    {
      screen: 'vault',
      tag: isEn ? 'AES-256-GCM VAULT' : 'COFFRE-FORT AES-256-GCM',
      icon: ShieldCheck,
      title: isEn
        ? 'Provider passwords and cards encrypted server-side.'
        : 'Mots de passe et cartes chiffrés côté serveur.',
      desc: isEn
        ? 'Every provider password, Gmail login and virtual card is encrypted with AES-256-GCM before hitting the database. Tap the eye icon on the phone preview to test it.'
        : 'Chaque mot de passe fournisseur, accès Gmail et carte virtuelle est chiffré en AES-256-GCM avant stockage. Testez le bouton œil directement sur le téléphone.',
      bullets: isEn
        ? [
            'Per-account profitability & real-time screen capacity tracking',
            '1-click Privacy Mode to blur all financial amounts in public',
            'Universal Trash Bin to restore any deleted account or client safely',
          ]
        : [
            'Rentabilité par compte et jauge d’occupation des écrans en direct',
            'Mode Discret 1-clic pour flouter vos montants en public',
            'Corbeille universelle pour restaurer toute suppression par erreur',
          ],
    },
    {
      screen: 'nira',
      tag: isEn ? 'NIRA AI COPILOT' : 'ASSISTANTE IA NIRA',
      icon: Sparkles,
      title: isEn
        ? 'An AI copilot grounded on your real numbers, never your secrets.'
        : 'Une assistante IA basée sur vos chiffres réels, jamais vos secrets.',
      desc: isEn
        ? 'Ask Nira who to follow up with today, which accounts are losing money or how your month compares. Answers are computed from live SQL metrics with direct shortcuts.'
        : 'Demandez à Nira qui relancer aujourd’hui, quels comptes perdent de l’argent ou votre bilan du mois. Réponses calculées sur vos vrais chiffres avec raccourcis directs.',
      bullets: isEn
        ? [
            'Zero passwords, PINs or encrypted vault data ever sent to AI',
            'Answers in French or English with clickable workspace links',
            'Instant daily priorities without digging through menus',
          ]
        : [
            'Aucun mot de passe, PIN ou secret chiffré n’est transmis à l’IA',
            'Réponses en français ou anglais avec liens directs vers vos écrans',
            'Priorités du jour résumées sans fouiller dans vos tableaux',
          ],
    },
    {
      screen: 'reports',
      tag: isEn ? 'EXPORTS & TELEGRAM' : 'EXPORTS & TELEGRAM',
      icon: FileSpreadsheet,
      title: isEn
        ? 'Formatted Excel workbooks & daily morning Telegram alerts.'
        : 'Rapports Excel mis en page & bilan Telegram chaque matin.',
      desc: isEn
        ? 'Generate a clean 5-sheet Excel workbook ready for accounting anytime, and receive your daily expiration and unpaid summary directly on Telegram.'
        : 'Générez à tout moment un classeur Excel 5 onglets propre pour votre comptabilité, et recevez chaque matin votre résumé d’urgences directement sur Telegram.',
      bullets: isEn
        ? [
            '5 formatted Excel tabs: Summary, Sales, Accounts, Expenses, Clients',
            'Automated daily Telegram briefing for expirations & unpaid dues',
            'Full payment ledger preserving every historical transaction',
          ]
        : [
            '5 onglets Excel formatés : Synthèse, Ventes, Comptes, Dépenses, Clients',
            'Alerte Telegram quotidienne sur vos expirations et impayés',
            'Journal complet des encaissements sans perte d’historique',
          ],
    },
  ];

  const faqs = [
    {
      q: isEn ? 'Are my provider passwords really safe?' : 'Mes mots de passe fournisseurs sont-ils vraiment protégés ?',
      a: isEn
        ? 'Yes. Every password, Gmail login and card detail is encrypted server-side using AES-256-GCM before being saved in PostgreSQL. Nothing is stored in plain text and secrets are never shared with Nira AI.'
        : 'Oui. Chaque mot de passe, accès Gmail et carte bancaire est chiffré côté serveur en AES-256-GCM avant d’être enregistré dans PostgreSQL. Rien n’est stocké en clair et aucun secret n’est jamais envoyé à l’IA Nira.',
    },
    {
      q: isEn ? 'Does it work well on a smartphone?' : "L'application fonctionne-t-elle bien sur téléphone ?",
      a: isEn
        ? 'Yes. Nero Compta is built mobile-first and installable as a PWA on Android and iPhone, so you can record sales, reveal a PIN and trigger WhatsApp follow-ups smoothly from your phone.'
        : "Oui. Nero Compta est conçue pour le mobile et installable comme une application (PWA) sur Android et iPhone : vous enregistrez vos ventes, consultez un PIN et lancez vos relances WhatsApp directement depuis votre téléphone.",
    },
    {
      q: isEn ? 'Can I manage services other than Netflix?' : 'Puis-je gérer d’autres services que Netflix ?',
      a: isEn
        ? 'Absolutely. Services are 100% dynamic: add Netflix, Prime Video, Crunchyroll, Spotify, Canva, IPTV, or even direct accountless services like mobile data bundles with unit purchase costs.'
        : 'Tout à fait. Les services sont 100 % dynamiques : ajoutez Netflix, Prime Video, Crunchyroll, Spotify, Canva, ou même des services directs sans compte comme des forfaits data avec coût unitaire.',
    },
    {
      q: isEn ? 'Which currencies and payment methods are supported?' : 'Quelles devises et moyens de paiement sont gérés ?',
      a: isEn
        ? 'You can configure FCFA, XOF, EUR or USD from onboarding or settings, and break down every client payment across MTN MoMo, Orange Money, Cash, Card or Other.'
        : 'Vous choisissez librement FCFA, XOF, EUR ou USD dès la configuration, et chaque encaissement client est ventilé entre MTN MoMo, Orange Money, Espèces, Carte ou Autre.',
    },
    {
      q: isEn ? 'Can I test the app before creating an account?' : 'Puis-je tester l’application avant de créer un compte ?',
      a: isEn
        ? 'Yes. Click "Try interactive demo" anywhere on this page to explore a pre-filled read-only workspace immediately with realistic accounts, sales and analytics.'
        : 'Oui. Cliquez sur « Essayer la démo interactive » pour explorer immédiatement un espace complet en lecture seule avec des comptes, ventes et statistiques réalistes.',
    },
  ];

  const handleTryDemo = async () => {
    try {
      setDemoLoading(true);
      setDemoError('');
      await loginDemo();
      navigate('/app');
    } catch {
      setDemoError(
        isEn
          ? 'Unable to launch the demo right now (make sure the backend is running).'
          : 'Impossible de lancer la démo pour le moment (vérifiez que le backend tourne).'
      );
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col overflow-x-hidden">
      <div className="nc-grid-backdrop" aria-hidden="true" />

      {/* ====================================================================
          BARRE DE NAVIGATION PUBLIQUE
         ==================================================================== */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#090B0A] flex items-center justify-center p-1.5 border border-[#232A25]">
              <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight">
              Nero <span style={{ color: 'var(--accent-text)' }}>Compta</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" style={{ color: 'var(--text-2)' }}>
            <a href="#how-it-works" className="hover:opacity-80 transition">
              {isEn ? 'How it works' : 'Comment ça marche'}
            </a>
            <a href="#features" className="hover:opacity-80 transition">
              {isEn ? 'Features' : 'Fonctionnalités'}
            </a>
            <a href="#faq" className="hover:opacity-80 transition">
              {isEn ? 'Questions' : 'Questions'}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
              aria-label="Switch language"
              className="nc-btn nc-btn-ghost px-2.5 text-xs nc-mono font-bold"
            >
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isEn ? 'Switch light / dark theme' : 'Basculer clair / sombre'}
              className="nc-btn nc-btn-ghost px-2.5"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link to="/app" className="nc-btn nc-btn-primary">
                {isEn ? 'Open Dashboard' : 'Ouvrir le Tableau de bord'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="nc-btn nc-btn-secondary hidden sm:inline-flex">
                  {isEn ? 'Sign in' : 'Connexion'}
                </Link>
                <button
                  type="button"
                  onClick={handleTryDemo}
                  disabled={demoLoading}
                  className="nc-btn nc-btn-primary"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {demoLoading ? (isEn ? 'Loading...' : 'Chargement...') : isEn ? 'Live demo' : 'Démo live'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-4 md:px-6">
        {/* ==================================================================
            1. SECTION HERO + TÉLÉPHONE DE PRÉSENTATION
           ================================================================== */}
        <section className="pt-12 md:pt-20 pb-16 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--border)',
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? 'Financial ERP built for digital services & subscriptions'
                    : 'ERP financier conçu pour les services numériques & abonnements'}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-[1.08] tracking-tight">
                {isEn ? (
                  <>
                    Run your subscriptions, accounts and{' '}
                    <span style={{ color: 'var(--accent-text)' }}>net margin</span> without
                    spreadsheets.
                  </>
                ) : (
                  <>
                    Pilotez vos abonnements, vos comptes et votre{' '}
                    <span style={{ color: 'var(--accent-text)' }}>marge nette</span> sans tableur.
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg max-w-xl leading-relaxed" style={{ color: 'var(--text-2)' }}>
                {isEn
                  ? 'Centralize your clients, encrypt provider credentials, track every MTN MoMo or Orange Money payment and send WhatsApp renewals from one fast mobile-first dashboard.'
                  : 'Centralisez vos clients, chiffrez vos accès fournisseurs, suivez chaque encaissement MTN MoMo ou Orange Money et relancez vos expirations sur WhatsApp depuis un seul tableau de bord fluide sur mobile comme sur ordinateur.'}
              </p>

              {demoError && (
                <div
                  className="text-sm px-4 py-2.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--danger-soft)',
                    color: 'var(--danger)',
                    borderColor: 'var(--border)',
                  }}
                >
                  {demoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleTryDemo}
                  disabled={demoLoading}
                  className="nc-btn nc-btn-primary h-12 px-6 text-[15px]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {demoLoading
                    ? isEn
                      ? 'Opening demo...'
                      : 'Ouverture de la démo...'
                    : isEn
                      ? 'Try interactive demo'
                      : 'Essayer la démo interactive'}
                </button>

                <Link to="/login" className="nc-btn nc-btn-secondary h-12 px-6 text-[15px]">
                  {isEn ? 'Private workspace' : 'Accès espace privé'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* 4 mini-preuves sobres */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {heroBadges.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-2)',
                    }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Colonne droite : Téléphone + 2 cartes flottantes sobres (desktop/tablette) */}
            <div className="lg:col-span-5 relative flex justify-center">
              {/* Carte flottante haute */}
              <div
                className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border shadow-lg absolute -top-3 right-0 lg:-right-4 z-20"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
                >
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold nc-num" style={{ color: 'var(--success)' }}>
                    + 4 500 FCFA
                  </p>
                  <p className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                    {isEn ? 'MTN MoMo • Paid' : 'MTN MoMo • Encaissé'}
                  </p>
                </div>
              </div>

              <PhoneMockup screen="dashboard" lang={lang} currency="FCFA" />

              {/* Carte flottante basse */}
              <div
                className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border shadow-lg absolute bottom-8 left-0 lg:-left-6 z-20"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold">
                    {isEn ? 'WhatsApp reminder' : 'Relance WhatsApp'}
                  </p>
                  <p className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                    {isEn ? 'Sent in 1 tap' : 'Envoyée en 1 clic'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
            2. LE CONSTAT (3 DOULEURS RÉELLES)
           ================================================================== */}
        <section className="py-14 md:py-20 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider nc-mono" style={{ color: 'var(--accent-text)' }}>
              {isEn ? 'The problem' : 'Le constat'}
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-2">
              {isEn
                ? 'Running subscriptions on Excel and WhatsApp notes quietly leaks money.'
                : 'Gérer ses abonnements sur Excel et WhatsApp fait perdre temps et marge.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {painPoints.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="nc-card p-6 space-y-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base">{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-2)' }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>

          <div
            className="mt-5 p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border)' }}
          >
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
              {isEn
                ? 'Nero Compta solves all three: live cash accounting, 1-click WhatsApp operations, and an AES-256 encrypted vault.'
                : 'Nero Compta règle les trois : comptabilité temps réel, relances WhatsApp en 1 clic et coffre-fort chiffré AES-256.'}
            </p>
            <a
              href="#features"
              className="text-xs font-bold inline-flex items-center gap-1 shrink-0"
              style={{ color: 'var(--accent-text)' }}
            >
              {isEn ? 'See the screens' : 'Voir les écrans'}
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>

        {/* ==================================================================
            3. COMMENT ÇA MARCHE (4 ÉTAPES)
           ================================================================== */}
        <section id="how-it-works" className="py-14 md:py-20 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider nc-mono" style={{ color: 'var(--accent-text)' }}>
              {isEn ? 'How it works' : 'Comment ça marche'}
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-2">
              {isEn
                ? 'Four simple steps to structure your entire activity.'
                : 'Quatre étapes simples pour structurer toute votre activité.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s) => (
              <div key={s.num} className="nc-card p-6 space-y-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-extrabold text-sm"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  {s.num}
                </div>
                <h3 className="font-display font-bold text-base">{s.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-2)' }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ==================================================================
            4. FONCTIONNALITÉS ILLUSTRÉES SUR TÉLÉPHONE (ALTERNANCE)
           ================================================================== */}
        <section id="features" className="py-14 md:py-20 border-t space-y-16 md:space-y-24" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider nc-mono" style={{ color: 'var(--accent-text)' }}>
              {isEn ? 'Features' : 'Fonctionnalités'}
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-2">
              {isEn
                ? 'Every screen designed for real daily operations.'
                : 'Chaque écran pensé pour le rythme réel du terrain.'}
            </h2>
            <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Interactive mobile previews of Nero Compta — try tapping the eye icon or WhatsApp button directly inside the phone.'
                : 'Aperçus mobiles interactifs de Nero Compta — testez le déchiffrement ou les actions directement dans le téléphone.'}
            </p>
          </div>

          {featureShowcases.map((feat, idx) => {
            const Icon = feat.icon;
            const reverse = idx % 2 === 1;
            return (
              <div
                key={feat.screen}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
              >
                <div className={`lg:col-span-6 space-y-5 ${reverse ? 'lg:order-2' : ''}`}>
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold nc-mono border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{feat.tag}</span>
                  </div>

                  <h3 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
                    {feat.title}
                  </h3>

                  <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-2)' }}>
                    {feat.desc}
                  </p>

                  <ul className="space-y-2.5 pt-1">
                    {feat.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: 'var(--accent-text)' }}
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`lg:col-span-6 flex justify-center ${reverse ? 'lg:order-1' : ''}`}>
                  <PhoneMockup screen={feat.screen} lang={lang} currency="FCFA" />
                </div>
              </div>
            );
          })}
        </section>

        {/* ==================================================================
            5. QUESTIONS FRÉQUENTES (FAQ ACCORDÉON)
           ================================================================== */}
        <section id="faq" className="py-14 md:py-20 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-bold uppercase tracking-wider nc-mono" style={{ color: 'var(--accent-text)' }}>
              {isEn ? 'FAQ' : 'Questions fréquentes'}
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-2">
              {isEn ? 'Everything you might want to know.' : 'Vous vous demandez peut-être…'}
            </h2>
          </div>

          <div className="space-y-2.5 max-w-3xl">
            {faqs.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q} className="nc-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display font-bold text-sm sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'var(--text-3)' }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      className="px-5 pb-4 pt-1 text-sm leading-relaxed border-t"
                      style={{ color: 'var(--text-2)', borderColor: 'var(--border)' }}
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ==================================================================
            6. CTA FINAL
           ================================================================== */}
        <section className="pb-20">
          <div
            className="nc-card p-8 sm:p-10 text-center space-y-5"
            style={{ borderColor: 'var(--accent)' }}
          >
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl max-w-xl mx-auto">
              {isEn
                ? 'Ready to pilot your digital business cleanly?'
                : 'Prêt à piloter votre activité numérique proprement ?'}
            </h2>
            <p className="text-sm sm:text-base max-w-lg mx-auto" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Launch the interactive demo right now or sign in to your private workspace.'
                : 'Explorez la démo interactive dès maintenant ou ouvrez votre espace privé.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="nc-btn nc-btn-primary h-12 px-6 text-[15px]"
              >
                <Play className="w-4 h-4 fill-current" />
                {demoLoading
                  ? isEn
                    ? 'Opening demo...'
                    : 'Ouverture de la démo...'
                  : isEn
                    ? 'Try interactive demo'
                    : 'Essayer la démo interactive'}
              </button>
              <Link to="/login" className="nc-btn nc-btn-secondary h-12 px-6 text-[15px]">
                {isEn ? 'Create / Sign in' : 'Créer / Se connecter'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="relative z-10 border-t py-6 text-center text-xs"
        style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
      >
        {isEn
          ? 'Nero Compta — Financial & digital services management'
          : 'Nero Compta — Gestion financière & services numériques'}
      </footer>
    </div>
  );
};

export default Landing;