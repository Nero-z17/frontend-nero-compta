// ============================================================================
// frontend/src/context/AuthContext.jsx
// Rôle : Gérer tout le cycle d'authentification SaaS de Nero Compta V2 :
//        - login (email ou username)
//        - register + verifyEmail (OTP 6 chiffres) + resendOtp
//        - forgotPassword + resetPassword (OTP 6 chiffres)
//        - loginWithGoogle (ID Token vérifié côté backend)
//        - completeOnboarding (username + langue + devise)
//        - loginDemo (Mode Démo Portfolio lecture seule)
//        - Déconnexion propre automatique si le JWT expire (événement 401)
// ============================================================================

import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useLanguage } from './LanguageContext';
import { useToast } from './ToastContext';
import AuthTransitionOverlay from '../components/common/AuthTransitionOverlay';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const { lang } = useLanguage();
  const { toast } = useToast();

  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authTransition, setAuthTransition] = useState(null);

  const playTransition = (type, message) =>
    new Promise((resolve) => {
      setAuthTransition({ type, message });
      setTimeout(() => {
        setAuthTransition(null);
        resolve();
      }, 750);
    });

  // Vérification automatique de la session existante au chargement (F5)
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoadingAuth(false);
        return;
      }

      try {
        const res = await api.get('/auth/verify');
        setUser(res.data.user);
      } catch {
        localStorage.removeItem('token');
        setUser(null);
      } finally {
        setLoadingAuth(false);
      }
    };

    checkSession();
  }, []);

  // Écoute l'expiration de session (401) émise par l'intercepteur Axios
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      toast.warning(
        lang === 'en'
          ? 'Your session has expired. Please sign in again.'
          : 'Votre session a expiré. Veuillez vous reconnecter.'
      );
    };

    window.addEventListener('nc:session-expired', handleSessionExpired);
    return () => window.removeEventListener('nc:session-expired', handleSessionExpired);
  }, [lang, toast]);

  const persistSession = async (token, userData, customMessage) => {
    const defaultMsg =
      lang === 'en' ? 'Initializing workspace...' : 'Initialisation du tableau de bord...';
    localStorage.setItem('token', token);
    setUser(userData);
    await playTransition('login', customMessage || defaultMsg);
    return userData;
  };

  // 1. Connexion classique (accepte email ou username)
  const login = async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    return persistSession(res.data.token, res.data.user);
  };

  // 2. Inscription par email + mot de passe (déclenche l'envoi du code OTP)
  const register = async (email, password) => {
    const res = await api.post('/auth/register', { email, password });
    return res.data;
  };

  // 3. Validation du code OTP à 6 chiffres -> ouvre la session JWT
  const verifyEmail = async (email, code) => {
    const res = await api.post('/auth/verify-email', { email, code });
    return persistSession(res.data.token, res.data.user);
  };

  // 4. Renvoi d'un nouveau code OTP par email
  const resendOtp = async (email) => {
    const res = await api.post('/auth/resend-otp', { email });
    return res.data;
  };

  // 5. Demande de réinitialisation de mot de passe (envoi OTP)
  const forgotPassword = async (email) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  };

  // 6. Validation du code OTP + nouveau mot de passe
  const resetPassword = async (email, code, password) => {
    const res = await api.post('/auth/reset-password', { email, code, password });
    return res.data;
  };

  // 7. Connexion / Inscription 1-clic avec Google (ID Token ou Access Token)
  const loginWithGoogle = async (tokenPayload) => {
    const body =
      typeof tokenPayload === 'string' ? { credential: tokenPayload } : tokenPayload;
    const res = await api.post('/auth/google', body);
    return persistSession(res.data.token, res.data.user);
  };

  // 8. Finalisation de l'onboarding (choix du username, langue, devise)
  const completeOnboarding = async ({ username, language, currency }) => {
    const res = await api.post('/auth/onboarding', { username, language, currency });
    return persistSession(res.data.token, res.data.user);
  };

  // 9. Connexion 1-clic au compte vitrine Démo Portfolio
  const loginDemo = async () => {
    const res = await api.post('/auth/demo');
    return persistSession(res.data.token, res.data.user);
  };

  // 10. Déconnexion
  const logout = async () => {
    await playTransition(
      'logout',
      lang === 'en' ? 'Signing out securely...' : 'Fermeture sécurisée...'
    );
    localStorage.removeItem('token');
    setUser(null);
  };

  const isDemo = user?.role === 'DEMO';
  const needsOnboarding = Boolean(user && !user.onboarding_completed && !isDemo);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loadingAuth,
        isDemo,
        needsOnboarding,
        login,
        register,
        verifyEmail,
        resendOtp,
        forgotPassword,
        resetPassword,
        loginWithGoogle,
        completeOnboarding,
        loginDemo,
        logout,
      }}
    >
      <AuthTransitionOverlay transition={authTransition} />
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);