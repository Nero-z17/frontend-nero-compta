// ============================================================================
// frontend/src/pages/Login.jsx
// Rôle : Portail d'authentification complet de Nero Compta V2.
//        Gère 5 états fluides dans une seule interface :
//          - 'login'    : Connexion classique + Google + Démo + Mot de passe oublié
//          - 'register' : Création de compte Email + MDP + Google
//          - 'otp'      : Vérification d'email (6 cases dédiées)
//          - 'forgot'   : Demande de code de réinitialisation par email
//          - 'reset'    : Saisie OTP 6 chiffres + nouveau mot de passe
// ============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ShieldCheck,
  Sparkles,
  Play,
  Sun,
  Moon,
  RefreshCw,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const Login = () => {
  const {
    login,
    register,
    verifyEmail,
    resendOtp,
    forgotPassword,
    resetPassword,
    loginWithGoogle,
    loginDemo,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const isEn = lang === 'en';

  // Mode actif : 'login' | 'register' | 'otp' | 'forgot' | 'reset'
  const [mode, setMode] = useState('login');

  // Champs de formulaire
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // État OTP (6 cases individuelles) + compte à rebours renvoi (60s)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef([]);

  // États de retour utilisateur et chargement
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);


  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const resetFeedback = () => {
    setError('');
    setInfoMsg('');
  };

  const redirectAfterAuth = (userData) => {
    if (userData && !userData.onboarding_completed && userData.role !== 'DEMO') {
      navigate('/onboarding');
    } else {
      navigate('/app');
    }
  };

  // --- SOUMISSION CONNEXION ---
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    try {
      const userData = await login(identifier, password);
      redirectAfterAuth(userData);
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'EMAIL_NOT_VERIFIED' && data?.email) {
        setEmail(data.email);
        setOtpDigits(['', '', '', '', '', '']);
        setMode('otp');
        setInfoMsg(
          isEn
            ? 'Your email is not verified yet. Enter the code you received or request a new one.'
            : "Votre email n'est pas encore vérifié. Saisissez le code reçu ou demandez-en un nouveau."
        );
      } else {
        setError(data?.error || (isEn ? 'Invalid credentials.' : 'Identifiants incorrects.'));
      }
    } finally {
      setLoading(false);
    }
  };

  // --- SOUMISSION INSCRIPTION ---
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    resetFeedback();

    if (password.length < 8) {
      setError(
        isEn
          ? 'Password must be at least 8 characters.'
          : 'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        isEn ? 'Passwords do not match.' : 'Les deux mots de passe ne correspondent pas.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await register(email, password);
      setEmail(res.email);
      setOtpDigits(['', '', '', '', '', '']);
      setMode('otp');
      setResendCooldown(60);
      setInfoMsg(
        isEn
          ? `6-digit code sent to ${res.email}. Check your spam folder too.`
          : `Code à 6 chiffres envoyé à ${res.email}. Vérifiez aussi vos spams.`
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (isEn ? 'Failed to create account.' : 'Erreur lors de la création du compte.')
      );
    } finally {
      setLoading(false);
    }
  };

  // --- MOT DE PASSE OUBLIÉ : ÉTAPE 1 (DEMANDE CODE OTP) ---
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    try {
      await forgotPassword(email);
      setOtpDigits(['', '', '', '', '', '']);
      setPassword('');
      setConfirmPassword('');
      setResendCooldown(60);
      setMode('reset');
      setInfoMsg(
        isEn
          ? `If an account exists for ${email}, a 6-digit reset code has been sent.`
          : `Si un compte existe pour ${email}, un code de réinitialisation à 6 chiffres a été envoyé.`
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (isEn ? 'Unable to send reset code.' : "Impossible d'envoyer le code.")
      );
    } finally {
      setLoading(false);
    }
  };

  // --- MOT DE PASSE OUBLIÉ : ÉTAPE 2 (VALIDATION CODE + NOUVEAU MDP) ---
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    resetFeedback();

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError(isEn ? 'Please enter the 6-digit code.' : 'Veuillez saisir les 6 chiffres du code.');
      return;
    }
    if (password.length < 8) {
      setError(
        isEn
          ? 'Password must be at least 8 characters.'
          : 'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        isEn ? 'Passwords do not match.' : 'Les deux mots de passe ne correspondent pas.'
      );
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email, code, password);
      setIdentifier(email);
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      setInfoMsg(
        isEn
          ? 'Password updated! You can now sign in with your new password.'
          : 'Mot de passe mis à jour ! Vous pouvez maintenant vous connecter.'
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (isEn ? 'Invalid or expired code.' : 'Code incorrect ou expiré.')
      );
    } finally {
      setLoading(false);
    }
  };

  // --- SAISIE FLUIDE DES 6 CASES OTP (auto-focus + Ctrl+V) ---
  const handleOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((d, i) => {
        next[i] = d;
      });
      setOtpDigits(next);
      otpRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = clean[0];
    setOtpDigits(next);
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // --- VALIDATION DU CODE OTP (VÉRIFICATION EMAIL) ---
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError(isEn ? 'Please enter the 6-digit code.' : 'Veuillez saisir les 6 chiffres du code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const userData = await verifyEmail(email, code);
      redirectAfterAuth(userData);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (isEn ? 'Invalid or expired code.' : 'Code incorrect ou expiré.')
      );
    } finally {
      setLoading(false);
    }
  };

  // --- RENVOI DU CODE OTP (Inscription ou Reset MDP) ---
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    resetFeedback();
    try {
      if (mode === 'reset') {
        await forgotPassword(email);
      } else {
        await resendOtp(email);
      }
      setResendCooldown(60);
      setInfoMsg(
        isEn ? 'A new code has been sent to your inbox.' : 'Nouveau code envoyé dans votre boîte mail.'
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (isEn ? 'Unable to resend code.' : 'Impossible de renvoyer le code.')
      );
    }
  };

  // --- GOOGLE OAUTH (bouton neutre : n'affiche jamais le dernier compte connecté) ---
    const triggerGoogleLogin = useGoogleLogin({
    prompt: 'select_account',
    onSuccess: async (tokenResponse) => {
        setLoading(true);
        setError('');
        try {
        const userData = await loginWithGoogle({ access_token: tokenResponse.access_token });
        redirectAfterAuth(userData);
        } catch (err) {
        setError(
            err.response?.data?.error ||
            (isEn ? 'Google sign-in failed.' : 'Échec de la connexion avec Google.')
        );
        } finally {
        setLoading(false);
        }
    },
    onError: () => {
        setError(
        isEn ? 'Google sign-in cancelled or failed.' : 'Connexion Google annulée ou refusée.'
        );
    },
    });

  // --- MODE DÉMO PORTFOLIO ---
  const handleDemo = async () => {
    setLoading(true);
    setError('');
    try {
      await loginDemo();
      navigate('/app');
    } catch {
      setError(isEn ? 'Unable to launch demo mode.' : "Impossible d'ouvrir le mode démo.");
    } finally {
      setLoading(false);
    }
  };

  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const showTabsAndOAuth = mode === 'login' || mode === 'register';

  // Bloc réutilisable des 6 cases OTP
  const renderOtpInputs = () => (
    <div className="grid grid-cols-6 gap-2">
      {otpDigits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => (otpRefs.current[idx] = el)}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={digit}
          onChange={(e) => handleOtpChange(idx, e.target.value)}
          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
          className="nc-input nc-mono text-center text-lg font-bold h-12 px-0"
          aria-label={`${isEn ? 'Digit' : 'Chiffre'} ${idx + 1}`}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen relative grid grid-cols-1 lg:grid-cols-12">
      <div className="nc-grid-backdrop" aria-hidden="true" />

      {/* ====================================================================
          PANNEAU GAUCHE (PC uniquement)
         ==================================================================== */}
      <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-12 bg-[#090B0A] text-[#F2F5F3] border-r border-[#232A25]">
        <div
          className="pointer-events-none absolute -top-32 -left-32 w-120 h-120 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2FDD72 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#8B968F] hover:text-[#F2F5F3] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? 'Back to home' : "Retour à l'accueil"}
          </Link>
          <span className="text-[11px] nc-mono px-2.5 py-1 rounded-full border border-[#232A25] text-[#5BE88D] bg-[#101311]">
            SYSTEM READY
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#101311] border border-[#232A25] p-2.5 flex items-center justify-center shadow-2xl">
            <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
          </div>

          <h1 className="font-display font-extrabold text-4xl leading-[1.08] tracking-tight">
            {isEn ? (
              <>
                Your next-gen financial <span className="text-[#2FDD72]">command center</span>.
              </>
            ) : (
              <>
                Votre centre de commande financier{' '}
                <span className="text-[#2FDD72]">nouvelle génération</span>.
              </>
            )}
          </h1>

          <p className="text-sm leading-relaxed text-[#B6C0B9]">
            {isEn
              ? 'Shared or direct digital services, MTN MoMo & Orange Money cash flow, encrypted vault and automated alerts: every franc and credential under full control.'
              : 'Services partagés ou directs, trésorerie MTN MoMo & Orange Money, coffre-fort chiffré et alertes automatiques : chaque franc et chaque accès sous contrôle absolu.'}
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-[#101311]/90 border border-[#232A25]">
              <ShieldCheck className="w-4 h-4 text-[#2FDD72] mb-2" />
              <p className="text-xs font-semibold">{isEn ? 'AES-256 Vault' : 'Coffre-fort AES-256'}</p>
              <p className="text-[11px] text-[#8B968F] mt-0.5">
                {isEn ? 'Secrets encrypted before storage' : 'Secrets chiffrés avant stockage'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#101311]/90 border border-[#232A25]">
              <Sparkles className="w-4 h-4 text-[#2FDD72] mb-2" />
              <p className="text-xs font-semibold">{isEn ? 'Built-in AI Copilot' : 'Copilote IA intégré'}</p>
              <p className="text-[11px] text-[#8B968F] mt-0.5">
                {isEn ? 'Daily briefing & anomaly detection' : "Briefing & détection d'anomalies"}
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#66726A] flex items-center justify-between">
          <span>Nero Compta</span>
          <span className="nc-mono">FCFA · XOF · EUR · USD</span>
        </div>
      </aside>

      {/* ====================================================================
          PANNEAU DROIT : FORMULAIRE INTERACTIF
         ==================================================================== */}
      <main className="lg:col-span-6 relative z-10 flex flex-col justify-center items-center px-4 sm:px-8 py-10">
        {/* Barre top : retour mobile + switch FR/EN + thème */}
        <div className="w-full max-w-md flex items-center justify-between mb-6">
          <Link
            to="/"
            className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium"
            style={{ color: 'var(--text-3)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? 'Home' : 'Accueil'}
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
              className="nc-btn nc-btn-ghost px-2.5 h-9 text-xs nc-mono font-bold"
              aria-label="Switch language"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="nc-btn nc-btn-ghost px-2.5 h-9"
              aria-label={isEn ? 'Switch theme' : 'Changer de thème'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="w-full max-w-md nc-card p-6 sm:p-8">
          {/* Switch Connexion / Créer un compte */}
          {showTabsAndOAuth && (
            <div
              className="grid grid-cols-2 p-1 rounded-xl mb-6"
              style={{ backgroundColor: 'var(--surface-2)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetFeedback();
                }}
                className="py-2 rounded-lg text-sm font-semibold transition"
                style={{
                  backgroundColor: mode === 'login' ? 'var(--surface)' : 'transparent',
                  color: mode === 'login' ? 'var(--text)' : 'var(--text-3)',
                  boxShadow: mode === 'login' ? 'var(--shadow)' : 'none',
                }}
              >
                {isEn ? 'Sign in' : 'Connexion'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  resetFeedback();
                }}
                className="py-2 rounded-lg text-sm font-semibold transition"
                style={{
                  backgroundColor: mode === 'register' ? 'var(--surface)' : 'transparent',
                  color: mode === 'register' ? 'var(--text)' : 'var(--text-3)',
                  boxShadow: mode === 'register' ? 'var(--shadow)' : 'none',
                }}
              >
                {isEn ? 'Create account' : 'Créer un compte'}
              </button>
            </div>
          )}

          {/* Messages d'erreur ou d'information */}
          {error && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border"
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)',
                borderColor: 'var(--border)',
              }}
            >
              {error}
            </div>
          )}
          {infoMsg && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--border)',
              }}
            >
              {infoMsg}
            </div>
          )}

          {/* VUE 1 : CONNEXION */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="font-display font-extrabold text-2xl">
                  {isEn ? 'Welcome back' : 'Bon retour'}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                  {isEn
                    ? 'Sign in with your email, username or Google account.'
                    : 'Connectez-vous avec votre email, identifiant ou compte Google.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Email or Username' : "Email ou Nom d'utilisateur"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isEn ? 'e.g. Nero or you@email.com' : 'Ex: Nero ou vous@email.com'}
                  className="nc-input"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-2)' }}>
                    {isEn ? 'Password' : 'Mot de passe'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      if (identifier.includes('@')) setEmail(identifier);
                      setMode('forgot');
                    }}
                    className="text-xs font-semibold hover:underline"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    {isEn ? 'Forgot password?' : 'Mot de passe oublié ?'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="nc-input pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-3)' }}
                    aria-label={isEn ? 'Toggle password visibility' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full nc-btn nc-btn-primary h-11">
                <Lock className="w-4 h-4" />
                {loading
                  ? isEn ? 'Signing in...' : 'Connexion...'
                  : isEn ? 'Sign in' : 'Se connecter'}
              </button>
            </form>
          )}

          {/* VUE 2 : INSCRIPTION EMAIL + MOT DE PASSE */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h2 className="font-display font-extrabold text-2xl">
                  {isEn ? 'Create your workspace' : 'Créer votre espace'}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                  {isEn
                    ? 'We will send a 6-digit code to verify your email address.'
                    : 'Nous enverrons un code à 6 chiffres pour vérifier votre boîte mail.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Email address' : 'Adresse email'}
                </label>
                <input
                  type="email"
                  required
                  placeholder="vous@gmail.com"
                  className="nc-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Password (min. 8 characters)' : 'Mot de passe (8 caractères min.)'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    className="nc-input pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-3)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Confirm password' : 'Confirmer le mot de passe'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    className="nc-input pr-10"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-3)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full nc-btn nc-btn-primary h-11">
                <Mail className="w-4 h-4" />
                {loading
                  ? isEn ? 'Sending code...' : 'Envoi du code...'
                  : isEn ? 'Send verification code' : 'Recevoir mon code par email'}
              </button>
            </form>
          )}

          {/* VUE 3 : VALIDATION DU CODE OTP (EMAIL) */}
          {mode === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    resetFeedback();
                    setMode('register');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium mb-3"
                  style={{ color: 'var(--text-3)' }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {isEn ? 'Change email' : "Modifier l'email"}
                </button>
                <h2 className="font-display font-extrabold text-2xl">
                  {isEn ? 'Verification code' : 'Code de vérification'}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'Enter the 6-digit code sent to ' : 'Saisissez le code à 6 chiffres envoyé à '}
                  <span className="font-semibold" style={{ color: 'var(--text)' }}>
                    {email}
                  </span>
                </p>
              </div>

              {renderOtpInputs()}

              <button type="submit" disabled={loading} className="w-full nc-btn nc-btn-primary h-11">
                {loading
                  ? isEn ? 'Verifying...' : 'Vérification...'
                  : isEn ? 'Verify email' : 'Valider mon adresse email'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50"
                  style={{ color: 'var(--accent-text)' }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {resendCooldown > 0
                    ? isEn ? `Resend code in ${resendCooldown}s` : `Renvoyer un code dans ${resendCooldown}s`
                    : isEn ? 'Resend new code' : 'Renvoyer un nouveau code'}
                </button>
              </div>
            </form>
          )}

          {/* VUE 4 : MOT DE PASSE OUBLIÉ — SAISIE EMAIL */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    resetFeedback();
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium mb-3"
                  style={{ color: 'var(--text-3)' }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {isEn ? 'Back to sign in' : 'Retour à la connexion'}
                </button>
                <h2 className="font-display font-extrabold text-2xl">
                  {isEn ? 'Forgot password' : 'Mot de passe oublié'}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                  {isEn
                    ? 'Enter your account email to receive a 6-digit reset code.'
                    : 'Indiquez votre email pour recevoir un code de réinitialisation à 6 chiffres.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Email address' : 'Adresse email'}
                </label>
                <input
                  type="email"
                  required
                  placeholder="vous@gmail.com"
                  className="nc-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" disabled={loading} className="w-full nc-btn nc-btn-primary h-11">
                <Mail className="w-4 h-4" />
                {loading
                  ? isEn ? 'Sending...' : 'Envoi...'
                  : isEn ? 'Send reset code' : 'Envoyer le code'}
              </button>
            </form>
          )}

          {/* VUE 5 : RÉINITIALISATION (OTP 6 CHIFFRES + NOUVEAU MDP) */}
          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    resetFeedback();
                    setMode('forgot');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium mb-3"
                  style={{ color: 'var(--text-3)' }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {isEn ? 'Change email' : "Modifier l'email"}
                </button>
                <h2 className="font-display font-extrabold text-2xl">
                  {isEn ? 'New password' : 'Nouveau mot de passe'}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'Enter the code sent to ' : 'Saisissez le code envoyé à '}
                  <span className="font-semibold" style={{ color: 'var(--text)' }}>
                    {email}
                  </span>
                </p>
              </div>

              {renderOtpInputs()}

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'New password (min. 8 characters)' : 'Nouveau mot de passe (8 caractères min.)'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    className="nc-input pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-3)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>
                  {isEn ? 'Confirm new password' : 'Confirmer le mot de passe'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  className="nc-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button type="submit" disabled={loading} className="w-full nc-btn nc-btn-primary h-11">
                <KeyRound className="w-4 h-4" />
                {loading
                  ? isEn ? 'Updating...' : 'Mise à jour...'
                  : isEn ? 'Update password' : 'Réinitialiser le mot de passe'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50"
                  style={{ color: 'var(--accent-text)' }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {resendCooldown > 0
                    ? isEn ? `Resend code in ${resendCooldown}s` : `Renvoyer un code dans ${resendCooldown}s`
                    : isEn ? 'Resend new code' : 'Renvoyer un nouveau code'}
                </button>
              </div>
            </form>
          )}

          {/* GOOGLE OAUTH + MODE DÉMO (affichés sur Login et Register uniquement) */}
          {showTabsAndOAuth && (
            <>
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
                <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                  {isEn ? 'or continue with' : 'ou continuer avec'}
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
              </div>

              <div className="flex justify-center overflow-hidden">
                {hasGoogleClientId ? (
                  <button
                 type="button"
                 disabled={loading}
                 onClick={() => triggerGoogleLogin()}
                 className="nc-btn nc-btn-secondary w-full h-11 justify-center gap-2.5 text-sm font-semibold"
               >
                 <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                   <path
                     fill="#4285F4"
                     d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                   />
                   <path
                     fill="#34A853"
                     d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
                   />
                   <path
                     fill="#FBBC05"
                     d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09z"
                   />
                   <path
                     fill="#EA4335"
                     d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
                   />
                 </svg>
                 <span>{isEn ? 'Continue with Google' : 'Continuer avec Google'}</span>
               </button>
                ) : (
                  <div
                    className="w-full text-center text-xs px-3 py-2.5 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-3)',
                    }}
                  >
                    {isEn ? (
                      <>
                        Add <code className="nc-mono">VITE_GOOGLE_CLIENT_ID</code> to{' '}
                        <code className="nc-mono">.env.development</code> to enable Google.
                      </>
                    ) : (
                      <>
                        Ajoutez <code className="nc-mono">VITE_GOOGLE_CLIENT_ID</code> dans{' '}
                        <code className="nc-mono">.env.development</code> pour activer Google.
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={loading}
                  className="w-full nc-btn nc-btn-secondary h-10 text-xs"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {isEn
                    ? 'Explore Portfolio Demo Mode (no account)'
                    : 'Explorer le Mode Démo Portfolio (sans compte)'}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Login;