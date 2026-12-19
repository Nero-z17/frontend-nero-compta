// ============================================================================
// frontend/src/components/common/PageTabs.jsx (V2)
// Rôle : Sélecteur d'onglets interne adaptatif pour les pages de Nero Compta.
//        - Mobile (< sm)  : vraie barre segmentée pleine largeur (2 ou 3 colonnes)
//                           ou scrollable si >= 4 onglets (plus d'onglets cachés !)
//        - Desktop (>= sm): barre d'onglets horizontale compacte
// ============================================================================

import React from 'react';

const PageTabs = ({ tabs = [], activeTab, onChange }) => {
  const count = tabs.length;
  const mobileGridClass =
    count === 2
      ? 'grid grid-cols-2'
      : count === 3
      ? 'grid grid-cols-3'
      : 'flex overflow-x-auto';

  return (
    <div
      className={`${mobileGridClass} sm:inline-flex sm:w-auto w-full p-1 rounded-xl gap-1 border`}
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      role="tablist"
    >
      {tabs.map(({ id, label, count: badgeCount, icon: Icon, warn }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className="flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition min-w-0 whitespace-nowrap"
            style={{
              backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
              color: active ? 'var(--accent-text)' : 'var(--text-2)',
            }}
          >
            {Icon && <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden xs:block sm:block" />}
            <span className="truncate">{label}</span>
            {badgeCount !== undefined && (
              <span
                className="text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded-full nc-num shrink-0"
                style={{
                  backgroundColor: warn ? 'var(--warning-soft)' : 'var(--surface-2)',
                  color: warn ? 'var(--warning)' : 'var(--text-3)',
                }}
              >
                {badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default PageTabs;