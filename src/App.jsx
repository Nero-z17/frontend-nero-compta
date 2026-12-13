// ============================================================================
// frontend/src/App.jsx
// Rôle : Routeur principal de Nero Compta :
//        - Routes publiques : / (Landing) et /login
//        - Onboarding post-inscription (/onboarding) & carrousel (/welcome)
//        - Espace connecté (/app/*) avec AppShell, CommandPalette (Ctrl+K)
//          et AiCopilotDrawer (Copilote IA) disponibles sur toutes les pages.
// ============================================================================

import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Finances from './pages/Finances';
import Settings from './pages/Settings';
import Welcome from './pages/Welcome';

import AppShell from './components/common/AppShell';
import CommandPalette from './components/common/CommandPalette';
import AiCopilotDrawer from './components/common/AiCopilotDrawer';
import PwaInstallBanner from './components/common/PwaInstallBanner';

/**
 * Garde de route privée : vérifie la session ET redirige vers /onboarding
 * si l'utilisateur vient de s'inscrire sans avoir choisi son username/langue.
 */
const PrivateRoute = ({ children, allowIncomplete = false }) => {
  const { user, loadingAuth, needsOnboarding } = useAuth();

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm font-medium animate-pulse" style={{ color: 'var(--text-3)' }}>
          Initialisation de Nero Compta...
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (needsOnboarding && !allowIncomplete) return <Navigate to="/onboarding" replace />;

  return children;
};

function App() {
  // États globaux des 2 tiroirs/overlays accessibles partout dans l'app
  const [commandOpen, setCommandOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <AuthProvider>
      <Routes>
        {/* Espace Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />

        {/* Onboarding & guide de bienvenue */}
        <Route
          path="/onboarding"
          element={
            <PrivateRoute allowIncomplete>
              <Onboarding />
            </PrivateRoute>
          }
        />
        <Route
          path="/welcome"
          element={
            <PrivateRoute>
              <Welcome />
            </PrivateRoute>
          }
        />

        {/* Espace Application Connectée */}
        <Route
          path="/app"
          element={
            <PrivateRoute>
              <AppShell
                onOpenCommandPalette={() => setCommandOpen(true)}
                onOpenAi={() => setAiOpen(true)}
              />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="ventes" element={<Sales />} />
          <Route path="inventaire" element={<Inventory />} />
          <Route path="finances" element={<Finances />} />
          <Route path="parametres" element={<Settings />} />
        </Route>

        {/* Toute route inconnue renvoie vers l'accueil */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Outils globaux montés au-dessus des pages */}
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <AiCopilotDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      <PwaInstallBanner />
    </AuthProvider>
  );
}

export default App;