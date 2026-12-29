/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Bookmark,
  Briefcase,
  CandlestickChart,
  Code2,
  Home,
  Lock,
  Moon,
  Pause,
  Play,
  ReceiptText,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { FlutterCodeView } from './components/FlutterCodeView';
import { HomeDashboard } from './components/HomeDashboard';
import { OrdersAndAlertsView } from './components/OrdersAndAlertsView';
import { PortfolioView } from './components/PortfolioView';
import { ProChart } from './components/ProChart';
import { QuickOrderSheet } from './components/QuickOrderSheet';
import { SecurityLockModal } from './components/SecurityLockModal';
import { ToastStack } from './components/ToastStack';
import { WatchlistView } from './components/WatchlistView';
import { TradingProvider, useTrading } from './context/TradingContext';
import { MainTab } from './types/trading';

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
  { id: 'charts', label: 'Charts', icon: CandlestickChart },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
];

const TerminalShell: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    feedLive,
    setFeedLive,
    setIsLocked,
    resetDemoAccount,
    orders,
    openQuickOrder,
    selectedSymbol,
  } = useTrading();

  const openOrderCount = orders.filter((o) => o.status === 'OPEN').length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0F172A] dark:text-slate-100">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Vektor
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/12 text-[#00A846] dark:text-[#00C853]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'orders' && openOrderCount > 0 && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {openOrderCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('flutter')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'flutter'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-4.5 h-4.5 shrink-0" />
              Flutter Code
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            onClick={() => setIsLocked(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Lock className="w-4 h-4" />
            Lock App (MPIN)
          </button>
          <button
            onClick={resetDemoAccount}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Account
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Sticky Top Header */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-md">
          <div className="flex items-center gap-4 min-w-0">
            <span className="lg:hidden text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              Vektor
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-slate-700 dark:text-slate-200 capitalize whitespace-nowrap">
              {activeTab === 'flutter' ? 'Flutter Clean Architecture' : activeTab === 'charts' ? 'Pro Chart Terminal' : activeTab}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setFeedLive(!feedLive)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              title={feedLive ? 'Pause live market feed' : 'Resume live market feed'}
            >
              {feedLive ? <Pause className="w-3.5 h-3.5 text-[#00C853]" /> : <Play className="w-3.5 h-3.5 text-amber-500" />}
              <span className="hidden sm:inline">{feedLive ? 'Pause Feed' : 'Resume Feed'}</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIsLocked(true)}
              aria-label="Lock app with MPIN"
              className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Lock className="w-4 h-4" />
            </button>

            <button
              onClick={() => openQuickOrder({ symbol: selectedSymbol, side: 'BUY' })}
              className="px-3.5 py-1.5 rounded-lg bg-[#00C853] hover:bg-[#00b248] text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              Trade
            </button>
          </div>
        </header>

        {/* Scrollable Screen Viewport */}
        <main className="flex-1 px-4 sm:px-6 pt-5 pb-20 lg:pb-6 max-w-[1440px] w-full mx-auto min-w-0">
          {activeTab === 'home' && <HomeDashboard />}
          {activeTab === 'watchlist' && <WatchlistView />}
          {activeTab === 'charts' && (
            <div className="space-y-4 pb-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Pro Charting Terminal</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Candlesticks, Heikin-Ashi, EMA/SMA/BB/RSI/MACD, trendlines, Fibonacci &amp; draggable on-chart orders
                  </p>
                </div>
              </div>
              <ProChart />
            </div>
          )}
          {activeTab === 'portfolio' && <PortfolioView />}
          {activeTab === 'orders' && <OrdersAndAlertsView />}
          {activeTab === 'flutter' && <FlutterCodeView />}
        </main>

        {/* Mobile Bottom Navigation Bar (5 core trading tabs) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-5 items-center border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#131E33]/95 backdrop-blur-md">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center h-full transition-colors ${
                  active
                    ? 'text-[#00A846] dark:text-[#00C853]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold mt-1 tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals & Notifications */}
      <QuickOrderSheet />
      <SecurityLockModal />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <TradingProvider>
      <TerminalShell />
    </TradingProvider>
  );
}
