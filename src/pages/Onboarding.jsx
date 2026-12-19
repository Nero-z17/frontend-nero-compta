// ============================================================================
// frontend/src/pages/Onboarding.jsx (V3 - Lot 4)
// Rôle : Parcours guidé en 3 étapes juste après la validation email (OTP) ou Google :
//        Étape 1 : Profil (nom d'utilisateur, langue, devise)
//        Étape 2 : Choix des services de départ (catalogue + ajout personnalisé)
//        Étape 3 : Feuille de route concrète (quoi faire et dans quel onglet)
//        Redirige directement vers /app/inventaire ou /app (plus de carrousel abstrait).
// ============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserCheck,
  Globe,
  Coins,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  Layers,
  KeyRound,
  Receipt,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ServiceLogo from '../components/common/ServiceLogo';

const CURRENCIES = ['FCFA', 'XOF', 'EUR', 'USD'];

const STARTER_SERVICES = [
  { name: 'Netflix', type: 'ACCOUNT_BASED', color: '#E50914', default_slots_per_profile: 1 },
  { name: 'Prime Video', type: 'ACCOUNT_BASED', color: '#00A8E1', default_slots_per_profile: 1 },
  { name: 'Crunchyroll', type: 'ACCOUNT_BASED', color: '#F47521', default_slots_per_profile: 1 },
  { name: 'Spotify', type: 'ACCOUNT_BASED', color: '#1DB954', default_slots_per_profile: 1 },
  { name: 'Disney+', type: 'ACCOUNT_BASED', color: '#113CCF', default_slots_per_profile: 1 },
  { name: 'IPTV', type: 'DIRECT', color: '#7C3AED', default_slots_per_profile: null },
  { name: 'Canva Pro', type: 'DIRECT', color: '#00C4CC', default_slots_per_profile: null },
  { name: 'ChatGPT Plus', type: 'ACCOUNT_BASED', color: '#10A37F', default_slots_per_profile: 1 },
  { name: 'YouTube Premium', type: 'DIRECT', color: '#FF0000', default_slots_per_profile: null },
  { name: 'Apple TV+', type: 'ACCOUNT_BASED', color: '#555555', default_slots_per_profile: 1 },
  { name: 'Paramount+', type: 'ACCOUNT_BASED', color: '#0064FF', default_slots_per_profile: 1 },
  { name: 'Snapchat+', type: 'DIRECT', color: '#EAB308', default_slots_per_profile: null },
];

const Onboarding = () => {
  const { user, completeOnboarding } = useAuth();
  const { lang, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const suggestedName = user?.email ? user.email.split('@')[0] : '';

  const [step, setStep] = useState(1); // 1 | 2 | 3
  const [username, setUsername] = useState(user?.username || suggestedName);
  const [language, setLocalLanguage] = useState(user?.language || lang || 'fr');
  const [currency, setCurrency] = useState(user?.currency || 'FCFA');

  // Services sélectionnés (format { name, type, color, default_slots_per_profile, custom? })
  const [selectedServices, setSelectedServices] = useState([]);
  const [customName, setCustomName] = useState('');
  const [customType, setCustomType] = useState('ACCOUNT_BASED');

  const [loadingTarget, setLoadingTarget] = useState(null); // 'inventory' | 'dashboard' | null
  const [error, setError] = useState('');
  const [usernameConflict, setUsernameConflict] = useState(false);

  const isEn = language === 'en';
  const isSubmitting = loadingTarget !== null;

  // Applique la langue immédiatement dans toute l'app dès le clic
  const handleSelectLanguage = (code) => {
    setLocalLanguage(code);
    setLanguage(code);
  };

  const isServiceSelected = (name) =>
    selectedServices.some((s) => s.name.toLowerCase() === name.toLowerCase());

  const togglePresetService = (preset) => {
    setError('');
    setSelectedServices((prev) => {
      const exists = prev.some((s) => s.name.toLowerCase() === preset.name.toLowerCase());
      if (exists) {
        return prev.filter((s) => s.name.toLowerCase() !== preset.name.toLowerCase());
      }
      if (prev.length >= 15) {
        setError(
          isEn
            ? 'You can select up to 15 starter services here (you can add more later in Stock).'
            : 'Tu peux sélectionner jusqu’à 15 services ici (tu pourras en ajouter d’autres dans Stock).'
        );
        return prev;
      }
      return [...prev, { ...preset, custom: false }];
    });
  };

  const handleAddCustomService = (e) => {
    e.preventDefault();
    const clean = customName.trim();
    if (!clean) return;
    if (selectedServices.length >= 15) {
      setError(
        isEn
          ? 'Maximum 15 starter services during setup.'
          : 'Maximum 15 services pendant la configuration initiale.'
      );
      return;
    }
    if (isServiceSelected(clean)) {
      setCustomName('');
      return;
    }
    setError('');
    setSelectedServices((prev) => [
      ...prev,
      {
        name: clean.slice(0, 60),
        type: customType,
        color: '#6366F1',
        default_slots_per_profile: customType === 'ACCOUNT_BASED' ? 1 : null,
        custom: true,
      },
    ]);
    setCustomName('');
  };

  const removeService = (name) => {
    setSelectedServices((prev) => prev.filter((s) => s.name.toLowerCase() !== name.toLowerCase()));
  };

  const handleNextFromStep1 = (e) => {
    e.preventDefault();
    setError('');
    setUsernameConflict(false);
    if (!username.trim() || username.trim().length < 3) {
      setError(
        isEn
          ? 'Username must be at least 3 characters long.'
          : "Le nom d'utilisateur doit contenir au moins 3 caractères."
      );
      return;
    }
    setStep(2);
  };

  const handleFinish = async (destination) => {
    setLoadingTarget(destination);
    setError('');
    setUsernameConflict(false);

    try {
      setLanguage(language);
      await completeOnboarding({
        username: username.trim(),
        language,
        currency,
        services: selectedServices.map(({ name, type, color, default_slots_per_profile }) => ({
          name,
          type,
          color,
          default_slots_per_profile,
        })),
      });
      navigate(destination === 'inventory' ? '/app/inventaire' : '/app', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setUsernameConflict(true);
      }
      setError(
        err.response?.data?.error ||
          (isEn ? 'Unable to save your workspace setup.' : "Impossible d'enregistrer votre configuration.")
      );
    } finally {
      setLoadingTarget(null);
    }
  };

  const customServicesOnly = selectedServices.filter((s) => s.custom);

  const stepsMeta = [
    { num: 1, label: isEn ? 'Profile' : 'Profil' },
    { num: 2, label: isEn ? 'Services' : 'Services' },
    { num: 3, label: isEn ? 'How to start' : 'Démarrage' },
  ];

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-8">
      <div className="nc-grid-backdrop" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl nc-card p-6 sm:p-8 space-y-6">
        {/* En-tête + Indicateur d'étapes */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#090B0A] border border-[#232A25] p-1.5 flex items-center justify-center shrink-0">
              <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="text-[11px] nc-mono uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                {isEn ? `Step ${step} of 3` : `Étape ${step} sur 3`}
              </p>
              <h1 className="font-display font-extrabold text-xl sm:text-2xl">
                {step === 1 && (isEn ? 'Set up your workspace' : 'Configure ton espace')}
                {step === 2 && (isEn ? 'Choose your starter services' : 'Choisis tes services de départ')}
                {step === 3 && (isEn ? 'Ready! Here is how to start' : 'Prêt ! Voici comment démarrer')}
              </h1>
            </div>
          </div>

          {/* Barre de progression 3 étapes */}
          <div className="flex items-center gap-1.5">
            {stepsMeta.map((s) => {
              const isDone = step > s.num;
              const isCurrent = step === s.num;
              return (
                <div
                  key={s.num}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition"
                  style={{
                    backgroundColor: isCurrent
                      ? 'var(--accent-soft)'
                      : isDone
                      ? 'var(--surface-2)'
                      : 'transparent',
                    borderColor: isCurrent ? 'var(--accent)' : 'var(--border)',
                    color: isCurrent
                      ? 'var(--accent-text)'
                      : isDone
                      ? 'var(--success)'
                      : 'var(--text-3)',
                  }}
                >
                  {isDone ? <Check className="w-3 h-3" /> : <span className="nc-mono">{s.num}</span>}
                  <span className="hidden sm:inline">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Message d'erreur */}
        {error && (
          <div
            className="px-3.5 py-2.5 rounded-xl text-sm font-medium border flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--danger-soft)',
              color: 'var(--danger)',
              borderColor: 'var(--border)',
            }}
          >
            <span>{error}</span>
            {usernameConflict && step !== 1 && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                className="text-xs font-bold underline shrink-0"
              >
                {isEn ? 'Edit username' : 'Modifier le pseudo'}
              </button>
            )}
          </div>
        )}

        {/* ==================================================================
            ÉTAPE 1 : PROFIL (NOM D'UTILISATEUR + LANGUE + DEVISE)
           ================================================================== */}
        {step === 1 && (
          <form onSubmit={handleNextFromStep1} className="space-y-5">
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                <UserCheck className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                {isEn ? 'Username or business name' : "Nom d'utilisateur ou nom de ta boutique"}
              </label>
              <input
                type="text"
                required
                minLength={3}
                placeholder={isEn ? 'e.g. Nero, StreamShop...' : 'Ex : Nero, StreamShop...'}
                className="nc-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold mb-2" style={{ color: 'var(--text-2)' }}>
                <Globe className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                {isEn ? 'Default application language' : "Langue de l'application"}
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { code: 'fr', label: 'Français', sub: 'Interface & modèles WhatsApp FR' },
                  { code: 'en', label: 'English', sub: 'Interface & WhatsApp templates EN' },
                ].map((item) => {
                  const active = language === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handleSelectLanguage(item.code)}
                      className="p-3.5 rounded-xl border text-left transition"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-2)',
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      <p className="font-semibold text-sm">{item.label}</p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-3)' }}>
                        {item.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold mb-2" style={{ color: 'var(--text-2)' }}>
                <Coins className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                {isEn ? 'Primary currency' : 'Devise principale'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {CURRENCIES.map((cur) => {
                  const active = currency === cur;
                  return (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrency(cur)}
                      className="py-2.5 rounded-xl border text-xs font-bold nc-mono transition"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface-2)',
                        color: active ? 'var(--on-accent)' : 'var(--text)',
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      {cur}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" className="w-full sm:w-auto nc-btn nc-btn-primary h-11 px-6">
                {isEn ? 'Next: Choose my services' : 'Suivant : Choisir mes services'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* ==================================================================
            ÉTAPE 2 : CHOIX DES SERVICES DE DÉPART
           ================================================================== */}
        {step === 2 && (
          <div className="space-y-5">
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Tap the services you sell to create them automatically right now. You can always add, edit, or delete services later in Stock → Services.'
                : 'Clique sur les services que tu vends pour les créer automatiquement dès maintenant. Tu pourras toujours en ajouter, modifier ou supprimer plus tard dans Stock → Services.'}
            </p>

            {/* Grille des services populaires */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {STARTER_SERVICES.map((preset) => {
                const selected = isServiceSelected(preset.name);
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => togglePresetService(preset)}
                    className="p-3 rounded-xl border text-left flex items-center gap-2.5 transition relative"
                    style={{
                      backgroundColor: selected ? 'var(--accent-soft)' : 'var(--surface-2)',
                      borderColor: selected ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    <ServiceLogo name={preset.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{preset.name}</p>
                      <p className="text-[10px] truncate" style={{ color: 'var(--text-3)' }}>
                        {preset.type === 'ACCOUNT_BASED'
                          ? isEn
                            ? 'Accounts / screens'
                            : 'Comptes / écrans'
                          : isEn
                          ? 'Direct activation'
                          : 'Activation directe'}
                      </p>
                    </div>
                    {selected && (
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Ajout rapide d'un service personnalisé */}
            <form
              onSubmit={handleAddCustomService}
              className="p-3.5 rounded-xl border space-y-2.5"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <p className="text-xs font-semibold" style={{ color: 'var(--text-2)' }}>
                {isEn ? 'Sell something else? Add a custom service' : 'Tu vends un autre service ? Ajoute-le ici'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  maxLength={60}
                  placeholder={isEn ? 'e.g. Canal+, CapCut Pro...' : 'Ex : Canal+, CapCut Pro...'}
                  className="nc-input flex-1 h-9 text-sm"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
                <select
                  aria-label={isEn ? 'Service type' : 'Type de service'}
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  className="nc-input sm:w-44 h-9 text-xs"
                >
                  <option value="ACCOUNT_BASED">
                    {isEn ? 'Accounts / screens' : 'Comptes / écrans'}
                  </option>
                  <option value="DIRECT">
                    {isEn ? 'Direct activation' : 'Activation directe'}
                  </option>
                </select>
                <button
                  type="submit"
                  disabled={!customName.trim()}
                  className="nc-btn nc-btn-ghost h-9 px-3.5 text-xs shrink-0 border"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isEn ? 'Add' : 'Ajouter'}
                </button>
              </div>

              {customServicesOnly.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {customServicesOnly.map((srv) => (
                    <span
                      key={srv.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      {srv.name}
                      <button
                        type="button"
                        onClick={() => removeService(srv.name)}
                        aria-label={isEn ? `Remove ${srv.name}` : `Retirer ${srv.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </form>

            {/* Pied de navigation Étape 2 */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                className="nc-btn nc-btn-ghost h-10 px-4"
              >
                <ArrowLeft className="w-4 h-4" />
                {isEn ? 'Back' : 'Retour'}
              </button>

              <div className="flex items-center gap-3 justify-end">
                <span className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>
                  {selectedServices.length === 0
                    ? isEn
                      ? 'Optional — you can skip'
                      : 'Optionnel — tu peux passer'
                    : isEn
                    ? `${selectedServices.length} selected`
                    : `${selectedServices.length} sélectionné(s)`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep(3);
                  }}
                  className="nc-btn nc-btn-primary h-11 px-6"
                >
                  {selectedServices.length > 0
                    ? isEn
                      ? 'Next: How to start'
                      : 'Suivant : Voir les étapes'
                    : isEn
                    ? 'Skip for now'
                    : 'Passer pour l’instant'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            ÉTAPE 3 : FEUILLE DE ROUTE CONCRÈTE (3 ÉTAPES + ONGLETS EXACTS)
           ================================================================== */}
        {step === 3 && (
          <div className="space-y-5">
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Nero Compta works in 3 simple steps. Follow this exact order so everything stays automatic:'
                : 'Nero Compta fonctionne en 3 étapes simples. Suis cet ordre exact pour que tout se calcule automatiquement :'}
            </p>

            <div className="space-y-3">
              {/* Étape 1 de la feuille de route */}
              <div
                className="p-4 rounded-xl border flex items-start gap-3.5"
                style={{
                  backgroundColor: selectedServices.length > 0 ? 'var(--accent-soft)' : 'var(--surface-2)',
                  borderColor: selectedServices.length > 0 ? 'var(--accent)' : 'var(--border)',
                }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold nc-mono text-sm"
                  style={{
                    backgroundColor: selectedServices.length > 0 ? 'var(--accent)' : 'var(--surface)',
                    color: selectedServices.length > 0 ? 'var(--on-accent)' : 'var(--accent-text)',
                  }}
                >
                  {selectedServices.length > 0 ? <Check className="w-4 h-4" /> : '1'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-sm">
                      {selectedServices.length > 0
                        ? isEn
                          ? `1. Your ${selectedServices.length} starter service(s) will be created automatically`
                          : `1. Tes ${selectedServices.length} service(s) de départ seront créés automatiquement`
                        : isEn
                        ? '1. Create your services'
                        : '1. Ajouter tes services'}
                    </p>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
                    >
                      <Layers className="w-3 h-3 inline mr-1 -mt-0.5" />
                      {isEn ? 'Stock → Services' : 'Stock → Services'}
                    </span>
                  </div>
                  {selectedServices.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {selectedServices.map((s) => (
                        <span
                          key={s.name}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-md border"
                          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                      {isEn
                        ? 'Open the Stock tab to add the services you sell (Netflix, IPTV, Spotify...).'
                        : 'Ouvre l’onglet Stock pour créer les services que tu vends (Netflix, IPTV, Spotify...).'}
                    </p>
                  )}
                </div>
              </div>

              {/* Étape 2 de la feuille de route */}
              <div
                className="p-4 rounded-xl border flex items-start gap-3.5"
                style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold nc-mono text-sm"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--accent-text)' }}
                >
                  2
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-sm">
                      {isEn ? '2. Add your provider accounts' : '2. Ajouter tes comptes fournisseurs'}
                    </p>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
                    >
                      <KeyRound className="w-3 h-3 inline mr-1 -mt-0.5" />
                      {isEn ? 'Stock → Accounts' : 'Stock → Comptes'}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                    {isEn
                      ? 'Click "+ New account", enter the email, password, purchase cost, and screens/PINs once. Nero Compta tracks expiration automatically.'
                      : 'Clique sur « + Nouveau compte », renseigne l’email, le mot de passe, le coût d’achat et tes écrans/PIN une seule fois. Les expirations se gèrent toutes seules.'}
                  </p>
                </div>
              </div>

              {/* Étape 3 de la feuille de route */}
              <div
                className="p-4 rounded-xl border flex items-start gap-3.5"
                style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold nc-mono text-sm"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--accent-text)' }}
                >
                  3
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-sm">
                      {isEn ? '3. Make your 1st Express Sale & deliver on WhatsApp' : '3. Faire ta 1ʳᵉ Vente Express & livrer sur WhatsApp'}
                    </p>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
                    >
                      <Receipt className="w-3 h-3 inline mr-1 -mt-0.5" />
                      {isEn ? 'Sales → Express Sale' : 'Ventes → Vente Express'}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                    {isEn
                      ? 'Pick or create a client, select an available screen, enter the amount collected, and send the credentials on WhatsApp in 1 click.'
                      : 'Choisis ou crée le client, sélectionne un écran libre, saisis le montant encaissé et envoie les accès sur WhatsApp en 1 clic.'}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 text-xs"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
              <span>
                {isEn
                  ? 'A quick Getting Started checklist will stay on your Dashboard until your first sale is recorded.'
                  : 'Un petit Guide de démarrage restera visible sur ton Tableau de bord jusqu’à ta première vente.'}
              </span>
            </div>

            {/* Actions finales */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setError('');
                  setStep(2);
                }}
                className="nc-btn nc-btn-ghost h-10 px-4"
              >
                <ArrowLeft className="w-4 h-4" />
                {isEn ? 'Back' : 'Retour'}
              </button>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('dashboard')}
                  className="nc-btn nc-btn-ghost h-11 px-4 border text-sm"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {loadingTarget === 'dashboard'
                    ? isEn
                      ? 'Saving...'
                      : 'Enregistrement...'
                    : isEn
                    ? 'Go to Dashboard'
                    : 'Aller au Tableau de bord'}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('inventory')}
                  className="nc-btn nc-btn-primary h-11 px-5 text-sm"
                >
                  {loadingTarget === 'inventory'
                    ? isEn
                      ? 'Creating workspace...'
                      : 'Création en cours...'
                    : isEn
                    ? 'Finish & add my 1st account'
                    : 'Terminer et ajouter mon 1er compte'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding;