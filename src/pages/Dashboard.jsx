// ============================================================================
// frontend/src/pages/Dashboard.jsx (V2.2)
// Rôle : Tableau de bord financier et opérationnel de Nero Compta (/app).
//        - Sélecteur de période complet : Mois en cours / Mois précis / Vue globale
//        - Synchronisation totale KPIs + Graphiques + Donut + Rentabilité
//        - Graphique interactif Flux (ComposedChart) / Bénéfice (AreaChart)
//        - Relance WhatsApp 1-clic directe depuis Actions prioritaires (7 jours)
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowDownRight,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
  CalendarClock,
  Server,
  Layers,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Calendar,
  BarChart3,
  Activity,
  CheckCircle2,
  Circle,
  X,
  Rocket,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import ServiceLogo from '../components/common/ServiceLogo';

const CHANNEL_COLORS = {
  MTN_MOMO: 'var(--chart-3)',
  ORANGE_MONEY: 'var(--chart-5)',
  CASH: 'var(--chart-1)',
  CARD: 'var(--chart-2)',
  OTHER: 'var(--chart-4)',
};

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function parseMonthKey(monthKey) {
  const [y, m] = String(monthKey || '').split('-').map(Number);
  if (!y || !m) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }
  return { year: y, month: m };
}

function shiftMonthKey(monthKey, deltaMonths) {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(year, month - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function listMonthsBetween(startKey, endKey) {
  const keys = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 120) {
    keys.push(cursor);
    cursor = shiftMonthKey(cursor, 1);
    guard += 1;
  }
  return keys;
}

function cleanAiText(text = '') {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/`/g, '')
    .trim();
}

function formatMonthShort(monthKey, locale) {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(year, month - 1, 1);
  const str = d.toLocaleDateString(locale, { month: 'short', year: '2-digit' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatMonthLong(monthKey, locale) {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(year, month - 1, 1);
  const str = d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatAxisAmount(val) {
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(Math.round(val));
}

function getDaysUntil(dateInput) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateInput);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function buildEvolutionSeries(rawEvolution, { periodMode, selectedMonth, currentMonthKey, locale }) {
  const byMonth = new Map((rawEvolution || []).map((row) => [row.month, row]));

  let keys = [];
  if (periodMode === 'global') {
    const sortedKeys = Array.from(byMonth.keys()).sort();
    const minWindowStart = shiftMonthKey(currentMonthKey, -5);
    const firstKey = sortedKeys.length > 0 && sortedKeys[0] < minWindowStart ? sortedKeys[0] : minWindowStart;
    const lastKey = sortedKeys.length > 0 && sortedKeys[sortedKeys.length - 1] > currentMonthKey
      ? sortedKeys[sortedKeys.length - 1]
      : currentMonthKey;
    keys = listMonthsBetween(firstKey, lastKey);
  } else {
    const anchor = periodMode === 'month' ? selectedMonth : currentMonthKey;
    keys = listMonthsBetween(shiftMonthKey(anchor, -5), anchor);
  }

  const activeMonth = periodMode === 'global' ? null : (periodMode === 'month' ? selectedMonth : currentMonthKey);

  return keys.map((monthKey) => {
    const row = byMonth.get(monthKey);
    return {
      month: monthKey,
      label: formatMonthShort(monthKey, locale),
      fullLabel: formatMonthLong(monthKey, locale),
      cash_collected: row?.cash_collected || 0,
      provider_costs: row?.provider_costs || 0,
      direct_costs: row?.direct_costs || 0,
      operating_expenses: row?.operating_expenses || 0,
      total_expenses: row?.total_expenses || 0,
      net_profit: row?.net_profit || 0,
      isSelected: activeMonth ? monthKey === activeMonth : true,
    };
  });
}

const CustomFlowTooltip = ({ active, payload, locale, currency, privacyMode, isEn }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const cash = row.cash_collected || 0;
  const expenses = row.total_expenses || 0;
  const profit = row.net_profit || 0;
  const margin = cash > 0 ? Math.round((profit / cash) * 100) : null;
  const blur = privacyMode ? 'nc-secret-blur' : '';

  return (
    <div
      className="rounded-xl border px-3.5 py-2.5 shadow-lg text-xs min-w-[200px]"
      style={{
        backgroundColor: 'var(--surface-raised)',
        borderColor: 'var(--border)',
        color: 'var(--text)',
      }}
    >
      <p className="font-display font-bold text-[13px] mb-2 pb-1.5 border-b" style={{ borderColor: 'var(--border)' }}>
        {row.fullLabel}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-2)' }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--chart-1)' }} />
            {isEn ? 'Cash in' : 'Encaissé'}
          </span>
          <span className={`font-semibold nc-num ${blur}`}>
            {cash.toLocaleString(locale)} {currency}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-2)' }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--chart-5)' }} />
            {isEn ? 'Outflows' : 'Sorties'}
          </span>
          <span className={`font-semibold nc-num ${blur}`}>
            {expenses.toLocaleString(locale)} {currency}
          </span>
        </div>

        <div
          className="flex items-center justify-between gap-4 pt-1.5 mt-1 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <span className="font-semibold" style={{ color: 'var(--text)' }}>
            {isEn ? 'Net profit' : 'Bénéfice net'}
          </span>
          <span
            className={`font-bold nc-num ${blur}`}
            style={{ color: profit >= 0 ? 'var(--success)' : 'var(--danger)' }}
          >
            {profit > 0 ? '+' : ''}
            {profit.toLocaleString(locale)} {currency}
          </span>
        </div>

        {margin !== null && (
          <div className="flex items-center justify-between gap-4 text-[11px]" style={{ color: 'var(--text-3)' }}>
            <span>{isEn ? 'Net margin' : 'Marge nette'}</span>
            <span className={`font-semibold nc-num ${blur}`}>{margin}%</span>
          </div>
        )}
      </div>
    </div>
  );
};

const CustomChannelTooltip = ({ active, payload, total, locale, currency, privacyMode }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
  const blur = privacyMode ? 'nc-secret-blur' : '';

  return (
    <div
      className="rounded-xl border px-3 py-2 shadow-lg text-xs"
      style={{
        backgroundColor: 'var(--surface-raised)',
        borderColor: 'var(--border)',
        color: 'var(--text)',
      }}
    >
      <div className="flex items-center gap-2 font-semibold mb-1">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
        <span>{item.name}</span>
      </div>
      <p className={`font-bold nc-num ${blur}`}>
        {item.value.toLocaleString(locale)} {currency}{' '}
        <span className="font-normal" style={{ color: 'var(--text-3)' }}>
          ({pct}%)
        </span>
      </p>
    </div>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  const { privacyMode } = useTheme();
  const { lang, t } = useLanguage();
  const { toast } = useToast();

  const isEn = lang === 'en';
  const locale = isEn ? 'en-US' : 'fr-FR';
  const currency = user?.currency || 'FCFA';
  const blurClass = privacyMode ? 'nc-secret-blur' : '';

  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  // 'current' | 'month' | 'global'
  const [periodMode, setPeriodMode] = useState('current');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [chartView, setChartView] = useState('flow'); // 'flow' | 'profit'

  const [data, setData] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [briefing, setBriefing] = useState(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [briefingError, setBriefingError] = useState('');

  // Guide de démarrage (affiché uniquement tant que l'utilisateur n'a pas encore fait sa 1re vente)
  const [guideDismissed, setGuideDismissed] = useState(() => {
    try {
      return localStorage.getItem('nc_hide_getting_started') === '1';
    } catch {
      return false;
    }
  });
  const [setupCounts, setSetupCounts] = useState({ loaded: false, services: 0, accounts: 0 });

  const requestIdRef = useRef(0);

  // Chargement des modèles WhatsApp une seule fois pour la relance 1-clic
  useEffect(() => {
    let active = true;
    api
      .get('/settings/templates')
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setTemplates(res.data);
        }
      })
      .catch(() => {
        // Fallback silencieux si aucun modèle en base
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setRefreshing(true);
      let query = '';
      if (periodMode === 'global') {
        query = '?period=global';
      } else if (periodMode === 'month') {
        query = `?month=${encodeURIComponent(selectedMonth)}`;
      }
      const res = await api.get(`/dashboard/overview${query}`);
      if (reqId === requestIdRef.current) {
        setData(res.data);
      }
    } catch (err) {
      if (reqId === requestIdRef.current) {
        console.error('Erreur chargement dashboard :', err);
        toast.error(t('common.errorGeneric'));
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setInitialLoading(false);
        setRefreshing(false);
      }
    }
  }, [periodMode, selectedMonth, t]);

  const fetchBriefing = useCallback(
    async (forceRefresh = false) => {
      try {
        setBriefingLoading(true);
        setBriefingError('');
        const params = new URLSearchParams({ lang });
        if (forceRefresh) params.set('refresh', 'true');
        const res = await api.get(`/ai/briefing?${params.toString()}`);
        setBriefing(res.data);
      } catch (err) {
        setBriefing(null);
        setBriefingError(
          err.response?.data?.error ||
            (isEn
              ? 'Unable to load the AI briefing right now.'
              : 'Impossible de charger le débrief IA pour le moment.')
        );
      } finally {
        setBriefingLoading(false);
      }
    },
    [lang, isEn]
  );

  const handleOpenBriefing = () => {
    setBriefingOpen(true);
    if (!briefing) {
      fetchBriefing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    setBriefing(null);
    setBriefingOpen(false);
    setBriefingError('');
  }, [lang]);

  const hasAnySales = useMemo(() => {
    if (!data) return false;
    const k = data.kpis || {};
    if ((k.active_subscriptions_count || 0) > 0 || (k.cash_collected || 0) > 0) return true;
    return Array.isArray(data.evolution) && data.evolution.some((r) => (r.cash_collected || 0) > 0);
  }, [data]);

  useEffect(() => {
    if (initialLoading || guideDismissed || hasAnySales) return;
    let active = true;
    Promise.allSettled([api.get('/services'), api.get('/accounts')]).then(([srvRes, accRes]) => {
      if (!active) return;
      const servicesCount =
        srvRes.status === 'fulfilled' && Array.isArray(srvRes.value.data) ? srvRes.value.data.length : 0;
      const accountsCount =
        accRes.status === 'fulfilled' && Array.isArray(accRes.value.data) ? accRes.value.data.length : 0;
      setSetupCounts({ loaded: true, services: servicesCount, accounts: accountsCount });
    });
    return () => {
      active = false;
    };
  }, [initialLoading, guideDismissed, hasAnySales]);

  const handleDismissGuide = () => {
    setGuideDismissed(true);
    try {
      localStorage.setItem('nc_hide_getting_started', '1');
    } catch {
      // ignore storage errors
    }
  };

  // Bascule propre vers un mois précis (ou Mois en cours si c'est le mois actuel)
  const handleSelectMonth = useCallback(
    (monthKey) => {
      if (!monthKey || monthKey > currentMonthKey) return;
      setSelectedMonth(monthKey);
      setPeriodMode(monthKey === currentMonthKey ? 'current' : 'month');
    },
    [currentMonthKey]
  );

  const handleStepMonth = (delta) => {
    const base = periodMode === 'month' ? selectedMonth : currentMonthKey;
    const next = shiftMonthKey(base, delta);
    if (next > currentMonthKey) return;
    handleSelectMonth(next);
  };

  // Liste des mois disponibles dans le sélecteur (du plus récent au plus ancien)
  const monthOptions = useMemo(() => {
    const minDefaultStart = shiftMonthKey(currentMonthKey, -11);
    const earliestEvolution = data?.evolution?.[0]?.month;
    const startKey = earliestEvolution && earliestEvolution < minDefaultStart ? earliestEvolution : minDefaultStart;
    return listMonthsBetween(startKey, currentMonthKey).reverse();
  }, [data, currentMonthKey]);

  // Libellé humain de la période active
  const activePeriodLabel = useMemo(() => {
    if (periodMode === 'global') return t('dashboard.globalView');
    const target = periodMode === 'month' ? selectedMonth : currentMonthKey;
    return formatMonthLong(target, locale);
  }, [periodMode, selectedMonth, currentMonthKey, locale, t]);

  const kpis = data?.kpis || {};

  // Série synchronisée avec la période choisie
  const evolution = useMemo(
    () =>
      buildEvolutionSeries(data?.evolution, {
        periodMode,
        selectedMonth,
        currentMonthKey,
        locale,
      }),
    [data, periodMode, selectedMonth, currentMonthKey, locale]
  );

  const hasNegativeProfit = useMemo(
    () => evolution.some((row) => row.net_profit < 0),
    [evolution]
  );

  const chartTotals = useMemo(() => {
    const cash = evolution.reduce((sum, r) => sum + r.cash_collected, 0);
    const expenses = evolution.reduce((sum, r) => sum + r.total_expenses, 0);
    const net = cash - expenses;
    const margin = cash > 0 ? Math.round((net / cash) * 100) : 0;
    return { cash, expenses, net, margin };
  }, [evolution]);

  // Données du Donut par canal de paiement (déjà filtrées sur la période côté backend)
  const channelData = useMemo(() => {
    const raw = data?.cash_by_method || {};
    const labels = {
      MTN_MOMO: 'MTN MoMo',
      ORANGE_MONEY: 'Orange Money',
      CASH: isEn ? 'Cash' : 'Espèces',
      CARD: isEn ? 'Card' : 'Carte',
      OTHER: isEn ? 'Other' : 'Autre',
    };
    return Object.entries(raw)
      .filter(([, amount]) => amount > 0)
      .map(([key, value]) => ({
        key,
        name: labels[key] || key,
        value,
        color: CHANNEL_COLORS[key] || 'var(--chart-4)',
      }))
      .sort((a, b) => b.value - a.value);
  }, [data, isEn]);

  const totalChannelsCash = useMemo(
    () => channelData.reduce((sum, c) => sum + c.value, 0),
    [channelData]
  );

  // Relance WhatsApp 1-clic depuis Actions prioritaires (même logique que Sales.jsx)
  const handleRemindClient = (e, sub) => {
    e.preventDefault();
    e.stopPropagation();

    const cleanPhone = (sub.client?.whatsapp_number || '').replace(/\D/g, '');
    if (!cleanPhone) {
      toast.warning(
        isEn
          ? `No WhatsApp number saved for ${sub.client?.name || 'this client'}.`
          : `Aucun numéro WhatsApp enregistré pour ${sub.client?.name || 'ce client'}.`
      );
      return;
    }

    const remaining = Math.max(0, (sub.agreed_price || 0) - (sub.amount_paid || 0));
    const endDateStr = new Date(sub.end_date).toLocaleDateString(locale);
    const targetType = remaining > 0 ? 'UNPAID' : 'REMINDER';

    const matchedTemplate =
      templates.find((tpl) => tpl.type === targetType && tpl.is_default) ||
      templates.find((tpl) => tpl.type === targetType) ||
      templates.find((tpl) => tpl.type === 'REMINDER');

    let msg = matchedTemplate?.content;
    if (!msg) {
      msg =
        remaining > 0
          ? isEn
            ? `Hello {client}, quick reminder regarding your {service} subscription: {remaining} ${currency} is still pending.`
            : `Bonjour {client}, petit rappel pour votre abonnement {service} : il reste {remaining} ${currency} à régler.`
          : isEn
            ? `Hello {client}, your {service} subscription ends on {end_date}. Would you like to renew it?`
            : `Bonjour {client}, votre abonnement {service} arrive à échéance le {end_date}. Souhaitez-vous le renouveler ?`;
    }

    const replacements = {
      '{client}': sub.client?.name || '',
      '{service}': sub.service?.name || '',
      '{profile}': sub.profile?.name || '-',
      '{pin}': sub.profile?.pin_code || (isEn ? 'None' : 'Aucun'),
      '{end_date}': endDateStr,
      '{remaining}': remaining.toLocaleString(locale),
      '{email}': sub.profile?.account?.email || '-',
      '{password}': '-',
    };

    for (const [token, value] of Object.entries(replacements)) {
      msg = msg.replaceAll(token, value);
    }

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleChartClick = (state) => {
    const rawIdx = state?.activeTooltipIndex;
    const idx = typeof rawIdx === 'number' ? rawIdx : Number(rawIdx);
    if (Number.isInteger(idx) && evolution[idx]?.month) {
      handleSelectMonth(evolution[idx].month);
    }
  };

  const netProfitPositive = (kpis.net_profit || 0) >= 0;
  const canStepNext = periodMode === 'month' && selectedMonth < currentMonthKey;

  const chartHeading = useMemo(() => {
    if (periodMode === 'global') {
      return isEn ? 'Financial flow (All time)' : 'Flux financiers (Vue globale)';
    }
    const target = periodMode === 'month' ? selectedMonth : currentMonthKey;
    return isEn
      ? `Financial flow (6 months to ${formatMonthShort(target, locale)})`
      : `Flux financiers (6 mois jusqu’à ${formatMonthShort(target, locale)})`;
  }, [periodMode, selectedMonth, currentMonthKey, isEn, locale]);

  return (
    <div className="space-y-6">
      {/* ====================================================================
          EN-TÊTE + SÉLECTEUR DE PÉRIODE (Mois en cours / Mois précis / Global)
         ==================================================================== */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{t('dashboard.title')}</h1>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'transparent',
                color: 'var(--accent-text)',
              }}
            >
              <Calendar className="w-3 h-3" />
              {activePeriodLabel}
              {refreshing && !initialLoading && <RefreshCw className="w-3 h-3 animate-spin ml-0.5" />}
            </span>
          </div>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full xl:w-auto">
          {/* Bascule Mois en cours / Vue globale */}
          <div
            className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl border w-full sm:w-auto"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedMonth(currentMonthKey);
                setPeriodMode('current');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center whitespace-nowrap"
              style={{
                backgroundColor: periodMode === 'current' ? 'var(--accent-soft)' : 'transparent',
                color: periodMode === 'current' ? 'var(--accent-text)' : 'var(--text-2)',
              }}
            >
              {t('dashboard.currentMonth')}
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('global')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center whitespace-nowrap"
              style={{
                backgroundColor: periodMode === 'global' ? 'var(--accent-soft)' : 'transparent',
                color: periodMode === 'global' ? 'var(--accent-text)' : 'var(--text-2)',
              }}
            >
              {t('dashboard.globalView')}
            </button>
          </div>

          {/* Sélecteur de mois précis avec flèches ‹ › */}
          <div
            className="flex sm:inline-flex items-center justify-between p-1 rounded-xl border gap-0.5 w-full sm:w-auto"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: periodMode === 'month' ? 'var(--accent)' : 'var(--border)',
            }}
          >
            <button
              type="button"
              onClick={() => handleStepMonth(-1)}
              title={isEn ? 'Previous month' : 'Mois précédent'}
              className="p-1.5 rounded-lg transition hover:bg-[var(--surface-2)]"
              style={{ color: 'var(--text-2)' }}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label={isEn ? 'Select a specific month' : 'Choisir un mois précis'}
              value={periodMode === 'month' ? selectedMonth : currentMonthKey}
              onChange={(e) => handleSelectMonth(e.target.value)}
              className="bg-transparent text-xs font-semibold px-1.5 py-1 rounded-lg outline-none cursor-pointer"
              style={{
                color: periodMode === 'month' ? 'var(--accent-text)' : 'var(--text-2)',
              }}
            >
              {monthOptions.map((mKey) => (
                <option
                  key={mKey}
                  value={mKey}
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                >
                  {formatMonthLong(mKey, locale)}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!canStepNext}
              onClick={() => handleStepMonth(1)}
              title={isEn ? 'Next month' : 'Mois suivant'}
              className="p-1.5 rounded-lg transition hover:bg-[var(--surface-2)] disabled:opacity-35 disabled:cursor-not-allowed"
              style={{ color: 'var(--text-2)' }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================================
          0. GUIDE DE DÉMARRAGE (AUTO-MASQUÉ DÈS LA 1RE VENTE)
         ==================================================================== */}
      {!initialLoading && !guideDismissed && !hasAnySales && setupCounts.loaded && (
        <div
          className="nc-card p-5 border"
          style={{
            borderColor: 'var(--accent)',
            backgroundColor: 'var(--surface)',
          }}
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-bold text-base">
                    {isEn ? 'Getting started in 3 steps' : 'Bien démarrer en 3 étapes'}
                  </h2>
                  <span
                    className="text-[11px] font-bold nc-mono px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                  >
                    {(setupCounts.services > 0 ? 1 : 0) + (setupCounts.accounts > 0 ? 1 : 0)}/3
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  {isEn
                    ? 'Follow this exact order to start selling cleanly. This guide disappears after your first sale.'
                    : 'Suis cet ordre précis pour démarrer sans te perdre. Ce guide disparaîtra automatiquement après ta 1ʳᵉ vente.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissGuide}
              title={isEn ? 'Hide guide' : 'Masquer le guide'}
              className="p-1.5 rounded-lg transition hover:bg-[var(--surface-2)] shrink-0"
              style={{ color: 'var(--text-3)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                num: 1,
                done: setupCounts.services > 0,
                title: isEn ? 'Add your services' : 'Ajouter tes services',
                desc:
                  setupCounts.services > 0
                    ? isEn
                      ? `${setupCounts.services} service(s) ready in Stock.`
                      : `${setupCounts.services} service(s) prêt(s) dans Stock.`
                    : isEn
                      ? 'Go to Stock → Services (Netflix, IPTV, Spotify...).'
                      : 'Dans Stock → Services (Netflix, IPTV, Spotify...).',
                to: '/app/inventaire',
                cta: isEn ? 'Open Stock' : 'Aller dans Stock',
              },
              {
                num: 2,
                done: setupCounts.accounts > 0,
                title: isEn ? 'Add a provider account' : 'Ajouter un compte fournisseur',
                desc:
                  setupCounts.accounts > 0
                    ? isEn
                      ? `${setupCounts.accounts} account(s) saved in Stock.`
                      : `${setupCounts.accounts} compte(s) enregistré(s) dans Stock.`
                    : isEn
                      ? 'In Stock → Accounts, click "+ New account" (email, password, screens).'
                      : 'Dans Stock → Comptes, clique sur « + Nouveau compte » (accès + écrans).',
                to: '/app/inventaire',
                cta: isEn ? 'Add an account' : 'Ajouter un compte',
              },
              {
                num: 3,
                done: false,
                title: isEn ? 'Record your 1st Express Sale' : 'Faire ta 1ʳᵉ Vente Express',
                desc: isEn
                  ? 'In Sales → Express Sale, pick the client, collect payment and send WhatsApp access.'
                  : 'Dans Ventes → Vente Express, choisis le client, encaisse et livre sur WhatsApp.',
                to: '/app/ventes',
                cta: isEn ? 'Go to Sales' : 'Aller dans Ventes',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-3.5 rounded-xl border flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: step.done ? 'var(--surface-2)' : 'var(--surface-raised)',
                  borderColor: step.done ? 'var(--border)' : 'var(--border)',
                  opacity: step.done ? 0.85 : 1,
                }}
              >
                <div className="flex items-start gap-2.5">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--success)' }} />
                  ) : (
                    <Circle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-text)' }} />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold ${step.done ? 'line-through' : ''}`}
                      style={{ color: step.done ? 'var(--text-3)' : 'var(--text)' }}
                    >
                      {step.num}. {step.title}
                    </p>
                    <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
                {!step.done && (
                  <Link
                    to={step.to}
                    className="nc-btn nc-btn-ghost text-xs h-8 justify-between px-2.5"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <span>{step.cta}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          1. BENTO KPIs FINANCIERS (4 CARTES)
         ==================================================================== */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity duration-200 ${
          refreshing && !initialLoading ? 'opacity-70' : 'opacity-100'
        }`}
      >
        {/* Bénéfice Net */}
        <div
          className="nc-card p-5 flex flex-col justify-between"
          style={{
            borderLeft: `4px solid ${netProfitPositive ? 'var(--accent)' : 'var(--danger)'}`,
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
              {t('dashboard.netProfit')}
            </span>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                backgroundColor: netProfitPositive ? 'var(--accent-soft)' : 'var(--danger-soft)',
                color: netProfitPositive ? 'var(--accent-text)' : 'var(--danger)',
              }}
            >
              {netProfitPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            </div>
          </div>
          <div className="mt-3">
            <p
              className={`text-2xl font-display font-extrabold nc-num ${blurClass}`}
              style={{ color: netProfitPositive ? 'var(--accent-text)' : 'var(--danger)' }}
            >
              {initialLoading ? '—' : `${(kpis.net_profit || 0).toLocaleString(locale)} ${currency}`}
            </p>
            <p className="text-[11px] mt-1" style={{ color: 'var(--text-3)' }}>
              {kpis.active_subscriptions_count || 0} {t('dashboard.activeSubs').toLowerCase()} •{' '}
              {kpis.renewal_rate || 0}% {isEn ? 'renewals' : 'renouvelés'}
            </p>
          </div>
        </div>

        {/* Cash encaissé */}
        <div className="nc-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
              {t('dashboard.cashCollected')}
            </span>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className={`text-2xl font-display font-extrabold nc-num ${blurClass}`}>
              {initialLoading ? '—' : `${(kpis.cash_collected || 0).toLocaleString(locale)} ${currency}`}
            </p>
            <p className={`text-[11px] mt-1 nc-num ${blurClass}`} style={{ color: 'var(--text-3)' }}>
              {isEn ? 'Billed' : 'Facturé'}: {(kpis.billed_revenue || 0).toLocaleString(locale)} {currency}
            </p>
          </div>
        </div>

        {/* Sorties totales */}
        <div className="nc-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
              {t('dashboard.totalExpenses')}
            </span>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
            >
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className={`text-2xl font-display font-extrabold nc-num ${blurClass}`}>
              {initialLoading ? '—' : `${(kpis.total_expenses || 0).toLocaleString(locale)} ${currency}`}
            </p>
            <p className={`text-[11px] mt-1 nc-num truncate ${blurClass}`} style={{ color: 'var(--text-3)' }}>
              {t('dashboard.accountsCost')}: {(kpis.provider_costs || 0).toLocaleString(locale)} •{' '}
              {t('dashboard.operatingExpenses')}: {(kpis.operating_expenses || 0).toLocaleString(locale)}
            </p>
          </div>
        </div>

        {/* À encaisser (temps réel, toutes périodes confondues) */}
        <Link
          to="/app/ventes?tab=unpaid"
          className="nc-card p-5 flex flex-col justify-between transition hover:border-[var(--warning)]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                {t('dashboard.toCollect')}
              </span>
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-3)' }}
              >
                {isEn ? 'Live' : 'Temps réel'}
              </span>
            </div>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p
              className={`text-2xl font-display font-extrabold nc-num ${blurClass}`}
              style={{ color: (kpis.unpaid_total || 0) > 0 ? 'var(--warning)' : 'var(--text)' }}
            >
              {initialLoading ? '—' : `${(kpis.unpaid_total || 0).toLocaleString(locale)} ${currency}`}
            </p>
            <p className="text-[11px] mt-1 inline-flex items-center gap-1" style={{ color: 'var(--warning)' }}>
              <span>{t('sales.unpaidCount', { count: kpis.unpaid_count || 0 })}</span>
              <ArrowUpRight className="w-3 h-3" />
            </p>
          </div>
        </Link>
      </div>

      {/* ====================================================================
          2. BRIEFING IA DU JOUR (À LA DEMANDE — ZÉRO APPEL AUTO SUR COMPTE VIDE)
         ==================================================================== */}
      <div className="nc-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-sm sm:text-base">{t('dashboard.briefingTitle')}</h2>
              {!briefingOpen && (
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  {!initialLoading && !hasAnySales
                    ? isEn
                      ? 'Record your first sale to unlock Nira’s daily analysis.'
                      : 'Enregistre ta 1ʳᵉ vente pour débloquer l’analyse quotidienne de Nira.'
                    : isEn
                    ? 'On-demand summary of your cash flow, margins, and upcoming renewals.'
                    : 'Résumé à la demande de ta trésorerie, tes marges et tes renouvellements.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!briefingOpen ? (
              <button
                type="button"
                disabled={initialLoading || !hasAnySales}
                onClick={handleOpenBriefing}
                className="nc-btn nc-btn-primary h-9 px-3.5 text-xs disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {!initialLoading && !hasAnySales
                    ? isEn
                      ? 'Available after 1st sale'
                      : 'Disponible dès la 1ʳᵉ vente'
                    : isEn
                    ? 'Show AI briefing'
                    : 'Afficher le débrief IA'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={briefingLoading}
                  onClick={() => fetchBriefing(true)}
                  className="nc-btn nc-btn-ghost h-8 px-2.5 text-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${briefingLoading ? 'animate-spin' : ''}`} />
                  <span>{t('dashboard.refreshBriefing')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBriefingOpen(false)}
                  className="nc-btn nc-btn-ghost h-8 px-2.5 text-xs"
                  style={{ color: 'var(--text-3)' }}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Hide' : 'Masquer'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {briefingOpen && (
          <div className="mt-3">
            {briefingLoading ? (
              <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                {t('dashboard.briefingLoading')}
              </p>
            ) : briefingError ? (
              <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                {briefingError}
              </p>
            ) : briefing?.briefing?.summary_markdown || briefing?.content ? (
              <div
                className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap p-3.5 rounded-xl border ${blurClass}`}
                style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
              >
                {cleanAiText(briefing?.briefing?.summary_markdown || briefing?.content)}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                {t('dashboard.briefingEmpty')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ====================================================================
          3. GRAPHIQUES SYNCHRONISÉS : FLUX / BÉNÉFICE (2/3) + DONUT CANAUX (1/3)
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Graphique principal */}
        <div className="nc-card p-5 lg:col-span-2 min-w-0 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display font-extrabold text-base">{chartHeading}</h2>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-3)' }}>
                {isEn
                  ? 'Click any month on the chart to inspect it in detail'
                  : 'Cliquez sur un mois du graphique pour afficher son détail'}
              </p>
            </div>

            {/* Switch Flux / Bénéfice */}
            <div
              className="inline-flex p-0.5 rounded-lg border"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setChartView('flow')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition"
                style={{
                  backgroundColor: chartView === 'flow' ? 'var(--surface)' : 'transparent',
                  color: chartView === 'flow' ? 'var(--text)' : 'var(--text-3)',
                }}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                {isEn ? 'Cash flow' : 'Flux'}
              </button>
              <button
                type="button"
                onClick={() => setChartView('profit')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition"
                style={{
                  backgroundColor: chartView === 'profit' ? 'var(--surface)' : 'transparent',
                  color: chartView === 'profit' ? 'var(--text)' : 'var(--text-3)',
                }}
              >
                <Activity className="w-3.5 h-3.5" />
                {isEn ? 'Net profit' : 'Bénéfice'}
              </button>
            </div>
          </div>

          {/* Barre de synthèse synchronisée avec la fenêtre du graphique */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border mb-4 text-xs"
            style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-3)' }}>
                  {periodMode === 'global'
                    ? isEn
                      ? 'Total net'
                      : 'Net global'
                    : isEn
                      ? '6-month net'
                      : 'Net (6 mois)'}
                </span>
                <span
                  className={`font-display font-bold nc-num ${blurClass}`}
                  style={{ color: chartTotals.net >= 0 ? 'var(--success)' : 'var(--danger)' }}
                >
                  {chartTotals.net > 0 ? '+' : ''}
                  {chartTotals.net.toLocaleString(locale)} {currency}
                </span>
              </div>
              <div className="h-6 w-px hidden sm:block" style={{ backgroundColor: 'var(--border)' }} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'Avg margin' : 'Marge'}
                </span>
                <span className={`font-display font-bold nc-num ${blurClass}`}>
                  {chartTotals.margin}%
                </span>
              </div>
            </div>

            {chartView === 'flow' && (
              <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-3)' }}>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--chart-1)' }} />
                  {t('dashboard.cashLabel')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--chart-5)' }} />
                  {t('dashboard.outflowsLabel')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} />
                  {t('dashboard.profitLabel')}
                </span>
              </div>
            )}
          </div>

          <div className={`h-72 w-full min-w-0 ${blurClass}`}>
            <ResponsiveContainer width="100%" height={288} minWidth={0}>
              {chartView === 'flow' ? (
                <ComposedChart
                  data={evolution}
                  margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                  onClick={handleChartClick}
                  style={{ cursor: 'pointer' }}
                >
                  <defs>
                    <linearGradient id="ncCashGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.55} />
                    </linearGradient>
                    <linearGradient id="ncOutflowGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-5)" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="var(--chart-5)" stopOpacity={0.5} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--text-3)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={evolution.length > 9 ? 'preserveStartEnd' : 0}
                  />
                  <YAxis
                    tickFormatter={formatAxisAmount}
                    tick={{ fill: 'var(--text-3)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  {hasNegativeProfit && (
                    <ReferenceLine y={0} stroke="var(--text-3)" strokeOpacity={0.5} strokeDasharray="4 4" />
                  )}
                  <Tooltip
                    cursor={{ fill: 'var(--surface-2)', opacity: 0.65 }}
                    content={
                      <CustomFlowTooltip
                        locale={locale}
                        currency={currency}
                        privacyMode={privacyMode}
                        isEn={isEn}
                      />
                    }
                  />
                  <Bar
                    dataKey="cash_collected"
                    name={t('dashboard.cashLabel')}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                    onClick={(entry) => entry?.month && handleSelectMonth(entry.month)}
                  >
                    {evolution.map((entry) => (
                      <Cell
                        key={`cash-${entry.month}`}
                        fill="url(#ncCashGrad)"
                        fillOpacity={periodMode === 'global' || entry.isSelected ? 1 : 0.42}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="total_expenses"
                    name={t('dashboard.outflowsLabel')}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                    onClick={(entry) => entry?.month && handleSelectMonth(entry.month)}
                  >
                    {evolution.map((entry) => (
                      <Cell
                        key={`exp-${entry.month}`}
                        fill="url(#ncOutflowGrad)"
                        fillOpacity={periodMode === 'global' || entry.isSelected ? 1 : 0.42}
                      />
                    ))}
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="net_profit"
                    name={t('dashboard.profitLabel')}
                    stroke="var(--chart-2)"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: 'var(--chart-2)', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: 'var(--chart-2)', stroke: 'var(--surface)', strokeWidth: 2 }}
                  />
                </ComposedChart>
              ) : (
                <AreaChart
                  data={evolution}
                  margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                  onClick={handleChartClick}
                  style={{ cursor: 'pointer' }}
                >
                  <defs>
                    <linearGradient id="ncProfitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--text-3)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={evolution.length > 9 ? 'preserveStartEnd' : 0}
                  />
                  <YAxis
                    tickFormatter={formatAxisAmount}
                    tick={{ fill: 'var(--text-3)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  {hasNegativeProfit && (
                    <ReferenceLine y={0} stroke="var(--danger)" strokeOpacity={0.6} strokeDasharray="4 4" />
                  )}
                  <Tooltip
                    content={
                      <CustomFlowTooltip
                        locale={locale}
                        currency={currency}
                        privacyMode={privacyMode}
                        isEn={isEn}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="net_profit"
                    name={t('dashboard.profitLabel')}
                    stroke="var(--accent)"
                    strokeWidth={2.5}
                    fill="url(#ncProfitAreaGrad)"
                    dot={{ r: 3.5, fill: 'var(--accent)', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: 'var(--accent)', stroke: 'var(--surface)', strokeWidth: 2 }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut : Encaissements par canal (synchronisé avec la période active) */}
        <div className="nc-card p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-extrabold text-base">{t('dashboard.channelsTitle')}</h2>
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-3)' }}>
              {activePeriodLabel}
            </span>
          </div>

          {channelData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <Wallet className="w-7 h-7 mb-2 opacity-40" style={{ color: 'var(--text-3)' }} />
              <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                {isEn ? 'No cash collected on this period.' : 'Aucun encaissement sur cette période.'}
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="relative h-48 w-full min-w-0">
                <ResponsiveContainer width="100%" height={192} minWidth={0}>
                  <PieChart>
                    <Pie
                      data={channelData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={78}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {channelData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <CustomChannelTooltip
                          total={totalChannelsCash}
                          locale={locale}
                          currency={currency}
                          privacyMode={privacyMode}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Total centré dans le Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                  <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-3)' }}>
                    {isEn ? 'Total' : 'Total'}
                  </span>
                  <span className={`font-display font-extrabold text-sm sm:text-base nc-num leading-tight ${blurClass}`}>
                    {formatAxisAmount(totalChannelsCash)}
                  </span>
                  <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                    {currency}
                  </span>
                </div>
              </div>

              {/* Détail par canal avec barres proportionnelles */}
              <div className="space-y-2.5">
                {channelData.map((c) => {
                  const pct = totalChannelsCash > 0 ? Math.round((c.value / totalChannelsCash) * 100) : 0;
                  return (
                    <div key={c.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="truncate font-medium">{c.name}</span>
                        </span>
                        <span className={`nc-num font-semibold shrink-0 ${blurClass}`}>
                          {c.value.toLocaleString(locale)} {currency}{' '}
                          <span style={{ color: 'var(--text-3)' }}>({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          4. ACTIONS PRIORITAIRES (7 JOURS) + RENTABILITÉ SERVICES & COMPTES
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Actions prioritaires (avec relance WhatsApp 1-clic) */}
        <div className="nc-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm sm:text-base flex items-center gap-2">
              <CalendarClock className="w-4 h-4" style={{ color: 'var(--warning)' }} />
              {t('dashboard.urgentActions')}
            </h2>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-3)' }}
            >
              {(data?.accounts_to_renew?.length || 0) + (data?.expiring_soon?.length || 0)}
            </span>
          </div>

          {(data?.expiring_soon?.length || 0) === 0 && (data?.accounts_to_renew?.length || 0) === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--text-3)' }}>
              {t('dashboard.noUrgentActions')}
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {(data?.accounts_to_renew || []).map((acc) => {
                const days = getDaysUntil(acc.next_renewal_date);
                const dayBadge =
                  days < 0
                    ? isEn
                      ? `Late ${Math.abs(days)}d`
                      : `Retard ${Math.abs(days)}j`
                    : days === 0
                      ? t('common.today')
                      : `J-${days}`;

                return (
                  <Link
                    key={`acc-${acc.id}`}
                    to="/app/inventaire"
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition hover:border-[var(--warning)]"
                    style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ServiceLogo name={acc.service?.name} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{acc.label || acc.email}</p>
                        <p className="text-[11px] flex items-center gap-1.5" style={{ color: 'var(--warning)' }}>
                          <span>{t('dashboard.expiringAccountBadge')}</span>
                          <span>•</span>
                          <span>{dayBadge}</span>
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-3)' }} />
                  </Link>
                );
              })}

              {(data?.expiring_soon || []).map((sub) => {
                const days = getDaysUntil(sub.end_date);
                const remaining = Math.max(0, (sub.agreed_price || 0) - (sub.amount_paid || 0));
                const dayBadge =
                  days <= 0 ? t('common.today') : isEn ? `${days}d` : `J-${days}`;

                return (
                  <div
                    key={`sub-${sub.id}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition hover:border-[var(--accent)]"
                    style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                  >
                    <Link to="/app/ventes" className="flex items-center gap-2 min-w-0 flex-1">
                      <ServiceLogo name={sub.service?.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold truncate">{sub.client?.name}</p>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0"
                            style={{
                              backgroundColor: days <= 1 ? 'var(--danger-soft)' : 'var(--warning-soft)',
                              color: days <= 1 ? 'var(--danger)' : 'var(--warning)',
                            }}
                          >
                            {dayBadge}
                          </span>
                        </div>
                        <p className="text-[11px] truncate" style={{ color: 'var(--text-3)' }}>
                          {sub.service?.name}
                          {remaining > 0 ? (
                            <span className={`font-semibold ml-1 ${blurClass}`} style={{ color: 'var(--warning)' }}>
                              • {t('dashboard.unpaidBadge')} ({remaining.toLocaleString(locale)} {currency})
                            </span>
                          ) : (
                            ` • ${new Date(sub.end_date).toLocaleDateString(locale)}`
                          )}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => handleRemindClient(e, sub)}
                      title={
                        remaining > 0
                          ? isEn
                            ? 'Send WhatsApp payment reminder'
                            : 'Relancer cet impayé sur WhatsApp'
                          : isEn
                            ? 'Send WhatsApp renewal reminder'
                            : 'Relancer sur WhatsApp'
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 transition cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isEn ? 'Remind' : 'Relancer'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rentabilité par service */}
        <div className="nc-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm sm:text-base flex items-center gap-2">
              <Layers className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              {t('dashboard.profitByService')}
            </h2>
            <span className="text-[10px] font-medium truncate max-w-[110px]" style={{ color: 'var(--text-3)' }}>
              {activePeriodLabel}
            </span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {(data?.by_service || []).length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-3)' }}>
                {t('common.none')}
              </p>
            ) : (
              (data?.by_service || []).map((srv) => {
                const positive = srv.profit >= 0;
                return (
                  <div
                    key={srv.service_id}
                    className="p-3 rounded-xl border flex items-center justify-between gap-2"
                    style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ServiceLogo name={srv.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{srv.name}</p>
                        <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                          {srv.active_subscriptions} {isEn ? 'active' : 'actif(s)'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-bold nc-num ${blurClass}`}
                        style={{ color: positive ? 'var(--success)' : 'var(--danger)' }}
                      >
                        {positive ? '+' : ''}
                        {srv.profit.toLocaleString(locale)} {currency}
                      </p>
                      <p className={`text-[10px] nc-num ${blurClass}`} style={{ color: 'var(--text-3)' }}>
                        {srv.revenue.toLocaleString(locale)} / -{srv.cost.toLocaleString(locale)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Rentabilité par compte fournisseur (déficitaires en premier) */}
        <div className="nc-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm sm:text-base flex items-center gap-2">
              <Server className="w-4 h-4" style={{ color: 'var(--info)' }} />
              {t('dashboard.profitByAccount')}
            </h2>
            <span className="text-[10px] font-medium truncate max-w-[110px]" style={{ color: 'var(--text-3)' }}>
              {activePeriodLabel}
            </span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {(data?.by_account || []).length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-3)' }}>
                {t('common.none')}
              </p>
            ) : (
              (data?.by_account || []).map((acc) => {
                const positive = acc.profit >= 0;
                return (
                  <div
                    key={acc.account_id}
                    className="p-3 rounded-xl border flex items-center justify-between gap-2"
                    style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ServiceLogo name={acc.service_name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{acc.label}</p>
                        <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                          {acc.active_subscriptions}
                          {acc.total_capacity ? `/${acc.total_capacity}` : ''} {isEn ? 'screens' : 'écrans'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-bold nc-num ${blurClass}`}
                        style={{ color: positive ? 'var(--success)' : 'var(--danger)' }}
                      >
                        {positive ? '+' : ''}
                        {acc.profit.toLocaleString(locale)} {currency}
                      </p>
                      <p className={`text-[10px] nc-num ${blurClass}`} style={{ color: 'var(--text-3)' }}>
                        {acc.revenue.toLocaleString(locale)} / -{acc.cost.toLocaleString(locale)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;