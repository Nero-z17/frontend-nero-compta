// ============================================================================
// frontend/src/pages/Inventory.jsx (V2.1)
// Rôle : Espace "Services & Comptes" complet de Nero Compta V2 :
//        - Vrais logos des plateformes (catalogue intégré + URL personnalisée)
//        - CRUD complet (Création + Modification + Soft Delete) sur Services,
//          Tarifs, Comptes fournisseurs et Profils/Écrans
//        - Duplication rapide d'un compte (pour créer plusieurs comptes vite)
//        - Renouvellement intelligent (mis en avant uniquement à <= 7j) +
//          bouton groupé "Tout renouveler"
//        - Swap rapide d'un écran entier vers un autre écran
//        - 100 % Toasts / Modale de confirmation designée + Bilingue FR / EN
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  Copy,
  CopyPlus,
  Check,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Pencil,
  ArrowLeftRight,
  Monitor,
  Layers,
  KeyRound,
  CreditCard,
  X,
  MessageCircle,
  AlertTriangle,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import ServiceLogo, { PRESET_SERVICE_LOGOS } from '../components/common/ServiceLogo';
import PageTabs from '../components/common/PageTabs';

/**
 * Calcule le nombre de jours restants avant la prochaine échéance d'un compte.
 * Retourne null si pas de date ou compte non actif.
 */
function getDaysUntilRenewal(account) {
  if (account.status !== 'ACTIVE' || !account.next_renewal_date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(account.next_renewal_date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

/**
 * Incrémente intelligemment un libellé lors d'une duplication :
 * "Netflix #1" -> "Netflix #2", "Prime" -> "Prime #2".
 */
function buildDuplicatedLabel(label = '') {
  if (!label) return '';
  const match = label.match(/^(.*?)(\d+)$/);
  if (match) {
    return `${match[1]}${parseInt(match[2], 10) + 1}`;
  }
  return `${label} #2`;
}

const Inventory = () => {
  const { user, isDemo } = useAuth();
  const { privacyMode } = useTheme();
  const { toast, confirm } = useToast();
  const { lang } = useLanguage();

  const isEn = lang === 'en';
  const locale = isEn ? 'en-US' : 'fr-FR';
  const currency = user?.currency || 'FCFA';
  const blurClass = privacyMode ? 'nc-secret-blur' : '';

  const [activeTab, setActiveTab] = useState('accounts'); // 'accounts' | 'services'
  const [services, setServices] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [batchRenewing, setBatchRenewing] = useState(false);

  // Filtres
  const [filterServiceId, setFilterServiceId] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Révélation mots de passe & feedback copie
  const [revealedIds, setRevealedIds] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  // Modales (création ET édition gérées proprement)
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [planModalState, setPlanModalState] = useState(null); // { service, editingPlan? }

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  const [profileModalState, setProfileModalState] = useState(null); // { account, editingProfile? }

  const [swapSource, setSwapSource] = useState(null);
  const [swapResult, setSwapResult] = useState(null);
  const [swapTargetProfileId, setSwapTargetProfileId] = useState('');

  // Formulaires
  const [serviceForm, setServiceForm] = useState({
    name: '',
    type: 'ACCOUNT_BASED',
    color: '#0C8C45',
    icon_url: '',
    default_slots_per_profile: '2',
  });
  const [planForm, setPlanForm] = useState({
    name: '',
    duration_value: '1',
    duration_unit: 'MONTHS',
    default_price: '',
    default_cost: '',
  });
  const [accountForm, setAccountForm] = useState({
    service_id: '',
    label: '',
    email: '',
    password: '',
    gmail_password: '',
    card_info: '',
    default_cost: '',
    start_date: new Date().toISOString().split('T')[0],
    notes: '',
    create_initial_payment: true,
  });
  const [profileForm, setProfileForm] = useState({ name: '', pin_code: '', max_slots: '' });

  // Chargement initial
  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [srvRes, accRes] = await Promise.all([api.get('/services'), api.get('/accounts')]);
      setServices(srvRes.data || []);
      setAccounts(accRes.data || []);
    } catch (err) {
      toast.error(isEn ? 'Failed to load inventory.' : "Erreur lors du chargement de l'inventaire.");
    } finally {
      setLoading(false);
    }
  }, [isEn, toast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleCopy = (key, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.info(isEn ? 'Copied to clipboard' : 'Copié dans le presse-papiers');
    setTimeout(() => setCopiedKey(''), 1500);
  };

  // Comptes actifs arrivant à échéance dans <= 7 jours (pour le renouvellement intelligent)
  const dueAccounts = useMemo(
    () =>
      accounts.filter((acc) => {
        const d = getDaysUntilRenewal(acc);
        return d !== null && d <= 7;
      }),
    [accounts]
  );

  const accountBasedServices = services.filter((s) => s.type === 'ACCOUNT_BASED');

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const digitsSearch = searchQuery.replace(/\D/g, '');

  const filteredAccounts = accounts.filter((acc) => {
    if (filterServiceId !== 'ALL' && acc.service_id !== filterServiceId) return false;
    if (!normalizedSearch && filterStatus !== 'ALL' && acc.status !== filterStatus) return false;
    if (!normalizedSearch) return true;

    const haystacks = [
      acc.label,
      acc.email,
      acc.service?.name,
      acc.card_info,
      acc.notes,
      ...(acc.profiles || []).flatMap((p) => [p.name, p.pin_code]),
    ];
    if (haystacks.some((val) => String(val || '').toLowerCase().includes(normalizedSearch))) {
      return true;
    }
    if (digitsSearch.length > 0) {
      const cardDigits = String(acc.card_info || '').replace(/\D/g, '');
      if (cardDigits.includes(digitsSearch)) return true;
    }
    return false;
  });

  // --- OUVERTURE MODALES SERVICE (Créer / Modifier) ---
  const openCreateService = () => {
    setEditingService(null);
    setServiceForm({ name: '', type: 'ACCOUNT_BASED', color: '#0C8C45', icon_url: '', default_slots_per_profile: '2' });
    setShowServiceModal(true);
  };

  const openEditService = (srv) => {
    setEditingService(srv);
    setServiceForm({
      name: srv.name,
      type: srv.type,
      color: srv.color || '#0C8C45',
      icon_url: srv.icon_url || '',
      default_slots_per_profile: srv.default_slots_per_profile ? String(srv.default_slots_per_profile) : '',
    });
    setShowServiceModal(true);
  };

  const handleSubmitService = async (e) => {
    e.preventDefault();
    try {
      if (editingService) {
        await api.put(`/services/${editingService.id}`, serviceForm);
        toast.success(isEn ? 'Service updated.' : 'Service mis à jour.');
      } else {
        await api.post('/services', serviceForm);
        toast.success(isEn ? 'Service created.' : 'Service créé.');
      }
      setShowServiceModal(false);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || (isEn ? 'Error saving service.' : 'Erreur lors de la sauvegarde.'));
    }
  };

  const handleDeleteService = async (srv) => {
    const ok = await confirm({
      title: isEn ? `Move "${srv.name}" to trash?` : `Mettre "${srv.name}" à la corbeille ?`,
      message: isEn
        ? 'Your past financial history stays intact and you can restore it anytime.'
        : 'Votre historique financier reste intact et vous pourrez le restaurer à tout moment.',
      confirmLabel: isEn ? 'Move to trash' : 'Mettre en corbeille',
      cancelLabel: isEn ? 'Cancel' : 'Annuler',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/services/${srv.id}`);
      toast.success(isEn ? 'Service moved to trash.' : 'Service déplacé dans la corbeille.');
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur.');
    }
  };

  // --- TARIFS (Créer / Modifier / Supprimer) ---
  const openPlanModal = (service, editingPlan = null) => {
    setPlanModalState({ service, editingPlan });
    if (editingPlan) {
      setPlanForm({
        name: editingPlan.name,
        duration_value: String(editingPlan.duration_value),
        duration_unit: editingPlan.duration_unit,
        default_price: String(editingPlan.default_price),
        default_cost: editingPlan.default_cost !== null && editingPlan.default_cost !== undefined ? String(editingPlan.default_cost) : '',
      });
    } else {
      setPlanForm({ name: '', duration_value: '1', duration_unit: 'MONTHS', default_price: '', default_cost: '' });
    }
  };

  const handleSubmitPlan = async (e) => {
    e.preventDefault();
    try {
      if (planModalState.editingPlan) {
        await api.put(`/services/plans/${planModalState.editingPlan.id}`, planForm);
        toast.success(isEn ? 'Plan updated.' : 'Tarif modifié.');
      } else {
        await api.post(`/services/${planModalState.service.id}/plans`, planForm);
        toast.success(isEn ? 'Plan added.' : 'Tarif ajouté.');
      }
      setPlanModalState(null);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur tarif.');
    }
  };

  const handleDeletePlan = async (planId) => {
    try {
      await api.delete(`/services/plans/${planId}`);
      toast.info(isEn ? 'Plan moved to trash.' : 'Tarif mis à la corbeille.');
      await fetchAll();
    } catch (err) {
      toast.error('Erreur suppression tarif.');
    }
  };

  // --- COMPTES FOURNISSEURS (Créer / Modifier / Dupliquer / Pause / Renouveler) ---
  const openCreateAccount = () => {
    setEditingAccount(null);
    setAccountForm({
      service_id: accountBasedServices[0]?.id || '',
      label: '',
      email: '',
      password: '',
      gmail_password: '',
      card_info: '',
      default_cost: '',
      start_date: new Date().toISOString().split('T')[0],
      notes: '',
      create_initial_payment: true,
    });
    setShowAccountModal(true);
  };

  const openEditAccount = (acc) => {
    setEditingAccount(acc);
    setAccountForm({
      service_id: acc.service_id,
      label: acc.label || '',
      email: acc.email,
      password: acc.password || '',
      gmail_password: acc.gmail_password || '',
      card_info: acc.card_info || '',
      default_cost: String(acc.default_cost),
      start_date: acc.next_renewal_date ? new Date(acc.next_renewal_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      notes: acc.notes || '',
      create_initial_payment: false,
    });
    setShowAccountModal(true);
  };

  /**
   * Duplique un compte existant : pré-remplit service, coût, carte, Gmail et
   * incrémente le libellé pour enchaîner plusieurs comptes très vite.
   */
  const openDuplicateAccount = (acc) => {
    setEditingAccount(null);
    setAccountForm({
      service_id: acc.service_id,
      label: buildDuplicatedLabel(acc.label || acc.service?.name),
      email: '', // Laissé vide volontairement pour éviter les doublons d'email
      password: acc.password || '',
      gmail_password: acc.gmail_password || '',
      card_info: acc.card_info || '',
      default_cost: String(acc.default_cost),
      start_date: new Date().toISOString().split('T')[0],
      notes: acc.notes || '',
      create_initial_payment: true,
    });
    setShowAccountModal(true);
    toast.info(isEn ? 'Account pre-filled. Just enter the new email.' : 'Infos pré-remplies : renseignez juste le nouvel email.');
  };

  const handleSubmitAccount = async (e) => {
    e.preventDefault();
    try {
      if (editingAccount) {
        await api.put(`/accounts/${editingAccount.id}`, {
          label: accountForm.label,
          email: accountForm.email,
          password: accountForm.password,
          gmail_password: accountForm.gmail_password,
          card_info: accountForm.card_info,
          default_cost: accountForm.default_cost,
          next_renewal_date: accountForm.start_date,
          notes: accountForm.notes,
        });
        toast.success(isEn ? 'Account updated.' : 'Compte mis à jour.');
      } else {
        await api.post('/accounts', accountForm);
        toast.success(isEn ? 'Account saved in vault.' : 'Compte enregistré dans le coffre-fort.');
      }
      setShowAccountModal(false);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || (isEn ? 'Error saving account.' : 'Erreur enregistrement compte.'));
    }
  };

  const handleTogglePause = async (acc) => {
    const nextStatus = acc.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
    try {
      await api.patch(`/accounts/${acc.id}/status`, { status: nextStatus });
      toast.success(
        nextStatus === 'PAUSED'
          ? isEn ? 'Account paused.' : 'Compte mis en pause.'
          : isEn ? 'Account resumed.' : 'Compte réactivé.'
      );
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur statut.');
    }
  };

  const handleRenewAccount = async (acc) => {
    const isUnpaid =
      acc.status === 'PAUSED' &&
      (!acc.account_payments || acc.account_payments.length === 0) &&
      !acc.next_renewal_date;

    const ok = await confirm({
      title: isUnpaid
        ? isEn ? 'Pay & Activate account?' : 'Payer et activer ce compte ?'
        : isEn ? 'Renew provider account?' : 'Renouveler ce compte fournisseur ?',
      message: isEn
        ? `Record ${acc.default_cost.toLocaleString(locale)} ${currency} payment for "${acc.label || acc.email}" and activate for 1 month?`
        : `Enregistrer le paiement de ${acc.default_cost.toLocaleString(locale)} ${currency} pour "${acc.label || acc.email}" (valide 1 mois) ?`,
      confirmLabel: isUnpaid ? (isEn ? 'Pay & Activate' : 'Payer & Activer') : (isEn ? 'Renew' : 'Renouveler'),
      cancelLabel: isEn ? 'Cancel' : 'Annuler',
    });
    if (!ok) return;

    try {
      await api.post(`/accounts/${acc.id}/renew`, { amount: acc.default_cost, months: 1 });
      toast.success(
        isUnpaid
          ? isEn ? 'Account paid and activated!' : 'Compte payé et activé !'
          : isEn ? 'Account renewed!' : 'Compte renouvelé et paiement enregistré.'
      );
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur renouvellement.');
    }
  };

  const handleRenewAllDue = async () => {
    const totalCost = dueAccounts.reduce((s, a) => s + a.default_cost, 0);
    const ok = await confirm({
      title: isEn ? `Renew all ${dueAccounts.length} due accounts?` : `Tout renouveler (${dueAccounts.length} comptes) ?`,
      message: isEn
        ? `Total provider outflow: ${totalCost.toLocaleString(locale)} ${currency}. Each account will be extended by 1 month.`
        : `Montant total fournisseur : ${totalCost.toLocaleString(locale)} ${currency}. Chaque compte sera décalé d'1 mois.`,
      confirmLabel: isEn ? 'Renew all' : 'Tout renouveler',
      cancelLabel: isEn ? 'Cancel' : 'Annuler',
    });
    if (!ok) return;

    try {
      setBatchRenewing(true);
      const res = await api.post('/accounts/renew-batch', {
        account_ids: dueAccounts.map((a) => a.id),
      });
      toast.success(res.data.message);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur renouvellement groupé.');
    } finally {
      setBatchRenewing(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    const ok = await confirm({
      title: isEn ? 'Move account to trash?' : 'Mettre ce compte à la corbeille ?',
      message: isEn
        ? `"${acc.label || acc.email}" will be moved to trash. Past revenue and payments remain untouched.`
        : `"${acc.label || acc.email}" sera déplacé dans la corbeille. Votre historique comptable reste intact.`,
      confirmLabel: isEn ? 'Move to trash' : 'Mettre en corbeille',
      cancelLabel: isEn ? 'Cancel' : 'Annuler',
      danger: true,
    });
    if (!ok) return;

    try {
      await api.delete(`/accounts/${acc.id}`);
      toast.success(isEn ? 'Account moved to trash.' : 'Compte déplacé dans la corbeille.');
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur suppression.');
    }
  };

  // --- PROFILS (Créer / Modifier / Supprimer) & SWAP ---
  const openProfileModal = (account, editingProfile = null) => {
    setProfileModalState({ account, editingProfile });
    if (editingProfile) {
      setProfileForm({
        name: editingProfile.name,
        pin_code: editingProfile.pin_code || '',
        max_slots: editingProfile.max_slots ? String(editingProfile.max_slots) : '',
      });
    } else {
      setProfileForm({ name: '', pin_code: '', max_slots: '' });
    }
  };

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    try {
      if (profileModalState.editingProfile) {
        await api.put(`/accounts/profiles/${profileModalState.editingProfile.id}`, profileForm);
        toast.success(isEn ? 'Profile updated.' : 'Écran modifié.');
      } else {
        await api.post(`/accounts/${profileModalState.account.id}/profiles`, profileForm);
        toast.success(isEn ? 'Profile created.' : 'Écran créé.');
      }
      setProfileModalState(null);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur profil.');
    }
  };

  const handleDeleteProfile = async (prof) => {
    const ok = await confirm({
      title: isEn ? `Delete profile "${prof.name}"?` : `Mettre l'écran "${prof.name}" à la corbeille ?`,
      confirmLabel: isEn ? 'Delete' : 'Supprimer',
      cancelLabel: isEn ? 'Cancel' : 'Annuler',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/accounts/profiles/${prof.id}`);
      toast.info(isEn ? 'Profile moved to trash.' : 'Écran mis en corbeille.');
      await fetchAll();
    } catch (err) {
      toast.error('Erreur suppression profil.');
    }
  };

  const handleExecuteSwap = async (e) => {
    e.preventDefault();
    if (!swapTargetProfileId) return;
    try {
      const res = await api.post(`/accounts/profiles/${swapSource.profile.id}/swap`, {
        target_profile_id: swapTargetProfileId,
      });
      setSwapResult(res.data);
      setSwapTargetProfileId('');
      toast.success(res.data.message);
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur migration.');
    }
  };

  const swapCandidates = swapSource
    ? accounts
        .filter((a) => a.service_id === swapSource.account.service_id && a.status === 'ACTIVE')
        .flatMap((a) =>
          (a.profiles || [])
            .filter((p) => p.id !== swapSource.profile.id)
            .map((p) => ({
              id: p.id,
              label: `${a.label || a.email} — ${p.name} (${p._count?.subscriptions || 0}${p.max_slots ? `/${p.max_slots}` : ''})`,
            }))
        )
    : [];

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
            {isEn ? 'Services & Accounts' : 'Services & Comptes'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
            {isEn
              ? 'AES-256 vault, screen capacity monitoring and dynamic service catalog'
              : 'Coffre-fort chiffré AES-256, écrans surchargés et catalogue de services'}
          </p>
        </div>

        <div className="w-full sm:w-auto shrink-0">
          {activeTab === 'accounts' ? (
            <button
              type="button"
              disabled={isDemo || accountBasedServices.length === 0}
              onClick={openCreateAccount}
              className="nc-btn nc-btn-primary w-full sm:w-auto justify-center whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'New account' : 'Nouveau compte'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isDemo}
              onClick={openCreateService}
              className="nc-btn nc-btn-primary w-full sm:w-auto justify-center whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'New service' : 'Nouveau service'}
            </button>
          )}
        </div>
      </div>

      {/* Onglets */}
      <PageTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
            { id: 'accounts', label: isEn ? 'Provider accounts' : 'Comptes fournisseurs', count: accounts.length, icon: KeyRound },
            { id: 'services', label: isEn ? 'Service catalog' : 'Catalogue services', count: services.length, icon: Layers },
        ]}
      />

      {/* ====================================================================
          ONGLET 1 : COMPTES & ÉCRANS
         ==================================================================== */}
      {activeTab === 'accounts' && (
        <div className="space-y-4">
          {/* Bandeau intelligent "Tout renouveler" affiché UNIQUEMENT quand des comptes arrivent à échéance */}
          {dueAccounts.length > 0 && (
            <div
              className="nc-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderLeft: '4px solid var(--warning)' }}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: 'var(--warning)' }} />
                <div>
                  <p className="text-sm font-bold">
                    {dueAccounts.length}{' '}
                    {isEn ? 'account(s) due for renewal (≤ 7 days)' : 'compte(s) arrivent à échéance (≤ 7 jours)'}
                  </p>
                  <p className={`text-xs ${blurClass}`} style={{ color: 'var(--text-3)' }}>
                    {isEn ? 'Estimated total:' : 'Total estimé :'}{' '}
                    {dueAccounts.reduce((s, a) => s + a.default_cost, 0).toLocaleString(locale)} {currency}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDemo || batchRenewing}
                onClick={handleRenewAllDue}
                className="nc-btn nc-btn-primary h-9 px-4 text-xs shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${batchRenewing ? 'animate-spin' : ''}`} />
                {isEn ? 'Renew all due' : 'Tout renouveler'}
              </button>
            </div>
          )}

          {/* Recherche & Filtres (alignement net PC & mobile) */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-3)' }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Search account, email, service, card, profile...'
                      : 'Chercher compte, email, service, carte, profil...'
                  }
                  className="nc-input h-10 pl-9 pr-8 text-xs sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:opacity-80"
                    style={{ color: 'var(--text-3)' }}
                    aria-label={isEn ? 'Clear search' : 'Effacer la recherche'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={filterServiceId}
                onChange={(e) => setFilterServiceId(e.target.value)}
                className="nc-input h-10 w-full sm:w-auto sm:min-w-[165px] text-xs font-medium shrink-0"
              >
                <option value="ALL">{isEn ? 'All services' : 'Tous les services'}</option>
                {accountBasedServices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-4 sm:flex sm:items-center gap-1.5 shrink-0">
              {['ALL', 'ACTIVE', 'PAUSED', 'EXPIRED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className="h-9 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-semibold border transition text-center whitespace-nowrap"
                  style={{
                    backgroundColor: filterStatus === st ? 'var(--accent-soft)' : 'var(--surface)',
                    color: filterStatus === st ? 'var(--accent-text)' : 'var(--text-2)',
                    borderColor: filterStatus === st ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  {st === 'ALL'
                    ? isEn ? 'All' : 'Tous'
                    : st === 'ACTIVE'
                      ? isEn ? 'Active' : 'Actifs'
                      : st === 'PAUSED'
                        ? isEn ? 'Paused' : 'En pause'
                        : isEn ? 'Expired' : 'Expirés'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="h-64 rounded-2xl" style={{ backgroundColor: 'var(--skeleton-a)' }} />
              ))}
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              {isEn ? 'No provider accounts found.' : 'Aucun compte fournisseur trouvé.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredAccounts.map((acc) => {
                const isRevealed = Boolean(revealedIds[acc.id]) && !privacyMode;
                const daysLeft = getDaysUntilRenewal(acc);
                const isDueSoon = daysLeft !== null && daysLeft <= 7;
                const isUnpaidAccount =
                  acc.status === 'PAUSED' &&
                  (!acc.account_payments || acc.account_payments.length === 0) &&
                  !acc.next_renewal_date;

                const statusBadge =
                  acc.status === 'ACTIVE'
                    ? { bg: 'var(--success-soft)', color: 'var(--success)', label: isEn ? 'Active' : 'Actif' }
                    : isUnpaidAccount
                      ? { bg: 'var(--danger-soft)', color: 'var(--danger)', label: isEn ? 'Unpaid' : 'Non payé' }
                      : acc.status === 'PAUSED'
                        ? { bg: 'var(--warning-soft)', color: 'var(--warning)', label: isEn ? 'Paused' : 'En pause' }
                        : { bg: 'var(--danger-soft)', color: 'var(--danger)', label: isEn ? 'Expired' : 'Expiré' };

                return (
                  <div key={acc.id} className="nc-card-pro p-5 flex flex-col gap-4">
                    {/* En-tête carte compte avec VRAI LOGO du service */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ServiceLogo name={acc.service?.name} iconUrl={acc.service?.icon_url} size="lg" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-3)' }}>
                              {acc.service?.name}
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{ backgroundColor: statusBadge.bg, color: statusBadge.color }}
                            >
                              {statusBadge.label}
                            </span>
                            {isDueSoon && (
                              <span
                                className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                                style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                              >
                                {daysLeft <= 0
                                  ? isEn ? 'Due now' : 'Échéance dépassée'
                                  : isEn ? `Due in ${daysLeft}d` : `Éch. J-${daysLeft}`}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-base sm:text-lg mt-0.5 truncate">
                            {acc.label || acc.email}
                          </h3>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className={`nc-num font-bold text-sm ${blurClass}`}>
                          {acc.default_cost.toLocaleString(locale)} {currency}
                        </p>
                        {acc.next_renewal_date && acc.status === 'ACTIVE' && (
                          <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                            {new Date(acc.next_renewal_date).toLocaleDateString(locale)}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Coffre-fort identifiants */}
                    <div
                      className="p-3.5 rounded-xl space-y-2 text-xs nc-mono border"
                      style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{acc.email}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`${acc.id}-email`, acc.email)}
                          style={{ color: 'var(--text-3)' }}
                        >
                          {copiedKey === `${acc.id}-email` ? (
                            <Check className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className={isRevealed ? '' : 'tracking-widest'}>
                          {isRevealed ? acc.password : '••••••••••••'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRevealedIds((p) => ({ ...p, [acc.id]: !p[acc.id] }))}
                            style={{ color: 'var(--text-3)' }}
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(`${acc.id}-pwd`, acc.password)}
                            style={{ color: 'var(--text-3)' }}
                          >
                            {copiedKey === `${acc.id}-pwd` ? (
                              <Check className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {(acc.gmail_password || acc.card_info) && (
                        <div className="pt-2 border-t flex flex-wrap gap-3 text-[11px]" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
                          {acc.gmail_password && <span>Gmail: {isRevealed ? acc.gmail_password : '••••••'}</span>}
                          {acc.card_info && (
                            <span className="inline-flex items-center gap-1">
                              <CreditCard className="w-3 h-3" />
                              {isRevealed ? acc.card_info : '•••• ••••'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Écrans / Profils */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-3)' }}>
                          {isEn ? `Screens (${acc.profiles?.length || 0})` : `Écrans (${acc.profiles?.length || 0})`}
                        </span>
                        <button
                          type="button"
                          disabled={isDemo}
                          onClick={() => openProfileModal(acc)}
                          className="text-xs font-semibold inline-flex items-center gap-1"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {isEn ? 'Add screen' : 'Ajouter un écran'}
                        </button>
                      </div>

                      {!acc.profiles || acc.profiles.length === 0 ? (
                        <p className="text-xs italic" style={{ color: 'var(--text-3)' }}>
                          {isEn ? 'No screen configured yet.' : 'Aucun écran configuré.'}
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {acc.profiles.map((prof) => {
                            const activeCount = prof._count?.subscriptions || 0;
                            const max = prof.max_slots;
                            const isOverloaded = max && activeCount > max;
                            const isFull = max && activeCount === max;

                            return (
                              <div
                                key={prof.id}
                                className="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
                                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Monitor className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-3)' }} />
                                  <span className="font-semibold truncate">{prof.name}</span>
                                  {prof.pin_code && (
                                    <span
                                      className="nc-mono px-1.5 py-0.5 rounded text-[10px]"
                                      style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                                    >
                                      PIN {prof.pin_code}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[11px] font-bold nc-num"
                                    style={{
                                      backgroundColor: isOverloaded ? 'var(--danger-soft)' : isFull ? 'var(--warning-soft)' : 'var(--success-soft)',
                                      color: isOverloaded ? 'var(--danger)' : isFull ? 'var(--warning)' : 'var(--success)',
                                    }}
                                  >
                                    {activeCount}
                                    {max ? `/${max}` : ''}
                                  </span>

                                  {activeCount > 0 && (
                                    <button
                                      type="button"
                                      disabled={isDemo}
                                      onClick={() => {
                                        setSwapSource({ account: acc, profile: prof });
                                        setSwapResult(null);
                                      }}
                                      title={isEn ? 'Swap all clients to another screen' : 'Migrer tous les clients vers un autre écran'}
                                      className="p-1.5 rounded-lg"
                                      style={{ color: 'var(--info)' }}
                                    >
                                      <ArrowLeftRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    disabled={isDemo}
                                    onClick={() => openProfileModal(acc, prof)}
                                    title={isEn ? 'Edit screen' : "Modifier l'écran"}
                                    className="p-1.5 rounded-lg"
                                    style={{ color: 'var(--text-3)' }}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isDemo}
                                    onClick={() => handleDeleteProfile(prof)}
                                    className="p-1.5 rounded-lg"
                                    style={{ color: 'var(--text-3)' }}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Détection d'un compte créé sans paiement initial */}
                    {(() => {

                      return (
                        <div
                          className="pt-3 border-t flex flex-wrap items-center gap-1.5 mt-auto"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          {isUnpaidAccount ? (
                            <button
                              type="button"
                              disabled={isDemo}
                              onClick={() => handleRenewAccount(acc)}
                              className="nc-btn nc-btn-primary h-8 px-3 text-xs"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              {isEn ? 'Pay & Activate' : 'Payer & Activer'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isDemo}
                              onClick={() => handleRenewAccount(acc)}
                              className={`nc-btn h-8 px-3 text-xs ${
                                isDueSoon || acc.status === 'EXPIRED' ? 'nc-btn-primary' : 'nc-btn-secondary'
                              }`}
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              {isEn ? 'Renew' : 'Renouveler'}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isDemo}
                            onClick={() => openEditAccount(acc)}
                            className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs"
                            title={isEn ? 'Edit account' : 'Modifier le compte'}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{isEn ? 'Edit' : 'Modifier'}</span>
                          </button>

                          {/* Pause / Reprendre uniquement sur un compte actif ou en pause (jamais sur un expiré/impayé) */}
                          {!isUnpaidAccount && acc.status !== 'EXPIRED' && (
                            <button
                              type="button"
                              disabled={isDemo}
                              onClick={() => handleTogglePause(acc)}
                              className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs"
                              title={acc.status === 'PAUSED' ? (isEn ? 'Resume' : 'Reprendre') : (isEn ? 'Pause' : 'Mettre en pause')}
                            >
                              {acc.status === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isDemo}
                            onClick={() => openDuplicateAccount(acc)}
                            className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs"
                            title={isEn ? 'Duplicate this account' : 'Dupliquer ce compte'}
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isDemo}
                            onClick={() => handleDeleteAccount(acc)}
                            className="nc-btn nc-btn-ghost h-8 px-2 text-xs ml-auto"
                            style={{ color: 'var(--danger)' }}
                            title={isEn ? 'Move to trash' : 'Corbeille'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          ONGLET 2 : SERVICES DYNAMIQUES & TARIFS
         ==================================================================== */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((srv) => (
            <div key={srv.id} className="nc-card-pro p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ServiceLogo name={srv.name} iconUrl={srv.icon_url} size="lg" />
                  <div>
                    <h3 className="font-display font-bold text-base">{srv.name}</h3>
                    <span
                      className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full mt-0.5"
                      style={{
                        backgroundColor: srv.type === 'DIRECT' ? 'var(--info-soft)' : 'var(--accent-soft)',
                        color: srv.type === 'DIRECT' ? 'var(--info)' : 'var(--accent-text)',
                      }}
                    >
                      {srv.type === 'DIRECT'
                        ? isEn ? 'Direct Service (no account)' : 'Service Direct (sans compte)'
                        : isEn ? 'Accounts & Screens' : 'Comptes & Écrans'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isDemo}
                    onClick={() => openEditService(srv)}
                    className="p-1.5 rounded-lg"
                    style={{ color: 'var(--text-3)' }}
                    title={isEn ? 'Edit service' : 'Modifier le service'}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isDemo}
                    onClick={() => handleDeleteService(srv)}
                    className="p-1.5 rounded-lg"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-3)' }}>
                    {isEn ? `Plans (${srv.plans?.length || 0})` : `Tarifs (${srv.plans?.length || 0})`}
                  </span>
                  <button
                    type="button"
                    disabled={isDemo}
                    onClick={() => openPlanModal(srv)}
                    className="text-xs font-semibold inline-flex items-center gap-1"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isEn ? 'Add plan' : 'Ajouter un tarif'}
                  </button>
                </div>

                {!srv.plans || srv.plans.length === 0 ? (
                  <p className="text-xs italic" style={{ color: 'var(--text-3)' }}>
                    {isEn ? 'No plan configured.' : 'Aucun tarif configuré.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {srv.plans.map((plan) => (
                      <div
                        key={plan.id}
                        className="px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs"
                        style={{ backgroundColor: 'var(--surface-2)' }}
                      >
                        <div>
                          <span className="font-semibold">{plan.name}</span>
                          <span className="ml-2" style={{ color: 'var(--text-3)' }}>
                            ({plan.duration_value}{' '}
                            {plan.duration_unit === 'DAYS' ? (isEn ? 'day(s)' : 'jour(s)') : isEn ? 'mo' : 'mois'})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`nc-num font-bold ${blurClass}`}>
                            {plan.default_price.toLocaleString(locale)} {currency}
                          </span>
                          <button
                            type="button"
                            disabled={isDemo}
                            onClick={() => openPlanModal(srv, plan)}
                            className="p-1"
                            style={{ color: 'var(--text-3)' }}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isDemo}
                            onClick={() => handleDeletePlan(plan.id)}
                            className="p-1"
                            style={{ color: 'var(--danger)' }}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ====================================================================
          MODALE SERVICE (CENTRÉE & FLOUTÉE — CRÉATION + ÉDITION + VRAIS LOGOS)
         ==================================================================== */}
      {showServiceModal && (
        <div className="nc-modal-backdrop" onClick={() => setShowServiceModal(false)}>
          <form
            onSubmit={handleSubmitService}
            onClick={(e) => e.stopPropagation()}
            className="nc-card w-full max-w-md p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">
                {editingService
                  ? isEn ? 'Edit service' : 'Modifier le service'
                  : isEn ? 'New service' : 'Nouveau service'}
              </h2>
              <button type="button" onClick={() => setShowServiceModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {isEn ? 'Service name *' : 'Nom du service *'}
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Netflix, Spotify, Forfait Orange..."
                className="nc-input"
                value={serviceForm.name}
                onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
              />
            </div>

            {!editingService && (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'ACCOUNT_BASED', label: isEn ? 'Accounts & Screens' : 'Comptes & Écrans' },
                  { value: 'DIRECT', label: isEn ? 'Direct Service' : 'Service Direct' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setServiceForm({ ...serviceForm, type: opt.value })}
                    className="p-3 rounded-xl border text-xs font-bold transition"
                    style={{
                      backgroundColor: serviceForm.type === opt.value ? 'var(--accent-soft)' : 'var(--surface-2)',
                      borderColor: serviceForm.type === opt.value ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Sélecteur rapide de services / logos (clic = remplit automatiquement le nom + logo + type) */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {isEn
                  ? 'Pick a service (auto-fills name & logo)'
                  : 'Choisir un service (remplit le nom et le logo automatiquement)'}
              </label>
              <div
                className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto p-1.5 rounded-xl border"
                style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
              >
                {PRESET_SERVICE_LOGOS.map((preset) => {
                  const isSelected = serviceForm.icon_url === preset.url;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() =>
                        setServiceForm((prev) => ({
                          ...prev,
                          name: preset.label,
                          icon_url: preset.url,
                          color: preset.color,
                          type: !editingService && preset.defaultType ? preset.defaultType : prev.type,
                        }))
                      }
                      className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border transition text-center"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--surface)',
                        borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      <img src={preset.url} alt={preset.label} className="w-7 h-7 object-contain" />
                      <span className="text-[10px] font-semibold truncate w-full">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {serviceForm.type === 'ACCOUNT_BASED' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isEn ? 'Default capacity per screen' : 'Capacité cible par écran'}
                </label>
                <input
                  type="number"
                  min="1"
                  className="nc-input"
                  value={serviceForm.default_slots_per_profile}
                  onChange={(e) => setServiceForm({ ...serviceForm, default_slots_per_profile: e.target.value })}
                />
              </div>
            )}

            <button type="submit" className="w-full nc-btn nc-btn-primary">
              {isEn ? 'Save service' : 'Enregistrer'}
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          MODALE TARIF (CENTRÉE & FLOUTÉE)
         ==================================================================== */}
      {planModalState && (
        <div className="nc-modal-backdrop" onClick={() => setPlanModalState(null)}>
          <form
            onSubmit={handleSubmitPlan}
            onClick={(e) => e.stopPropagation()}
            className="nc-card w-full max-w-md p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">
                {planModalState.editingPlan ? (isEn ? 'Edit plan' : 'Modifier le tarif') : planModalState.service.name}
              </h2>
              <button type="button" onClick={() => setPlanModalState(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder={isEn ? 'Plan name (e.g. 1 Month)' : 'Nom (ex: 1 Mois, Pass 7 Jours)'}
              className="nc-input"
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="1"
                required
                className="nc-input"
                value={planForm.duration_value}
                onChange={(e) => setPlanForm({ ...planForm, duration_value: e.target.value })}
              />
              <select
                className="nc-input"
                value={planForm.duration_unit}
                onChange={(e) => setPlanForm({ ...planForm, duration_unit: e.target.value })}
              >
                <option value="MONTHS">{isEn ? 'Months' : 'Mois'}</option>
                <option value="DAYS">{isEn ? 'Days' : 'Jours'}</option>
              </select>
              <input
                type="number"
                min="0"
                required
                placeholder={`${isEn ? 'Price' : 'Prix'} (${currency})`}
                className="nc-input"
                value={planForm.default_price}
                onChange={(e) => setPlanForm({ ...planForm, default_price: e.target.value })}
              />
              <input
                type="number"
                min="0"
                placeholder={isEn ? 'Unit cost (if Direct)' : 'Coût achat (si Direct)'}
                className="nc-input"
                value={planForm.default_cost}
                onChange={(e) => setPlanForm({ ...planForm, default_cost: e.target.value })}
              />
            </div>

            <button type="submit" className="w-full nc-btn nc-btn-primary">
              {isEn ? 'Save plan' : 'Enregistrer le tarif'}
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          MODALE COMPTE FOURNISSEUR (PARFAITEMENT CENTRÉE & FLOUTÉE)
         ==================================================================== */}
      {showAccountModal && (
        <div className="nc-modal-backdrop" onClick={() => setShowAccountModal(false)}>
          <form
            onSubmit={handleSubmitAccount}
            onClick={(e) => e.stopPropagation()}
            className="nc-card w-full max-w-lg p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">
                {editingAccount
                  ? isEn ? 'Edit provider account' : 'Modifier le compte fournisseur'
                  : isEn ? 'New provider account' : 'Nouveau compte fournisseur'}
              </h2>
              <button type="button" onClick={() => setShowAccountModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!editingAccount && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Service *</label>
                  <select
                    required
                    className="nc-input"
                    value={accountForm.service_id}
                    onChange={(e) => setAccountForm({ ...accountForm, service_id: e.target.value })}
                  >
                    {accountBasedServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className={editingAccount ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold mb-1">{isEn ? 'Label' : 'Libellé'}</label>
                <input
                  type="text"
                  placeholder="Ex: Netflix #4"
                  className="nc-input"
                  value={accountForm.label}
                  onChange={(e) => setAccountForm({ ...accountForm, label: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Email *</label>
                <input
                  type="email"
                  required
                  className="nc-input nc-mono"
                  value={accountForm.email}
                  onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isEn ? 'Password (encrypted) *' : 'Mot de passe (chiffré) *'}
                </label>
                <input
                  type="text"
                  required={!editingAccount}
                  className="nc-input nc-mono"
                  value={accountForm.password}
                  onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isEn ? `Monthly cost (${currency}) *` : `Coût mensuel (${currency}) *`}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  className="nc-input"
                  value={accountForm.default_cost}
                  onChange={(e) => setAccountForm({ ...accountForm, default_cost: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {editingAccount ? (isEn ? 'Next renewal' : 'Prochain renouvellement') : isEn ? 'Purchase date *' : "Date d'achat *"}
                </label>
                <input
                  type="date"
                  required
                  className="nc-input"
                  value={accountForm.start_date}
                  onChange={(e) => setAccountForm({ ...accountForm, start_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Gmail (optionnel)</label>
                <input
                  type="text"
                  className="nc-input nc-mono"
                  value={accountForm.gmail_password}
                  onChange={(e) => setAccountForm({ ...accountForm, gmail_password: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">
                  {isEn ? 'Bank card (encrypted)' : 'Carte bancaire (chiffrée)'}
                </label>
                <input
                  type="text"
                  placeholder="Ex: Visa **** 4821"
                  className="nc-input nc-mono"
                  value={accountForm.card_info}
                  onChange={(e) => setAccountForm({ ...accountForm, card_info: e.target.value })}
                />
              </div>
            </div>

            {!editingAccount && (
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={accountForm.create_initial_payment}
                  onChange={(e) => setAccountForm({ ...accountForm, create_initial_payment: e.target.checked })}
                />
                <span>
                  {isEn
                    ? 'Automatically record initial provider payment'
                    : 'Enregistrer automatiquement le 1er paiement fournisseur en comptabilité'}
                </span>
              </label>
            )}

            <button type="submit" className="w-full nc-btn nc-btn-primary">
              {isEn ? 'Save to vault' : 'Enregistrer dans le coffre-fort'}
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          MODALE PROFIL / ÉCRAN (CRÉATION + ÉDITION)
         ==================================================================== */}
      {profileModalState && (
        <div className="nc-modal-backdrop" onClick={() => setProfileModalState(null)}>
          <form
            onSubmit={handleSubmitProfile}
            onClick={(e) => e.stopPropagation()}
            className="nc-card w-full max-w-md p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">
                {profileModalState.editingProfile
                  ? isEn ? 'Edit screen' : "Modifier l'écran"
                  : isEn ? 'New screen' : 'Nouvel écran'}
              </h2>
              <button type="button" onClick={() => setProfileModalState(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder={isEn ? 'Screen name (e.g. Screen 1)' : 'Nom (ex: Écran 1)'}
              className="nc-input"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="PIN (ex: 1122)"
                className="nc-input nc-mono"
                value={profileForm.pin_code}
                onChange={(e) => setProfileForm({ ...profileForm, pin_code: e.target.value })}
              />
              <input
                type="number"
                min="1"
                placeholder={isEn ? 'Max slots' : 'Capacité cible'}
                className="nc-input"
                value={profileForm.max_slots}
                onChange={(e) => setProfileForm({ ...profileForm, max_slots: e.target.value })}
              />
            </div>

            <button type="submit" className="w-full nc-btn nc-btn-primary">
              {isEn ? 'Save screen' : "Enregistrer l'écran"}
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          MODALE SWAP D'UN ÉCRAN ENTIER
         ==================================================================== */}
      {swapSource && (
        <div
          className="nc-modal-backdrop"
          onClick={() => {
            setSwapSource(null);
            setSwapResult(null);
          }}
        >
          <div className="nc-card w-full max-w-lg p-6 space-y-4 my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5" style={{ color: 'var(--accent-text)' }} />
                {isEn ? 'Quick Screen Swap' : 'Migration rapide (Swap)'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSwapSource(null);
                  setSwapResult(null);
                }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!swapResult ? (
              <form onSubmit={handleExecuteSwap} className="space-y-4">
                <p className="text-sm" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Move all active clients from' : 'Migrer tous les clients actifs de'}{' '}
                  <strong>
                    {swapSource.account.label || swapSource.account.email} ({swapSource.profile.name})
                  </strong>{' '}
                  :
                </p>

                {swapCandidates.length === 0 ? (
                  <p className="text-xs p-3 rounded-xl" style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}>
                    {isEn ? 'No other active screen available for this service.' : 'Aucun autre écran actif disponible sur ce service.'}
                  </p>
                ) : (
                  <>
                    <select
                      required
                      className="nc-input"
                      value={swapTargetProfileId}
                      onChange={(e) => setSwapTargetProfileId(e.target.value)}
                    >
                      <option value="">{isEn ? 'Select destination screen...' : "Choisir l'écran de destination..."}</option>
                      {swapCandidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="w-full nc-btn nc-btn-primary">
                      {isEn ? 'Migrate all active clients' : 'Migrer tous les clients actifs'}
                    </button>
                  </>
                )}
              </form>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}>
                  {swapResult.message}
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {swapResult.clients.map((clt) => {
                    const cleanPhone = clt.whatsapp_number.replace(/\D/g, '');
                    const msg = `Bonjour ${clt.name},\n\nVotre accès a été migré vers un nouveau compte :\nEmail : ${swapResult.new_access.email}\nMot de passe : ${swapResult.new_access.password}\nÉcran : ${swapResult.new_access.profile_name}\nPIN : ${swapResult.new_access.pin_code || 'Aucun'}`;
                    return (
                      <div key={clt.subscription_id} className="p-2.5 rounded-xl border flex items-center justify-between text-xs" style={{ borderColor: 'var(--border)' }}>
                        <span className="font-semibold">{clt.name}</span>
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="nc-btn nc-btn-secondary h-7 px-2.5 text-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} />
                          WhatsApp
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;