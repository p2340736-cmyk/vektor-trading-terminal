import React from 'react';
import { ArrowUpRight, ArrowDownRight, ChevronRight, Code2 } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { formatMoney } from '../utils/indicators';
import { ProChart } from './ProChart';
import { Sparkline } from './Sparkline';

export const HomeDashboard: React.FC = () => {
  const {
    instruments,
    portfolioSummary,
    cashBalance,
    openChartFor,
    openQuickOrder,
    setActiveTab,
    positions,
    orders,
  } = useTrading();

  const indices = instruments.filter((i) =>
    ['NIFTY 50', 'BANKNIFTY', 'SENSEX', 'BTC/USD'].includes(i.symbol)
  );
  const movers = instruments
    .filter((i) => i.assetClass === 'Equity' && i.currency === 'INR')
    .sort((a, b) => {
      const pctA = Math.abs((a.ltp - a.prevClose) / a.prevClose);
      const pctB = Math.abs((b.ltp - b.prevClose) / b.prevClose);
      return pctB - pctA;
    })
    .slice(0, 6);

  const openOrderCount = orders.filter((o) => o.status === 'OPEN').length;

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Market Indices Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {indices.map((idx) => {
          const chg = idx.ltp - idx.prevClose;
          const pct = (chg / idx.prevClose) * 100;
          const up = chg >= 0;
          const flashClass =
            idx.lastTickDir === 'up' ? 'flash-bull' : idx.lastTickDir === 'down' ? 'flash-bear' : '';
          return (
            <button
              key={idx.symbol}
              onClick={() => openChartFor(idx.symbol)}
              className={`text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors ${flashClass}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {idx.symbol}
                  </div>
                  <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-1">
                    {formatMoney(idx.ltp, idx.currency, idx.currency === 'USD' ? 0 : 2)}
                  </div>
                </div>
                <Sparkline data={idx.sparkline} positive={up} width={64} height={26} />
              </div>
              <div
                className={`inline-flex items-center gap-1 font-mono tabular-nums text-xs font-semibold mt-2 ${
                  up ? 'text-[#00C853]' : 'text-[#FF3D00]'
                }`}
              >
                {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {up ? '+' : ''}
                {pct.toFixed(2)}%
                <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">
                  ({up ? '+' : ''}
                  {chg.toFixed(1)})
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Portfolio Summary Band */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Portfolio Overview</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {positions.length} active positions · {openOrderCount} open orders
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('portfolio')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Holdings & Option Chain
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setActiveTab('flutter')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              Flutter Source
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Current Value</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
              {formatMoney(portfolioSummary.currentValue, 'INR', 0)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              Invested {formatMoney(portfolioSummary.invested, 'INR', 0)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Overall P&amp;L</div>
            <div
              className={`font-mono tabular-nums text-xl font-bold mt-1 ${
                portfolioSummary.overallPnl >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'
              }`}
            >
              {portfolioSummary.overallPnl >= 0 ? '+' : ''}
              {formatMoney(portfolioSummary.overallPnl, 'INR', 0)}
            </div>
            <div
              className={`text-xs font-mono tabular-nums mt-0.5 ${
                portfolioSummary.overallPnl >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'
              }`}
            >
              {portfolioSummary.overallPnlPct >= 0 ? '+' : ''}
              {portfolioSummary.overallPnlPct.toFixed(2)}% net return
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Day&apos;s P&amp;L</div>
            <div
              className={`font-mono tabular-nums text-xl font-bold mt-1 ${
                portfolioSummary.dayPnl >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'
              }`}
            >
              {portfolioSummary.dayPnl >= 0 ? '+' : ''}
              {formatMoney(portfolioSummary.dayPnl, 'INR', 0)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              Intraday MTM {portfolioSummary.positionsPnl >= 0 ? '+' : ''}
              {formatMoney(portfolioSummary.positionsPnl, 'INR', 0)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Available Margin</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
              {formatMoney(cashBalance, 'INR', 0)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              Used {formatMoney(portfolioSummary.usedMargin, 'INR', 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Live Chart Preview + Top Movers */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 min-w-0">
          <ProChart compact />
        </div>

        <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Active Movers</h3>
            <button
              onClick={() => setActiveTab('watchlist')}
              className="text-xs font-medium text-[#00A846] dark:text-[#00C853] hover:underline whitespace-nowrap"
            >
              View Watchlist
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {movers.map((m) => {
              const chg = m.ltp - m.prevClose;
              const pct = (chg / m.prevClose) * 100;
              const up = chg >= 0;
              const flashClass =
                m.lastTickDir === 'up' ? 'flash-bull' : m.lastTickDir === 'down' ? 'flash-bear' : '';
              return (
                <div
                  key={m.symbol}
                  className={`flex items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${flashClass}`}
                >
                  <button
                    onClick={() => openChartFor(m.symbol)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {m.symbol}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {m.sector} · {m.exchange}
                    </div>
                  </button>

                  <div className="text-right font-mono tabular-nums shrink-0 mr-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatMoney(m.ltp, m.currency)}
                    </div>
                    <div className={`text-[11px] font-semibold ${up ? 'text-[#00C853]' : 'text-[#FF3D00]'}`}>
                      {up ? '+' : ''}
                      {pct.toFixed(2)}%
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openQuickOrder({ symbol: m.symbol, side: 'BUY', price: m.ltp })}
                      className="w-7 h-7 rounded-md bg-emerald-500/12 text-[#00A846] dark:text-[#00C853] hover:bg-[#00C853] hover:text-white text-[11px] font-bold transition-colors"
                      title={`Buy ${m.symbol}`}
                    >
                      B
                    </button>
                    <button
                      onClick={() => openQuickOrder({ symbol: m.symbol, side: 'SELL', price: m.ltp })}
                      className="w-7 h-7 rounded-md bg-orange-500/12 text-[#FF3D00] hover:bg-[#FF3D00] hover:text-white text-[11px] font-bold transition-colors"
                      title={`Sell ${m.symbol}`}
                    >
                      S
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
