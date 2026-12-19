// ============================================================================
// frontend/src/components/common/AppShell.jsx
// Rôle : Coque principale de l'application connectée (Sidebar desktop, Header
//        mobile, Bottom bar mobile, Mode discret, Thème, Switch FR/EN global).
// ============================================================================

import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Layers,
  Wallet,
  Settings,
  Eye,
  EyeOff,
  Sun,
  Moon,
  LogOut,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const AppShell = ({ onOpenCommandPalette, onOpenAi }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, privacyMode, togglePrivacy } = useTheme();
  const { lang, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  // Synchronise la langue depuis le profil utilisateur uniquement si aucun choix local n'a été forcé
  useEffect(() => {
    if (user?.language && (user.language === 'fr' || user.language === 'en')) {
      const saved = localStorage.getItem('nc_lang');
      if (!saved) setLanguage(user.language);
    }
  }, [user?.language, setLanguage]);

  // Bascule FR <-> EN partout (UI + localStorage + profil DB + réponses IA)
  const handleToggleLanguage = () => {
    const next = lang === 'fr' ? 'en' : 'fr';
    setLanguage(next, { syncServer: true });
  };

  // Définition des 5 espaces métier traduits dynamiquement
  const NAV_ITEMS = [
    { to: '/app', label: t('nav.dashboard'), shortLabel: t('nav.dashboardShort'), icon: LayoutDashboard, end: true },
    { to: '/app/ventes', label: t('nav.sales'), shortLabel: t('nav.salesShort'), icon: Receipt },
    { to: '/app/inventaire', label: t('nav.inventory'), shortLabel: t('nav.inventoryShort'), icon: Layers },
    { to: '/app/finances', label: t('nav.finances'), shortLabel: t('nav.financesShort'), icon: Wallet },
    { to: '/app/parametres', label: t('nav.settings'), shortLabel: t('nav.settingsShort'), icon: Settings },
  ];

  // Raccourci clavier global Ctrl+K (ou Cmd+K sur Mac) pour ouvrir la palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (onOpenCommandPalette) onOpenCommandPalette();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenCommandPalette]);

  // Déconnexion propre avec animation Nero Compta
  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen relative flex flex-col md:flex-row">
      {/* Calque quadrillage de fond fixe */}
      <div className="nc-grid-backdrop" aria-hidden="true" />

      {/* ====================================================================
          SIDEBAR DESKTOP (>= md / 768px)
         ==================================================================== */}
      <aside
        className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 z-30 border-r"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Logo Nero Compta */}
        <div className="h-16 px-5 flex items-center gap-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="w-9 h-9 rounded-xl bg-[#090B0A] flex items-center justify-center p-1.5 shrink-0 border border-[#232A25]">
            <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
          </div>
          <div className="font-display font-extrabold text-[17px] tracking-tight leading-none">
            <span>Nero </span>
            <span style={{ color: 'var(--accent-text)' }}>Compta</span>
          </div>
        </div>

        {/* Outils rapides : Recherche Ctrl+K + Copilote IA */}
        <div className="px-3 pt-4 pb-2 space-y-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-3)',
            }}
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              {t('nav.quickSearch')}
            </span>
            <kbd
              className="px-1.5 py-0.5 rounded text-[10px] nc-mono border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-2)' }}
            >
              Ctrl K
            </kbd>
          </button>

          {/* Bouton Copilote IA */}
          <button
            type="button"
            onClick={onOpenAi}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border)',
              color: 'var(--accent-text)',
            }}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              {t('nav.copilot')}
            </span>
            <span className="text-[10px] nc-mono opacity-80">{t('nav.copilotLive')}</span>
          </button>
        </div>

        {/* Navigation des 5 espaces métier */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent-text)' : 'var(--text-2)',
                fontWeight: isActive ? 600 : 500,
              })}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pied de sidebar : Mode Discret + Thème + Langue FR/EN + Profil */}
        <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePrivacy}
              title={privacyMode ? t('nav.togglePrivacyOff') : t('nav.togglePrivacyOn')}
              className="flex-1 nc-btn nc-btn-ghost h-9 px-2 text-xs"
              style={{
                backgroundColor: privacyMode ? 'var(--warning-soft)' : 'transparent',
                color: privacyMode ? 'var(--warning)' : 'var(--text-2)',
              }}
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{privacyMode ? t('nav.hidden') : t('nav.discreet')}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={t('nav.toggleTheme')}
              className="nc-btn nc-btn-ghost h-9 px-2.5 text-xs"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              title={t('nav.toggleLang')}
              className="nc-btn nc-btn-ghost h-9 px-2.5 text-xs nc-mono font-bold"
            >
              {lang.toUpperCase()}
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl"
            style={{ backgroundColor: 'var(--surface-2)' }}
          >
            <NavLink
              to="/app/parametres"
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
              title={t('nav.settings')}
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user?.username || 'Profil'}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border"
                  style={{ borderColor: 'var(--border)' }}
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate group-hover:underline">
                  {user?.username || 'Admin'}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                  {user?.currency || 'FCFA'}
                </p>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              title={t('nav.logout')}
              className="p-1.5 rounded-lg transition hover:opacity-80 shrink-0"
              style={{ color: 'var(--danger)' }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ====================================================================
          ZONE PRINCIPALE (Header mobile + Bandeau Démo + Contenu)
         ==================================================================== */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen relative z-10">
        {/* Header compact mobile (< md) */}
        <header
          className="md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b backdrop-blur-md"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#090B0A] flex items-center justify-center p-1 border border-[#232A25]">
              <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
            </div>
            <span className="font-display font-extrabold text-base">
              Nero <span style={{ color: 'var(--accent-text)' }}>Compta</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <NavLink
              to="/app/parametres"
              title={t('nav.settings')}
              className="shrink-0"
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user?.username || 'Profil'}
                  className="w-7 h-7 rounded-full object-cover border"
                  style={{ borderColor: 'var(--border)' }}
                />
              ) : (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center font-display font-extrabold text-[10px]"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                </div>
              )}
            </NavLink>
            <button
              type="button"
              onClick={onOpenAi}
              aria-label={t('nav.copilot')}
              className="p-2 rounded-lg"
              style={{ color: 'var(--accent-text)' }}
            >
              <Sparkles className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={togglePrivacy}
              aria-label={t('nav.discreet')}
              className="p-2 rounded-lg"
              style={{ color: privacyMode ? 'var(--warning)' : 'var(--text-2)' }}
            >
              {privacyMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('nav.toggleTheme')}
              className="p-2 rounded-lg"
              style={{ color: 'var(--text-2)' }}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={handleToggleLanguage}
              aria-label={t('nav.toggleLang')}
              className="px-2 py-1 rounded-lg text-xs nc-mono font-bold"
              style={{ color: 'var(--text-2)' }}
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('nav.logout')}
              className="p-2 rounded-lg"
              style={{ color: 'var(--danger)' }}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Contenu de la route active */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-5 md:py-7 pb-24 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* ====================================================================
          BOTTOM BAR MOBILE (5 icônes vectorielles fixes en bas)
         ==================================================================== */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t grid grid-cols-5"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {NAV_ITEMS.map(({ to, shortLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors"
            style={({ isActive }) => ({
              color: isActive ? 'var(--accent-text)' : 'var(--text-3)',
              fontWeight: isActive ? 600 : 500,
            })}
          >
            <Icon className="w-5 h-5" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default AppShell;