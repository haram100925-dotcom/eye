import React, { useState, useEffect, useRef } from 'react';
import { SlidersHorizontal, Globe, Focus, Layers, Eye, Share2 } from 'lucide-react';
import { AppLanguage } from '../types';
import { getTranslation } from '../utils/i18n';

export type ActiveTab = 'routine' | 'stages' | 'pattern' | 'eye_stretch' | 'vision_test' | 'stats';

interface TopNavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onOpenShare?: () => void;
  language?: AppLanguage;
  onSelectLanguage?: (lang: AppLanguage) => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenSettings,
  onOpenShare,
  language = 'ko',
  onSelectLanguage,
}) => {
  const t = getTranslation(language);
  const brandTitle =
    language === 'en'
      ? 'Presbyopia'
      : language === 'ja'
      ? '老眼防止'
      : language === 'zh'
      ? '老花眼防护'
      : language === 'es'
      ? 'Presbicia'
      : language === 'fr'
      ? 'Presbytie'
      : '노안방지';
  const [showLangMenu, setShowLangMenu] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showLangMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showLangMenu]);

  const coreTabs: Array<{
    id: ActiveTab;
    desktopLabel: string;
    mobileLabel: string;
    icon: typeof Focus;
  }> = [
    { id: 'routine', desktopLabel: t.tabs.routine, mobileLabel: t.mobileTabs.routine, icon: Focus },
    { id: 'stages', desktopLabel: t.tabs.stages, mobileLabel: t.mobileTabs.stages, icon: Layers },
    { id: 'eye_stretch', desktopLabel: t.tabs.eyeStretch, mobileLabel: t.mobileTabs.eyeStretch, icon: Eye },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 shadow-xs transition-colors duration-200">
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('routine');
          }}
          className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <img
            src="./pwa-192x192.png"
            alt={brandTitle}
            className="w-8 h-8 rounded-full object-contain shrink-0"
          />
          <span className="font-extrabold text-slate-900 text-base sm:text-lg whitespace-nowrap">
            {brandTitle}
          </span>
        </a>

        {/* Zone 2 (Desktop/Tablet): High-contrast 3 Core Training Tabs */}
        <nav
          className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200/80"
          aria-label="주요 훈련 메뉴"
        >
          {coreTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-[15px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-sm ring-2 ring-teal-400/35'
                    : 'bg-white text-slate-800 border border-slate-200/80 hover:border-teal-400 hover:text-teal-800'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-teal-700'}`} />
                <span>{tab.desktopLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language & Settings */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setShowLangMenu((prev) => !prev)}
              className="min-h-[42px] px-2.5 rounded-xl bg-slate-50 text-slate-800 hover:text-teal-900 hover:bg-slate-100 flex items-center gap-1.5 text-sm font-bold transition-colors cursor-pointer border border-slate-200/80 whitespace-nowrap shrink-0"
              title={t.navbar.language}
              aria-label={t.navbar.language}
              aria-expanded={showLangMenu}
            >
              <Globe className="w-4 h-4 text-teal-700" />
              <span className="uppercase text-xs font-extrabold">{language}</span>
            </button>

            {showLangMenu && (
              <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-50 animate-in fade-in zoom-in-95">
                {[
                  { code: 'ko', label: '한국어' },
                  { code: 'en', label: 'English' },
                  { code: 'ja', label: '日本語' },
                  { code: 'zh', label: '简体中文' },
                  { code: 'es', label: 'Español' },
                  { code: 'fr', label: 'Français' },
                ].map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      if (onSelectLanguage) {
                        onSelectLanguage(item.code as AppLanguage);
                      }
                      setShowLangMenu(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between cursor-pointer transition-colors ${
                      language === item.code
                        ? 'bg-teal-50 text-teal-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{item.label}</span>
                    {language === item.code && <span className="w-2 h-2 rounded-full bg-teal-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {onOpenShare && (
            <button
              type="button"
              onClick={onOpenShare}
              className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800 hover:text-teal-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title={t.navbar.share}
              aria-label={t.navbar.share}
            >
              <Share2 className="w-4.5 h-4.5 text-teal-700" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800 hover:text-teal-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title={t.navbar.settings}
            aria-label={t.navbar.settings}
          >
            <SlidersHorizontal className="w-4.5 h-4.5 text-slate-700" />
          </button>
        </div>
      </div>

      {/* Mobile High-Contrast 3-Core-Tab Strip */}
      <nav
        className="md:hidden px-3 pb-2.5 pt-0.5"
        aria-label="모바일 주요 훈련 메뉴"
      >
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200/80">
          {coreTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`min-h-[46px] px-1.5 rounded-xl flex items-center justify-center gap-1 text-[15px] font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-sm ring-2 ring-teal-400/35'
                    : 'bg-white text-slate-800 border border-slate-200/70 hover:text-teal-800'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-teal-700'}`} />
                <span className="truncate">{tab.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
