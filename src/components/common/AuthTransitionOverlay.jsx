// ============================================================================
// frontend/src/components/common/AuthTransitionOverlay.jsx
// Rôle : Overlay plein écran futuriste affiché brièvement lors de la connexion
//        ou de la déconnexion avec le logo Nero Compta et un anneau émeraude.
// ============================================================================

import React from 'react';

const AuthTransitionOverlay = ({ transition }) => {
  // Si aucune transition n'est en cours, on ne rend rien
  if (!transition) return null;

  const isLogout = transition.type === 'logout';

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6"
      style={{ backgroundColor: '#090B0A', color: '#F2F5F3' }}
    >
      {/* Quadrillage discret de fond */}
      <div className="nc-grid-backdrop opacity-70" aria-hidden="true" />

      {/* Lueur radiale émeraude maîtrisée derrière le logo */}
      <div
        className="pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{
          background: isLogout
            ? 'radial-gradient(circle, #8B968F 0%, transparent 70%)'
            : 'radial-gradient(circle, #2FDD72 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center nc-animate-pop">
        {/* Badge logo avec anneau rotatif de précision */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full border-2 border-transparent nc-animate-ring"
            style={{
              borderTopColor: isLogout ? '#8B968F' : '#2FDD72',
              borderRightColor: isLogout ? 'rgba(139,150,143,0.25)' : 'rgba(47,221,114,0.25)',
            }}
          />
          <div className="w-20 h-20 rounded-2xl bg-[#101311] border border-[#232A25] p-3.5 flex items-center justify-center shadow-2xl">
            <img src="/logo-nero.png" alt="Nero Compta" className="w-full h-full object-contain" />
          </div>
        </div>

        {/* Nom de l'app */}
        <div className="mt-6 font-display font-extrabold text-2xl tracking-tight">
          Nero <span style={{ color: '#2FDD72' }}>Compta</span>
        </div>

        {/* Message d'état */}
        <p className="mt-1.5 text-xs nc-mono uppercase tracking-widest text-[#8B968F]">
          {transition.message || (isLogout ? 'Fermeture sécurisée...' : 'Initialisation du tableau de bord...')}
        </p>

        {/* Barre de progression fine */}
        <div className="mt-5 w-44 h-1 rounded-full overflow-hidden bg-[#1D221E]">
          <div
            className="h-full w-full nc-animate-progress"
            style={{ backgroundColor: isLogout ? '#8B968F' : '#2FDD72' }}
          />
        </div>
      </div>
    </div>
  );
};

export default AuthTransitionOverlay;