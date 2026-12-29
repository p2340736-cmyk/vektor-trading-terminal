import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_WATCHLISTS, INITIAL_INSTRUMENTS } from '../data/instruments';
import {
  ChartDrawing,
  Holding,
  Instrument,
  MainTab,
  Order,
  OrderSide,
  OrderType,
  Position,
  PriceAlert,
  ProductType,
  QuickOrderDraft,
  ToastNotice,
  WatchlistGroup,
} from '../types/trading';
import { formatMoney } from '../utils/indicators';

const STORAGE_KEY = 'vektor_trading_state_v1';
const USD_TO_INR = 84.5;

const INITIAL_HOLDINGS: Holding[] = [
  { symbol: 'RELIANCE', exchange: 'NSE', currency: 'INR', qty: 45, avgPrice: 1214.50 },
  { symbol: 'TCS', exchange: 'NSE', currency: 'INR', qty: 18, avgPrice: 3920.00 },
  { symbol: 'INFY', exchange: 'NSE', currency: 'INR', qty: 60, avgPrice: 1812.40 },
  { symbol: 'HDFCBANK', exchange: 'NSE', currency: 'INR', qty: 50, avgPrice: 1790.25 },
  { symbol: 'NIFTYBEES', exchange: 'NSE', currency: 'INR', qty: 200, avgPrice: 256.10 },
];

const INITIAL_POSITIONS: Position[] = [
  {
    id: 'pos_1',
    symbol: 'RELIANCE',
    exchange: 'NSE',
    currency: 'INR',
    product: 'MIS',
    side: 'BUY',
    qty: 100,
    avgPrice: 1278.40,
    stopLoss: 1264.00,
    target: 1308.00,
    openedAt: Date.now() - 1000 * 60 * 85,
  },
  {
    id: 'pos_2',
    symbol: 'NIFTY 24700 CE',
    exchange: 'NFO',
    currency: 'INR',
    product: 'NRML',
    side: 'BUY',
    qty: 50,
    avgPrice: 132.50,
    stopLoss: 112.00,
    target: 188.00,
    openedAt: Date.now() - 1000 * 60 * 42,
  },
  {
    id: 'pos_3',
    symbol: 'TATAMOTORS',
    exchange: 'NSE',
    currency: 'INR',
    product: 'MIS',
    side: 'SELL',
    qty: 75,
    avgPrice: 824.80,
    stopLoss: 836.00,
    target: 798.00,
    openedAt: Date.now() - 1000 * 60 * 28,
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-8821',
    symbol: 'RELIANCE',
    exchange: 'NSE',
    currency: 'INR',
    side: 'BUY',
    product: 'MIS',
    orderType: 'LIMIT',
    qty: 50,
    price: 1270.00,
    stopLoss: 1255.00,
    target: 1305.00,
    status: 'OPEN',
    createdAt: Date.now() - 1000 * 60 * 18,
  },
  {
    id: 'ORD-8820',
    symbol: 'TCS',
    exchange: 'NSE',
    currency: 'INR',
    side: 'SELL',
    product: 'CNC',
    orderType: 'LIMIT',
    qty: 10,
    price: 4220.00,
    status: 'OPEN',
    createdAt: Date.now() - 1000 * 60 * 55,
  },
  {
    id: 'ORD-8814',
    symbol: 'RELIANCE',
    exchange: 'NSE',
    currency: 'INR',
    side: 'BUY',
    product: 'MIS',
    orderType: 'MARKET',
    qty: 100,
    price: 1278.40,
    executedPrice: 1278.40,
    status: 'EXECUTED',
    createdAt: Date.now() - 1000 * 60 * 85,
  },
  {
    id: 'ORD-8811',
    symbol: 'NIFTY 24700 CE',
    exchange: 'NFO',
    currency: 'INR',
    side: 'BUY',
    product: 'NRML',
    orderType: 'LIMIT',
    qty: 50,
    price: 132.50,
    executedPrice: 132.50,
    status: 'EXECUTED',
    createdAt: Date.now() - 1000 * 60 * 42,
  },
  {
    id: 'ORD-8802',
    symbol: 'SBIN',
    exchange: 'NSE',
    currency: 'INR',
    side: 'BUY',
    product: 'MIS',
    orderType: 'SL',
    qty: 120,
    price: 852.00,
    triggerPrice: 850.00,
    status: 'CANCELLED',
    reason: 'Cancelled by user',
    createdAt: Date.now() - 1000 * 60 * 145,
  },
];

const INITIAL_ALERTS: PriceAlert[] = [
  {
    id: 'alt_1',
    symbol: 'RELIANCE',
    currency: 'INR',
    condition: 'ABOVE',
    targetPrice: 1292.00,
    note: 'Breakout above morning high',
    triggered: false,
    createdAt: Date.now() - 1000 * 60 * 70,
  },
  {
    id: 'alt_2',
    symbol: 'NIFTY 50',
    currency: 'INR',
    condition: 'ABOVE',
    targetPrice: 24750.00,
    note: 'Resistance zone watch',
    triggered: false,
    createdAt: Date.now() - 1000 * 60 * 120,
  },
  {
    id: 'alt_3',
    symbol: 'HDFCBANK',
    currency: 'INR',
    condition: 'BELOW',
    targetPrice: 1730.00,
    note: 'Support retest alert',
    triggered: false,
    createdAt: Date.now() - 1000 * 60 * 240,
  },
];

interface PersistedState {
  theme: 'dark' | 'light';
  cashBalance: number;
  watchlists: WatchlistGroup[];
  holdings: Holding[];
  positions: Position[];
  orders: Order[];
  alerts: PriceAlert[];
  drawings: ChartDrawing[];
  mpin: string;
  biometricEnabled: boolean;
}

function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export interface PlaceOrderPayload {
  symbol: string;
  side: OrderSide;
  product: ProductType;
  orderType: OrderType;
  qty: number;
  price: number;
  triggerPrice?: number;
  stopLoss?: number;
  target?: number;
}

interface TradingContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  openChartFor: (symbol: string) => void;

  instruments: Instrument[];
  instrumentMap: Record<string, Instrument>;
  feedLive: boolean;
  setFeedLive: (live: boolean) => void;

  cashBalance: number;
  watchlists: WatchlistGroup[];
  addSymbolToWatchlist: (watchlistId: string, symbol: string) => void;
  removeSymbolFromWatchlist: (watchlistId: string, symbol: string) => void;
  createWatchlist: (name: string) => void;

  holdings: Holding[];
  positions: Position[];
  orders: Order[];
  alerts: PriceAlert[];
  drawings: ChartDrawing[];

  placeOrder: (payload: PlaceOrderPayload) => { ok: boolean; message: string };
  cancelOrder: (orderId: string) => void;
  modifyOrderPrice: (orderId: string, newPrice: number) => void;
  modifyPositionBracket: (positionId: string, field: 'stopLoss' | 'target', price: number) => void;
  exitPosition: (positionId: string) => void;

  addAlert: (alert: { symbol: string; condition: 'ABOVE' | 'BELOW'; targetPrice: number; note?: string }) => void;
  removeAlert: (alertId: string) => void;

  addDrawing: (drawing: ChartDrawing) => void;
  clearDrawingsForSymbol: (symbol: string) => void;

  quickOrderDraft: QuickOrderDraft | null;
  openQuickOrder: (draft: QuickOrderDraft) => void;
  closeQuickOrder: () => void;

  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (notice: Omit<ToastNotice, 'id'>) => void;

  isLocked: boolean;
  setIsLocked: (locked: boolean) => void;
  mpin: string;
  setMpin: (pin: string) => void;
  biometricEnabled: boolean;
  setBiometricEnabled: (val: boolean) => void;
  resetDemoAccount: () => void;

  portfolioSummary: {
    invested: number;
    currentValue: number;
    overallPnl: number;
    overallPnlPct: number;
    dayPnl: number;
    positionsPnl: number;
    usedMargin: number;
  };
}

const TradingContext = createContext<TradingContextValue | null>(null);

export const TradingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = useMemo(() => loadPersisted(), []);

  const [theme, setTheme] = useState<'dark' | 'light'>(saved.theme ?? 'dark');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('RELIANCE');
  const [instruments, setInstruments] = useState<Instrument[]>(INITIAL_INSTRUMENTS);
  const [feedLive, setFeedLive] = useState<boolean>(true);

  const [cashBalance, setCashBalance] = useState<number>(saved.cashBalance ?? 485000);
  const [watchlists, setWatchlists] = useState<WatchlistGroup[]>(saved.watchlists ?? DEFAULT_WATCHLISTS);
  const [holdings, setHoldings] = useState<Holding[]>(saved.holdings ?? INITIAL_HOLDINGS);
  const [positions, setPositions] = useState<Position[]>(saved.positions ?? INITIAL_POSITIONS);
  const [orders, setOrders] = useState<Order[]>(saved.orders ?? INITIAL_ORDERS);
  const [alerts, setAlerts] = useState<PriceAlert[]>(saved.alerts ?? INITIAL_ALERTS);
  const [drawings, setDrawings] = useState<ChartDrawing[]>(saved.drawings ?? []);

  const [quickOrderDraft, setQuickOrderDraft] = useState<QuickOrderDraft | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [mpin, setMpin] = useState<string>(saved.mpin ?? '1234');
  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(saved.biometricEnabled ?? true);

  const instrumentMap = useMemo(() => {
    const map: Record<string, Instrument> = {};
    for (const item of instruments) map[item.symbol] = item;
    return map;
  }, [instruments]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (notice: Omit<ToastNotice, 'id'>) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...notice, id }, ...prev].slice(0, 4));
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast]
  );

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Persist user data
  useEffect(() => {
    try {
      const payload: PersistedState = {
        theme,
        cashBalance,
        watchlists,
        holdings,
        positions,
        orders,
        alerts,
        drawings,
        mpin,
        biometricEnabled,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [theme, cashBalance, watchlists, holdings, positions, orders, alerts, drawings, mpin, biometricEnabled]);

  const alertsRef = useRef(alerts);
  alertsRef.current = alerts;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;

  const executeFill = useCallback(
    (order: Order, execPrice: number) => {
      const mult = order.currency === 'USD' ? USD_TO_INR : 1;
      const notionalInr = execPrice * order.qty * mult;
      const marginRate = order.product === 'CNC' ? 1 : order.product === 'MIS' ? 0.2 : 0.25;
      const marginReq = notionalInr * marginRate;

      if (order.side === 'BUY') {
        setCashBalance((prev) => Math.max(0, Number((prev - marginReq).toFixed(2))));
      } else {
        setCashBalance((prev) => Number((prev + (order.product === 'CNC' ? notionalInr : marginReq * 0.25)).toFixed(2)));
      }

      if (order.product === 'CNC') {
        setHoldings((prev) => {
          const existing = prev.find((h) => h.symbol === order.symbol);
          if (order.side === 'BUY') {
            if (existing) {
              const totalQty = existing.qty + order.qty;
              const newAvg = (existing.avgPrice * existing.qty + execPrice * order.qty) / totalQty;
              return prev.map((h) =>
                h.symbol === order.symbol ? { ...h, qty: totalQty, avgPrice: Number(newAvg.toFixed(2)) } : h
              );
            }
            return [
              ...prev,
              {
                symbol: order.symbol,
                exchange: order.exchange,
                currency: order.currency,
                qty: order.qty,
                avgPrice: execPrice,
              },
            ];
          } else {
            if (!existing) return prev;
            const remaining = existing.qty - order.qty;
            if (remaining <= 0) return prev.filter((h) => h.symbol !== order.symbol);
            return prev.map((h) => (h.symbol === order.symbol ? { ...h, qty: remaining } : h));
          }
        });
      } else {
        setPositions((prev) => {
          const existing = prev.find(
            (p) => p.symbol === order.symbol && p.product === order.product && p.side === order.side
          );
          if (existing) {
            const totalQty = existing.qty + order.qty;
            const newAvg = (existing.avgPrice * existing.qty + execPrice * order.qty) / totalQty;
            return prev.map((p) =>
              p.id === existing.id
                ? {
                    ...p,
                    qty: totalQty,
                    avgPrice: Number(newAvg.toFixed(2)),
                    stopLoss: order.stopLoss ?? p.stopLoss,
                    target: order.target ?? p.target,
                  }
                : p
            );
          }
          return [
            {
              id: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              symbol: order.symbol,
              exchange: order.exchange,
              currency: order.currency,
              product: order.product === 'MIS' ? 'MIS' : 'NRML',
              side: order.side,
              qty: order.qty,
              avgPrice: execPrice,
              stopLoss: order.stopLoss,
              target: order.target,
              openedAt: Date.now(),
            },
            ...prev,
          ];
        });
      }
    },
    []
  );

  // Simulated WebSocket market feed
  useEffect(() => {
    if (!feedLive) return;
    const interval = window.setInterval(() => {
      setInstruments((prev) => {
        const next = prev.map((inst) => {
          // Only tick ~65% of instruments each frame for realistic tape feel
          if (Math.random() > 0.65) {
            return { ...inst, lastTickDir: null };
          }
          const volFactor =
            inst.assetClass === 'F&O' ? 0.0085 :
            inst.assetClass === 'Crypto' ? 0.0022 :
            inst.assetClass === 'Index' ? 0.00055 : 0.0014;
          const delta = (Math.random() - 0.492) * inst.ltp * volFactor;
          const newLtp = Math.max(inst.tickSize * 5, Number((inst.ltp + delta).toFixed(2)));
          const dir: 'up' | 'down' | null = newLtp > inst.ltp ? 'up' : newLtp < inst.ltp ? 'down' : null;
          const newSpark = [...inst.sparkline.slice(1), newLtp];
          return {
            ...inst,
            ltp: newLtp,
            high: Math.max(inst.high, newLtp),
            low: Math.min(inst.low, newLtp),
            volume: inst.volume + Math.round(Math.random() * 6500),
            lastTickDir: dir,
            sparkline: newSpark,
          };
        });

        // Check active price alerts
        const currentAlerts = alertsRef.current;
        const triggeredIds: { id: string; symbol: string; price: number; cond: 'ABOVE' | 'BELOW'; currency: 'INR' | 'USD' }[] = [];
        for (const al of currentAlerts) {
          if (al.triggered) continue;
          const match = next.find((i) => i.symbol === al.symbol);
          if (!match) continue;
          if (al.condition === 'ABOVE' && match.ltp >= al.targetPrice) {
            triggeredIds.push({ id: al.id, symbol: al.symbol, price: match.ltp, cond: al.condition, currency: al.currency });
          } else if (al.condition === 'BELOW' && match.ltp <= al.targetPrice) {
            triggeredIds.push({ id: al.id, symbol: al.symbol, price: match.ltp, cond: al.condition, currency: al.currency });
          }
        }
        if (triggeredIds.length > 0) {
          setAlerts((prevAl) =>
            prevAl.map((a) => {
              const hit = triggeredIds.find((t) => t.id === a.id);
              return hit ? { ...a, triggered: true, triggeredAt: Date.now() } : a;
            })
          );
          triggeredIds.forEach((hit) => {
            pushToast({
              title: `Alert Triggered · ${hit.symbol}`,
              message: `Crossed ${hit.cond === 'ABOVE' ? 'above' : 'below'} ${formatMoney(hit.price, hit.currency)}`,
              tone: 'warn',
            });
          });
        }

        // Check open limit orders
        const openOrders = ordersRef.current.filter((o) => o.status === 'OPEN');
        for (const ord of openOrders) {
          const match = next.find((i) => i.symbol === ord.symbol);
          if (!match) continue;
          const shouldFill =
            (ord.orderType === 'LIMIT' && ord.side === 'BUY' && match.ltp <= ord.price) ||
            (ord.orderType === 'LIMIT' && ord.side === 'SELL' && match.ltp >= ord.price);
          if (shouldFill) {
            setOrders((prevOrds) =>
              prevOrds.map((o) => (o.id === ord.id ? { ...o, status: 'EXECUTED', executedPrice: match.ltp } : o))
            );
            executeFill(ord, match.ltp);
            pushToast({
              title: `${ord.side} Order Filled · ${ord.symbol}`,
              message: `${ord.qty} qty @ ${formatMoney(match.ltp, ord.currency)} (${ord.product})`,
              tone: ord.side === 'BUY' ? 'bull' : 'bear',
            });
          }
        }

        return next;
      });
    }, 1250);

    return () => window.clearInterval(interval);
  }, [feedLive, executeFill, pushToast]);

  const placeOrder = useCallback(
    (payload: PlaceOrderPayload): { ok: boolean; message: string } => {
      const inst = instrumentMap[payload.symbol];
      if (!inst) return { ok: false, message: 'Instrument not found' };
      if (payload.qty <= 0) return { ok: false, message: 'Quantity must be greater than zero' };

      const mult = inst.currency === 'USD' ? USD_TO_INR : 1;
      const effectivePrice = payload.orderType === 'MARKET' ? inst.ltp : payload.price;
      const marginRate = payload.product === 'CNC' ? 1 : payload.product === 'MIS' ? 0.2 : 0.25;
      const reqMargin = effectivePrice * payload.qty * mult * marginRate;

      if (payload.side === 'BUY' && reqMargin > cashBalance) {
        pushToast({
          title: 'Insufficient Margin',
          message: `Required ${formatMoney(reqMargin, 'INR')} exceeds available ${formatMoney(cashBalance, 'INR')}`,
          tone: 'bear',
        });
        return { ok: false, message: 'Insufficient available balance' };
      }

      const id = `ORD-${Math.floor(8830 + Math.random() * 1100)}`;
      const isInstant = payload.orderType === 'MARKET';
      const newOrder: Order = {
        id,
        symbol: inst.symbol,
        exchange: inst.exchange,
        currency: inst.currency,
        side: payload.side,
        product: payload.product,
        orderType: payload.orderType,
        qty: payload.qty,
        price: effectivePrice,
        triggerPrice: payload.triggerPrice,
        stopLoss: payload.stopLoss,
        target: payload.target,
        status: isInstant ? 'EXECUTED' : 'OPEN',
        executedPrice: isInstant ? inst.ltp : undefined,
        createdAt: Date.now(),
      };

      setOrders((prev) => [newOrder, ...prev]);

      if (isInstant) {
        executeFill(newOrder, inst.ltp);
        pushToast({
          title: `${payload.side} Executed · ${inst.symbol}`,
          message: `${payload.qty} qty @ ${formatMoney(inst.ltp, inst.currency)} (${payload.product})`,
          tone: payload.side === 'BUY' ? 'bull' : 'bear',
        });
      } else {
        pushToast({
          title: `${payload.orderType} Order Placed · ${inst.symbol}`,
          message: `${payload.side} ${payload.qty} @ ${formatMoney(effectivePrice, inst.currency)}`,
          tone: 'info',
        });
      }

      return { ok: true, message: isInstant ? 'Order executed' : 'Order placed in order book' };
    },
    [instrumentMap, cashBalance, executeFill, pushToast]
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'CANCELLED', reason: 'Cancelled by user' } : o))
      );
      pushToast({ title: 'Order Cancelled', message: `${orderId} moved to cancelled orders.`, tone: 'info' });
    },
    [pushToast]
  );

  const modifyOrderPrice = useCallback(
    (orderId: string, newPrice: number) => {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, price: Number(newPrice.toFixed(2)) } : o)));
    },
    []
  );

  const modifyPositionBracket = useCallback((positionId: string, field: 'stopLoss' | 'target', price: number) => {
    setPositions((prev) =>
      prev.map((p) => (p.id === positionId ? { ...p, [field]: Number(price.toFixed(2)) } : p))
    );
  }, []);

  const exitPosition = useCallback(
    (positionId: string) => {
      const pos = positions.find((p) => p.id === positionId);
      if (!pos) return;
      const inst = instrumentMap[pos.symbol];
      const exitPrice = inst ? inst.ltp : pos.avgPrice;
      const mult = pos.currency === 'USD' ? USD_TO_INR : 1;
      const pnl = (pos.side === 'BUY' ? exitPrice - pos.avgPrice : pos.avgPrice - exitPrice) * pos.qty * mult;
      const marginBack = pos.avgPrice * pos.qty * mult * (pos.product === 'MIS' ? 0.2 : 0.25);

      setPositions((prev) => prev.filter((p) => p.id !== positionId));
      setCashBalance((prev) => Number((prev + marginBack + pnl).toFixed(2)));
      setOrders((prev) => [
        {
          id: `ORD-${Math.floor(9000 + Math.random() * 999)}`,
          symbol: pos.symbol,
          exchange: pos.exchange,
          currency: pos.currency,
          side: pos.side === 'BUY' ? 'SELL' : 'BUY',
          product: pos.product,
          orderType: 'MARKET',
          qty: pos.qty,
          price: exitPrice,
          executedPrice: exitPrice,
          status: 'EXECUTED',
          createdAt: Date.now(),
        },
        ...prev,
      ]);

      pushToast({
        title: `Position Squared Off · ${pos.symbol}`,
        message: `Realized P&L ${pnl >= 0 ? '+' : ''}${formatMoney(pnl, 'INR')}`,
        tone: pnl >= 0 ? 'bull' : 'bear',
      });
    },
    [positions, instrumentMap, pushToast]
  );

  const addSymbolToWatchlist = useCallback(
    (watchlistId: string, symbol: string) => {
      setWatchlists((prev) =>
        prev.map((w) =>
          w.id === watchlistId && !w.symbols.includes(symbol) ? { ...w, symbols: [symbol, ...w.symbols] } : w
        )
      );
      pushToast({ title: 'Added to Watchlist', message: `${symbol} added.`, tone: 'info' });
    },
    [pushToast]
  );

  const removeSymbolFromWatchlist = useCallback((watchlistId: string, symbol: string) => {
    setWatchlists((prev) =>
      prev.map((w) => (w.id === watchlistId ? { ...w, symbols: w.symbols.filter((s) => s !== symbol) } : w))
    );
  }, []);

  const createWatchlist = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const id = `wl_${Date.now()}`;
      setWatchlists((prev) => [...prev, { id, name: clean, symbols: ['NIFTY 50'] }]);
      pushToast({ title: 'Watchlist Created', message: `"${clean}" is ready.`, tone: 'info' });
    },
    [pushToast]
  );

  const addAlert = useCallback(
    (alert: { symbol: string; condition: 'ABOVE' | 'BELOW'; targetPrice: number; note?: string }) => {
      const inst = instrumentMap[alert.symbol];
      if (!inst) return;
      setAlerts((prev) => [
        {
          id: `alt_${Date.now()}`,
          symbol: alert.symbol,
          currency: inst.currency,
          condition: alert.condition,
          targetPrice: alert.targetPrice,
          note: alert.note,
          triggered: false,
          createdAt: Date.now(),
        },
        ...prev,
      ]);
      pushToast({
        title: `Alert Set · ${alert.symbol}`,
        message: `Notify when ${alert.condition.toLowerCase()} ${formatMoney(alert.targetPrice, inst.currency)}`,
        tone: 'info',
      });
    },
    [instrumentMap, pushToast]
  );

  const removeAlert = useCallback((alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  const addDrawing = useCallback((drawing: ChartDrawing) => {
    setDrawings((prev) => [...prev, drawing]);
  }, []);

  const clearDrawingsForSymbol = useCallback((symbol: string) => {
    setDrawings((prev) => prev.filter((d) => d.symbol !== symbol));
  }, []);

  const openQuickOrder = useCallback((draft: QuickOrderDraft) => {
    setQuickOrderDraft(draft);
  }, []);

  const closeQuickOrder = useCallback(() => {
    setQuickOrderDraft(null);
  }, []);

  const openChartFor = useCallback((symbol: string) => {
    setSelectedSymbol(symbol);
    setActiveTab('charts');
  }, []);

  const resetDemoAccount = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setCashBalance(485000);
    setWatchlists(DEFAULT_WATCHLISTS);
    setHoldings(INITIAL_HOLDINGS);
    setPositions(INITIAL_POSITIONS);
    setOrders(INITIAL_ORDERS);
    setAlerts(INITIAL_ALERTS);
    setDrawings([]);
    setMpin('1234');
    pushToast({ title: 'Demo Account Reset', message: 'Balances, holdings, and orders restored.', tone: 'info' });
  }, [pushToast]);

  const portfolioSummary = useMemo(() => {
    let invested = 0;
    let currentValue = 0;
    let dayPnl = 0;
    for (const h of holdings) {
      const inst = instrumentMap[h.symbol];
      const mult = h.currency === 'USD' ? USD_TO_INR : 1;
      const ltp = inst ? inst.ltp : h.avgPrice;
      const prev = inst ? inst.prevClose : h.avgPrice;
      invested += h.avgPrice * h.qty * mult;
      currentValue += ltp * h.qty * mult;
      dayPnl += (ltp - prev) * h.qty * mult;
    }

    let positionsPnl = 0;
    let usedMargin = 0;
    for (const p of positions) {
      const inst = instrumentMap[p.symbol];
      const mult = p.currency === 'USD' ? USD_TO_INR : 1;
      const ltp = inst ? inst.ltp : p.avgPrice;
      const pnl = (p.side === 'BUY' ? ltp - p.avgPrice : p.avgPrice - ltp) * p.qty * mult;
      positionsPnl += pnl;
      usedMargin += p.avgPrice * p.qty * mult * (p.product === 'MIS' ? 0.2 : 0.25);
    }

    const overallPnl = currentValue - invested;
    const overallPnlPct = invested > 0 ? (overallPnl / invested) * 100 : 0;

    return {
      invested,
      currentValue,
      overallPnl,
      overallPnlPct,
      dayPnl: dayPnl + positionsPnl,
      positionsPnl,
      usedMargin,
    };
  }, [holdings, positions, instrumentMap]);

  return (
    <TradingContext.Provider
      value={{
        theme,
        toggleTheme,
        activeTab,
        setActiveTab,
        selectedSymbol,
        setSelectedSymbol,
        openChartFor,
        instruments,
        instrumentMap,
        feedLive,
        setFeedLive,
        cashBalance,
        watchlists,
        addSymbolToWatchlist,
        removeSymbolFromWatchlist,
        createWatchlist,
        holdings,
        positions,
        orders,
        alerts,
        drawings,
        placeOrder,
        cancelOrder,
        modifyOrderPrice,
        modifyPositionBracket,
        exitPosition,
        addAlert,
        removeAlert,
        addDrawing,
        clearDrawingsForSymbol,
        quickOrderDraft,
        openQuickOrder,
        closeQuickOrder,
        toasts,
        dismissToast,
        pushToast,
        isLocked,
        setIsLocked,
        mpin,
        setMpin,
        biometricEnabled,
        setBiometricEnabled,
        resetDemoAccount,
        portfolioSummary,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
};

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error('useTrading must be used inside TradingProvider');
  return ctx;
}
