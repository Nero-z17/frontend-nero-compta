// ============================================================================
// frontend/src/pages/Finances.jsx (V2.1)
// Rôle : Espace "Trésorerie & Dépenses" de Nero Compta (/app/finances).
//        - 100 % bilingue FR/EN via useLanguage()
//        - Zéro alert() / window.confirm() (100 % useToast)
//        - Export Excel designé 5 onglets via exportNeroWorkbook (exceljs)
//        - Tiroir latéral avec fond flouté (.nc-drawer-backdrop)
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  Pencil,
  X,
  ReceiptText,
  FileSpreadsheet,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { exportNeroWorkbook } from '../utils/exportExcel';
import PageTabs from '../components/common/PageTabs';

function getCategories(lang) {
  const isEn = lang === 'en';
  return [
    { value: 'FACEBOOK_ADS', label: isEn ? 'Advertising (Ads)' : 'Publicité (Ads)' },
    { value: 'MOBILE_MONEY_FEES', label: isEn ? 'Mobile Money Fees' : 'Frais Mobile Money' },
    { value: 'INTERNET', label: 'Internet / Data' },
    { value: 'GRAPHIC_DESIGN', label: isEn ? 'Design / Graphics' : 'Design / Graphisme' },
    { value: 'OTHER', label: isEn ? 'Other' : 'Autre' },
  ];
}

function getMethodLabels(lang) {
  const isEn = lang === 'en';
  return {
    MTN_MOMO: 'MTN MoMo',
    ORANGE_MONEY: 'Orange Money',
    CASH: isEn ? 'Cash' : 'Espèces',
    CARD: isEn ? 'Card' : 'Carte',
    OTHER: isEn ? 'Other' : 'Autre',
  };
}

const Finances = () => {
  const { user, isDemo } = useAuth();
  const { privacyMode } = useTheme();
  const { lang, t } = useLanguage();
  const { toast, confirm } = useToast();

  const isEn = lang === 'en';
  const locale = isEn ? 'en-US' : 'fr-FR';
  const currency = user?.currency || 'FCFA';
  const blurClass = privacyMode ? 'nc-secret-blur' : '';

  const categories = useMemo(() => getCategories(lang), [lang]);
  const categoryLabels = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.value, c.label])),
    [categories]
  );
  const methodLabels = useMemo(() => getMethodLabels(lang), [lang]);

  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'cashflow'
  const [expenses, setExpenses] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [filterCategory, setFilterCategory] = useState('ALL');

  // Tiroir Ajout / Édition dépense
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    category: 'FACEBOOK_ADS',
    amount: '',
    description: '',
  });

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [expRes, subRes, accRes] = await Promise.all([
        api.get('/expenses'),
        api.get('/subscriptions'),
        api.get('/accounts'),
      ]);
      setExpenses(expRes.data || []);
      setSubscriptions(subRes.data || []);
      setAccounts(accRes.data || []);
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredExpenses = useMemo(() => {
    if (filterCategory === 'ALL') return expenses;
    return expenses.filter((e) => e.category === filterCategory);
  }, [expenses, filterCategory]);

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const groupedByMonth = useMemo(() => {
    const groups = {};
    filteredExpenses.forEach((exp) => {
      const d = new Date(exp.date);
      const raw = d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
      const label = raw.charAt(0).toUpperCase() + raw.slice(1);
      if (!groups[label]) groups[label] = { label, total: 0, items: [] };
      groups[label].items.push(exp);
      groups[label].total += exp.amount;
    });
    return Object.values(groups);
  }, [filteredExpenses, locale]);

  // Journal de caisse unifié (Entrées clients + Sorties fournisseurs + Dépenses)
  const cashflowEntries = useMemo(() => {
    const entries = [];
    subscriptions.forEach((sub) => {
      (sub.payments || []).forEach((p) => {
        entries.push({
          id: `in-${p.id}`,
          type: 'IN',
          date: p.paid_at,
          title: `${sub.client?.name || 'Client'} — ${sub.service?.name || 'Service'}`,
          subtitle: `${methodLabels[p.method] || p.method}${p.reference ? ` · ${p.reference}` : ''}`,
          amount: p.amount,
        });
      });
    });

    accounts.forEach((acc) => {
      (acc.account_payments || []).forEach((ap) => {
        entries.push({
          id: `prov-${ap.id}`,
          type: 'OUT',
          date: ap.paid_at,
          title: `${isEn ? 'Provider' : 'Fournisseur'} — ${acc.label || acc.email}`,
          subtitle: `${acc.service?.name || 'Account'}${ap.payment_method ? ` · ${ap.payment_method}` : ''}`,
          amount: ap.amount,
        });
      });
    });

    expenses.forEach((exp) => {
      entries.push({
        id: `exp-${exp.id}`,
        type: 'OUT',
        date: exp.date,
        title: categoryLabels[exp.category] || exp.category,
        subtitle: exp.description || (isEn ? 'Operating expense' : 'Dépense annexe'),
        amount: exp.amount,
      });
    });

    return entries.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [subscriptions, accounts, expenses, methodLabels, categoryLabels, isEn]);

  const openCreateDrawer = () => {
    setEditingExpense(null);
    setForm({
      date: new Date().toISOString().split('T')[0],
      category: 'FACEBOOK_ADS',
      amount: '',
      description: '',
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (exp) => {
    setEditingExpense(exp);
    setForm({
      date: new Date(exp.date).toISOString().split('T')[0],
      category: exp.category,
      amount: String(exp.amount),
      description: exp.description || '',
    });
    setDrawerOpen(true);
  };

  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    try {
      if (editingExpense) {
        await api.put(`/expenses/${editingExpense.id}`, form);
        toast.success(isEn ? 'Expense updated!' : 'Dépense mise à jour !');
      } else {
        await api.post('/expenses', form);
        toast.success(t('finances.expenseCreated'));
      }
      setDrawerOpen(false);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  const handleDeleteExpense = async (exp) => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    const ok = await confirm({
      title: t('common.delete'),
      message: `${t('finances.confirmDeleteExpense')} (${exp.amount.toLocaleString(locale)} ${currency})`,
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/expenses/${exp.id}`);
      await fetchAll();
      toast.success(isEn ? 'Moved to trash.' : 'Déplacé dans la corbeille.');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      await exportNeroWorkbook({ lang, currency });
      toast.success(isEn ? 'Excel report downloaded!' : 'Rapport Excel téléchargé !');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{t('finances.title')}</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
            {t('finances.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="nc-btn nc-btn-secondary justify-center whitespace-nowrap px-3 text-xs sm:text-sm"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>{exporting ? t('common.loading') : t('finances.exportExcel')}</span>
          </button>
          <button
            type="button"
            disabled={isDemo}
            onClick={openCreateDrawer}
            className="nc-btn nc-btn-primary justify-center whitespace-nowrap px-3 text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t('finances.newExpense')}</span>
          </button>
        </div>
      </div>

      {/* Onglets */}
      <PageTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
            { id: 'expenses', label: t('finances.tabExpenses'), count: expenses.length, icon: TrendingDown },
            { id: 'cashflow', label: isEn ? 'Cash Ledger' : 'Journal de caisse', count: cashflowEntries.length, icon: ReceiptText },
        ]}
      />

      {/* Contenu */}
      {loading ? (
        <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
          {t('common.loading')}
        </div>
      ) : activeTab === 'expenses' ? (
        <div className="space-y-4">
          {/* Barre filtre + total */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="nc-input w-auto text-xs"
            >
              <option value="ALL">{t('common.all')}</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="text-sm font-semibold">
              {t('finances.totalOut')}:{' '}
              <span className={`nc-num font-extrabold ${blurClass}`} style={{ color: 'var(--danger)' }}>
                {totalExpenses.toLocaleString(locale)} {currency}
              </span>
            </div>
          </div>

          {groupedByMonth.length === 0 ? (
            <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              {t('common.none')}
            </div>
          ) : (
            groupedByMonth.map((group) => (
              <div key={group.label} className="nc-card overflow-hidden">
                <div
                  className="px-4 py-3 border-b flex items-center justify-between"
                  style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                >
                  <span className="font-display font-bold text-sm">{group.label}</span>
                  <span className={`text-xs font-bold nc-num ${blurClass}`} style={{ color: 'var(--danger)' }}>
                    -{group.total.toLocaleString(locale)} {currency}
                  </span>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {group.items.map((exp) => (
                    <div key={exp.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {categoryLabels[exp.category] || exp.category}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-3)' }}>
                          {new Date(exp.date).toLocaleDateString(locale)}
                          {exp.description ? ` · ${exp.description}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-sm font-bold nc-num ${blurClass}`} style={{ color: 'var(--danger)' }}>
                          -{exp.amount.toLocaleString(locale)} {currency}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditDrawer(exp)}
                          className="nc-btn nc-btn-ghost h-8 px-2"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp)}
                          className="nc-btn nc-btn-ghost h-8 px-2"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Journal de caisse unifié */
        <div className="nc-card divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          {cashflowEntries.length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              {t('common.none')}
            </div>
          ) : (
            cashflowEntries.map((entry) => {
              const isIn = entry.type === 'IN';
              return (
                <div key={entry.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isIn ? 'var(--success-soft)' : 'var(--danger-soft)',
                        color: isIn ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {isIn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{entry.title}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-3)' }}>
                        {new Date(entry.date).toLocaleDateString(locale)} · {entry.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold nc-num shrink-0 ${blurClass}`}
                    style={{ color: isIn ? 'var(--success)' : 'var(--danger)' }}
                  >
                    {isIn ? '+' : '-'}
                    {entry.amount.toLocaleString(locale)} {currency}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tiroir Ajout / Édition Dépense (fond flouté) */}
      {drawerOpen && (
        <div className="nc-drawer-backdrop fixed inset-0 z-[90] flex justify-end" onClick={() => setDrawerOpen(false)}>
          <div className="nc-drawer-panel w-full max-w-md h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-display font-extrabold text-lg">
                {editingExpense ? t('common.edit') : t('finances.newExpense')}
              </h2>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitExpense} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('common.date')} *</label>
                <input
                  type="date"
                  required
                  className="nc-input"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('finances.category')} *</label>
                <select
                  className="nc-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t('common.amount')} ({currency}) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  className="nc-input"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  className="nc-input"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <button type="submit" className="nc-btn nc-btn-primary w-full h-11">
                {t('common.save')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Finances;