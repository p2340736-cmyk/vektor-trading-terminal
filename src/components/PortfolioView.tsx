import React, { useMemo, useState } from 'react';
import { useTrading } from '../context/TradingContext';
import { generateOptionChain } from '../data/instruments';
import { formatMoney } from '../utils/indicators';

type SubTab = 'holdings' | 'positions' | 'chain';

export const PortfolioView: React.FC = () => {
  const {
    holdings,
    positions,
    instrumentMap,
    portfolioSummary,
    cashBalance,
    exitPosition,
    openChartFor,
    openQuickOrder,
  } = useTrading();

  const [subTab, setSubTab] = useState<SubTab>('holdings');
  const [chainIndex, setChainIndex] = useState<'NIFTY 50' | 'BANKNIFTY'>('NIFTY 50');

  const spotPrice = instrumentMap[chainIndex]?.ltp ?? (chainIndex === 'NIFTY 50' ? 24685 : 52340);
  const optionRows = useMemo(
    () => generateOptionChain(chainIndex, spotPrice),
    [chainIndex, Math.round(spotPrice / 25)]
  );
  const maxOi = useMemo(() => {
    let m = 1;
    optionRows.forEach((r) => {
      m = Math.max(m, r.call.oi, r.put.oi);
    });
    return m;
  }, [optionRows]);

  const atmStrike =
    chainIndex === 'NIFTY 50' ? Math.round(spotPrice / 50) * 50 : Math.round(spotPrice / 100) * 100;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Portfolio &amp; Options</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Track long-term holdings, intraday MTM risk, and live strike-wise Option Chain OI
        </p>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Invested</div>
          <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-1">
            {formatMoney(portfolioSummary.invested, 'INR', 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Current Value</div>
          <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-1">
            {formatMoney(portfolioSummary.currentValue, 'INR', 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall P&amp;L</div>
          <div
            className={`font-mono tabular-nums text-lg font-bold mt-1 ${
              portfolioSummary.overallPnl >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'
            }`}
          >
            {portfolioSummary.overallPnl >= 0 ? '+' : ''}
            {formatMoney(portfolioSummary.overallPnl, 'INR', 0)}
            <span className="text-xs font-medium ml-1.5">
              ({portfolioSummary.overallPnlPct >= 0 ? '+' : ''}
              {portfolioSummary.overallPnlPct.toFixed(2)}%)
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Day&apos;s P&amp;L / Cash</div>
          <div
            className={`font-mono tabular-nums text-lg font-bold mt-1 ${
              portfolioSummary.dayPnl >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'
            }`}
          >
            {portfolioSummary.dayPnl >= 0 ? '+' : ''}
            {formatMoney(portfolioSummary.dayPnl, 'INR', 0)}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Avail {formatMoney(cashBalance, 'INR', 0)}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#131E33] w-fit">
        {(
          [
            { id: 'holdings', label: `Holdings (${holdings.length})` },
            { id: 'positions', label: `Positions (${positions.length})` },
            { id: 'chain', label: 'Option Chain' },
          ] as { id: SubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Holdings Table */}
      {subTab === 'holdings' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
          <div className="overflow-x-auto terminal-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0F172A]/60">
                  <th className="py-3 px-4">Symbol</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Avg Price</th>
                  <th className="py-3 px-3 text-right">LTP</th>
                  <th className="py-3 px-3 text-right">Current Value</th>
                  <th className="py-3 px-4 text-right">P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {holdings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No CNC holdings yet. Place a Delivery Buy order to build your portfolio.
                    </td>
                  </tr>
                ) : (
                  holdings.map((h) => {
                    const inst = instrumentMap[h.symbol];
                    const ltp = inst ? inst.ltp : h.avgPrice;
                    const value = ltp * h.qty;
                    const pnl = (ltp - h.avgPrice) * h.qty;
                    const pnlPct = ((ltp - h.avgPrice) / h.avgPrice) * 100;
                    const up = pnl >= 0;
                    return (
                      <tr key={h.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <button
                            onClick={() => openChartFor(h.symbol)}
                            className="text-left group"
                          >
                            <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#00C853]">
                              {h.symbol}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{h.exchange} · CNC</div>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-sm text-slate-800 dark:text-slate-200">
                          {h.qty}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                          {formatMoney(h.avgPrice, h.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
                          {formatMoney(ltp, h.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-sm text-slate-800 dark:text-slate-200">
                          {formatMoney(value, h.currency, 0)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
                            up ? 'text-[#00C853]' : 'text-[#FF3D00]'
                          }`}
                        >
                          <div>
                            {up ? '+' : ''}
                            {formatMoney(pnl, h.currency, 0)}
                          </div>
                          <div className="font-normal opacity-80">
                            {up ? '+' : ''}
                            {pnlPct.toFixed(2)}%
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
      )}

      {/* Intraday / F&O Positions */}
      {subTab === 'positions' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
          <div className="overflow-x-auto terminal-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0F172A]/60">
                  <th className="py-3 px-4">Contract</th>
                  <th className="py-3 px-3">Side / Product</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Avg → LTP</th>
                  <th className="py-3 px-3 text-right">SL / Target</th>
                  <th className="py-3 px-3 text-right">MTM P&amp;L</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      No open intraday or F&amp;O positions right now.
                    </td>
                  </tr>
                ) : (
                  positions.map((p) => {
                    const ltp = instrumentMap[p.symbol]?.ltp ?? p.avgPrice;
                    const pnl = (p.side === 'BUY' ? ltp - p.avgPrice : p.avgPrice - ltp) * p.qty;
                    const up = pnl >= 0;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <button onClick={() => openChartFor(p.symbol)} className="text-left group">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#00C853]">
                              {p.symbol}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{p.exchange}</div>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-xs font-mono">
                          <span className={p.side === 'BUY' ? 'text-[#00C853] font-bold' : 'text-[#FF3D00] font-bold'}>
                            {p.side}
                          </span>{' '}
                          <span className="text-slate-500 dark:text-slate-400">· {p.product}</span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-sm text-slate-900 dark:text-white">
                          {p.qty}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {p.avgPrice.toFixed(2)} →{' '}
                          <strong className="text-slate-900 dark:text-white">{ltp.toFixed(2)}</strong>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[11px] whitespace-nowrap">
                          <span className="text-[#FF3D00]">{p.stopLoss ? p.stopLoss.toFixed(1) : '—'}</span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span className="text-[#00C853]">{p.target ? p.target.toFixed(1) : '—'}</span>
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums text-sm font-bold whitespace-nowrap ${
                            up ? 'text-[#00C853]' : 'text-[#FF3D00]'
                          }`}
                        >
                          {up ? '+' : ''}
                          {formatMoney(pnl, p.currency, 0)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => exitPosition(p.id)}
                            className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#FF3D00] hover:border-[#FF3D00] hover:text-white transition-colors"
                          >
                            Exit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Option Chain Viewer */}
      {subTab === 'chain' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {(['NIFTY 50', 'BANKNIFTY'] as const).map((idx) => (
                <button
                  key={idx}
                  onClick={() => setChainIndex(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    chainIndex === idx
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {idx}
                </button>
              ))}
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 ml-2">
                Spot {formatMoney(spotPrice, 'INR')} · Weekly Expiry
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap any Call or Put LTP to open order ticket
            </div>
          </div>

          <div className="overflow-x-auto terminal-scroll">
            <table className="w-full text-center border-collapse font-mono tabular-nums text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0F172A]/60">
                  <th colSpan={4} className="py-2 text-[#00A846] dark:text-[#00C853] border-r border-slate-200 dark:border-slate-800">
                    Calls (CE)
                  </th>
                  <th className="py-2 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    Strike
                  </th>
                  <th colSpan={4} className="py-2 text-[#FF3D00] border-l border-slate-200 dark:border-slate-800">
                    Puts (PE)
                  </th>
                </tr>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-2 text-right">OI (L)</th>
                  <th className="py-2 px-2 text-right hidden sm:table-cell">OI Chg%</th>
                  <th className="py-2 px-2 text-right hidden md:table-cell">IV%</th>
                  <th className="py-2 px-2.5 text-right border-r border-slate-200 dark:border-slate-800">LTP</th>
                  <th className="py-2 px-3 bg-slate-100/70 dark:bg-slate-800/60 font-bold text-slate-800 dark:text-slate-100">
                    Price
                  </th>
                  <th className="py-2 px-2.5 text-left border-l border-slate-200 dark:border-slate-800">LTP</th>
                  <th className="py-2 px-2 text-left hidden md:table-cell">IV%</th>
                  <th className="py-2 px-2 text-left hidden sm:table-cell">OI Chg%</th>
                  <th className="py-2 px-2 text-left">OI (L)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {optionRows.map((r) => {
                  const isAtm = r.strike === atmStrike;
                  const itmCall = r.strike < spotPrice;
                  const itmPut = r.strike > spotPrice;
                  const callPctW = Math.min(100, (r.call.oi / maxOi) * 100);
                  const putPctW = Math.min(100, (r.put.oi / maxOi) * 100);

                  return (
                    <tr
                      key={r.strike}
                      className={`${
                        isAtm ? 'bg-amber-500/10 dark:bg-amber-400/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      {/* Calls */}
                      <td className={`relative py-2.5 px-2 text-right ${itmCall ? 'bg-emerald-500/5' : ''}`}>
                        <div
                          className="absolute inset-y-1 right-0 bg-emerald-500/15 pointer-events-none"
                          style={{ width: `${callPctW}%` }}
                        />
                        <span className="relative z-10 text-slate-700 dark:text-slate-300">{r.call.oi.toFixed(1)}</span>
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right hidden sm:table-cell ${
                          itmCall ? 'bg-emerald-500/5' : ''
                        } ${r.call.oiChange >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'}`}
                      >
                        {r.call.oiChange >= 0 ? '+' : ''}
                        {r.call.oiChange.toFixed(1)}%
                      </td>
                      <td className={`py-2.5 px-2 text-right hidden md:table-cell text-slate-500 dark:text-slate-400 ${itmCall ? 'bg-emerald-500/5' : ''}`}>
                        {r.call.iv.toFixed(1)}
                      </td>
                      <td className={`py-2.5 px-2.5 text-right border-r border-slate-200 dark:border-slate-800 ${itmCall ? 'bg-emerald-500/5' : ''}`}>
                        <button
                          onClick={() =>
                            openQuickOrder({
                              symbol: 'NIFTY 24700 CE',
                              side: 'BUY',
                              product: 'NRML',
                              price: r.call.ltp,
                              orderType: 'LIMIT',
                            })
                          }
                          className="font-bold text-slate-900 dark:text-white hover:text-[#00C853] underline-offset-2 hover:underline"
                        >
                          {r.call.ltp.toFixed(2)}
                        </button>
                      </td>

                      {/* Strike */}
                      <td
                        className={`py-2.5 px-3 font-bold ${
                          isAtm
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-100/70 dark:bg-slate-800/60 text-slate-900 dark:text-white'
                        }`}
                      >
                        {r.strike}
                        {isAtm && <span className="ml-1 text-[9px] font-sans uppercase tracking-wide">ATM</span>}
                      </td>

                      {/* Puts */}
                      <td className={`py-2.5 px-2.5 text-left border-l border-slate-200 dark:border-slate-800 ${itmPut ? 'bg-orange-500/5' : ''}`}>
                        <button
                          onClick={() =>
                            openQuickOrder({
                              symbol: 'NIFTY 24700 CE',
                              side: 'SELL',
                              product: 'NRML',
                              price: r.put.ltp,
                              orderType: 'LIMIT',
                            })
                          }
                          className="font-bold text-slate-900 dark:text-white hover:text-[#FF3D00] underline-offset-2 hover:underline"
                        >
                          {r.put.ltp.toFixed(2)}
                        </button>
                      </td>
                      <td className={`py-2.5 px-2 text-left hidden md:table-cell text-slate-500 dark:text-slate-400 ${itmPut ? 'bg-orange-500/5' : ''}`}>
                        {r.put.iv.toFixed(1)}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-left hidden sm:table-cell ${
                          itmPut ? 'bg-orange-500/5' : ''
                        } ${r.put.oiChange >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'}`}
                      >
                        {r.put.oiChange >= 0 ? '+' : ''}
                        {r.put.oiChange.toFixed(1)}%
                      </td>
                      <td className={`relative py-2.5 px-2 text-left ${itmPut ? 'bg-orange-500/5' : ''}`}>
                        <div
                          className="absolute inset-y-1 left-0 bg-orange-500/15 pointer-events-none"
                          style={{ width: `${putPctW}%` }}
                        />
                        <span className="relative z-10 text-slate-700 dark:text-slate-300">{r.put.oi.toFixed(1)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
