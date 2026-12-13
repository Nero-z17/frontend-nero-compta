// ============================================================================
// frontend/src/components/common/PhoneMockup.jsx
// Rôle : Composant smartphone réaliste et réutilisable présentant les vrais
//        écrans mobiles de Nero Compta V2 (Cockpit, Ventes, Coffre-fort,
//        Nira IA, Exports & Telegram).
//        - 100 % compatible thème Clair / Sombre (variables CSS var(--*))
//        - 100 % bilingue FR / EN + devise dynamique
//        - Micro-interactions réelles (déchiffrement AES-256, relance WhatsApp,
//          export Excel) sans aucune dépendance externe supplémentaire.
// ============================================================================

import React, { useState } from 'react';
import {
  TrendingUp,
  MessageCircle,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  FileSpreadsheet,
  Bell,
  CheckCircle2,
  ShieldCheck,
  Monitor,
  LayoutDashboard,
  Receipt,
  Layers,
  MoreHorizontal,
  Wifi,
  BatteryFull,
  Signal,
  Send,
  ArrowUpRight,
} from 'lucide-react';
import ServiceLogo from './ServiceLogo';

const PhoneMockup = ({
  screen = 'dashboard',
  lang = 'fr',
  currency = 'FCFA',
  interactive = true,
  className = '',
}) => {
  const isEn = lang === 'en';

  // Micro-interactions locales pour rendre le téléphone vivant
  const [secretVisible, setSecretVisible] = useState(false);
  const [remindedDemo, setRemindedDemo] = useState(false);
  const [exportedDemo, setExportedDemo] = useState(false);

  const screenMeta = {
    dashboard: {
      title: isEn ? 'Dashboard' : 'Tableau de bord',
      navId: 'dashboard',
    },
    sales: {
      title: isEn ? 'Sales' : 'Ventes',
      navId: 'sales',
    },
    vault: {
      title: isEn ? 'Vault' : 'Inventaire',
      navId: 'vault',
    },
    nira: {
      title: 'Nira AI',
      navId: 'nira',
    },
    reports: {
      title: isEn ? 'Reports' : 'Rapports',
      navId: 'more',
    },
  };

  const activeMeta = screenMeta[screen] || screenMeta.dashboard;

  const navItems = [
    { id: 'dashboard', label: isEn ? 'Home' : 'Accueil', icon: LayoutDashboard },
    { id: 'sales', label: isEn ? 'Sales' : 'Ventes', icon: Receipt },
    { id: 'vault', label: isEn ? 'Accounts' : 'Comptes', icon: Layers },
    { id: 'nira', label: 'Nira', icon: Sparkles },
    { id: 'more', label: isEn ? 'More' : 'Plus', icon: MoreHorizontal },
  ];

  // ==========================================================================
  // RENDU DES 5 ÉCRANS INTERNES DU TÉLÉPHONE
  // ==========================================================================

  const renderScreenContent = () => {
    // 1. ÉCRAN COCKPIT / DASHBOARD
    if (screen === 'dashboard') {
      const bars = [
        { m: 'Jul', inH: 52, outH: 26 },
        { m: 'Aug', inH: 68, outH: 31 },
        { m: 'Sep', inH: 60, outH: 28 },
        { m: 'Oct', inH: 79, outH: 35 },
        { m: 'Nov', inH: 88, outH: 38 },
        { m: 'Dec', inH: 100, outH: 34 },
      ];

      return (
        <div className="space-y-2.5">
          {/* Sélecteur de période */}
          <div className="flex items-center justify-between gap-1">
            <div
              className="inline-flex items-center p-0.5 rounded-lg border text-[9px] font-semibold"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <span
                className="px-2 py-0.5 rounded-md"
                style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}
              >
                {isEn ? 'This month' : 'Mois en cours'}
              </span>
              <span className="px-2 py-0.5" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'Global' : 'Global'}
              </span>
            </div>
            <span
              className="text-[9px] font-semibold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              +24.8%
            </span>
          </div>

          {/* Carte Bénéfice Net */}
          <div
            className="p-3 rounded-2xl border"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              borderLeft: '3px solid var(--accent)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'Net Profit' : 'Bénéfice Net'}
              </span>
              <TrendingUp className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
            </div>
            <p className="font-display font-extrabold text-xl nc-num mt-0.5" style={{ color: 'var(--success)' }}>
              + 184 500 <span className="text-[10px] font-semibold">{currency}</span>
            </p>
          </div>

          {/* 2 mini KPI */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}>
              <p className="text-[9px]" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'Cash collected' : 'Cash encaissé'}
              </p>
              <p className="font-display font-bold text-xs nc-num mt-0.5">245 000 {currency}</p>
            </div>
            <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}>
              <p className="text-[9px]" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'To collect' : 'À recouvrer'}
              </p>
              <p className="font-display font-bold text-xs nc-num mt-0.5" style={{ color: 'var(--warning)' }}>
                12 500 {currency}
              </p>
            </div>
          </div>

          {/* Mini graphique flux mensuels */}
          <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold">
                {isEn ? 'Monthly Cash Flow' : 'Flux mensuels'}
              </span>
              <div className="flex items-center gap-2 text-[8px]" style={{ color: 'var(--text-3)' }}>
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                  {isEn ? 'In' : 'Entrées'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--danger)' }} />
                  {isEn ? 'Out' : 'Sorties'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5 items-end h-16 pt-1">
              {bars.map((b) => (
                <div key={b.m} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                    <div
                      className="w-2 rounded-t-sm"
                      style={{ height: `${b.inH}%`, backgroundColor: 'var(--accent)' }}
                    />
                    <div
                      className="w-2 rounded-t-sm opacity-75"
                      style={{ height: `${b.outH}%`, backgroundColor: 'var(--danger)' }}
                    />
                  </div>
                  <span className="text-[8px] nc-mono" style={{ color: 'var(--text-3)' }}>
                    {b.m}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Urgence expiration + WhatsApp */}
          <div
            className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] shrink-0" />
                <span className="text-[10px] font-bold truncate">Kevin Mbarga</span>
                <span
                  className="text-[8px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                >
                  {isEn ? '1d left' : 'J-1'}
                </span>
              </div>
              <p className="text-[9px] truncate mt-0.5" style={{ color: 'var(--text-3)' }}>
                Netflix #1 • {isEn ? 'Screen 1' : 'Écran 1'}
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              <MessageCircle className="w-3 h-3" />
              {isEn ? 'Remind' : 'Relancer'}
            </span>
          </div>
        </div>
      );
    }

    // 2. ÉCRAN VENTES (CLASSÉ PAR SERVICE -> COMPTE -> CLIENTS + WHATSAPP)
    if (screen === 'sales') {
      return (
        <div className="space-y-2.5">
          {/* Pilules statut */}
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--accent)',
                }}
              >
                {isEn ? 'Active (10)' : 'Actifs (10)'}
              </span>
              <span
                className="text-[9px] font-semibold px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  color: 'var(--text-3)',
                  borderColor: 'var(--border)',
                }}
              >
                {isEn ? 'Expired' : 'Expirés'}
              </span>
            </div>
            <span className="text-[9px] font-semibold" style={{ color: 'var(--text-3)' }}>
              {isEn ? 'By account' : 'Par compte'}
            </span>
          </div>

          {/* Section Service Netflix */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ServiceLogo name="Netflix" size="sm" />
                <span className="text-[11px] font-display font-extrabold">Netflix</span>
              </div>
              <span className="text-[9px] font-semibold" style={{ color: 'var(--success)' }}>
                {isEn ? '2 active' : '2 actifs'}
              </span>
            </div>

            <div
              className="rounded-xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                borderLeft: '3px solid #E50914',
              }}
            >
              <div
                className="px-2.5 py-2 border-b flex items-center justify-between"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold truncate">Netflix #1</p>
                  <p className="text-[8px] nc-mono truncate" style={{ color: 'var(--text-3)' }}>
                    netflix.pro@gmail.com
                  </p>
                </div>
                <span
                  className="text-[8px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
                >
                  2 clients
                </span>
              </div>

              <div className="p-2 space-y-1.5">
                {/* Client 1 */}
                <div
                  className="p-2 rounded-lg border flex items-center justify-between gap-1.5"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold truncate">Kevin M.</span>
                      <span
                        className="text-[8px] font-bold px-1.5 py-0.2 rounded-full"
                        style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                      >
                        {isEn ? '2d left' : 'J-2'}
                      </span>
                    </div>
                    <p className="text-[8px] nc-mono mt-0.5" style={{ color: 'var(--text-3)' }}>
                      {isEn ? 'Screen 1 · PIN 1122' : 'Écran 1 · PIN 1122'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={() => setRemindedDemo((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold transition shrink-0"
                    style={{
                      backgroundColor: remindedDemo ? 'var(--success-soft)' : 'var(--accent-soft)',
                      color: remindedDemo ? 'var(--success)' : 'var(--accent-text)',
                    }}
                  >
                    {remindedDemo ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        {isEn ? 'Ready' : 'Prêt'}
                      </>
                    ) : (
                      <>
                        <Send className="w-2.5 h-2.5" />
                        WA
                      </>
                    )}
                  </button>
                </div>

                {/* Client 2 */}
                <div
                  className="p-2 rounded-lg border flex items-center justify-between gap-1.5"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold truncate">Aminata D.</span>
                      <span
                        className="text-[8px] font-bold px-1.5 py-0.2 rounded-full"
                        style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
                      >
                        {isEn ? '18d left' : 'J-18'}
                      </span>
                    </div>
                    <p className="text-[8px] nc-mono mt-0.5" style={{ color: 'var(--text-3)' }}>
                      {isEn ? 'Screen 2 · PIN 3344' : 'Écran 2 · PIN 3344'}
                    </p>
                  </div>
                  <span className="text-[9px] font-bold nc-num" style={{ color: 'var(--success)' }}>
                    2 500
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section Service Prime Video */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ServiceLogo name="Prime Video" size="sm" />
                <span className="text-[11px] font-display font-extrabold">Prime Video</span>
              </div>
              <span className="text-[9px] font-semibold" style={{ color: 'var(--warning)' }}>
                {isEn ? '1 unpaid' : '1 impayé'}
              </span>
            </div>

            <div
              className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                borderLeft: '3px solid #00A8E1',
              }}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold truncate">Brice Fotso · Prime #1</p>
                <p className="text-[8px] nc-num mt-0.5" style={{ color: 'var(--warning)' }}>
                  {isEn ? 'Remaining: 1 000' : 'Reste : 1 000'} {currency}
                </p>
              </div>
              <span
                className="text-[9px] font-bold px-2 py-1 rounded-lg shrink-0"
                style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
              >
                {isEn ? 'Collect' : 'Encaisser'}
              </span>
            </div>
          </div>
        </div>
      );
    }

    // 3. ÉCRAN COFFRE-FORT AES-256-GCM (INTERACTIF)
    if (screen === 'vault') {
      return (
        <div className="space-y-2.5">
          <div
            className="px-2.5 py-1.5 rounded-xl border flex items-center justify-between"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border)' }}
          >
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-bold"
              style={{ color: 'var(--accent-text)' }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              AES-256-GCM
            </span>
            <span className="text-[9px] font-semibold" style={{ color: 'var(--text-2)' }}>
              {isEn ? 'Server-encrypted' : 'Chiffré serveur'}
            </span>
          </div>

          {/* Carte Compte Netflix #1 */}
          <div
            className="p-3 rounded-2xl border space-y-2.5"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              borderLeft: '3px solid #E50914',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ServiceLogo name="Netflix" size="sm" />
                <div className="min-w-0">
                  <p className="text-[11px] font-display font-extrabold truncate">Netflix #1</p>
                  <p className="text-[9px] nc-mono truncate" style={{ color: 'var(--text-3)' }}>
                    netflix.pro@gmail.com
                  </p>
                </div>
              </div>
              <span
                className="text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
              >
                {isEn ? 'Active' : 'Actif'}
              </span>
            </div>

            {/* Mot de passe déchiffrable au clic */}
            <div
              className="p-2 rounded-xl border flex items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="min-w-0">
                <p className="text-[8px] uppercase font-semibold" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'Password' : 'Mot de passe'}
                </p>
                <p className="text-[11px] nc-mono font-bold truncate mt-0.5">
                  {secretVisible ? 'Nero#2026!Safe' : '••••••••••••'}
                </p>
              </div>
              <button
                type="button"
                disabled={!interactive}
                onClick={() => setSecretVisible((v) => !v)}
                className="p-1.5 rounded-lg border transition shrink-0"
                style={{
                  backgroundColor: secretVisible ? 'var(--accent-soft)' : 'var(--surface-2)',
                  borderColor: secretVisible ? 'var(--accent)' : 'var(--border)',
                  color: secretVisible ? 'var(--accent-text)' : 'var(--text-2)',
                }}
                aria-label={secretVisible ? 'Hide secret' : 'Reveal secret'}
              >
                {secretVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Carte bancaire */}
            <div
              className="p-2 rounded-xl border flex items-center justify-between"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div>
                <p className="text-[8px] uppercase font-semibold" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'Payment card' : 'Carte bancaire'}
                </p>
                <p className="text-[10px] nc-mono font-semibold mt-0.5">
                  {secretVisible ? 'Visa Virtuelle **** 4821' : '•••• •••• •••• 4821'}
                </p>
              </div>
              <Lock className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />
            </div>

            {/* Occupation écrans */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9px]">
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
                  <Monitor className="w-3 h-3" />
                  {isEn ? '4 / 5 screens used' : '4 / 5 écrans occupés'}
                </span>
                <span className="font-bold" style={{ color: 'var(--success)' }}>
                  +14 500 {currency}
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface)' }}>
                <div className="h-full rounded-full" style={{ width: '80%', backgroundColor: 'var(--accent)' }} />
              </div>
            </div>
          </div>

          <p className="text-[9px] text-center" style={{ color: 'var(--text-3)' }}>
            {isEn
              ? 'Tap the eye icon above to test live decryption.'
              : "Touchez l'icône œil ci-dessus pour tester le déchiffrement."}
          </p>
        </div>
      );
    }

    // 4. ÉCRAN ASSISTANTE IA NIRA
    if (screen === 'nira') {
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold">
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-text)' }} />
              Nira Copilot
            </span>
            <span
              className="text-[8px] font-bold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              {isEn ? 'Live SQL · 0 secrets' : 'SQL Live · 0 secret'}
            </span>
          </div>

          {/* Message utilisateur */}
          <div className="flex justify-end">
            <div
              className="max-w-[85%] px-3 py-2 rounded-2xl rounded-tr-sm text-[10px] leading-snug font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {isEn
                ? 'Who should I follow up with today and which account is losing money?'
                : "Qui relancer aujourd'hui et quel compte perd de l'argent ?"}
            </div>
          </div>

          {/* Réponse Nira */}
          <div
            className="p-3 rounded-2xl rounded-tl-sm border space-y-2 text-[10px] leading-relaxed"
            style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
          >
            <p className="font-bold">
              {isEn ? '3 priorities detected right now:' : '3 priorités détectées en direct :'}
            </p>
            <ul className="space-y-1 text-[9.5px]" style={{ color: 'var(--text-2)' }}>
              <li>
                • <strong>Kevin M.</strong> (Netflix #1) {isEn ? 'expires tomorrow' : 'expire demain'}
              </li>
              <li>
                • <strong>Brice F.</strong> :{' '}
                <span style={{ color: 'var(--warning)' }}>1 000 {currency}</span>{' '}
                {isEn ? 'pending' : 'à encaisser'}
              </li>
              <li>
                • <strong>Crunchyroll #2</strong> :{' '}
                <span style={{ color: 'var(--danger)' }}>-1 500 {currency}</span>{' '}
                {isEn ? 'this month' : 'ce mois'}
              </li>
            </ul>

            <div className="pt-1 flex flex-wrap gap-1.5">
              <span
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                {isEn ? 'Open unpaid' : 'Voir les impayés'}
                <ArrowUpRight className="w-2.5 h-2.5" />
              </span>
            </div>
          </div>

          {/* Barre de saisie simulée */}
          <div
            className="px-3 py-2 rounded-xl border flex items-center justify-between text-[9px]"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-3)',
            }}
          >
            <span>{isEn ? 'Ask Nira anything...' : 'Demandez un bilan à Nira...'}</span>
            <Send className="w-3 h-3" style={{ color: 'var(--accent-text)' }} />
          </div>
        </div>
      );
    }

    // 5. ÉCRAN EXPORTS EXCEL & ALERTES TELEGRAM
    return (
      <div className="space-y-2.5">
        {/* Carte Excel */}
        <div
          className="p-3 rounded-2xl border space-y-2"
          style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-display font-extrabold truncate">
                {isEn ? 'Boardroom Excel Report' : 'Export Excel 5 onglets'}
              </p>
              <p className="text-[8.5px]" style={{ color: 'var(--text-3)' }}>
                Nero_Compta_2026.xlsx
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {(isEn
              ? ['Summary', 'Sales', 'Accounts', 'Expenses', 'Clients']
              : ['Synthèse', 'Ventes', 'Comptes', 'Dépenses', 'Clients']
            ).map((tab) => (
              <span
                key={tab}
                className="text-[8px] font-semibold px-1.5 py-0.5 rounded-md border"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-2)',
                }}
              >
                {tab}
              </span>
            ))}
          </div>

          <button
            type="button"
            disabled={!interactive}
            onClick={() => setExportedDemo((v) => !v)}
            className="w-full py-1.5 rounded-lg text-[9.5px] font-bold transition"
            style={{
              backgroundColor: exportedDemo ? 'var(--success-soft)' : 'var(--accent)',
              color: exportedDemo ? 'var(--success)' : 'var(--on-accent)',
            }}
          >
            {exportedDemo
              ? isEn
                ? 'Workbook generated ✓'
                : 'Classeur généré ✓'
              : isEn
                ? 'Download .xlsx'
                : 'Télécharger .xlsx'}
          </button>
        </div>

        {/* Notification Telegram 8h00 */}
        <div
          className="p-3 rounded-2xl border space-y-1.5"
          style={{
            backgroundColor: 'var(--surface-2)',
            borderColor: 'var(--border)',
            borderLeft: '3px solid #229ED9',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold" style={{ color: '#229ED9' }}>
              <Bell className="w-3 h-3" />
              Telegram Bot
            </span>
            <span className="text-[8px] nc-mono" style={{ color: 'var(--text-3)' }}>
              08:00
            </span>
          </div>
          <p className="text-[9.5px] font-bold">
            {isEn ? 'Daily Briefing — Nero Compta' : 'Bilan matinal — Nero Compta'}
          </p>
          <p className="text-[9px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
            {isEn
              ? '• 2 subscriptions expire within 48h\n• 12 500 pending to collect\n• Net margin: +184 500'
              : '• 2 abonnements expirent sous 48h\n• 12 500 à recouvrer\n• Marge nette : +184 500'}{' '}
            {currency}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={`w-full max-w-[308px] mx-auto select-none ${className}`}>
      {/* Châssis externe du smartphone */}
      <div
        className="relative rounded-[42px] p-[9px] shadow-2xl border"
        style={{
          backgroundColor: '#121514',
          borderColor: 'rgba(255,255,255,0.12)',
          boxShadow: '0 28px 65px -20px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Écran interne */}
        <div
          className="rounded-[34px] overflow-hidden border flex flex-col"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            minHeight: '510px',
          }}
        >
          {/* Barre d'état iOS/Android + Dynamic Island */}
          <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold nc-mono">9:41</span>
            <div className="w-20 h-4 rounded-full bg-[#090B0A]" aria-hidden="true" />
            <div className="flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <BatteryFull className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* En-tête de l'app Nero Compta */}
          <div
            className="px-3.5 py-2 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#090B0A] border border-[#232A25] p-1 flex items-center justify-center">
                <img src="/logo-nero.png" alt="Nero" className="w-full h-full object-contain" />
              </div>
              <span className="font-display font-extrabold text-xs tracking-tight">
                {activeMeta.title}
              </span>
            </div>
            <span
              className="text-[9px] nc-mono font-bold px-1.5 py-0.5 rounded-md"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-3)' }}
            >
              {currency}
            </span>
          </div>

          {/* Contenu de la page mobile active */}
          <div className="flex-1 p-3 overflow-hidden">{renderScreenContent()}</div>

          {/* Barre de navigation basse mobile fidèle à Nero Compta */}
          <div
            className="px-2 pt-1.5 pb-2 border-t"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="grid grid-cols-5 gap-0.5">
              {navItems.map(({ id, label, icon: Icon }) => {
                const isActive = activeMeta.navId === id;
                return (
                  <div
                    key={id}
                    className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg"
                    style={{
                      color: isActive ? 'var(--accent-text)' : 'var(--text-3)',
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[8px] font-semibold truncate">{label}</span>
                  </div>
                );
              })}
            </div>
            {/* Home indicator */}
            <div
              className="w-24 h-1 rounded-full mx-auto mt-2 opacity-30"
              style={{ backgroundColor: 'var(--text)' }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhoneMockup;
