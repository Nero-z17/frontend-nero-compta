// ============================================================================
// frontend/src/pages/Settings.jsx (V2.3)
// Rôle : Centre de paramètres repensé de Nero Compta (/app/parametres).
//        - Carte Identité & Photo de profil (compression <canvas> 160x160 auto)
//        - Carte Préférences (Langue, Devise) & Alertes Telegram chiffrées AES-256
//        - Modèles WhatsApp, Exports Excel/JSON, Corbeille & Journal d'activité
// ============================================================================

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Sliders,
  MessageSquareText,
  Download,
  Trash2,
  History,
  Send,
  RotateCcw,
  Save,
  FileSpreadsheet,
  FileJson,
  Camera,
  User,
  Bell,
  CheckCircle2,
  Mail,
  ArrowLeft,
  ShieldCheck,
  Search,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { exportNeroWorkbook } from '../utils/exportExcel';
import PageTabs from '../components/common/PageTabs';

const VARIABLES = ['{client}', '{service}', '{email}', '{password}', '{profile}', '{pin}', '{end_date}', '{remaining}'];

/**
 * Recadre au centre et compresse une image choisie par l'utilisateur en 160x160 px
 * (WebP ou JPEG, ~10-20 Ko) pour un stockage persistant dans User.avatar_url
 * sans dépendre du disque éphémère de Render.
 */
function compressAvatarToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Impossible de lire cette image.'));
    };
    img.src = objectUrl;
  });
}

const Settings = () => {
  const { user, setUser } = useAuth();
  const isDemo = user?.role === 'DEMO';
  const { lang, setLanguage, t } = useLanguage();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const isEn = lang === 'en';
  const locale = isEn ? 'en-US' : 'fr-FR';

  const [tab, setTab] = useState('general'); // 'general' | 'templates' | 'exports' | 'trash' | 'audit'

  const [profile, setProfile] = useState({
    username: user?.username || '',
    email: user?.email || '',
    avatar_url: user?.avatar_url || null,
    currency: user?.currency || 'FCFA',
    language: lang,
    alert_days_before: 3,
    telegram_chat_id: '',
    telegram_bot_token: '',
    has_telegram_token: false,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [processingAvatar, setProcessingAvatar] = useState(false);

  const [templates, setTemplates] = useState([]);
  const [editingTpl, setEditingTpl] = useState(null);
  const [trash, setTrash] = useState({ services: [], accounts: [], clients: [], subscriptions: [], expenses: [] });
  const [logs, setLogs] = useState([]);
  const [auditFilter, setAuditFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  // Flux sécurisé de changement d'email par OTP (avec retour en arrière / annulation)
  const [emailChangeStep, setEmailChangeStep] = useState('idle'); // 'idle' | 'input' | 'otp'
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailChangeLoading, setEmailChangeLoading] = useState(false);

  const loadTabData = useCallback(async () => {
    try {
      if (tab === 'general') {
        const res = await api.get('/settings/profile');
        setProfile((prev) => ({
          ...prev,
          username: res.data.username || '',
          email: res.data.email || '',
          avatar_url: res.data.avatar_url || null,
          currency: res.data.currency || 'FCFA',
          language: res.data.language || lang,
          alert_days_before: res.data.alert_days_before || 3,
          telegram_chat_id: res.data.telegram_chat_id || '',
          has_telegram_token: Boolean(res.data.has_telegram_token),
          telegram_bot_token: '',
        }));
      } else if (tab === 'templates') {
        const res = await api.get('/settings/templates');
        setTemplates(res.data || []);
      } else if (tab === 'trash') {
        const res = await api.get('/settings/trash');
        setTrash(res.data || { services: [], accounts: [], clients: [], subscriptions: [], expenses: [] });
      } else if (tab === 'audit') {
        const res = await api.get('/settings/activity?limit=60');
        setLogs(res.data || []);
      }
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  }, [tab, lang, t]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return toast.error(isEn ? 'Please select an image file (JPG, PNG, WebP).' : 'Choisissez un fichier image (JPG, PNG, WebP).');
    }
    if (file.size > 5 * 1024 * 1024) {
      return toast.error(isEn ? 'Image is too large (max 5 MB).' : 'Image trop lourde (5 Mo maximum).');
    }

    setProcessingAvatar(true);
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      setProfile((prev) => ({ ...prev, avatar_url: dataUrl }));
      toast.success(
        isEn ? 'Photo ready — click Save to apply.' : 'Photo prête — cliquez sur Enregistrer pour valider.'
      );
    } catch (err) {
      toast.error(isEn ? 'Could not process this image.' : 'Impossible de traiter cette image.');
    } finally {
      setProcessingAvatar(false);
    }
  };

  // Sauvegarde du profil + synchronisation immédiate (avatar, pseudo, devise, langue) partout dans l'app
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    setSavingProfile(true);
    try {
      const res = await api.put('/settings/profile', {
        username: profile.username,
        avatar_url: profile.avatar_url,
        currency: profile.currency,
        language: profile.language,
        alert_days_before: profile.alert_days_before,
        telegram_chat_id: profile.telegram_chat_id,
        telegram_bot_token: profile.telegram_bot_token,
      });
      setLanguage(res.data.language || profile.language);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              username: res.data.username ?? prev.username,
              email: res.data.email ?? prev.email,
              avatar_url: res.data.avatar_url ?? null,
              currency: res.data.currency || profile.currency,
              language: res.data.language || profile.language,
            }
          : prev
      );
      toast.success(t('settings.profileSaved'));
      await loadTabData();
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setSavingProfile(false);
    }
  };


  const handleRequestEmailChange = async () => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    const target = newEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return toast.error(isEn ? 'Please enter a valid email address.' : 'Veuillez saisir une adresse email valide.');
    }
    setEmailChangeLoading(true);
    try {
      const res = await api.post('/settings/email/request-change', { new_email: target });
      setNewEmailInput(target);
      setEmailOtpCode('');
      setEmailChangeStep('otp');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setEmailChangeLoading(false);
    }
  };

  const handleConfirmEmailChange = async () => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    if (!/^\d{6}$/.test(emailOtpCode.trim())) {
      return toast.error(isEn ? 'Enter the 6-digit code sent to your new email.' : 'Saisissez le code à 6 chiffres reçu par email.');
    }
    setEmailChangeLoading(true);
    try {
      const res = await api.post('/settings/email/confirm-change', {
        new_email: newEmailInput.trim().toLowerCase(),
        code: emailOtpCode.trim(),
      });
      setProfile((prev) => ({ ...prev, email: res.data.email }));
      setUser((prev) => (prev ? { ...prev, email: res.data.email } : prev));
      setEmailChangeStep('idle');
      setNewEmailInput('');
      setEmailOtpCode('');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setEmailChangeLoading(false);
    }
  };

  const handleCancelEmailChange = () => {
    setEmailChangeStep('idle');
    setNewEmailInput('');
    setEmailOtpCode('');
  };

  const handleTestTelegram = async () => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    setTestingTelegram(true);
    try {
      const res = await api.post('/settings/telegram/test');
      toast.success(res.data.message || t('settings.telegramTestSuccess'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleSendTelegramReport = async () => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    setSendingReport(true);
    try {
      const res = await api.post('/settings/telegram/send-now');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.errorGeneric'));
    } finally {
      setSendingReport(false);
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    try {
      await api.put(`/settings/templates/${editingTpl.id}`, {
        name: editingTpl.name,
        content: editingTpl.content,
      });
      setEditingTpl(null);
      loadTabData();
      toast.success(isEn ? 'Template saved!' : 'Modèle enregistré !');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  };

  const handleRestore = async (endpoint, id) => {
    if (isDemo) return toast.warning(t('common.demoBlocked'));
    try {
      await api.post(`/${endpoint}/${id}/restore`);
      loadTabData();
      toast.success(t('settings.restoreSuccess'));
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      await exportNeroWorkbook({ lang, currency: profile.currency || user?.currency || 'FCFA' });
      toast.success(isEn ? 'Excel report downloaded!' : 'Rapport Excel téléchargé !');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const [subsRes, accRes, expRes, cltRes, srvRes] = await Promise.all([
        api.get('/subscriptions'),
        api.get('/accounts'),
        api.get('/expenses'),
        api.get('/clients'),
        api.get('/services'),
      ]);
      const payload = {
        exported_at: new Date().toISOString(),
        services: srvRes.data,
        accounts: accRes.data,
        clients: cltRes.data,
        subscriptions: subsRes.data,
        expenses: expRes.data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Nero_Compta_Backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(isEn ? 'JSON backup downloaded!' : 'Sauvegarde JSON téléchargée !');
    } catch (err) {
      toast.error(t('common.errorGeneric'));
    } finally {
      setExporting(false);
    }
  };

  const totalTrashCount =
    (trash.services?.length || 0) +
    (trash.accounts?.length || 0) +
    (trash.clients?.length || 0) +
    (trash.subscriptions?.length || 0) +
    (trash.expenses?.length || 0);

  const initials = (profile.username || profile.email || 'NC').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{t('settings.title')}</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
          {t('settings.subtitle')}
        </p>
      </div>

      {/* Onglets */}
      <PageTabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'general', label: t('settings.tabProfile'), icon: Sliders },
          { id: 'templates', label: t('settings.tabTemplates'), icon: MessageSquareText },
          { id: 'exports', label: 'Exports & Backup', icon: Download },
          { id: 'trash', label: t('settings.tabTrash'), icon: Trash2, count: totalTrashCount || undefined },
          { id: 'audit', label: t('settings.tabActivity'), icon: History },
        ]}
      />

      {/* ONGLET 1 : PROFIL, PHOTO, PRÉFÉRENCES & TELEGRAM (REFONTE MODERNE EN 2 CARTES) */}
      {tab === 'general' && (
        <form onSubmit={handleSaveProfile} className="max-w-4xl space-y-5">
          {/* CARTE 1 : IDENTITÉ & PHOTO DE PROFIL */}
          <section className="nc-card p-5 sm:p-6 space-y-6">
            <div className="flex items-center gap-2.5 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base">
                  {isEn ? 'Profile & Preferences' : 'Mon profil & Préférences'}
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                  {isEn
                    ? 'Customize your photo, username, display language and currency.'
                    : 'Personnalisez votre photo, votre nom, la langue et la devise de votre espace.'}
                </p>
              </div>
            </div>

            {/* Bloc Photo de profil */}
            <div
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                disabled={isDemo || processingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="relative group w-20 h-20 rounded-full overflow-hidden shrink-0 border-2 transition focus:outline-none"
                style={{ borderColor: 'var(--accent)' }}
                title={isEn ? 'Change profile photo' : 'Changer la photo de profil'}
              >
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.username || 'Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center font-display font-extrabold text-xl"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                  >
                    {initials}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                  <Camera className="w-5 h-5" />
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarFileChange}
                className="hidden"
              />

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-sm font-bold truncate">
                    {profile.username || (isEn ? 'Your name' : 'Votre nom')}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-3)' }}>
                    {isEn
                      ? 'JPG, PNG or WebP — automatically cropped to square.'
                      : 'JPG, PNG ou WebP — recadrée et optimisée automatiquement.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isDemo || processingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    className="nc-btn nc-btn-secondary h-8 px-3 text-xs"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {processingAvatar
                      ? t('common.loading')
                      : profile.avatar_url
                        ? isEn ? 'Change photo' : 'Changer la photo'
                        : isEn ? 'Add photo' : 'Ajouter une photo'}
                  </button>
                  {profile.avatar_url && (
                    <button
                      type="button"
                      disabled={isDemo}
                      onClick={() => setProfile((prev) => ({ ...prev, avatar_url: null }))}
                      className="nc-btn nc-btn-ghost h-8 px-2.5 text-xs"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isEn ? 'Remove' : 'Supprimer'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Grille champs identité & préférences */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isEn ? 'Username' : "Nom d'utilisateur"}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  className="nc-input"
                  value={profile.username}
                  onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold">Email</label>
                  {emailChangeStep === 'idle' && !isDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewEmailInput('');
                        setEmailOtpCode('');
                        setEmailChangeStep('input');
                      }}
                      className="text-[11px] font-semibold hover:underline"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      {isEn ? 'Change email' : "Changer d'email"}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="email"
                    readOnly
                    className="nc-input pr-9 opacity-85 cursor-not-allowed"
                    value={profile.email}
                  />
                  <ShieldCheck
                    className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--accent-text)' }}
                    title={isEn ? 'Verified email' : 'Email vérifié'}
                  />
                </div>
              </div>

              {emailChangeStep !== 'idle' && (
                <div
                  className="sm:col-span-2 p-4 rounded-2xl border space-y-3"
                  style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--accent)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                      <p className="text-xs font-bold">
                        {emailChangeStep === 'input'
                          ? isEn
                            ? 'Change your email address (OTP verification required)'
                            : "Changer votre adresse email (vérification par code requise)"
                          : isEn
                            ? `Enter the 6-digit code sent to ${newEmailInput}`
                            : `Saisissez le code à 6 chiffres envoyé à ${newEmailInput}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelEmailChange}
                      className="text-xs hover:underline"
                      style={{ color: 'var(--text-3)' }}
                    >
                      {t('common.cancel')}
                    </button>
                  </div>

                  {emailChangeStep === 'input' ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        placeholder={isEn ? 'new-email@example.com' : 'nouvelle-adresse@exemple.com'}
                        className="nc-input flex-1"
                        value={newEmailInput}
                        onChange={(e) => setNewEmailInput(e.target.value)}
                      />
                      <button
                        type="button"
                        disabled={emailChangeLoading}
                        onClick={handleRequestEmailChange}
                        className="nc-btn nc-btn-primary h-10 px-4 text-xs shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {emailChangeLoading
                          ? t('common.loading')
                          : isEn ? 'Send code' : 'Envoyer le code'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          className="nc-input nc-mono tracking-[0.35em] text-center font-bold flex-1"
                          value={emailOtpCode}
                          onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                        <button
                          type="button"
                          disabled={emailChangeLoading}
                          onClick={handleConfirmEmailChange}
                          className="nc-btn nc-btn-primary h-10 px-4 text-xs shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {emailChangeLoading
                            ? t('common.loading')
                            : isEn ? 'Verify & Save' : 'Vérifier & Valider'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setEmailOtpCode('');
                            setEmailChangeStep('input');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:underline"
                          style={{ color: 'var(--text-2)' }}
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          {isEn ? 'Wrong email? Go back' : "Erreur d'adresse ? Revenir en arrière"}
                        </button>
                        <button
                          type="button"
                          disabled={emailChangeLoading}
                          onClick={handleRequestEmailChange}
                          className="font-semibold hover:underline"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          {isEn ? 'Resend code' : 'Renvoyer le code'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">{t('settings.language')}</label>
                <select
                  className="nc-input"
                  value={profile.language}
                  onChange={(e) => setProfile({ ...profile, language: e.target.value })}
                >
                  <option value="fr">Français (FR)</option>
                  <option value="en">English (EN)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">{t('settings.currency')}</label>
                <select
                  className="nc-input"
                  value={profile.currency}
                  onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
                >
                  <option value="FCFA">FCFA (XAF)</option>
                  <option value="XOF">CFA Ouest (XOF)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="USD">Dollar US (USD)</option>
                  <option value="CAD">Dollar CA (CAD)</option>
                  <option value="GBP">Livre (GBP)</option>
                  <option value="MAD">Dirham (MAD)</option>
                  <option value="NGN">Naira (NGN)</option>
                </select>
              </div>
            </div>
          </section>

          {/* CARTE 2 : ALERTES & BOT TELEGRAM */}
          <section className="nc-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base">{t('settings.tabTelegram')}</h2>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                    {isEn
                      ? 'Receive automatic expiration alerts and daily summaries.'
                      : "Recevez automatiquement les rappels d'échéance et votre bilan quotidien."}
                  </p>
                </div>
              </div>

              {profile.has_telegram_token && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isEn ? 'Bot configured' : 'Bot configuré'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isEn ? 'Alert days before expiry' : 'Jours avant alerte'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  className="nc-input"
                  value={profile.alert_days_before}
                  onChange={(e) => setProfile({ ...profile, alert_days_before: Number(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">{t('settings.telegramChatId')}</label>
                <input
                  type="text"
                  placeholder="ex: 123456789"
                  className="nc-input nc-mono"
                  value={profile.telegram_chat_id}
                  onChange={(e) => setProfile({ ...profile, telegram_chat_id: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">{t('settings.telegramBotToken')}</label>
                <input
                  type="password"
                  placeholder={
                    profile.has_telegram_token
                      ? isEn ? '•••••••••••••••••••• (leave blank to keep current)' : '•••••••••••••••••••• (laisser vide pour conserver)'
                      : '123456:ABC-DEF...'
                  }
                  className="nc-input nc-mono"
                  value={profile.telegram_bot_token}
                  onChange={(e) => setProfile({ ...profile, telegram_bot_token: e.target.value })}
                />
              </div>
            </div>

            <div
              className="pt-4 border-t flex flex-wrap items-center justify-between gap-2"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={testingTelegram || isDemo}
                  onClick={handleTestTelegram}
                  className="nc-btn nc-btn-secondary h-9 px-3 text-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  {testingTelegram ? t('common.loading') : t('settings.telegramTest')}
                </button>
                <button
                  type="button"
                  disabled={sendingReport || isDemo}
                  onClick={handleSendTelegramReport}
                  className="nc-btn nc-btn-secondary h-9 px-3 text-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingReport
                    ? t('common.loading')
                    : isEn
                      ? 'Send daily report'
                      : 'Recevoir le bilan'}
                </button>
              </div>

              <button
                type="submit"
                disabled={savingProfile || isDemo}
                className="nc-btn nc-btn-primary h-10 px-5 text-xs"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? t('common.saving') : t('settings.saveProfile')}
              </button>
            </div>
          </section>
        </form>
      )}

      {/* ONGLET 2 : MODÈLES WHATSAPP */}
      {tab === 'templates' && (
        <div className="space-y-4 max-w-3xl">
          <div className="nc-card p-4 text-xs" style={{ color: 'var(--text-3)' }}>
            <p className="font-semibold mb-2" style={{ color: 'var(--text-2)' }}>
              {isEn
                ? 'Variables supported (Direct services automatically omit email/password/profile/PIN):'
                : 'Variables disponibles (les services directs omettent automatiquement email/mdp/profil/PIN) :'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {VARIABLES.map((v) => (
                <code
                  key={v}
                  className="px-2 py-0.5 rounded nc-mono text-[11px]"
                  style={{ backgroundColor: 'var(--surface-2)', color: 'var(--accent-text)' }}
                >
                  {v}
                </code>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {templates.map((tpl) => (
              <div key={tpl.id} className="nc-card p-4 space-y-2">
                {editingTpl?.id === tpl.id ? (
                  <form onSubmit={handleSaveTemplate} className="space-y-3">
                    <input
                      type="text"
                      className="nc-input font-semibold"
                      value={editingTpl.name}
                      onChange={(e) => setEditingTpl({ ...editingTpl, name: e.target.value })}
                    />
                    <textarea
                      rows={5}
                      className="nc-input nc-mono text-xs"
                      value={editingTpl.content}
                      onChange={(e) => setEditingTpl({ ...editingTpl, content: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <button type="submit" className="nc-btn nc-btn-primary text-xs">
                        {t('common.save')}
                      </button>
                      <button type="button" onClick={() => setEditingTpl(null)} className="nc-btn nc-btn-ghost text-xs">
                        {t('common.cancel')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm">
                        {tpl.name}{' '}
                        <span className="text-[11px] font-normal" style={{ color: 'var(--text-3)' }}>
                          ({tpl.type})
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={isDemo}
                        onClick={() => setEditingTpl(tpl)}
                        className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs"
                      >
                        {t('common.edit')}
                      </button>
                    </div>
                    <pre
                      className="text-xs p-3 rounded-xl whitespace-pre-wrap nc-mono"
                      style={{ backgroundColor: 'var(--surface-2)' }}
                    >
                      {tpl.content}
                    </pre>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONGLET 3 : EXPORTS & BACKUP */}
      {tab === 'exports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
          <div className="nc-card p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h2 className="font-display font-extrabold text-base">
                {isEn ? 'Designed Excel Report (.xlsx)' : 'Rapport Excel Designé (.xlsx)'}
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                {isEn
                  ? '5 formatted sheets (Summary, Sales, Accounts, Expenses, Clients) with totals, filters & formulas.'
                  : '5 onglets mis en page (Synthèse, Ventes, Comptes, Dépenses, Clients) avec totaux, filtres et formules.'}
              </p>
            </div>
            <button type="button" disabled={exporting} onClick={handleExportExcel} className="nc-btn nc-btn-primary w-full">
              <Download className="w-4 h-4" />
              {exporting ? t('common.loading') : t('finances.exportExcel')}
            </button>
          </div>

          <div className="nc-card p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ backgroundColor: 'var(--info-soft)', color: 'var(--info)' }}
              >
                <FileJson className="w-5 h-5" />
              </div>
              <h2 className="font-display font-extrabold text-base">
                {isEn ? 'Full JSON Backup' : 'Sauvegarde Complète JSON'}
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                {isEn
                  ? 'Raw structured archive of all your services, accounts, clients, sales and expenses.'
                  : 'Archive structurée complète de vos services, comptes, clients, ventes et dépenses.'}
              </p>
            </div>
            <button type="button" disabled={exporting} onClick={handleExportJson} className="nc-btn nc-btn-secondary w-full">
              <Download className="w-4 h-4" />
              {isEn ? 'Download JSON' : 'Télécharger JSON'}
            </button>
          </div>
        </div>
      )}

      {/* ONGLET 4 : CORBEILLE GLOBALE */}
      {tab === 'trash' && (
        <div className="nc-card p-5 max-w-3xl space-y-4">
          {totalTrashCount === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--text-3)' }}>
              {t('settings.trashEmpty')}
            </p>
          ) : (
            [
              { key: 'services', endpoint: 'services', label: 'Services', getTitle: (x) => x.name },
              { key: 'accounts', endpoint: 'accounts', label: isEn ? 'Accounts' : 'Comptes', getTitle: (x) => x.label || x.email },
              { key: 'clients', endpoint: 'clients', label: 'Clients', getTitle: (x) => `${x.name} (${x.whatsapp_number})` },
              { key: 'subscriptions', endpoint: 'subscriptions', label: isEn ? 'Sales' : 'Ventes', getTitle: (x) => `${x.client?.name || 'Client'} — ${x.service?.name || 'Service'}` },
              { key: 'expenses', endpoint: 'expenses', label: isEn ? 'Expenses' : 'Dépenses', getTitle: (x) => `${x.category} (${x.amount})` },
            ].map(({ key, endpoint, label, getTitle }) =>
              (trash[key] || []).length > 0 ? (
                <div key={key} className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                    {label} ({trash[key].length})
                  </h3>
                  {trash[key].map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border flex items-center justify-between gap-2"
                      style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                    >
                      <span className="text-xs sm:text-sm font-medium truncate">{getTitle(item)}</span>
                      <button
                        type="button"
                        disabled={isDemo}
                        onClick={() => handleRestore(endpoint, item.id)}
                        className="nc-btn nc-btn-secondary h-8 px-2.5 text-xs shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t('common.restore')}
                      </button>
                    </div>
                  ))}
                </div>
              ) : null
            )
          )}
        </div>
      )}

      {/* ONGLET 5 : JOURNAL D'ACTIVITÉ */}
      {tab === 'audit' && (() => {
        const ENTITY_LABELS = {
          SUBSCRIPTION: isEn ? 'Sale' : 'Vente',
          PAYMENT: isEn ? 'Payment' : 'Paiement',
          CLIENT: isEn ? 'Client' : 'Client',
          ACCOUNT: isEn ? 'Account' : 'Compte',
          PROFILE: isEn ? 'Profile' : 'Profil',
          SERVICE: isEn ? 'Service' : 'Service',
          EXPENSE: isEn ? 'Expense' : 'Dépense',
          USER: isEn ? 'Profile & Settings' : 'Paramètres',
          IMPORT: isEn ? 'Import' : 'Import',
        };

        const ACTION_LABELS = {
          CREATED: isEn ? 'Created' : 'Créé',
          UPDATED: isEn ? 'Updated' : 'Modifié',
          SOFT_DELETED: isEn ? 'Moved to trash' : 'Mis à la corbeille',
          RESTORED: isEn ? 'Restored' : 'Restauré',
          RENEWED: isEn ? 'Renewed' : 'Renouvelé',
          PAYMENT_ADDED: isEn ? 'Payment recorded' : 'Paiement encaissé',
          DELIVERED: isEn ? 'Access delivered' : 'Accès livrés',
          STATUS_CHANGED: isEn ? 'Status changed' : 'Statut modifié',
          SWAPPED: isEn ? 'Migrated / Swapped' : 'Migré (Swap)',
          SETTINGS_UPDATED: isEn ? 'Settings updated' : 'Paramètres mis à jour',
          EMAIL_CHANGED: isEn ? 'Email changed (verified)' : 'Email modifié (vérifié)',
          IMPORT_V1_BACKUP: isEn ? 'V1 backup imported' : 'Sauvegarde V1 importée',
        };

        const formatLogDetails = (log) => {
          const d = log.details && typeof log.details === 'object' ? log.details : {};
          const parts = [];
          const curr = profile.currency || user?.currency || 'FCFA';

          if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
          if (d.agreed_price !== undefined) parts.push(`${isEn ? 'Price' : 'Prix'}: ${Number(d.agreed_price).toLocaleString(locale)} ${curr}`);
          if (d.initial_payment !== undefined && Number(d.initial_payment) > 0) parts.push(`${isEn ? 'Paid' : 'Payé'}: ${Number(d.initial_payment).toLocaleString(locale)} ${curr}`);
          if (d.amount !== undefined) parts.push(`${isEn ? 'Amount' : 'Montant'}: ${Number(d.amount).toLocaleString(locale)} ${curr}`);
          if (d.method) parts.push(`${isEn ? 'Method' : 'Mode'}: ${d.method}`);
          if (d.status) parts.push(`${isEn ? 'Status' : 'Statut'}: ${d.status}`);
          if (d.months) parts.push(`${d.months} ${isEn ? 'mo.' : 'mois'}`);
          if (d.password_changed) parts.push(isEn ? 'Password updated' : 'Mot de passe modifié');
          if (d.avatar_updated) parts.push(isEn ? 'Photo updated' : 'Photo mise à jour');
          if (d.currency && log.entity_type === 'USER') parts.push(`${isEn ? 'Currency' : 'Devise'}: ${d.currency}`);
          if (d.alert_days_before) parts.push(`${isEn ? 'Alert' : 'Alerte'}: J-${d.alert_days_before}`);
          if (d.clients !== undefined && d.subscriptions !== undefined) {
            parts.push(`${d.clients} clients, ${d.accounts} comptes, ${d.subscriptions} abonnements`);
          }
          return parts;
        };

        const q = auditSearch.trim().toLowerCase();
        const filteredLogs = logs.filter((log) => {
          if (auditFilter !== 'ALL' && log.entity_type !== auditFilter) return false;
          if (!q) return true;
          const haystack = [
            log.entity_type,
            ENTITY_LABELS[log.entity_type],
            log.action,
            ACTION_LABELS[log.action],
            log.target_label,
            ...formatLogDetails(log),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });

        return (
          <div className="space-y-4 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-3)' }} />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder={isEn ? 'Filter activity (client, account, amount...)' : 'Filtrer le journal (client, compte, montant...)'}
                  className="nc-input h-9 pl-9 pr-8 text-xs"
                />
                {auditSearch && (
                  <button
                    type="button"
                    onClick={() => setAuditSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-3)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', 'SUBSCRIPTION', 'PAYMENT', 'CLIENT', 'ACCOUNT', 'EXPENSE', 'USER'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAuditFilter(cat)}
                    className="px-2.5 h-8 rounded-lg text-[11px] font-semibold border transition"
                    style={
                      auditFilter === cat
                        ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                        : { backgroundColor: 'var(--surface)', color: 'var(--text-2)', borderColor: 'var(--border)' }
                    }
                  >
                    {cat === 'ALL' ? (isEn ? 'All' : 'Tout') : ENTITY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="nc-card divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              {filteredLogs.length === 0 ? (
                <p className="p-8 text-center text-sm" style={{ color: 'var(--text-3)' }}>
                  {t('common.none')}
                </p>
              ) : (
                filteredLogs.map((log) => {
                  const detailChips = formatLogDetails(log);
                  const isDanger = log.action === 'SOFT_DELETED';
                  return (
                    <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                            style={{
                              backgroundColor: isDanger ? 'rgba(239,68,68,0.12)' : 'var(--accent-soft)',
                              color: isDanger ? 'var(--danger)' : 'var(--accent-text)',
                            }}
                          >
                            {ENTITY_LABELS[log.entity_type] || log.entity_type}
                          </span>
                          <span className="font-bold" style={{ color: 'var(--text)' }}>
                            {ACTION_LABELS[log.action] || log.action}
                          </span>
                          {log.target_label && (
                            <span className="font-medium truncate" style={{ color: 'var(--text-2)' }}>
                              — {log.target_label}
                            </span>
                          )}
                        </div>

                        {detailChips.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {detailChips.map((chip, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md text-[11px] nc-mono"
                                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <span className="shrink-0 nc-mono text-[11px]" style={{ color: 'var(--text-3)' }}>
                        {new Date(log.created_at).toLocaleString(locale)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default Settings;