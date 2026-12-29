import React, { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { OrderStatus } from '../types/trading';
import { formatMoney } from '../utils/indicators';

export const OrdersAndAlertsView: React.FC = () => {
  const {
    orders,
    alerts,
    instruments,
    instrumentMap,
    cancelOrder,
    addAlert,
    removeAlert,
    openChartFor,
    openQuickOrder,
  } = useTrading();

  const [statusTab, setStatusTab] = useState<OrderStatus>('OPEN');
  const [alertSymbol, setAlertSymbol] = useState<string>('RELIANCE');
  const [alertCond, setAlertCond] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertPrice, setAlertPrice] = useState<string>(() =>
    ((instrumentMap['RELIANCE']?.ltp ?? 1286) * 1.01).toFixed(2)
  );
  const [alertNote, setAlertNote] = useState<string>('');

  const filteredOrders = orders.filter((o) => o.status === statusTab);

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(alertPrice);
    if (!Number.isFinite(val) || val <= 0) return;
    addAlert({
      symbol: alertSymbol,
      condition: alertCond,
      targetPrice: val,
      note: alertNote.trim() || undefined,
    });
    setAlertNote('');
  };

  const countBy = (st: OrderStatus) => orders.filter((o) => o.status === st).length;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Order Book &amp; Price Alerts</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage pending limit orders, inspect fills, and configure automatic breakout price alerts
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Order Book */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#131E33] w-fit">
            {(['OPEN', 'EXECUTED', 'CANCELLED'] as OrderStatus[]).map((st) => (
              <button
                key={st}
                onClick={() => setStatusTab(st)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusTab === st
                    ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st.charAt(0) + st.slice(1).toLowerCase()} ({countBy(st)})
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredOrders.length === 0 ? (
              <div className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                No {statusTab.toLowerCase()} orders yet.
              </div>
            ) : (
              filteredOrders.map((o) => {
                const isBuy = o.side === 'BUY';
                const timeStr = new Date(o.createdAt).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/35"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-mono font-bold ${
                            isBuy ? 'text-[#00C853]' : 'text-[#FF3D00]'
                          }`}
                        >
                          {o.side}
                        </span>
                        <button
                          onClick={() => openChartFor(o.symbol)}
                          className="text-sm font-semibold text-slate-900 dark:text-white hover:underline truncate"
                        >
                          {o.symbol}
                        </button>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {o.product} · {o.orderType}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {o.id} · {timeStr} · Qty {o.qty} @{' '}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {formatMoney(o.executedPrice ?? o.price, o.currency)}
                        </strong>
                        {o.reason ? ` · ${o.reason}` : ''}
                      </div>
                    </div>

                    {o.status === 'OPEN' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() =>
                            openQuickOrder({
                              symbol: o.symbol,
                              side: o.side,
                              product: o.product,
                              orderType: o.orderType,
                              qty: o.qty,
                              price: o.price,
                            })
                          }
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          New
                        </button>
                        <button
                          onClick={() => cancelOrder(o.id)}
                          className="px-2.5 py-1 rounded-md bg-red-500/10 text-[#FF3D00] hover:bg-[#FF3D00] hover:text-white text-xs font-semibold transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Price Alerts Manager */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <Bell className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Price Alerts</h2>
          </div>

          <form onSubmit={handleAddAlert} className="p-4 space-y-3 border-b border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={alertSymbol}
                onChange={(e) => {
                  const sym = e.target.value;
                  setAlertSymbol(sym);
                  const ltp = instrumentMap[sym]?.ltp;
                  if (ltp) setAlertPrice((ltp * (alertCond === 'ABOVE' ? 1.01 : 0.99)).toFixed(2));
                }}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
              >
                {instruments.map((i) => (
                  <option key={i.symbol} value={i.symbol}>
                    {i.symbol}
                  </option>
                ))}
              </select>

              <select
                value={alertCond}
                onChange={(e) => setAlertCond(e.target.value as 'ABOVE' | 'BELOW')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="ABOVE">Crosses Above</option>
                <option value="BELOW">Crosses Below</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="0.05"
                value={alertPrice}
                onChange={(e) => setAlertPrice(e.target.value)}
                placeholder="Trigger price"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 font-mono tabular-nums text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              <input
                type="text"
                value={alertNote}
                onChange={(e) => setAlertNote(e.target.value)}
                placeholder="Note (optional)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Price Alert
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto terminal-scroll">
            {alerts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">No active alerts configured.</div>
            ) : (
              alerts.map((al) => {
                const ltp = instrumentMap[al.symbol]?.ltp;
                return (
                  <div key={al.id} className="flex items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <span className="text-slate-900 dark:text-white">{al.symbol}</span>
                        <span className={al.condition === 'ABOVE' ? 'text-[#00C853]' : 'text-[#FF3D00]'}>
                          {al.condition === 'ABOVE' ? '≥' : '≤'} {formatMoney(al.targetPrice, al.currency)}
                        </span>
                        {al.triggered && (
                          <span className="text-[10px] font-mono text-amber-500 font-bold">TRIGGERED</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {al.note ? `${al.note} · ` : ''}
                        LTP {ltp ? formatMoney(ltp, al.currency) : '—'}
                      </div>
                    </div>
                    <button
                      onClick={() => removeAlert(al.id)}
                      aria-label="Delete alert"
                      className="p-1.5 rounded-md text-slate-400 hover:text-[#FF3D00] hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
