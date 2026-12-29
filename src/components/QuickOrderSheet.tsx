import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { OrderSide, OrderType, ProductType } from '../types/trading';
import { formatMoney } from '../utils/indicators';

const USD_TO_INR = 84.5;

export const QuickOrderSheet: React.FC = () => {
  const { quickOrderDraft, closeQuickOrder, instrumentMap, cashBalance, placeOrder } = useTrading();

  const [side, setSide] = useState<OrderSide>('BUY');
  const [product, setProduct] = useState<ProductType>('MIS');
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [qty, setQty] = useState<number>(10);
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [triggerPrice, setTriggerPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [target, setTarget] = useState<string>('');
  const [showBracket, setShowBracket] = useState<boolean>(false);

  // Swipe-to-confirm state
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [swipeProgress, setSwipeProgress] = useState<number>(0); // 0..1
  const draggingRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);

  const instrument = quickOrderDraft ? instrumentMap[quickOrderDraft.symbol] : undefined;

  useEffect(() => {
    if (!quickOrderDraft || !instrument) return;
    setSide(quickOrderDraft.side);
    setProduct(
      quickOrderDraft.product ?? (instrument.assetClass === 'F&O' ? 'NRML' : 'MIS')
    );
    setOrderType(quickOrderDraft.orderType ?? 'MARKET');
    setQty(quickOrderDraft.qty ?? (instrument.lotSize > 1 ? instrument.lotSize : 10));
    setLimitPrice((quickOrderDraft.price ?? instrument.ltp).toFixed(2));
    setTriggerPrice((instrument.ltp * (quickOrderDraft.side === 'BUY' ? 1.002 : 0.998)).toFixed(2));
    setStopLoss(quickOrderDraft.stopLoss ? quickOrderDraft.stopLoss.toFixed(2) : '');
    setTarget(quickOrderDraft.target ? quickOrderDraft.target.toFixed(2) : '');
    setShowBracket(Boolean(quickOrderDraft.stopLoss || quickOrderDraft.target));
    setSwipeProgress(0);
  }, [quickOrderDraft, instrument?.symbol]);

  const effectivePrice = useMemo(() => {
    if (!instrument) return 0;
    if (orderType === 'MARKET' || orderType === 'SL-M') return instrument.ltp;
    const parsed = parseFloat(limitPrice);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : instrument.ltp;
  }, [instrument, orderType, limitPrice]);

  const marginBreakdown = useMemo(() => {
    if (!instrument) return { req: 0, charges: 0, leverageLabel: '1x' };
    const mult = instrument.currency === 'USD' ? USD_TO_INR : 1;
    const notional = effectivePrice * Math.max(0, qty) * mult;
    const rate = product === 'CNC' ? 1 : product === 'MIS' ? 0.2 : 0.25;
    const req = notional * rate;
    const charges = product === 'CNC' ? notional * 0.0012 : Math.min(20, notional * 0.0003) + notional * 0.00025;
    const leverageLabel = product === 'CNC' ? '1x' : product === 'MIS' ? '5x' : '4x';
    return { req, charges, leverageLabel };
  }, [instrument, effectivePrice, qty, product]);

  if (!quickOrderDraft || !instrument) return null;

  const isBuy = side === 'BUY';
  const accentBg = isBuy ? 'bg-[#00C853]' : 'bg-[#FF3D00]';
  const accentText = isBuy ? 'text-[#00C853]' : 'text-[#FF3D00]';
  const insufficient = isBuy && marginBreakdown.req > cashBalance;
  const lotStep = instrument.lotSize > 1 ? instrument.lotSize : 1;

  const submitOrder = () => {
    if (insufficient || qty <= 0) {
      setSwipeProgress(0);
      return;
    }
    const res = placeOrder({
      symbol: instrument.symbol,
      side,
      product,
      orderType,
      qty,
      price: effectivePrice,
      triggerPrice: orderType === 'SL' || orderType === 'SL-M' ? parseFloat(triggerPrice) || instrument.ltp : undefined,
      stopLoss: showBracket && parseFloat(stopLoss) > 0 ? parseFloat(stopLoss) : undefined,
      target: showBracket && parseFloat(target) > 0 ? parseFloat(target) : undefined,
    });
    if (res.ok) {
      closeQuickOrder();
    } else {
      setSwipeProgress(0);
    }
  };

  const handleTrackDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (insufficient) return;
    draggingRef.current = true;
    startXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleTrackMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !trackRef.current) return;
    const maxTravel = Math.max(100, trackRef.current.clientWidth - 56);
    const dx = e.clientX - startXRef.current;
    const p = Math.max(0, Math.min(1, dx / maxTravel));
    setSwipeProgress(p);
  };

  const handleTrackUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (swipeProgress >= 0.82) {
      setSwipeProgress(1);
      window.setTimeout(submitOrder, 90);
    } else {
      setSwipeProgress(0);
    }
  };

  const chg = instrument.ltp - instrument.prevClose;
  const chgPct = (chg / instrument.prevClose) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuickOrder();
      }}
    >
      <div className="animate-sheet-up w-full sm:max-w-[460px] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131E33] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">{instrument.symbol}</h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{instrument.exchange}</span>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5 font-mono tabular-nums text-xs">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatMoney(instrument.ltp, instrument.currency)}
              </span>
              <span className={chg >= 0 ? 'text-[#00C853]' : 'text-[#FF3D00]'}>
                {chg >= 0 ? '+' : ''}
                {chgPct.toFixed(2)}%
              </span>
            </div>
          </div>

          <button
            onClick={closeQuickOrder}
            aria-label="Close order window"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4 overflow-y-auto terminal-scroll">
          {/* Buy / Sell Segmented Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0F172A]">
            {(['BUY', 'SELL'] as OrderSide[]).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={`py-2 rounded-lg text-xs font-bold tracking-wider transition-all ${
                  side === s
                    ? s === 'BUY'
                      ? 'bg-[#00C853] text-white shadow-sm'
                      : 'bg-[#FF3D00] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Product Type Selector */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Product</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'CNC', label: 'Delivery', sub: 'CNC · 1x' },
                  { id: 'MIS', label: 'Intraday', sub: 'MIS · 5x' },
                  { id: 'NRML', label: 'F&O', sub: 'NRML · 4x' },
                ] as { id: ProductType; label: string; sub: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setProduct(p.id)}
                  className={`py-2 px-2 rounded-xl border text-center transition-colors ${
                    product === p.id
                      ? isBuy
                        ? 'border-[#00C853] bg-emerald-500/10 text-slate-900 dark:text-white'
                        : 'border-[#FF3D00] bg-orange-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="text-xs font-semibold">{p.label}</div>
                  <div className="text-[10px] font-mono opacity-75 mt-0.5">{p.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Order Type Selector */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Order Type</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['MARKET', 'LIMIT', 'SL', 'SL-M'] as OrderType[]).map((ot) => (
                <button
                  key={ot}
                  onClick={() => setOrderType(ot)}
                  className={`py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                    orderType === ot
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {ot}
                </button>
              ))}
            </div>
          </div>

          {/* Qty & Price Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Quantity {instrument.lotSize > 1 ? `(Lot ${instrument.lotSize})` : ''}
                </label>
              </div>
              <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] overflow-hidden">
                <button
                  onClick={() => setQty((q) => Math.max(lotStep, q - lotStep))}
                  className="px-3 py-2 text-sm font-mono font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  −
                </button>
                <input
                  type="number"
                  min={lotStep}
                  step={lotStep}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 0))}
                  className="w-full text-center bg-transparent py-2 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  onClick={() => setQty((q) => q + lotStep)}
                  className="px-3 py-2 text-sm font-mono font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Price ({instrument.currency === 'INR' ? '₹' : '$'})
              </label>
              <input
                type="number"
                step={instrument.tickSize}
                disabled={orderType === 'MARKET' || orderType === 'SL-M'}
                value={orderType === 'MARKET' || orderType === 'SL-M' ? instrument.ltp.toFixed(2) : limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] disabled:opacity-60 px-3 py-2 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {(orderType === 'SL' || orderType === 'SL-M') && (
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Trigger Price ({instrument.currency === 'INR' ? '₹' : '$'})
              </label>
              <input
                type="number"
                step={instrument.tickSize}
                value={triggerPrice}
                onChange={(e) => setTriggerPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          )}

          {/* Optional Bracket SL / Target */}
          <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setShowBracket((v) => {
                  const next = !v;
                  if (next && !stopLoss) {
                    setStopLoss((effectivePrice * (isBuy ? 0.985 : 1.015)).toFixed(2));
                    setTarget((effectivePrice * (isBuy ? 1.025 : 0.975)).toFixed(2));
                  }
                  return next;
                });
              }}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:underline"
            >
              {showBracket ? '− Hide Stop-Loss & Target' : '+ Add Stop-Loss & Target (plots on chart)'}
            </button>

            {showBracket && (
              <div className="grid grid-cols-2 gap-3 mt-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#FF3D00] mb-1">Stop-Loss</label>
                  <input
                    type="number"
                    step={instrument.tickSize}
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#00C853] mb-1">Target</label>
                  <input
                    type="number"
                    step={instrument.tickSize}
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Margin Calculator */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Margin Required ({marginBreakdown.leverageLabel})
              </span>
              <span
                className={`font-mono tabular-nums font-bold ${
                  insufficient ? 'text-[#FF3D00]' : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatMoney(marginBreakdown.req, 'INR')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Est. Brokerage & Taxes</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {formatMoney(marginBreakdown.charges, 'INR')}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Available Balance</span>
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {formatMoney(cashBalance, 'INR')}
              </span>
            </div>
          </div>
        </div>

        {/* Swipe-to-Buy / Swipe-to-Sell Footer */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33]">
          <div
            ref={trackRef}
            onPointerDown={handleTrackDown}
            onPointerMove={handleTrackMove}
            onPointerUp={handleTrackUp}
            onPointerCancel={handleTrackUp}
            className={`relative h-13 rounded-full select-none touch-none flex items-center justify-center overflow-hidden border transition-colors ${
              insufficient
                ? 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 cursor-not-allowed'
                : isBuy
                ? 'bg-emerald-500/12 border-emerald-500/35 cursor-grab active:cursor-grabbing'
                : 'bg-orange-500/12 border-orange-500/35 cursor-grab active:cursor-grabbing'
            }`}
          >
            {/* Fill trail */}
            <div
              className={`absolute inset-y-0 left-0 ${accentBg} opacity-20 pointer-events-none`}
              style={{ width: `${Math.min(100, swipeProgress * 100 + 12)}%` }}
            />

            <span
              className={`text-xs font-bold tracking-wider uppercase pointer-events-none transition-opacity ${
                insufficient ? 'text-slate-500' : accentText
              }`}
              style={{ opacity: Math.max(0.25, 1 - swipeProgress * 1.1) }}
            >
              {insufficient
                ? 'Insufficient Margin'
                : `Swipe to ${side} ${qty} ${instrument.symbol}`}
            </span>

            {/* Draggable Thumb */}
            <div
              className={`absolute left-1 top-1 bottom-1 w-11 rounded-full flex items-center justify-center text-white shadow-md ${
                insufficient ? 'bg-slate-400' : accentBg
              }`}
              style={{
                transform: `translateX(${
                  trackRef.current ? swipeProgress * (trackRef.current.clientWidth - 52) : 0
                }px)`,
                transition: draggingRef.current ? 'none' : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <ChevronRight className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
