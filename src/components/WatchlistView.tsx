import React, { useMemo, useState } from 'react';
import { LineChart, Plus, Search, Trash2, X } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { formatCompactVolume, formatMoney } from '../utils/indicators';
import { Sparkline } from './Sparkline';

export const WatchlistView: React.FC = () => {
  const {
    instruments,
    instrumentMap,
    watchlists,
    addSymbolToWatchlist,
    removeSymbolFromWatchlist,
    createWatchlist,
    openChartFor,
    openQuickOrder,
  } = useTrading();

  const [activeWlId, setActiveWlId] = useState<string>(watchlists[0]?.id ?? 'nifty50');
  const [query, setQuery] = useState<string>('');
  const [showNewWl, setShowNewWl] = useState<boolean>(false);
  const [newWlName, setNewWlName] = useState<string>('');

  const activeWl = watchlists.find((w) => w.id === activeWlId) ?? watchlists[0];

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return instruments.filter(
      (i) =>
        i.symbol.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.assetClass.toLowerCase().includes(q) ||
        i.exchange.toLowerCase().includes(q)
    );
  }, [query, instruments]);

  const rows = useMemo(() => {
    if (!activeWl) return [];
    return activeWl.symbols.map((s) => instrumentMap[s]).filter(Boolean);
  }, [activeWl, instrumentMap]);

  const handleCreateWl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWlName.trim()) return;
    createWatchlist(newWlName);
    setNewWlName('');
    setShowNewWl(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header + Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Watchlists</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time streaming feed · Click any instrument to inspect chart or execute trade
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stocks, F&O, ETFs, crypto..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131E33] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Instant Search Dropdown */}
          {query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131E33] shadow-2xl max-h-72 overflow-y-auto terminal-scroll divide-y divide-slate-100 dark:divide-slate-800">
              {searchResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  No instruments matching &ldquo;{query}&rdquo;
                </div>
              ) : (
                searchResults.map((res) => {
                  const inList = activeWl?.symbols.includes(res.symbol);
                  return (
                    <div
                      key={res.symbol}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <button
                        onClick={() => {
                          openChartFor(res.symbol);
                          setQuery('');
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {res.symbol}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {res.name} · {res.exchange} · {res.assetClass}
                        </div>
                      </button>
                      <button
                        onClick={() => addSymbolToWatchlist(activeWl.id, res.symbol)}
                        disabled={inList}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          inList
                            ? 'text-slate-400 cursor-default'
                            : 'bg-emerald-500/12 text-[#00A846] dark:text-[#00C853] hover:bg-[#00C853] hover:text-white transition-colors'
                        }`}
                      >
                        {inList ? 'Added' : '+ Add'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Watchlist Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {watchlists.map((wl) => (
          <button
            key={wl.id}
            onClick={() => setActiveWlId(wl.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeWl?.id === wl.id
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            {wl.name} <span className="opacity-60 font-mono ml-1">{wl.symbols.length}</span>
          </button>
        ))}

        {showNewWl ? (
          <form onSubmit={handleCreateWl} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newWlName}
              onChange={(e) => setNewWlName(e.target.value)}
              placeholder="List name..."
              autoFocus
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs text-slate-900 dark:text-white focus:outline-none w-32"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg bg-[#00C853] text-white text-xs font-semibold"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowNewWl(false)}
              className="px-2 py-1 text-xs text-slate-500"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            onClick={() => setShowNewWl(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New List
          </button>
        )}
      </div>

      {/* Responsive Watchlist Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
        <div className="overflow-x-auto terminal-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0F172A]/60">
                <th className="py-3 px-4">Instrument</th>
                <th className="py-3 px-3 hidden sm:table-cell">Trend</th>
                <th className="py-3 px-3 text-right">LTP</th>
                <th className="py-3 px-3 text-right">Change</th>
                <th className="py-3 px-3 text-right hidden md:table-cell">Volume</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    This watchlist is empty. Use the search bar above to add stocks, F&amp;O contracts, or crypto.
                  </td>
                </tr>
              ) : (
                rows.map((item) => {
                  const chg = item.ltp - item.prevClose;
                  const pct = (chg / item.prevClose) * 100;
                  const up = chg >= 0;
                  const flashClass =
                    item.lastTickDir === 'up'
                      ? 'flash-bull'
                      : item.lastTickDir === 'down'
                      ? 'flash-bear'
                      : '';
                  return (
                    <tr
                      key={item.symbol}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${flashClass}`}
                    >
                      <td className="py-3 px-4">
                        <button
                          onClick={() => openChartFor(item.symbol)}
                          className="text-left group"
                        >
                          <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#00C853] transition-colors">
                            {item.symbol}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                            {item.exchange} · {item.assetClass}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 hidden sm:table-cell">
                        <Sparkline data={item.sparkline} positive={up} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatMoney(item.ltp, item.currency)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                          up ? 'text-[#00C853]' : 'text-[#FF3D00]'
                        }`}
                      >
                        <div>
                          {up ? '+' : ''}
                          {pct.toFixed(2)}%
                        </div>
                        <div className="opacity-75 font-normal">
                          {up ? '+' : ''}
                          {chg.toFixed(2)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 hidden md:table-cell whitespace-nowrap">
                        {formatCompactVolume(item.volume)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openQuickOrder({ symbol: item.symbol, side: 'BUY', price: item.ltp })}
                            className="px-2.5 py-1 rounded-md bg-emerald-500/12 text-[#00A846] dark:text-[#00C853] hover:bg-[#00C853] hover:text-white text-xs font-bold transition-colors"
                          >
                            Buy
                          </button>
                          <button
                            onClick={() => openQuickOrder({ symbol: item.symbol, side: 'SELL', price: item.ltp })}
                            className="px-2.5 py-1 rounded-md bg-orange-500/12 text-[#FF3D00] hover:bg-[#FF3D00] hover:text-white text-xs font-bold transition-colors"
                          >
                            Sell
                          </button>
                          <button
                            onClick={() => openChartFor(item.symbol)}
                            title="Open Chart"
                            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                          >
                            <LineChart className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeSymbolFromWatchlist(activeWl.id, item.symbol)}
                            title="Remove from watchlist"
                            className="p-1.5 rounded-md text-slate-400 hover:text-[#FF3D00] hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
