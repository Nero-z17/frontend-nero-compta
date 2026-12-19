// ============================================================================
// frontend/src/components/common/AppShell.jsx (V3)
// Rôle : Coque principale de l'application connectée :
//        - Sidebar desktop (fixe 256px) avec profil, recherche, IA, options
//        - Header mobile épuré : Logo + "Nero Compta" sur 1 ligne à gauche,
//          bouton 3 traits (Menu) en haut à droite ouvrant un panneau propre
//          avec toutes les options (Profil, Recherche, IA, Floutage, Thème,
//          Langue, Déconnexion)
//        - Bottom bar mobile (5 onglets)
//        - Protection min-w-0 + overflow-x-clip contre tout débordement PC/mobile
// ============================================================================

import React, { useEffect, useState, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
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
  Menu,
  X,
  Globe,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const AppShell = ({ onOpenCommandPalette, onOpenAi }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, privacyMode, togglePrivacy } = useTheme();
  const { lang, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  // Synchronise la langue depuis le profil utilisateur uniquement si aucun choix local n'a été forcé
  useEffect(() => {
    if (user?.language && (user.language === 'fr' || user.language === 'en')) {
      const saved = localStorage.getItem('nc_lang');
      if (!saved) setLanguage(user.language);
    }
  }, [user?.language, setLanguage]);

  // Ferme le menu mobile et remonte proprement en haut lors d'un changement de page
  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  // Ferme le menu mobile au clic extérieur ou touche Échap
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const NAV_ITEMS = [
    { to: '/app', label: t('nav.dashboard'), shortLabel: t('nav.dashboardShort'), icon: LayoutDashboard, end: true },
    { to: '/app/ventes', label: t('nav.sales'), shortLabel: t('nav.salesShort'), icon: Receipt },
    { to: '/app/inventaire', label: t('nav.inventory'), shortLabel: t('nav.inventoryShort'), icon: Layers },
    { to: '/app/finances', label: t('nav.finances'), shortLabel: t('nav.financesShort'), icon: Wallet },
    { to: '/app/parametres', label: t('nav.settings'), shortLabel: t('nav.settingsShort'), icon: Settings },
  ];

  const handleToggleLanguage = () => {
    const next = lang === 'fr' ? 'en' : 'fr';
    localStorage.setItem('nc_lang', next);
    setLanguage(next);
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const userInitials = (user?.username || user?.email || 'U').slice(0, 2).toUpperCase();

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row relative"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Grille architecturale ultra-subtile en arrière-plan */}
      <div className="nc-grid-backdrop" aria-hidden="true" />

      {/* ====================================================================
          SIDEBAR DESKTOP (fixe 256px, visible >= md)
         ==================================================================== */}
      <aside
        className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 z-30 border-r"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Marque Nero Compta */}
        <div className="h-16 px-5 flex items-center gap-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="w-9 h-9 rounded-xl bg-[#090B0A] flex items-center justify-center p-1.5 border border-[#232A25] shrink-0">
            <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <span className="font-display font-extrabold text-lg tracking-tight whitespace-nowrap">
              Nero <span style={{ color: 'var(--accent-text)' }}>Compta</span>
            </span>
          </div>
        </div>

        {/* Bouton Recherche Rapide (Ctrl+K) + Copilote IA */}
        <div className="px-3 pt-4 pb-2 space-y-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition border"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-3)',
            }}
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              {t('nav.searchQuick')}
            </span>
            <kbd
              className="nc-mono text-[10px] px-1.5 py-0.5 rounded border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
            >
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenAi}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'transparent',
              color: 'var(--accent-text)',
            }}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              {t('nav.copilot')}
            </span>
            <span className="text-[10px] nc-mono uppercase tracking-wider opacity-80">LIVE</span>
          </button>
        </div>

        {/* Navigation principale (5 pages) */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive ? 'font-semibold' : 'hover:opacity-90'
                }`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent-text)' : 'var(--text-2)',
              })}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pied de sidebar : Mode discret, Thème, Langue FR/EN, Compte & Déconnexion */}
        <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={togglePrivacy}
              title={t('nav.discreetTooltip')}
              className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-medium transition"
              style={{
                backgroundColor: privacyMode ? 'var(--warning-soft)' : 'transparent',
                color: privacyMode ? 'var(--warning)' : 'var(--text-2)',
              }}
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{privacyMode ? t('nav.masked') : t('nav.discreet')}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={t('nav.toggleTheme')}
              className="p-2 rounded-lg transition hover:opacity-80"
              style={{ color: 'var(--text-2)' }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              title={t('nav.toggleLang')}
              className="px-2 py-1.5 rounded-lg text-xs nc-mono font-bold transition hover:opacity-80"
              style={{ color: 'var(--text-2)' }}
            >
              {lang.toUpperCase()}
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
            style={{ backgroundColor: 'var(--surface-2)' }}
          >
            <NavLink to="/app/parametres" className="flex items-center gap-2.5 min-w-0 flex-1 group">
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
                  {userInitials}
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
          ZONE PRINCIPALE (Header mobile épuré + Contenu)
          min-w-0 + overflow-x-clip empêchent tout débordement horizontal
         ==================================================================== */}
      <div className="flex-1 min-w-0 md:pl-64 flex flex-col min-h-screen relative z-10 overflow-x-clip">
        {/* Header compact mobile (< md) : Marque sur 1 ligne + Bouton 3 traits à droite */}
        <header
          ref={mobileMenuRef}
          className="md:hidden sticky top-0 z-40 h-14 px-4 flex items-center justify-between border-b backdrop-blur-md"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          {/* Logo + Titre sur 1 seule ligne */}
          <NavLink to="/app" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#090B0A] flex items-center justify-center p-1 border border-[#232A25] shrink-0">
              <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
            </div>
            <span className="font-display font-extrabold text-base whitespace-nowrap">
              Nero <span style={{ color: 'var(--accent-text)' }}>Compta</span>
            </span>
          </NavLink>

          {/* Coin droit : Indicateur discret si mode floutage actif + Bouton 3 traits */}
          <div className="flex items-center gap-2 shrink-0">
            {privacyMode && (
              <button
                type="button"
                onClick={togglePrivacy}
                aria-label={t('nav.discreet')}
                className="p-2 rounded-xl border"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'transparent',
                  color: 'var(--warning)',
                }}
              >
                <EyeOff className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={lang === 'en' ? 'Open options menu' : 'Ouvrir le menu des options'}
              aria-expanded={mobileMenuOpen}
              className="w-10 h-10 rounded-xl border flex items-center justify-center transition"
              style={{
                backgroundColor: mobileMenuOpen ? 'var(--accent-soft)' : 'var(--surface-2)',
                borderColor: mobileMenuOpen ? 'var(--accent)' : 'var(--border)',
                color: mobileMenuOpen ? 'var(--accent-text)' : 'var(--text)',
              }}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Menu déroulant propre des options (Profil, Recherche, IA, Floutage, Thème, Langue, Déconnexion) */}
          {mobileMenuOpen && (
            <div
              className="nc-menu-pop absolute right-4 top-16 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border p-2.5 space-y-1.5 z-50"
              style={{
                backgroundColor: 'var(--surface-raised)',
                borderColor: 'var(--border)',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              {/* Carte Profil -> Paramètres */}
              <NavLink
                to="/app/parametres"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl transition"
                style={{ backgroundColor: 'var(--surface-2)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user?.username || 'Profil'}
                      className="w-9 h-9 rounded-full object-cover shrink-0 border"
                      style={{ borderColor: 'var(--border)' }}
                    />
                  ) : (
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {userInitials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{user?.username || 'Admin'}</p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-3)' }}>
                      {user?.currency || 'FCFA'} • {lang === 'en' ? 'My profile' : 'Mon profil'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-3)' }} />
              </NavLink>

              {/* Actions principales : Recherche + Copilote IA */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCommandPalette?.();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition hover:bg-[var(--surface-2)]"
                style={{ color: 'var(--text)' }}
              >
                <span className="flex items-center gap-2.5">
                  <Search className="w-4 h-4" style={{ color: 'var(--text-3)' }} />
                  <span>{t('nav.searchQuick')}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAi?.();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4" />
                  <span>{t('nav.copilot')}</span>
                </span>
                <span className="text-[10px] nc-mono uppercase tracking-wider opacity-85">LIVE</span>
              </button>

              <div className="my-1 border-t" style={{ borderColor: 'var(--border)' }} />

              {/* Préférences d'affichage : Floutage, Thème, Langue */}
              <button
                type="button"
                onClick={togglePrivacy}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition hover:bg-[var(--surface-2)]"
                style={{ color: privacyMode ? 'var(--warning)' : 'var(--text)' }}
              >
                <span className="flex items-center gap-2.5">
                  {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" style={{ color: 'var(--text-3)' }} />}
                  <span>{privacyMode ? t('nav.masked') : t('nav.discreet')}</span>
                </span>
                <span
                  className="text-[10px] nc-mono font-bold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: privacyMode ? 'var(--warning-soft)' : 'var(--surface-2)',
                    color: privacyMode ? 'var(--warning)' : 'var(--text-3)',
                  }}
                >
                  {privacyMode ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition hover:bg-[var(--surface-2)]"
                style={{ color: 'var(--text)' }}
              >
                <span className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4" style={{ color: 'var(--text-3)' }} />
                  ) : (
                    <Moon className="w-4 h-4" style={{ color: 'var(--text-3)' }} />
                  )}
                  <span>{t('nav.toggleTheme')}</span>
                </span>
                <span className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>
                  {theme === 'dark'
                    ? lang === 'en'
                      ? 'Light'
                      : 'Clair'
                    : lang === 'en'
                    ? 'Dark'
                    : 'Sombre'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleLanguage}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition hover:bg-[var(--surface-2)]"
                style={{ color: 'var(--text)' }}
              >
                <span className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4" style={{ color: 'var(--text-3)' }} />
                  <span>{t('nav.toggleLang')}</span>
                </span>
                <span
                  className="text-[11px] nc-mono font-bold px-2 py-0.5 rounded-md"
                  style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-2)' }}
                >
                  {lang.toUpperCase()}
                </span>
              </button>

              <div className="my-1 border-t" style={{ borderColor: 'var(--border)' }} />

              {/* Déconnexion isolée en bas */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition hover:opacity-90"
                style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
              >
                <LogOut className="w-4 h-4" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          )}
        </header>

        {/* Contenu de la route active avec transition fluide entre pages */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-5 md:py-7 pb-24 md:pb-10 min-w-0">
          <div key={location.pathname} className="nc-page-enter">
            <Outlet />
          </div>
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
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-all duration-150 active:scale-95"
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