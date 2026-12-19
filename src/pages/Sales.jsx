// ============================================================================
// frontend/src/pages/Sales.jsx (V2.2)
// Rôle : Poste de commande commercial de Nero Compta (/app/ventes).
//        - 3 onglets : Ventes (classées par Service > Compte > Clients, ou par Client), À encaisser, Clients
//        - Vente Express fluide sans popup WhatsApp forcé à la validation
//        - Bouton "Envoyer accès" à la demande (WhatsApp 1-clic)
//        - Migration individuelle d'un abonnement vers un autre compte/profil
//        - Édition complète Client & Abonnement + Encaissement + Renouvellement
//        - 100 % bilingue FR/EN via useLanguage() et notifications Toast/Confirm
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Send,
  RefreshCw,
  Wallet,
  Users,
  Receipt,
  CheckCircle2,
  Trash2,
  X,
  MessageCircle,
  UserPlus,
  ChevronRight,
  ChevronDown,
  Monitor,
  Zap,
  ArrowLeftRight,
  Pencil,
  Copy,
  Check,
  Layers,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import ServiceLogo from '../components/common/ServiceLogo';
import PageTabs from '../components/common/PageTabs';

/**
 * Retourne les moyens de paiement libellés dans la langue active.
 */
function getPaymentMethods(lang) {
  const isEn = lang === 'en';
  return [
    { value: 'MTN_MOMO', label: 'MTN MoMo' },
    { value: 'ORANGE_MONEY', label: 'Orange Money' },
    { value: 'CASH', label: isEn ? 'Cash' : 'Espèces' },
    { value: 'CARD', label: isEn ? 'Card' : 'Carte' },
    { value: 'OTHER', label: isEn ? 'Other' : 'Autre' },
  ];
}

/**
 * Calcule un badge de compte à rebours traduit ("J-2" / "2d left", "Expiré").
 */
function getCountdownInfo(endDateStr, status, lang) {
  const isEn = lang === 'en';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDateStr);
  end.setHours(0, 0, 0, 0);
  const diffDays = Math.round((end - today) / (1000 * 60 * 60 * 24));

  if (status === 'EXPIRED' || diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      label: isEn ? `Expired (+${abs}d)` : `Expiré (J+${abs})`,
      bg: 'var(--danger-soft)',
      color: 'var(--danger)',
    };
  }
  if (diffDays === 0) {
    return {
      label: isEn ? 'Expires today' : "Expire aujourd'hui",
      bg: 'var(--danger-soft)',
      color: 'var(--danger)',
    };
  }
  if (diffDays <= 5) {
    return {
      label: isEn ? `${diffDays}d left` : `J-${diffDays}`,
      bg: 'var(--warning-soft)',
      color: 'var(--warning)',
    };
  }
  return {
    label: isEn ? `${diffDays}d left` : `J-${diffDays}`,
    bg: 'var(--success-soft)',
    color: 'var(--success)',
  };
}

/**
 * Retourne les 2 initiales d'un nom pour l'avatar géométrique sobre.
 */
function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

const Sales = () => {
  const { user, isDemo } = useAuth();
  const { privacyMode } = useTheme();
  const { lang, t } = useLanguage();
  const { toast, confirm } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const isEn = lang === 'en';
  const locale = isEn ? 'en-US' : 'fr-FR';
  const currency = user?.currency || 'FCFA';
  const blurClass = privacyMode ? 'nc-secret-blur' : '';
  const paymentMethods = useMemo(() => getPaymentMethods(lang), [lang]);

  // Onglet actif synchronisé avec ?tab=unpaid
  const initialTab = searchParams.get('tab') === 'unpaid' ? 'unpaid' : 'subscriptions';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Données chargées depuis l'API V2
  const [subscriptions, setSubscriptions] = useState([]);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  // Recherche, filtres, mode de vue et accordéons (comptes / clients)
  const [search, setSearch] = useState('');
  const [filterServiceId, setFilterServiceId] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ACTIVE');
  const [viewMode, setViewMode] = useState('byAccount'); // 'byAccount' | 'byClient'
  const [toggledAccounts, setToggledAccounts] = useState({});
  const [expandedClients, setExpandedClients] = useState({});

  // Tiroirs latéraux & Modales
  const [showSaleDrawer, setShowSaleDrawer] = useState(false);
  const [showClientDrawer, setShowClientDrawer] = useState(false);
  const [editingClient, setEditingClient] = useState(null); // null = création, objet = édition
  const [selectedClientDetail, setSelectedClientDetail] = useState(null);
  const [paymentDrawerSub, setPaymentDrawerSub] = useState(null);
  const [editingSub, setEditingSub] = useState(null);
  const [deliveryPreview, setDeliveryPreview] = useState(null);
  const [migrateSub, setMigrateSub] = useState(null);
  const [migrateTargetProfileId, setMigrateTargetProfileId] = useState('');
  const [migrateResult, setMigrateResult] = useState(null);
  const [migrating, setMigrating] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // Formulaire Vente Express
  const [saleForm, setSaleForm] = useState({
    client_id: '',
    service_id: '',
    plan_id: '',
    profile_id: '',
    duration_value: '1',
    duration_unit: 'MONTHS',
    agreed_price: '',
    unit_cost: '',
    initial_payment: '',
    payment_method: 'ORANGE_MONEY',
    payment_reference: '',
    start_date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [saleSubmitting, setSaleSubmitting] = useState(false);
  const [clientPickerSearch, setClientPickerSearch] = useState('');

  // Formulaire Client (création ou édition)
  const [clientForm, setClientForm] = useState({ name: '', whatsapp_number: '', note: '' });

  // Formulaire Encaissement rapide
  const [payForm, setPayForm] = useState({
    amount: '',
    method: 'ORANGE_MONEY',
    reference: '',
    note: '',
  });

  // Formulaire Édition Abonnement
  const [editSubForm, setEditSubForm] = useState({
    profile_id: '',
    duration_value: '1',
    duration_unit: 'MONTHS',
    agreed_price: '',
    unit_cost: '',
    start_date: '',
    status: 'ACTIVE',
    notes: '',
  });

  // Chargement parallèle de toutes les ressources nécessaires
  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [subsRes, cltRes, srvRes, accRes, tplRes] = await Promise.all([
        api.get('/subscriptions'),
        api.get('/clients'),
        api.get('/services'),
        api.get('/accounts'),
        api.get('/settings/templates'),
      ]);
      setSubscriptions(subsRes.data || []);
      setClients(cltRes.data || []);
      setServices(srvRes.data || []);
      setAccounts(accRes.data || []);
      setTemplates(tplRes.data || []);
    } catch (err) {
      console.error('Erreur chargement ventes :', err);
      toast.error(t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (searchParams.get('tab') === 'unpaid') setActiveTab('unpaid');
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'unpaid') setSearchParams({ tab: 'unpaid' });
    else setSearchParams({});
  };

  // --- DONNÉES FILTRÉES & REGROUPEMENT PAR CLIENT ---
  const unpaidSubs = useMemo(
    () => subscriptions.filter((s) => s.payment_status === 'PENDING' || s.payment_status === 'PARTIAL'),
    [subscriptions]
  );

  const totalUnpaidAmount = useMemo(
    () => unpaidSubs.reduce((sum, s) => sum + Math.max(0, s.agreed_price - s.amount_paid), 0),
    [unpaidSubs]
  );

  const normalizedQuery = search.trim().toLowerCase();
  const digitsQuery = search.replace(/\D/g, '');

  // Pré-filtre commun (service + recherche universelle : nom, numéro début/milieu/fin, compte, profil, service)
  const baseFilteredSubscriptions = useMemo(() => {
    const baseList = activeTab === 'unpaid' ? unpaidSubs : subscriptions;
    return baseList.filter((sub) => {
      if (filterServiceId !== 'ALL' && sub.service_id !== filterServiceId) return false;
      if (!normalizedQuery) return true;
      const nameMatch = (sub.client?.name || '').toLowerCase().includes(normalizedQuery);
      const noteMatch = (sub.client?.note || '').toLowerCase().includes(normalizedQuery);
      const rawPhone = (sub.client?.whatsapp_number || '').toLowerCase();
      const phoneDigits = rawPhone.replace(/\D/g, '');
      const phoneMatch =
        rawPhone.includes(normalizedQuery) ||
        (digitsQuery.length > 0 && phoneDigits.includes(digitsQuery));
      const serviceMatch = (sub.service?.name || '').toLowerCase().includes(normalizedQuery);
      const profileMatch = (sub.profile?.name || '').toLowerCase().includes(normalizedQuery);
      const accountMatch =
        (sub.profile?.account?.email || '').toLowerCase().includes(normalizedQuery) ||
        (sub.profile?.account?.label || '').toLowerCase().includes(normalizedQuery);
      return nameMatch || noteMatch || phoneMatch || serviceMatch || profileMatch || accountMatch;
    });
  }, [activeTab, unpaidSubs, subscriptions, filterServiceId, normalizedQuery, digitsQuery]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let expired = 0;
    for (const sub of baseFilteredSubscriptions) {
      if (sub.status === 'ACTIVE') active += 1;
      else if (sub.status === 'EXPIRED') expired += 1;
    }
    return {
      ACTIVE: active,
      EXPIRED: expired,
      ALL: baseFilteredSubscriptions.length,
    };
  }, [baseFilteredSubscriptions]);

  // Dès qu'une recherche texte est saisie, on cherche dans TOUS les statuts (actifs + expirés)
  // pour ne jamais masquer un ancien client ou un numéro recherché.
  const filteredSubscriptions = useMemo(() => {
    if (activeTab === 'unpaid' || filterStatus === 'ALL' || normalizedQuery) {
      return baseFilteredSubscriptions;
    }
    return baseFilteredSubscriptions.filter((sub) => sub.status === filterStatus);
  }, [activeTab, filterStatus, normalizedQuery, baseFilteredSubscriptions]);

  // Regroupe les abonnements par client (mode secondaire "Par client")
  const groupedSalesByClient = useMemo(() => {
    const map = new Map();
    for (const sub of filteredSubscriptions) {
      const cid = sub.client_id || sub.client?.id || sub.id;
      if (!map.has(cid)) {
        map.set(cid, {
          clientId: cid,
          client: sub.client,
          subs: [],
          totalUnpaid: 0,
          activeCount: 0,
        });
      }
      const group = map.get(cid);
      group.subs.push(sub);
      group.totalUnpaid += Math.max(0, sub.agreed_price - sub.amount_paid);
      if (sub.status === 'ACTIVE') group.activeCount += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.activeCount - a.activeCount);
  }, [filteredSubscriptions]);

  // Regroupe les abonnements par Service -> Compte -> Clients (mode par défaut)
  const groupedSalesByService = useMemo(() => {
    const serviceMap = new Map();

    for (const sub of filteredSubscriptions) {
      const serviceId = sub.service_id || sub.service?.id || 'unknown';
      if (!serviceMap.has(serviceId)) {
        serviceMap.set(serviceId, {
          serviceId,
          serviceName: sub.service?.name || (isEn ? 'Other service' : 'Autre service'),
          serviceColor: sub.service?.color || 'var(--accent)',
          serviceIconUrl: sub.service?.icon_url || null,
          serviceType: sub.service?.type || 'ACCOUNT_BASED',
          totalSubs: 0,
          activeCount: 0,
          expiredCount: 0,
          totalUnpaid: 0,
          accountsMap: new Map(),
        });
      }

      const srvGroup = serviceMap.get(serviceId);
      const remaining = Math.max(0, sub.agreed_price - sub.amount_paid);
      srvGroup.totalSubs += 1;
      srvGroup.totalUnpaid += remaining;
      if (sub.status === 'ACTIVE') srvGroup.activeCount += 1;
      else if (sub.status === 'EXPIRED') srvGroup.expiredCount += 1;

      const acct = sub.profile?.account || null;
      const isDirect = !acct;
      const accountKey = isDirect
        ? `${serviceId}::DIRECT`
        : `${serviceId}::${acct.id || `${acct.label || ''}::${acct.email || ''}`}`;

      if (!srvGroup.accountsMap.has(accountKey)) {
        srvGroup.accountsMap.set(accountKey, {
          accountKey,
          isDirect,
          label: isDirect
            ? isEn
              ? 'Direct sales (no account)'
              : 'Ventes directes (sans compte)'
            : acct.label || acct.email,
          email: isDirect ? null : acct.email || null,
          subs: [],
          activeCount: 0,
          expiredCount: 0,
          totalUnpaid: 0,
        });
      }

      const accGroup = srvGroup.accountsMap.get(accountKey);
      accGroup.subs.push(sub);
      accGroup.totalUnpaid += remaining;
      if (sub.status === 'ACTIVE') accGroup.activeCount += 1;
      else if (sub.status === 'EXPIRED') accGroup.expiredCount += 1;
    }

    // Tri propre : Services (actifs desc, nom asc) -> Comptes (actifs desc, tri naturel #1/#2/#10) -> Clients (urgence)
    return Array.from(serviceMap.values())
      .map((srv) => {
        const accountsList = Array.from(srv.accountsMap.values())
          .map((acc) => {
            acc.subs.sort((a, b) => {
              const aActive = a.status === 'ACTIVE' ? 0 : 1;
              const bActive = b.status === 'ACTIVE' ? 0 : 1;
              if (aActive !== bActive) return aActive - bActive;
              const aEnd = new Date(a.end_date).getTime();
              const bEnd = new Date(b.end_date).getTime();
              return aActive === 0 ? aEnd - bEnd : bEnd - aEnd;
            });
            return acc;
          })
          .sort((a, b) => {
            if (a.isDirect !== b.isDirect) return a.isDirect ? 1 : -1;
            if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
            return a.label.localeCompare(b.label, locale, { numeric: true, sensitivity: 'base' });
          });

        return {
          ...srv,
          accounts: accountsList,
        };
      })
      .sort((a, b) => {
        if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
        return a.serviceName.localeCompare(b.serviceName, locale, { sensitivity: 'base' });
      });
  }, [filteredSubscriptions, isEn, locale]);

  // Ouverture intelligente des comptes : ouverts par défaut sur Actifs/Recherche, repliés sur gros historiques expirés
  const isAccountExpanded = useCallback(
    (accountGroup) => {
      if (toggledAccounts[accountGroup.accountKey] !== undefined) {
        return toggledAccounts[accountGroup.accountKey];
      }
      if (normalizedQuery || filterStatus === 'ACTIVE') return true;
      return accountGroup.activeCount > 0 && accountGroup.subs.length <= 10;
    },
    [toggledAccounts, normalizedQuery, filterStatus]
  );

  const toggleAccountCard = (accountKey, currentlyOpen) => {
    setToggledAccounts((prev) => ({ ...prev, [accountKey]: !currentlyOpen }));
  };

  const filteredClients = useMemo(() => {
    if (!normalizedQuery) return clients;
    return clients.filter((c) => {
      if ((c.name || '').toLowerCase().includes(normalizedQuery)) return true;
      if ((c.note || '').toLowerCase().includes(normalizedQuery)) return true;
      const rawPhone = (c.whatsapp_number || '').toLowerCase();
      const phoneDigits = rawPhone.replace(/\D/g, '');
      if (rawPhone.includes(normalizedQuery)) return true;
      if (digitsQuery.length > 0 && phoneDigits.includes(digitsQuery)) return true;
      // Cherche aussi dans les comptes, profils et services de ce client
      return subscriptions.some((s) => {
        if (s.client_id !== c.id) return false;
        return (
          (s.service?.name || '').toLowerCase().includes(normalizedQuery) ||
          (s.profile?.name || '').toLowerCase().includes(normalizedQuery) ||
          (s.profile?.account?.email || '').toLowerCase().includes(normalizedQuery) ||
          (s.profile?.account?.label || '').toLowerCase().includes(normalizedQuery)
        );
      });
    });
  }, [clients, subscriptions, normalizedQuery, digitsQuery]);

  // Clients filtrés en temps réel pour le sélecteur de recherche dans Vente Express
  const pickerFilteredClients = useMemo(() => {
    const q = clientPickerSearch.trim().toLowerCase();
    const qDigits = clientPickerSearch.replace(/\D/g, '');
    if (!q) return clients;
    return clients.filter((c) => {
      if ((c.name || '').toLowerCase().includes(q)) return true;
      const rawPhone = (c.whatsapp_number || '').toLowerCase();
      const phoneDigits = rawPhone.replace(/\D/g, '');
      return rawPhone.includes(q) || (qDigits.length > 0 && phoneDigits.includes(qDigits));
    });
  }, [clients, clientPickerSearch]);

  const selectedSaleClient = useMemo(
    () => clients.find((c) => c.id === saleForm.client_id) || null,
    [clients, saleForm.client_id]
  );

  // Ouvre Vente Express pré-remplie avec un client précis (ou vierge)
  const openSaleForClient = (client = null) => {
    setSelectedClientDetail(null);
    setClientPickerSearch('');
    setSaleForm((prev) => ({
      ...prev,
      client_id: client?.id || '',
      payment_method: prev.payment_method || 'ORANGE_MONEY',
    }));
    setShowSaleDrawer(true);
  };

  // Profils disponibles pour un service donné (utilisé dans Vente Express, Édition & Migration)
  const getProfilesForService = useCallback(
    (serviceId, excludeProfileId = null) => {
      return accounts
        .filter((a) => a.service_id === serviceId && a.status === 'ACTIVE')
        .flatMap((a) =>
          (a.profiles || [])
            .filter((p) => p.id !== excludeProfileId)
            .map((p) => ({
              ...p,
              accountLabel: a.label || a.email,
              accountEmail: a.email,
              activeCount: p._count?.subscriptions || 0,
            }))
        );
    },
    [accounts]
  );

  const selectedSaleService = services.find((s) => s.id === saleForm.service_id) || null;
  const availableProfilesForSale = useMemo(() => {
    if (!selectedSaleService || selectedSaleService.type !== 'ACCOUNT_BASED') return [];
    return getProfilesForService(selectedSaleService.id);
  }, [selectedSaleService, getProfilesForService]);

  const availableProfilesForMigrate = useMemo(() => {
    if (!migrateSub) return [];
    return getProfilesForService(migrateSub.service_id, migrateSub.profile_id);
  }, [migrateSub, getProfilesForService]);

  const availableProfilesForEdit = useMemo(() => {
    if (!editingSub || editingSub.service?.type !== 'ACCOUNT_BASED') return [];
    return getProfilesForService(editingSub.service_id);
  }, [editingSub, getProfilesForService]);

  // --- ACTIONS MÉTIER ---

  const handleSelectPlan = (plan) => {
    setSaleForm((prev) => ({
      ...prev,
      plan_id: plan.id,
      duration_value: String(plan.duration_value),
      duration_unit: plan.duration_unit,
      agreed_price: String(plan.default_price),
      initial_payment: String(plan.default_price),
      unit_cost: plan.default_cost !== null && plan.default_cost !== undefined ? String(plan.default_cost) : '',
    }));
  };

  /**
   * Crée la vente proprement SANS ouvrir de popup WhatsApp forcé.
   * L'utilisateur peut ensuite cliquer sur "Envoyer accès" quand il veut.
   */
  const handleCreateSale = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    if (!saleForm.client_id) {
      return toast.error(isEn ? 'Please select a client first.' : 'Veuillez sélectionner un client.');
    }
    setSaleSubmitting(true);
    try {
      const res = await api.post('/subscriptions', saleForm);
      const createdSub = res.data;
      const clientObj = clients.find((c) => c.id === saleForm.client_id);
      const serviceObj = services.find((s) => s.id === saleForm.service_id);

      setShowSaleDrawer(false);
      setClientPickerSearch('');
      setSaleForm({
        client_id: '',
        service_id: '',
        plan_id: '',
        profile_id: '',
        duration_value: '1',
        duration_unit: 'MONTHS',
        agreed_price: '',
        unit_cost: '',
        initial_payment: '',
        payment_method: 'ORANGE_MONEY',
        payment_reference: '',
        start_date: new Date().toISOString().split('T')[0],
        notes: '',
      });
      await fetchAll();
      toast.success(t('sales.saleCreated'));

      // Ouvre immédiatement la fenêtre de livraison des accès (WhatsApp / Copier en 1 clic)
      if (createdSub?.id) {
        try {
          const deliverRes = await api.post(`/subscriptions/${createdSub.id}/deliver`, {
            language: lang,
          });
          setDeliveryPreview({
            justCreated: true,
            clientName: createdSub.client?.name || clientObj?.name || '',
            serviceName: createdSub.service?.name || serviceObj?.name || '',
            ...deliverRes.data,
          });
        } catch (deliverErr) {
          console.error('[Vente Express -> deliver] Erreur :', deliverErr);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setSaleSubmitting(false);
    }
  };

  /**
   * Prépare et ouvre l'aperçu "Envoyer accès" (WhatsApp 1-clic) à la demande.
   */
  const handleSendAccess = async (sub) => {
    if (isDemo) {
      const cleanPhone = (sub.client?.whatsapp_number || '').replace(/\D/g, '');
      const msg = isEn
        ? `Hello ${sub.client?.name}, here are your ${sub.service?.name} credentials (Nero Compta Demo).`
        : `Bonjour ${sub.client?.name}, voici vos accès ${sub.service?.name} (Démo Nero Compta).`;
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      return;
    }
    try {
      const res = await api.post(`/subscriptions/${sub.id}/deliver`, { language: lang });
      setDeliveryPreview({
        clientName: sub.client?.name,
        serviceName: sub.service?.name,
        ...res.data,
      });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  /**
   * Ouvre WhatsApp en 1 clic avec un message de relance adapté
   * (impayé en priorité, sinon rappel d'expiration / renouvellement).
   */
  /**
   * Ouvre WhatsApp en utilisant automatiquement le modèle enregistré dans
   * Paramètres > Modèles WhatsApp (UNPAID, EXPIRED ou REMINDER).
   */
  const handleRemindClient = (sub) => {
    const cleanPhone = (sub.client?.whatsapp_number || '').replace(/\D/g, '');
    const remaining = Math.max(0, sub.agreed_price - sub.amount_paid);
    const endDateStr = new Date(sub.end_date).toLocaleDateString(locale);

    // Choix automatique du bon type de modèle selon la situation de l'abonnement
    const targetType =
      remaining > 0 ? 'UNPAID' : sub.status === 'EXPIRED' ? 'EXPIRED' : 'REMINDER';

    const matchedTemplate =
      templates.find((tpl) => tpl.type === targetType) ||
      templates.find((tpl) => tpl.type === 'REMINDER');

    // Texte de secours uniquement si aucun modèle n'existe en base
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

    // Injection des variables dynamiques dans le modèle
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

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  /**
   * Enregistre un encaissement client dans le journal Payment.
   */
  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    try {
      await api.post(`/subscriptions/${paymentDrawerSub.id}/payments`, payForm);
      setPaymentDrawerSub(null);
      setPayForm({ amount: '', method: 'MTN_MOMO', reference: '', note: '' });
      await fetchAll();
      toast.success(t('sales.collectSuccess'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  /**
   * Renouvelle un abonnement en 1 clic via la modale de confirmation designée.
   */
  const handleRenewOneClick = async (sub) => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    const ok = await confirm({
      title: t('sales.renew'),
      message: isEn
        ? `Renew "${sub.client?.name}" on ${sub.service?.name} for ${sub.agreed_price.toLocaleString(locale)} ${currency} (MTN MoMo)?`
        : `Renouveler "${sub.client?.name}" sur ${sub.service?.name} pour ${sub.agreed_price.toLocaleString(locale)} ${currency} (MTN MoMo par défaut) ?`,
      confirmLabel: t('sales.renew'),
      cancelLabel: t('common.cancel'),
    });
    if (!ok) return;

    try {
      await api.post(`/subscriptions/${sub.id}/renew`, {
        agreed_price: sub.agreed_price,
        initial_payment: sub.agreed_price,
        payment_method: 'MTN_MOMO',
      });
      await fetchAll();
      toast.success(t('sales.renewSuccess'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  /**
   * Ouvre la modale de migration individuelle pour un abonnement ACCOUNT_BASED.
   */
  const openMigrateModal = (sub) => {
    setMigrateSub(sub);
    setMigrateTargetProfileId('');
    setMigrateResult(null);
    setCopiedMsg(false);
  };

  /**
   * Exécute la migration individuelle via POST /api/subscriptions/:id/migrate.
   */
  const handleConfirmMigrate = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    if (!migrateTargetProfileId) return;
    setMigrating(true);
    try {
      const res = await api.post(`/subscriptions/${migrateSub.id}/migrate`, {
        target_profile_id: migrateTargetProfileId,
      });
      setMigrateResult(res.data);
      await fetchAll();
      toast.success(res.data.message || t('common.save'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setMigrating(false);
    }
  };

  /**
   * Ouvre le tiroir d'édition d'un abonnement existant.
   */
  const openEditSub = (sub) => {
    setEditingSub(sub);
    setEditSubForm({
      profile_id: sub.profile_id || '',
      duration_value: String(sub.duration_value || 1),
      duration_unit: sub.duration_unit || 'MONTHS',
      agreed_price: String(sub.agreed_price ?? ''),
      unit_cost: sub.unit_cost !== null && sub.unit_cost !== undefined ? String(sub.unit_cost) : '',
      start_date: sub.start_date ? new Date(sub.start_date).toISOString().split('T')[0] : '',
      status: sub.status === 'CANCELLED' || sub.status === 'SUSPENDED' ? sub.status : 'AUTO',
      notes: sub.notes || '',
    });
  };

  const handleSaveEditSub = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    try {
      await api.put(`/subscriptions/${editingSub.id}`, editSubForm);
      setEditingSub(null);
      await fetchAll();
      toast.success(isEn ? 'Subscription updated!' : 'Abonnement mis à jour !');
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  /**
   * Met un abonnement à la corbeille (Soft Delete).
   */
  const handleDeleteSub = async (sub) => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    const ok = await confirm({
      title: t('common.delete'),
      message: `${t('sales.confirmDeleteSub')} (${sub.client?.name} — ${sub.service?.name})`,
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/subscriptions/${sub.id}`);
      await fetchAll();
      toast.success(isEn ? 'Moved to trash.' : 'Déplacé dans la corbeille.');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  };

  /**
   * Ouvre le tiroir Client en mode création ou édition.
   */
  const openClientForm = (clientToEdit = null) => {
    setEditingClient(clientToEdit);
    if (clientToEdit) {
      setClientForm({
        name: clientToEdit.name || '',
        whatsapp_number: clientToEdit.whatsapp_number || '',
        note: clientToEdit.note || '',
      });
    } else {
      setClientForm({ name: '', whatsapp_number: '', note: '' });
    }
    setShowClientDrawer(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));

    const cleanedPhone = String(clientForm.whatsapp_number || '').replace(/[\s\-().]/g, '').trim();
    if (!/^\+[1-9]\d{7,14}$/.test(cleanedPhone)) {
      return toast.error(
        isEn
          ? 'Invalid WhatsApp number. Include country code (e.g. +237 690 11 22 33).'
          : "Numéro WhatsApp invalide. Ajoutez l'indicatif pays (ex: +237 690 11 22 33)."
      );
    }

    try {
      if (editingClient) {
        const res = await api.put(`/clients/${editingClient.id}`, clientForm);
        if (selectedClientDetail?.id === editingClient.id) {
          setSelectedClientDetail((prev) => ({ ...prev, ...res.data }));
        }
        toast.success(isEn ? 'Client updated!' : 'Client mis à jour !');
      } else {
        const res = await api.post('/clients', clientForm);
        setSaleForm((prev) => ({ ...prev, client_id: res.data.id }));
        toast.success(isEn ? 'Client created!' : 'Client créé !');
      }
      setShowClientDrawer(false);
      setEditingClient(null);
      setClientForm({ name: '', whatsapp_number: '', note: '' });
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    }
  };

  const handleDeleteClient = async (clt) => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    const ok = await confirm({
      title: t('common.delete'),
      message: `${t('sales.confirmDeleteClient')} (${clt.name})`,
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/clients/${clt.id}`);
      setSelectedClientDetail(null);
      await fetchAll();
      toast.success(isEn ? 'Client moved to trash.' : 'Client déplacé dans la corbeille.');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedMsg(true);
    toast.success(t('common.copied'));
    setTimeout(() => setCopiedMsg(false), 2000);
  };

  /**
   * Rend une ligne d'abonnement réutilisable (dans un groupe client ou dans "À encaisser").
   */
  const renderSubscriptionRow = (
    sub,
    { showClientHeader = true, nested = false, insideAccount = false, compact = false } = {}
  ) => {
    const countdown = getCountdownInfo(sub.end_date, sub.status, lang);
    const remaining = Math.max(0, sub.agreed_price - sub.amount_paid);
    const isAccountBased = sub.service?.type === 'ACCOUNT_BASED';

    return (
      <div
        key={sub.id}
        className={`flex flex-col ${
          compact ? '' : 'lg:flex-row lg:items-center'
        } justify-between gap-3 ${
          nested ? 'p-3.5 rounded-xl border' : 'nc-card p-4'
        }`}
        style={nested ? { backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' } : undefined}
      >
        {/* Bloc gauche : Avatar client (en vue compte) ou Logo service + Détails écran */}
        <div className="flex items-start gap-3 min-w-0">
          {insideAccount ? (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-extrabold text-xs shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              {getInitials(sub.client?.name)}
            </div>
          ) : (
            <ServiceLogo name={sub.service?.name} iconUrl={sub.service?.icon_url} size="md" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {showClientHeader && (
                <span className="font-display font-bold text-sm sm:text-base truncate">
                  {sub.client?.name}
                </span>
              )}
              {!insideAccount && (
                <span className="font-semibold text-xs sm:text-sm" style={{ color: 'var(--text)' }}>
                  {sub.service?.name}
                </span>
              )}
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: countdown.bg, color: countdown.color }}
              >
                {countdown.label}
              </span>
              {sub.delivered_at && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {t('sales.accessSent')}
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--text-3)' }}>
              {isAccountBased && sub.profile ? (
                <span className="inline-flex items-center gap-1">
                  <Monitor className="w-3.5 h-3.5" />
                  {!insideAccount && (
                    <>
                      <span>{sub.profile.account?.label || sub.profile.account?.email}</span>
                      <span>•</span>
                    </>
                  )}
                  <span className="font-medium" style={{ color: 'var(--text-2)' }}>
                    {sub.profile.name}
                  </span>
                  {sub.profile.pin_code && (
                    <span className="nc-mono text-[11px]">
                      ({t('sales.pin')}: {sub.profile.pin_code})
                    </span>
                  )}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  {t('sales.directService')}
                </span>
              )}
              <span>
                {new Date(sub.start_date).toLocaleDateString(locale)} →{' '}
                {new Date(sub.end_date).toLocaleDateString(locale)}
              </span>
              {insideAccount && sub.client?.whatsapp_number && (
                <span className="nc-mono text-[11px]">{sub.client.whatsapp_number}</span>
              )}
            </div>
          </div>
        </div>

        {/* Bloc droit : Montant + Actions rapides */}
        <div
          className={`flex flex-wrap items-center justify-between ${
            compact ? '' : 'lg:justify-end lg:pt-0 lg:border-t-0'
          } gap-2 pt-2 border-t`}
          style={{ borderColor: 'var(--border)' }}
        >
          <div className={`text-left ${compact ? '' : 'lg:text-right'} mr-2`}>
            <p className={`text-sm font-bold nc-num ${blurClass}`}>
              {sub.amount_paid.toLocaleString(locale)} / {sub.agreed_price.toLocaleString(locale)} {currency}
            </p>
            {remaining > 0 ? (
              <p className={`text-[11px] font-semibold nc-num ${blurClass}`} style={{ color: 'var(--warning)' }}>
                {t('sales.remaining')}: {remaining.toLocaleString(locale)} {currency}
              </p>
            ) : (
              <p className="text-[11px] font-medium" style={{ color: 'var(--success)' }}>
                {t('sales.paid')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {remaining > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPaymentDrawerSub(sub);
                  setPayForm({ amount: String(remaining), method: 'MTN_MOMO', reference: '', note: '' });
                }}
                className="nc-btn h-8 px-2.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
              >
                <Wallet className="w-3.5 h-3.5" />
                {t('sales.collect')}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSendAccess(sub)}
              className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs"
            >
              <Send className="w-3.5 h-3.5" />
              {t('sales.sendAccess')}
            </button>

            <button
              type="button"
              onClick={() => handleRemindClient(sub)}
              title={isEn ? 'Follow up on WhatsApp' : 'Relancer sur WhatsApp'}
              className="nc-btn nc-btn-ghost h-8 px-2.5 text-xs"
              style={{ color: 'var(--accent-text)' }}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Remind' : 'Relancer'}</span>
            </button>

            {isAccountBased && (
              <button
                type="button"
                onClick={() => openMigrateModal(sub)}
                title={t('sales.migrate')}
                className="nc-btn nc-btn-ghost h-8 px-2 text-xs"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('sales.migrate')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleRenewOneClick(sub)}
              title={t('sales.renew')}
              className="nc-btn nc-btn-ghost h-8 px-2 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => openEditSub(sub)}
              title={t('common.edit')}
              className="nc-btn nc-btn-ghost h-8 px-2 text-xs"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleDeleteSub(sub)}
              title={t('common.delete')}
              className="nc-btn nc-btn-ghost h-8 px-2 text-xs"
              style={{ color: 'var(--danger)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* ====================================================================
          EN-TÊTE POSTE DE COMMANDE COMMERCIAL
         ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{t('sales.title')}</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
            {t('sales.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => openClientForm(null)}
            className="nc-btn nc-btn-secondary justify-center whitespace-nowrap px-3 text-xs sm:text-sm"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{t('sales.newClient')}</span>
          </button>
          <button
            type="button"
            onClick={() => openSaleForClient(null)}
            className="nc-btn nc-btn-primary justify-center whitespace-nowrap px-3 text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t('sales.expressSale')}</span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          BARRE D'ONGLETS + RECHERCHE & FILTRES (2 ÉTAGES NETS, ZÉRO DÉBORDEMENT)
         ==================================================================== */}
      <div className="space-y-3">
        {/* Étage 1 : Onglets */}
        <div>
          <PageTabs
            activeTab={activeTab}
            onChange={switchTab}
            tabs={[
              { id: 'subscriptions', label: t('sales.tabSales'), count: subscriptions.length, icon: Receipt },
              { id: 'unpaid', label: t('sales.tabUnpaid'), count: unpaidSubs.length, icon: Wallet, warn: unpaidSubs.length > 0 },
              { id: 'clients', label: t('sales.tabClients'), count: clients.length, icon: Users },
            ]}
          />
        </div>

        {/* Étage 2 : Recherche + Filtre service + Mode de vue */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-3)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Name, phone (any digits), account, service...'
                  : 'Nom, numéro (début, milieu, fin), compte, service...'
              }
              className="nc-input h-10 pl-9 pr-8 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:opacity-80"
                style={{ color: 'var(--text-3)' }}
                aria-label={isEn ? 'Clear search' : 'Effacer la recherche'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeTab !== 'clients' && (
            <div className="grid grid-cols-1 sm:flex sm:items-center gap-2 shrink-0">
              <select
                value={filterServiceId}
                onChange={(e) => setFilterServiceId(e.target.value)}
                className="nc-input h-10 w-full sm:w-auto sm:min-w-[160px] text-xs font-medium"
              >
                <option value="ALL">{t('common.allServices')}</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {activeTab === 'subscriptions' && (
                <div
                  className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl border w-full sm:w-auto"
                  style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('byAccount')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap"
                    style={
                      viewMode === 'byAccount'
                        ? { backgroundColor: 'var(--surface)', color: 'var(--text)' }
                        : { color: 'var(--text-3)' }
                    }
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? 'By account' : 'Par compte'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('byClient')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap"
                    style={
                      viewMode === 'byClient'
                        ? { backgroundColor: 'var(--surface)', color: 'var(--text)' }
                        : { color: 'var(--text-3)' }
                    }
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? 'By client' : 'Par client'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          CONTENU DES 3 ONGLETS
         ==================================================================== */}
      {loading ? (
        <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
          {t('common.loading')}
        </div>
      ) : activeTab === 'subscriptions' ? (
        /* --- ONGLET 1 : VENTES (PAR SERVICE & COMPTE PAR DÉFAUT, OU PAR CLIENT) --- */
        <div className="space-y-5">
          {/* Pilules rapides de statut : Actifs par défaut */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {normalizedQuery && filterStatus !== 'ALL' && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  {isEn
                    ? `Searching all statuses (${statusCounts.ALL})`
                    : `Recherche dans tous les statuts (${statusCounts.ALL})`}
                </span>
              )}
              {[
                { id: 'ACTIVE', label: t('sales.statusActive'), count: statusCounts.ACTIVE },
                { id: 'EXPIRED', label: t('sales.statusExpired'), count: statusCounts.EXPIRED },
                { id: 'ALL', label: t('sales.allStatuses'), count: statusCounts.ALL },
              ].map((pill) => {
                const isSelected = !normalizedQuery && filterStatus === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setFilterStatus(pill.id);
                      setToggledAccounts({});
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            borderColor: 'var(--accent)',
                          }
                        : {
                            backgroundColor: 'var(--surface)',
                            color: 'var(--text-2)',
                            borderColor: 'var(--border)',
                          }
                    }
                  >
                    <span>{pill.label}</span>
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px] nc-num"
                      style={{
                        backgroundColor: isSelected ? 'var(--surface)' : 'var(--surface-2)',
                        color: isSelected ? 'var(--accent-text)' : 'var(--text-3)',
                      }}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {viewMode === 'byAccount' && groupedSalesByService.length > 0 && (
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-3)' }}>
                <button
                  type="button"
                  onClick={() => {
                    const next = {};
                    for (const srv of groupedSalesByService) {
                      for (const acc of srv.accounts) next[acc.accountKey] = true;
                    }
                    setToggledAccounts(next);
                  }}
                  className="hover:underline"
                >
                  {isEn ? 'Expand all' : 'Tout déplier'}
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = {};
                    for (const srv of groupedSalesByService) {
                      for (const acc of srv.accounts) next[acc.accountKey] = false;
                    }
                    setToggledAccounts(next);
                  }}
                  className="hover:underline"
                >
                  {isEn ? 'Collapse all' : 'Tout replier'}
                </button>
              </div>
            )}
          </div>

          {filteredSubscriptions.length === 0 ? (
            <div className="nc-card p-10 text-center text-sm space-y-2" style={{ color: 'var(--text-3)' }}>
              <p>{t('sales.noSales')}</p>
              {filterStatus === 'ACTIVE' && statusCounts.ALL > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('ALL');
                    setToggledAccounts({});
                  }}
                  className="nc-btn nc-btn-secondary text-xs mx-auto"
                >
                  {isEn
                    ? `Show all ${statusCounts.ALL} subscriptions`
                    : `Afficher les ${statusCounts.ALL} abonnements (historique inclus)`}
                </button>
              )}
            </div>
          ) : viewMode === 'byAccount' ? (
            /* --- VUE HIÉRARCHIQUE : SERVICE -> COMPTE -> CLIENTS --- */
            <div className="space-y-6">
              {groupedSalesByService.map((srvGroup) => (
                <section key={srvGroup.serviceId} className="space-y-3">
                  {/* En-tête de section Service */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <ServiceLogo
                        name={srvGroup.serviceName}
                        iconUrl={srvGroup.serviceIconUrl}
                        size="sm"
                      />
                      <h2 className="font-display font-extrabold text-base sm:text-lg">
                        {srvGroup.serviceName}
                      </h2>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                      >
                        {srvGroup.accounts.length}{' '}
                        {srvGroup.accounts.length > 1
                          ? isEn
                            ? 'accounts'
                            : 'comptes'
                          : isEn
                            ? 'account'
                            : 'compte'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {srvGroup.activeCount > 0 && (
                        <span
                          className="font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
                        >
                          {srvGroup.activeCount} {isEn ? 'active' : srvGroup.activeCount > 1 ? 'actifs' : 'actif'}
                        </span>
                      )}
                      {srvGroup.expiredCount > 0 && filterStatus !== 'ACTIVE' && (
                        <span
                          className="font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-3)' }}
                        >
                          {srvGroup.expiredCount}{' '}
                          {isEn ? 'expired' : srvGroup.expiredCount > 1 ? 'expirés' : 'expiré'}
                        </span>
                      )}
                      {srvGroup.totalUnpaid > 0 && (
                        <span
                          className={`font-semibold px-2.5 py-0.5 rounded-full nc-num ${blurClass}`}
                          style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                        >
                          {t('sales.remaining')}: {srvGroup.totalUnpaid.toLocaleString(locale)} {currency}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Cartes Compte sous ce Service */}
                  <div className="space-y-3">
                    {srvGroup.accounts.map((accGroup) => {
                      const isOpen = isAccountExpanded(accGroup);
                      return (
                        <div
                          key={accGroup.accountKey}
                          className="nc-card overflow-hidden"
                          style={{ borderLeft: `3px solid ${srvGroup.serviceColor}` }}
                        >
                          <button
                            type="button"
                            onClick={() => toggleAccountCard(accGroup.accountKey, isOpen)}
                            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition hover:opacity-95"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                              >
                                {accGroup.isDirect ? (
                                  <Zap className="w-4 h-4" />
                                ) : (
                                  <Monitor className="w-4 h-4" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display font-bold text-sm sm:text-base truncate">
                                    {accGroup.label}
                                  </span>
                                  <span
                                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        accGroup.activeCount > 0 ? 'var(--success-soft)' : 'var(--surface-2)',
                                      color:
                                        accGroup.activeCount > 0 ? 'var(--success)' : 'var(--text-3)',
                                    }}
                                  >
                                    {accGroup.subs.length}{' '}
                                    {accGroup.subs.length > 1 ? 'clients' : 'client'}
                                  </span>
                                  {accGroup.totalUnpaid > 0 && (
                                    <span
                                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full nc-num ${blurClass}`}
                                      style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                                    >
                                      {t('sales.remaining')}: {accGroup.totalUnpaid.toLocaleString(locale)} {currency}
                                    </span>
                                  )}
                                </div>
                                {accGroup.email && accGroup.email !== accGroup.label && (
                                  <p className="text-xs truncate nc-mono mt-0.5" style={{ color: 'var(--text-3)' }}>
                                    {accGroup.email}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0" style={{ color: 'var(--text-3)' }}>
                              {isOpen ? (
                                <ChevronDown className="w-5 h-5" />
                              ) : (
                                <ChevronRight className="w-5 h-5" />
                              )}
                            </div>
                          </button>

                          {isOpen && (
                            <div
                              className="px-4 pb-4 pt-2.5 space-y-2.5 border-t"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              {accGroup.subs.map((sub) =>
                                renderSubscriptionRow(sub, {
                                  showClientHeader: true,
                                  nested: true,
                                  insideAccount: true,
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            /* --- VUE SECONDAIRE : REGROUPÉE PAR CLIENT --- */
            <div className="space-y-3">
              {groupedSalesByClient.map((group) => {
                if (group.subs.length === 1) {
                  return renderSubscriptionRow(group.subs[0], { showClientHeader: true, nested: false });
                }

                const isOpen = !!expandedClients[group.clientId];
                return (
                  <div key={group.clientId} className="nc-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedClients((prev) => ({ ...prev, [group.clientId]: !prev[group.clientId] }))
                      }
                      className="w-full p-4 flex items-center justify-between gap-3 text-left transition hover:opacity-95"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                        >
                          {getInitials(group.client?.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm sm:text-base truncate">
                              {group.client?.name}
                            </span>
                            <span
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                            >
                              {t('sales.subsCount', { count: group.subs.length })}
                            </span>
                            {group.totalUnpaid > 0 && (
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full nc-num ${blurClass}`}
                                style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                              >
                                {t('sales.remaining')}: {group.totalUnpaid.toLocaleString(locale)} {currency}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5">
                            {group.subs.slice(0, 4).map((s) => (
                              <ServiceLogo
                                key={s.id}
                                name={s.service?.name}
                                iconUrl={s.service?.icon_url}
                                size="sm"
                              />
                            ))}
                            <span className="text-xs ml-1 nc-mono" style={{ color: 'var(--text-3)' }}>
                              {group.client?.whatsapp_number}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0" style={{ color: 'var(--text-3)' }}>
                        {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 space-y-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
                        {group.subs.map((sub) =>
                          renderSubscriptionRow(sub, { showClientHeader: false, nested: true })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'unpaid' ? (
        /* --- ONGLET 2 : À ENCAISSER --- */
        <div className="space-y-4">
          {unpaidSubs.length > 0 && (
            <div
              className="nc-card p-4 flex flex-wrap items-center justify-between gap-3"
              style={{ borderLeft: '4px solid var(--warning)' }}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--warning)' }}>
                  {t('sales.tabUnpaid')}
                </p>
                <p className={`text-xl font-display font-extrabold nc-num ${blurClass}`}>
                  {totalUnpaidAmount.toLocaleString(locale)} {currency}
                </p>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-3)' }}>
                {t('sales.unpaidCount', { count: unpaidSubs.length })}
              </span>
            </div>
          )}

          {filteredSubscriptions.length === 0 ? (
            <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--success)' }}>
              {t('sales.noUnpaid')}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSubscriptions.map((sub) =>
                renderSubscriptionRow(sub, { showClientHeader: true, nested: false })
              )}
            </div>
          )}
        </div>
      ) : (
        /* --- ONGLET 3 : ANNUAIRE CLIENTS --- */
        filteredClients.length === 0 ? (
          <div className="nc-card p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
            {t('sales.noClients')}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredClients.map((clt) => {
              const clientSubs = subscriptions.filter((s) => s.client_id === clt.id);
              const ltv = clientSubs.reduce((sum, s) => sum + (s.amount_paid || 0), 0);
              return (
                <div
                  key={clt.id}
                  onClick={() => setSelectedClientDetail(clt)}
                  className="nc-card p-4 cursor-pointer transition hover:border-[var(--accent)] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {getInitials(clt.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{clt.name}</p>
                      <p className="text-xs nc-mono truncate" style={{ color: 'var(--text-3)' }}>
                        {clt.whatsapp_number}
                      </p>
                      <p className={`text-[11px] mt-0.5 nc-num ${blurClass}`} style={{ color: 'var(--accent-text)' }}>
                        LTV: {ltv.toLocaleString(locale)} {currency} • {t('sales.subsCount', { count: clientSubs.length })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openSaleForClient(clt);
                      }}
                      className="nc-btn nc-btn-primary px-2.5 py-1.5 text-[11px]"
                      title={isEn ? 'New sale for this client' : 'Nouvelle vente pour ce client'}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Sell' : 'Vendre'}</span>
                    </button>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-3)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ====================================================================
          TIROIR 1 : VENTE EXPRESS (fond flouté .nc-drawer-backdrop)
         ==================================================================== */}
      {showSaleDrawer && (
        <div className="nc-drawer-backdrop fixed inset-0 z-[90] flex justify-end" onClick={() => setShowSaleDrawer(false)}>
          <div
            className="nc-drawer-panel w-full max-w-lg h-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-display font-extrabold text-lg">{t('sales.expressSale')}</h2>
              <button type="button" onClick={() => setShowSaleDrawer(false)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSale} className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Sélection Client avec recherche instantanée */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold">Client *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const raw = clientPickerSearch.trim();
                      const looksLikePhone = /^[+\d\s\-().]{5,}$/.test(raw);
                      setEditingClient(null);
                      setClientForm({
                        name: looksLikePhone ? '' : raw,
                        whatsapp_number: looksLikePhone ? raw : '',
                        note: '',
                      });
                      setShowClientDrawer(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{isEn ? 'New client' : 'Nouveau client'}</span>
                  </button>
                </div>

                {selectedSaleClient ? (
                  <div
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                        style={{ backgroundColor: 'var(--surface)', color: 'var(--accent-text)' }}
                      >
                        {getInitials(selectedSaleClient.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{selectedSaleClient.name}</p>
                        <p className="text-xs nc-mono truncate" style={{ color: 'var(--text-2)' }}>
                          {selectedSaleClient.whatsapp_number}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSaleForm((prev) => ({ ...prev, client_id: '' }));
                        setClientPickerSearch('');
                      }}
                      className="nc-btn nc-btn-secondary px-2.5 py-1 text-xs shrink-0"
                    >
                      {isEn ? 'Change' : 'Changer'}
                    </button>
                  </div>
                ) : (
                  <div
                    className="rounded-xl border overflow-hidden"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  >
                    <div className="relative border-b" style={{ borderColor: 'var(--border)' }}>
                      <Search
                        className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--text-3)' }}
                      />
                      <input
                        type="text"
                        value={clientPickerSearch}
                        onChange={(e) => setClientPickerSearch(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Search client by name or phone digits...'
                            : 'Rechercher par nom ou bout de numéro...'
                        }
                        className="w-full pl-9 pr-8 py-2.5 text-sm bg-transparent outline-none"
                        style={{ color: 'var(--text)' }}
                      />
                      {clientPickerSearch && (
                        <button
                          type="button"
                          onClick={() => setClientPickerSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--text-3)' }}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="max-h-48 overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
                      {pickerFilteredClients.length === 0 ? (
                        <div className="p-4 text-center space-y-2">
                          <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                            {isEn ? 'No matching client found.' : 'Aucun client trouvé.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              const raw = clientPickerSearch.trim();
                              const looksLikePhone = /^[+\d\s\-().]{5,}$/.test(raw);
                              setEditingClient(null);
                              setClientForm({
                                name: looksLikePhone ? '' : raw,
                                whatsapp_number: looksLikePhone ? raw : '',
                                note: '',
                              });
                              setShowClientDrawer(true);
                            }}
                            className="nc-btn nc-btn-primary text-xs px-3 py-1.5"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>
                              {isEn ? 'Create this client' : 'Créer ce client'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        pickerFilteredClients.slice(0, 40).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSaleForm((prev) => ({ ...prev, client_id: c.id }));
                              setClientPickerSearch('');
                            }}
                            className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition hover:bg-[var(--surface-2)]"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{c.name}</p>
                              <p className="text-xs nc-mono truncate" style={{ color: 'var(--text-3)' }}>
                                {c.whatsapp_number}
                              </p>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-3)' }} />
                          </button>
                        ))
                      )}
                      {pickerFilteredClients.length > 40 && (
                        <p className="px-3 py-2 text-[11px] text-center" style={{ color: 'var(--text-3)' }}>
                          {isEn
                            ? `Showing 40 of ${pickerFilteredClients.length} clients — type to narrow down.`
                            : `40 affichés sur ${pickerFilteredClients.length} — tapez quelques lettres ou chiffres pour filtrer.`}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Sélection Service */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">Service *</label>
                <div className="grid grid-cols-2 gap-2">
                  {services.map((s) => {
                    const selected = saleForm.service_id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setSaleForm((prev) => ({
                            ...prev,
                            service_id: s.id,
                            plan_id: '',
                            profile_id: '',
                          }))
                        }
                        className="flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition"
                        style={{
                          backgroundColor: selected ? 'var(--accent-soft)' : 'var(--surface-2)',
                          borderColor: selected ? 'var(--accent)' : 'var(--border)',
                        }}
                      >
                        <ServiceLogo name={s.name} iconUrl={s.icon_url} size="sm" />
                        <span className="text-xs font-semibold truncate">{s.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tarifs rapides du service */}
              {selectedSaleService?.plans?.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isEn ? 'Quick plan preset' : 'Forfait rapide'}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedSaleService.plans.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPlan(p)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-semibold transition"
                        style={{
                          backgroundColor: saleForm.plan_id === p.id ? 'var(--accent-soft)' : 'var(--surface)',
                          borderColor: saleForm.plan_id === p.id ? 'var(--accent)' : 'var(--border)',
                          color: saleForm.plan_id === p.id ? 'var(--accent-text)' : 'var(--text-2)',
                        }}
                      >
                        {p.name} • {p.default_price.toLocaleString(locale)} {currency}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Profil / Écran si service ACCOUNT_BASED */}
              {selectedSaleService?.type === 'ACCOUNT_BASED' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isEn ? 'Account & Screen *' : 'Compte & Écran *'}
                  </label>
                  <select
                    required
                    className="nc-input"
                    value={saleForm.profile_id}
                    onChange={(e) => setSaleForm({ ...saleForm, profile_id: e.target.value })}
                  >
                    <option value="">{isEn ? 'Select a screen...' : 'Choisir un écran...'}</option>
                    {availableProfilesForSale.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.accountLabel} — {p.name} ({p.activeCount} {isEn ? 'active' : 'actif(s)'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Durée + Date début */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Duration' : 'Durée'}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="nc-input"
                    value={saleForm.duration_value}
                    onChange={(e) => setSaleForm({ ...saleForm, duration_value: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Unit' : 'Unité'}</label>
                  <select
                    className="nc-input"
                    value={saleForm.duration_unit}
                    onChange={(e) => setSaleForm({ ...saleForm, duration_unit: e.target.value })}
                  >
                    <option value="MONTHS">{isEn ? 'Month(s)' : 'Mois'}</option>
                    <option value="DAYS">{isEn ? 'Day(s)' : 'Jours'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Start date' : 'Début'}</label>
                  <input
                    type="date"
                    required
                    className="nc-input"
                    value={saleForm.start_date}
                    onChange={(e) => setSaleForm({ ...saleForm, start_date: e.target.value })}
                  />
                </div>
              </div>

              {/* Prix négocié + Montant encaissé */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t('sales.totalPrice')} ({currency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    className="nc-input"
                    value={saleForm.agreed_price}
                    onChange={(e) => setSaleForm({ ...saleForm, agreed_price: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isEn ? 'Initial payment' : 'Encaissé maintenant'} ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="nc-input"
                    value={saleForm.initial_payment}
                    onChange={(e) => setSaleForm({ ...saleForm, initial_payment: e.target.value })}
                  />
                </div>
              </div>

              {/* Coût unitaire si service DIRECT */}
              {selectedSaleService?.type === 'DIRECT' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isEn ? 'Unit purchase cost' : "Coût d'achat unitaire"} ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="nc-input"
                    value={saleForm.unit_cost}
                    onChange={(e) => setSaleForm({ ...saleForm, unit_cost: e.target.value })}
                  />
                </div>
              )}

              {/* Canal de paiement */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('sales.collectMethod')}</label>
                  <select
                    className="nc-input"
                    value={saleForm.payment_method}
                    onChange={(e) => setSaleForm({ ...saleForm, payment_method: e.target.value })}
                  >
                    {paymentMethods.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isEn ? 'Reference' : 'Référence'} ({t('common.optional')})
                  </label>
                  <input
                    type="text"
                    className="nc-input"
                    value={saleForm.payment_reference}
                    onChange={(e) => setSaleForm({ ...saleForm, payment_reference: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" disabled={saleSubmitting} className="nc-btn nc-btn-primary w-full h-11">
                {saleSubmitting ? t('common.saving') : t('sales.expressSale')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          TIROIR 2 : CRÉER / MODIFIER UN CLIENT
         ==================================================================== */}
      {showClientDrawer && (
        <div className="nc-drawer-backdrop fixed inset-0 z-[95] flex justify-end" onClick={() => setShowClientDrawer(false)}>
          <div className="nc-drawer-panel w-full max-w-md h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-display font-extrabold text-lg">
                {editingClient ? t('sales.editClientTitle') : t('sales.newClient')}
              </h2>
              <button type="button" onClick={() => setShowClientDrawer(false)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClient} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{isEn ? 'Full name *' : 'Nom complet *'}</label>
                <input
                  type="text"
                  required
                  className="nc-input"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">WhatsApp *</label>
                <input
                  type="text"
                  required
                  placeholder="+237 6XX XXX XXX"
                  className="nc-input nc-mono"
                  value={clientForm.whatsapp_number}
                  onChange={(e) => setClientForm({ ...clientForm, whatsapp_number: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('common.notes')}</label>
                <textarea
                  rows={3}
                  className="nc-input"
                  value={clientForm.note}
                  onChange={(e) => setClientForm({ ...clientForm, note: e.target.value })}
                />
              </div>
              <button type="submit" className="nc-btn nc-btn-primary w-full h-11">
                {t('common.save')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          TIROIR 3 : FICHE DÉTAIL CLIENT (LTV + Édition + Historique)
         ==================================================================== */}
      {selectedClientDetail && (
        <div
          className="nc-drawer-backdrop fixed inset-0 z-[90] flex justify-end"
          onClick={() => setSelectedClientDetail(null)}
        >
          <div className="nc-drawer-panel w-full max-w-md h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <div>
                <h2 className="font-display font-extrabold text-lg">{selectedClientDetail.name}</h2>
                <p className="text-xs nc-mono" style={{ color: 'var(--text-3)' }}>
                  {selectedClientDetail.whatsapp_number}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedClientDetail(null)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {selectedClientDetail.note && (
                <p className="text-xs p-3 rounded-xl border" style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                  {selectedClientDetail.note}
                </p>
              )}

              <button
                type="button"
                onClick={() => openSaleForClient(selectedClientDetail)}
                className="nc-btn nc-btn-primary w-full text-xs py-2.5"
              >
                <Zap className="w-4 h-4" />
                <span>{isEn ? 'New sale for this client' : 'Nouvelle vente pour ce client'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openClientForm(selectedClientDetail)}
                  className="nc-btn nc-btn-secondary justify-center text-xs h-9"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {t('common.edit')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteClient(selectedClientDetail)}
                  className="nc-btn nc-btn-secondary justify-center text-xs h-9"
                  style={{ color: 'var(--danger)', borderColor: 'var(--danger-soft)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('common.delete')}
                </button>
              </div>

              <div className="space-y-2.5">
                {subscriptions
                  .filter((s) => s.client_id === selectedClientDetail.id)
                  .map((sub) => renderSubscriptionRow(sub, { showClientHeader: false, nested: true, compact: true }))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODALE 1 : ENCAISSEMENT RAPIDE
         ==================================================================== */}
      {paymentDrawerSub && (
        <div className="nc-modal-backdrop" onClick={() => setPaymentDrawerSub(null)}>
          <div className="nc-card w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-base">{t('sales.collectTitle')}</h3>
              <button type="button" onClick={() => setPaymentDrawerSub(null)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-3)' }}>
              {paymentDrawerSub.client?.name} — {paymentDrawerSub.service?.name}
            </p>
            <form onSubmit={handleSubmitPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t('sales.collectAmount')} ({currency}) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  className="nc-input"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('sales.collectMethod')}</label>
                <select
                  className="nc-input"
                  value={payForm.method}
                  onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                >
                  {paymentMethods.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isEn ? 'Reference' : 'Référence'} ({t('common.optional')})
                </label>
                <input
                  type="text"
                  className="nc-input"
                  value={payForm.reference}
                  onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                />
              </div>
              <button type="submit" className="nc-btn nc-btn-primary w-full h-10">
                {t('sales.collect')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODALE 2 : MIGRATION INDIVIDUELLE D'UN CLIENT VERS UN AUTRE COMPTE
         ==================================================================== */}
      {migrateSub && (
        <div className="nc-modal-backdrop" onClick={() => setMigrateSub(null)}>
          <div className="nc-card w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-base">{t('sales.migrateTitle')}</h3>
              <button type="button" onClick={() => setMigrateSub(null)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {!migrateResult ? (
              <form onSubmit={handleConfirmMigrate} className="space-y-4">
                <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                  {migrateSub.client?.name} — {t('sales.migrateSubtitle', { service: migrateSub.service?.name })}
                </p>

                {availableProfilesForMigrate.length === 0 ? (
                  <p className="text-xs p-3 rounded-xl" style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}>
                    {t('sales.noTargetProfiles')}
                  </p>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t('sales.migrateTarget')} *</label>
                    <select
                      required
                      className="nc-input"
                      value={migrateTargetProfileId}
                      onChange={(e) => setMigrateTargetProfileId(e.target.value)}
                    >
                      <option value="">{isEn ? 'Select destination screen...' : 'Choisir un écran de destination...'}</option>
                      {availableProfilesForMigrate.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.accountLabel} — {p.name} ({p.activeCount} {isEn ? 'active' : 'actif(s)'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setMigrateSub(null)} className="nc-btn nc-btn-ghost text-xs">
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={migrating || !migrateTargetProfileId}
                    className="nc-btn nc-btn-primary text-xs"
                  >
                    {migrating ? t('common.saving') : t('sales.migrateConfirm')}
                  </button>
                </div>
              </form>
            ) : (
              /* Résultat de la migration avec bouton WhatsApp optionnel */
              <div className="space-y-3">
                <pre
                  className="text-xs p-3 rounded-xl border whitespace-pre-wrap nc-mono"
                  style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                >
                  {migrateResult.whatsapp_message}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={migrateResult.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="nc-btn nc-btn-primary flex-1 text-xs"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t('sales.migrateNotifyWhatsapp')}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(migrateResult.whatsapp_message)}
                    className="nc-btn nc-btn-secondary text-xs"
                  >
                    {copiedMsg ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {t('common.copy')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODALE 3 : ÉDITION D'UN ABONNEMENT
         ==================================================================== */}
      {editingSub && (
        <div className="nc-modal-backdrop" onClick={() => setEditingSub(null)}>
          <div className="nc-card w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-base">{t('sales.editSubTitle')}</h3>
              <button type="button" onClick={() => setEditingSub(null)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditSub} className="space-y-3">
              {editingSub.service?.type === 'ACCOUNT_BASED' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('sales.profile')}</label>
                  <select
                    className="nc-input"
                    value={editSubForm.profile_id}
                    onChange={(e) => setEditSubForm({ ...editSubForm, profile_id: e.target.value })}
                  >
                    {availableProfilesForEdit.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.accountLabel} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Duration' : 'Durée'}</label>
                  <input
                    type="number"
                    min="1"
                    className="nc-input"
                    value={editSubForm.duration_value}
                    onChange={(e) => setEditSubForm({ ...editSubForm, duration_value: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Unit' : 'Unité'}</label>
                  <select
                    className="nc-input"
                    value={editSubForm.duration_unit}
                    onChange={(e) => setEditSubForm({ ...editSubForm, duration_unit: e.target.value })}
                  >
                    <option value="MONTHS">{isEn ? 'Month(s)' : 'Mois'}</option>
                    <option value="DAYS">{isEn ? 'Day(s)' : 'Jours'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{isEn ? 'Start' : 'Début'}</label>
                  <input
                    type="date"
                    className="nc-input"
                    value={editSubForm.start_date}
                    onChange={(e) => setEditSubForm({ ...editSubForm, start_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('sales.totalPrice')}</label>
                  <input
                    type="number"
                    min="0"
                    className="nc-input"
                    value={editSubForm.agreed_price}
                    onChange={(e) => setEditSubForm({ ...editSubForm, agreed_price: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('common.status')}</label>
                  <select
                    className="nc-input"
                    value={editSubForm.status}
                    onChange={(e) => setEditSubForm({ ...editSubForm, status: e.target.value })}
                  >
                    <option value="AUTO">
                      {isEn ? 'Automatic (by end date)' : 'Automatique (selon la date de fin)'}
                    </option>
                    <option value="SUSPENDED">{isEn ? 'Suspended' : 'Suspendu'}</option>
                    <option value="CANCELLED">{t('sales.statusCancelled')}</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="nc-btn nc-btn-primary w-full h-10">
                {t('common.save')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODALE 4 : APERÇU "ENVOYER ACCÈS" (WHATSAPP À LA DEMANDE)
         ==================================================================== */}
      {deliveryPreview && (
        <div className="nc-modal-backdrop" onClick={() => setDeliveryPreview(null)}>
          <div className="nc-card w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                {deliveryPreview.justCreated && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold mb-1"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isEn ? 'Sale saved! Deliver access now' : 'Vente enregistrée ! Livrer les accès'}
                  </span>
                )}
                <h3 className="font-display font-extrabold text-base">{t('sales.sendAccess')}</h3>
                <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                  {deliveryPreview.clientName} — {deliveryPreview.serviceName}
                </p>
              </div>
              <button type="button" onClick={() => setDeliveryPreview(null)} style={{ color: 'var(--text-3)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <pre
              className="text-xs p-3.5 rounded-xl border whitespace-pre-wrap nc-mono"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              {deliveryPreview.message}
            </pre>

            <div className="flex gap-2">
              <a
                href={deliveryPreview.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="nc-btn nc-btn-primary flex-1 text-xs"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={() => copyToClipboard(deliveryPreview.message)}
                className="nc-btn nc-btn-secondary text-xs"
              >
                <Copy className="w-4 h-4" />
                {t('common.copy')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;