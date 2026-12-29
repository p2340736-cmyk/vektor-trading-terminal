import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart2,
  Crosshair,
  Minus,
  MousePointer2,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  BellPlus,
  Plus,
} from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { generateCandleSeries } from '../data/instruments';
import {
  Candle,
  ChartDrawing,
  ChartStyle,
  DrawingTool,
  IndicatorConfig,
  Timeframe,
} from '../types/trading';
import {
  calcBollingerBands,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  formatCompactVolume,
  formatMoney,
  toHeikinAshi,
} from '../utils/indicators';

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1H', '1D', '1W'];
const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

interface DragTarget {
  kind: 'order' | 'pos_sl' | 'pos_tp';
  id: string;
  label: string;
  color: string;
  currentPrice: number;
}

export const ProChart: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    theme,
    selectedSymbol,
    setSelectedSymbol,
    instruments,
    instrumentMap,
    orders,
    positions,
    drawings,
    addDrawing,
    clearDrawingsForSymbol,
    modifyOrderPrice,
    modifyPositionBracket,
    openQuickOrder,
    addAlert,
    pushToast,
  } = useTrading();

  const instrument = instrumentMap[selectedSymbol] ?? instruments[0];

  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candlestick');
  const [tool, setTool] = useState<DrawingTool>('cursor');
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);
  const [indicators, setIndicators] = useState<IndicatorConfig>({
    ema20: true,
    sma50: false,
    bb: false,
    volume: true,
    rsi: true,
    macd: false,
  });

  // Zoom / Pan state (number of visible bars from the right + right offset)
  const [visibleCount, setVisibleCount] = useState<number>(compact ? 62 : 78);
  const [rightOffset, setRightOffset] = useState<number>(0);

  // Base historical series per symbol + timeframe
  const [candles, setCandles] = useState<Candle[]>(() =>
    generateCandleSeries(instrument.symbol, timeframe, instrument.ltp, 140)
  );

  useEffect(() => {
    setCandles(generateCandleSeries(instrument.symbol, timeframe, instrument.ltp, 140));
    setRightOffset(0);
  }, [instrument.symbol, timeframe]);

  // Sync live ticking LTP into the active final candle
  useEffect(() => {
    setCandles((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (Math.abs(last.close - instrument.ltp) < 0.0001) return prev;
      const updatedLast: Candle = {
        ...last,
        close: instrument.ltp,
        high: Math.max(last.high, instrument.ltp),
        low: Math.min(last.low, instrument.ltp),
        volume: last.volume + Math.round(Math.random() * 1800),
      };
      return [...prev.slice(0, -1), updatedLast];
    });
  }, [instrument.ltp]);

  // Active symbol orders & positions for on-chart lines
  const symbolOpenOrders = useMemo(
    () => orders.filter((o) => o.symbol === instrument.symbol && o.status === 'OPEN'),
    [orders, instrument.symbol]
  );
  const symbolPositions = useMemo(
    () => positions.filter((p) => p.symbol === instrument.symbol),
    [positions, instrument.symbol]
  );
  const symbolDrawings = useMemo(
    () => drawings.filter((d) => d.symbol === instrument.symbol),
    [drawings, instrument.symbol]
  );

  const displayCandles = useMemo(
    () => (chartStyle === 'heikin-ashi' ? toHeikinAshi(candles) : candles),
    [candles, chartStyle]
  );

  const closes = useMemo(() => displayCandles.map((c) => c.close), [displayCandles]);
  const ema20 = useMemo(() => calcEMA(closes, 20), [closes]);
  const sma50 = useMemo(() => calcSMA(displayCandles, 50), [displayCandles]);
  const bb = useMemo(() => calcBollingerBands(displayCandles, 20, 2), [displayCandles]);
  const rsi = useMemo(() => calcRSI(displayCandles, 14), [displayCandles]);
  const macd = useMemo(() => calcMACD(displayCandles, 12, 26, 9), [displayCandles]);

  // Interaction refs & crosshair state
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    index: number;
    price: number;
  } | null>(null);
  const [draftDrawing, setDraftDrawing] = useState<ChartDrawing | null>(null);
  const [dragOrder, setDragOrder] = useState<DragTarget | null>(null);
  const [isPanning, setIsPanning] = useState<{ startX: number; startOffset: number } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: compact ? 340 : 480 });

  // Track container size smoothly via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, Math.floor(entry.contentRect.width));
        const h = Math.max(280, Math.floor(entry.contentRect.height));
        setCanvasSize({ width: w, height: h });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Compute layout metrics & coordinate converters
  const layout = useMemo(() => {
    const padLeft = 10;
    const padRight = 78;
    const padTop = 18;
    const padBottom = 26;

    const totalH = canvasSize.height;
    const totalW = canvasSize.width;
    const plotW = Math.max(100, totalW - padLeft - padRight);
    const usableH = Math.max(120, totalH - padTop - padBottom);

    const oscCount = (indicators.rsi ? 1 : 0) + (indicators.macd ? 1 : 0);
    const oscH = oscCount === 0 ? 0 : compact ? 64 : 78;
    const oscGap = oscCount === 0 ? 0 : 12;
    const mainH = Math.max(120, usableH - oscCount * (oscH + oscGap));

    const len = displayCandles.length;
    const safeVisible = Math.max(20, Math.min(len, visibleCount));
    const endIdx = Math.max(safeVisible, len - rightOffset);
    const startIdx = Math.max(0, endIdx - safeVisible);
    const slice = displayCandles.slice(startIdx, endIdx);

    let minP = Infinity;
    let maxP = -Infinity;
    let maxVol = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const c = displayCandles[i];
      if (!c) continue;
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if (c.volume > maxVol) maxVol = c.volume;
      if (indicators.bb && bb.upper[i] !== null && bb.lower[i] !== null) {
        if ((bb.upper[i] as number) > maxP) maxP = bb.upper[i] as number;
        if ((bb.lower[i] as number) < minP) minP = bb.lower[i] as number;
      }
    }

    // Keep open orders / SL / TP visible in view if reasonably close
    const refSpan = maxP - minP || 1;
    symbolOpenOrders.forEach((o) => {
      if (Math.abs(o.price - instrument.ltp) < refSpan * 2.4) {
        minP = Math.min(minP, o.price);
        maxP = Math.max(maxP, o.price);
      }
    });
    symbolPositions.forEach((p) => {
      if (p.stopLoss && Math.abs(p.stopLoss - instrument.ltp) < refSpan * 2.4) {
        minP = Math.min(minP, p.stopLoss);
        maxP = Math.max(maxP, p.stopLoss);
      }
      if (p.target && Math.abs(p.target - instrument.ltp) < refSpan * 2.4) {
        minP = Math.min(minP, p.target);
        maxP = Math.max(maxP, p.target);
      }
    });

    if (!Number.isFinite(minP) || !Number.isFinite(maxP)) {
      minP = instrument.ltp * 0.98;
      maxP = instrument.ltp * 1.02;
    }
    const padP = (maxP - minP || instrument.ltp * 0.01) * 0.09;
    minP -= padP;
    maxP += padP;

    const stepX = plotW / Math.max(1, slice.length);
    const indexToX = (idx: number) => padLeft + (idx - startIdx + 0.5) * stepX;
    const xToIndex = (x: number) =>
      Math.max(0, Math.min(displayCandles.length - 1, Math.round((x - padLeft) / stepX - 0.5 + startIdx)));
    const priceToY = (p: number) => padTop + (1 - (p - minP) / (maxP - minP || 1)) * mainH;
    const yToPrice = (y: number) => maxP - ((y - padTop) / mainH) * (maxP - minP || 1);

    return {
      totalW,
      totalH,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      mainH,
      oscH,
      oscGap,
      startIdx,
      endIdx,
      stepX,
      minP,
      maxP,
      maxVol: maxVol || 1,
      indexToX,
      xToIndex,
      priceToY,
      yToPrice,
    };
  }, [canvasSize, displayCandles, visibleCount, rightOffset, indicators, bb, symbolOpenOrders, symbolPositions, instrument.ltp, compact]);

  // Draw chart canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = layout.totalW * dpr;
    canvas.height = layout.totalH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    const bg = isDark ? '#0F172A' : '#FFFFFF';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';
    const textMuted = isDark ? '#94A3B8' : '#64748B';
    const axisBorder = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.12)';
    const bull = '#00C853';
    const bear = '#FF3D00';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, layout.totalW, layout.totalH);

    // Horizontal grid & price axis labels
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const hTicks = 6;
    for (let i = 0; i <= hTicks; i++) {
      const ratio = i / hTicks;
      const y = layout.padTop + ratio * layout.mainH;
      const priceVal = layout.maxP - ratio * (layout.maxP - layout.minP);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, y);
      ctx.lineTo(layout.padLeft + layout.plotW, y);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.fillText(priceVal.toFixed(priceVal >= 1000 ? 1 : 2), layout.padLeft + layout.plotW + 8, y);
    }

    // Vertical time grid
    const visibleLen = layout.endIdx - layout.startIdx;
    const vStep = Math.max(6, Math.floor(visibleLen / 7));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = layout.startIdx; i < layout.endIdx; i += vStep) {
      const c = displayCandles[i];
      if (!c) continue;
      const x = layout.indexToX(i);
      ctx.strokeStyle = gridColor;
      ctx.beginPath();
      ctx.moveTo(x, layout.padTop);
      ctx.lineTo(x, layout.totalH - layout.padBottom);
      ctx.stroke();

      const d = new Date(c.time * 1000);
      const label =
        timeframe === '1D' || timeframe === '1W'
          ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      ctx.fillStyle = textMuted;
      ctx.fillText(label, x, layout.totalH - layout.padBottom + 7);
    }

    // Right price axis separator
    ctx.strokeStyle = axisBorder;
    ctx.beginPath();
    ctx.moveTo(layout.padLeft + layout.plotW, layout.padTop);
    ctx.lineTo(layout.padLeft + layout.plotW, layout.totalH - layout.padBottom);
    ctx.stroke();

    // Clip main series area
    ctx.save();
    ctx.beginPath();
    ctx.rect(layout.padLeft, layout.padTop, layout.plotW, layout.mainH);
    ctx.clip();

    // Volume bars inside bottom 22% of main chart
    if (indicators.volume) {
      const volMaxH = layout.mainH * 0.22;
      const barW = Math.max(2, layout.stepX * 0.62);
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = layout.indexToX(i) - barW / 2;
        const h = (c.volume / layout.maxVol) * volMaxH;
        ctx.fillStyle = c.close >= c.open ? 'rgba(0, 200, 83, 0.20)' : 'rgba(255, 61, 0, 0.20)';
        ctx.fillRect(x, layout.padTop + layout.mainH - h, barW, h);
      }
    }

    // Bollinger Bands overlay
    if (indicators.bb) {
      ctx.beginPath();
      let started = false;
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const u = bb.upper[i];
        if (u === null) continue;
        const x = layout.indexToX(i);
        const y = layout.priceToY(u);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      }
      for (let i = layout.endIdx - 1; i >= layout.startIdx; i--) {
        const l = bb.lower[i];
        if (l === null) continue;
        ctx.lineTo(layout.indexToX(i), layout.priceToY(l));
      }
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 132, 199, 0.07)';
      ctx.fill();

      const drawBandLine = (arr: (number | null)[], color: string) => {
        ctx.beginPath();
        let st = false;
        for (let i = layout.startIdx; i < layout.endIdx; i++) {
          const val = arr[i];
          if (val === null) continue;
          const x = layout.indexToX(i);
          const y = layout.priceToY(val);
          if (!st) {
            ctx.moveTo(x, y);
            st = true;
          } else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.stroke();
      };
      drawBandLine(bb.upper, 'rgba(56, 189, 248, 0.55)');
      drawBandLine(bb.mid, 'rgba(56, 189, 248, 0.35)');
      drawBandLine(bb.lower, 'rgba(56, 189, 248, 0.55)');
    }

    // Main Price Series
    if (chartStyle === 'candlestick' || chartStyle === 'heikin-ashi') {
      const bodyW = Math.max(2.5, Math.min(14, layout.stepX * 0.68));
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = layout.indexToX(i);
        const yO = layout.priceToY(c.open);
        const yC = layout.priceToY(c.close);
        const yH = layout.priceToY(c.high);
        const yL = layout.priceToY(c.low);
        const isBull = c.close >= c.open;
        const color = isBull ? bull : bear;

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, yH);
        ctx.lineTo(x, yL);
        ctx.stroke();

        const top = Math.min(yO, yC);
        const h = Math.max(1.5, Math.abs(yC - yO));
        ctx.fillStyle = color;
        ctx.fillRect(x - bodyW / 2, top, bodyW, h);
      }
    } else {
      const upTrend =
        (displayCandles[layout.endIdx - 1]?.close ?? 0) >= (displayCandles[layout.startIdx]?.close ?? 0);
      const lineColor = upTrend ? bull : bear;
      ctx.beginPath();
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = layout.indexToX(i);
        const y = layout.priceToY(c.close);
        if (i === layout.startIdx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (chartStyle === 'area') {
        const lastX = layout.indexToX(layout.endIdx - 1);
        const firstX = layout.indexToX(layout.startIdx);
        ctx.lineTo(lastX, layout.padTop + layout.mainH);
        ctx.lineTo(firstX, layout.padTop + layout.mainH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, layout.padTop, 0, layout.padTop + layout.mainH);
        grad.addColorStop(0, upTrend ? 'rgba(0, 200, 83, 0.28)' : 'rgba(255, 61, 0, 0.26)');
        grad.addColorStop(1, 'rgba(0, 200, 83, 0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    // EMA 20 / SMA 50 overlays
    const drawLineSeries = (series: (number | null)[], color: string, width = 1.6) => {
      ctx.beginPath();
      let started = false;
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const val = series[i];
        if (val === null) continue;
        const x = layout.indexToX(i);
        const y = layout.priceToY(val);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    if (indicators.ema20) drawLineSeries(ema20, '#F59E0B', 1.6);
    if (indicators.sma50) drawLineSeries(sma50, '#38BDF8', 1.6);

    // User Drawings (Trendline, Horizontal S/R, Fibonacci Retracement)
    const allDrawings = draftDrawing ? [...symbolDrawings, draftDrawing] : symbolDrawings;
    for (const d of allDrawings) {
      if (d.type === 'horizontal') {
        const y = layout.priceToY(d.p1.price);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(layout.padLeft, y);
        ctx.lineTo(layout.padLeft + layout.plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = d.color;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`S/R ${d.p1.price.toFixed(2)}`, layout.padLeft + 6, y - 8);
      } else if (d.type === 'trendline' && d.p2) {
        const x1 = layout.indexToX(d.p1.index);
        const y1 = layout.priceToY(d.p1.price);
        const x2 = layout.indexToX(d.p2.index);
        const y2 = layout.priceToY(d.p2.price);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
        ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.type === 'fib' && d.p2) {
        const minI = Math.min(d.p1.index, d.p2.index);
        const maxI = Math.max(d.p1.index, d.p2.index);
        const xStart = layout.indexToX(minI);
        const xEnd = Math.max(xStart + 40, layout.indexToX(maxI));
        const highP = d.p1.price;
        const lowP = d.p2.price;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        for (const lvl of FIB_LEVELS) {
          const p = highP - (highP - lowP) * lvl;
          const y = layout.priceToY(p);
          ctx.strokeStyle = lvl === 0.618 || lvl === 0.5 ? '#F59E0B' : 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = lvl === 0.618 ? 1.4 : 1;
          ctx.beginPath();
          ctx.moveTo(xStart, y);
          ctx.lineTo(Math.min(layout.padLeft + layout.plotW, xEnd + 55), y);
          ctx.stroke();
          ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
          ctx.fillText(`${lvl.toFixed(3)} (${p.toFixed(1)})`, xStart + 4, y - 6);
        }
      }
    }

    // Active Position Entry, SL, TP & Open Limit Order lines
    const drawOrderLine = (price: number, label: string, color: string, draggable = false) => {
      const y = layout.priceToY(price);
      if (y < layout.padTop || y > layout.padTop + layout.mainH) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = draggable ? 1.4 : 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, y);
      ctx.lineTo(layout.padLeft + layout.plotW, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Clean inline label pill
      ctx.font = '600 10px "JetBrains Mono", monospace';
      const txt = draggable ? `↕ ${label}  ${price.toFixed(2)}` : `${label}  ${price.toFixed(2)}`;
      const tw = ctx.measureText(txt).width + 12;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(layout.padLeft + 8, y - 9, tw, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, layout.padLeft + 14, y);
    };

    symbolPositions.forEach((p) => {
      drawOrderLine(p.avgPrice, `${p.side} ${p.qty} AVG`, p.side === 'BUY' ? '#0EA5E9' : '#F97316', false);
      if (p.stopLoss) {
        const displaySl = dragOrder && dragOrder.kind === 'pos_sl' && dragOrder.id === p.id ? dragOrder.currentPrice : p.stopLoss;
        drawOrderLine(displaySl, `SL`, '#FF3D00', true);
      }
      if (p.target) {
        const displayTp = dragOrder && dragOrder.kind === 'pos_tp' && dragOrder.id === p.id ? dragOrder.currentPrice : p.target;
        drawOrderLine(displayTp, `TGT`, '#00C853', true);
      }
    });

    symbolOpenOrders.forEach((o) => {
      const displayP = dragOrder && dragOrder.kind === 'order' && dragOrder.id === o.id ? dragOrder.currentPrice : o.price;
      drawOrderLine(displayP, `${o.side} LMT ${o.qty}`, o.side === 'BUY' ? '#00C853' : '#FF3D00', true);
    });

    ctx.restore();

    // Live LTP dashed line + axis pill
    const ltpY = layout.priceToY(instrument.ltp);
    const ltpBull = instrument.ltp >= instrument.prevClose;
    const ltpColor = ltpBull ? bull : bear;
    if (ltpY >= layout.padTop && ltpY <= layout.padTop + layout.mainH) {
      ctx.strokeStyle = ltpColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, ltpY);
      ctx.lineTo(layout.padLeft + layout.plotW, ltpY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = ltpColor;
      ctx.beginPath();
      ctx.roundRect(layout.padLeft + layout.plotW + 2, ltpY - 10, layout.padRight - 6, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(instrument.ltp.toFixed(instrument.ltp >= 1000 ? 1 : 2), layout.padLeft + layout.plotW + 7, ltpY);
    }

    // Oscillator Panes (RSI / MACD)
    let curTop = layout.padTop + layout.mainH + layout.oscGap;

    if (indicators.rsi) {
      ctx.strokeStyle = axisBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, curTop);
      ctx.lineTo(layout.padLeft + layout.plotW, curTop);
      ctx.stroke();

      // 70 / 30 guide lines
      const rsiToY = (v: number) => curTop + (1 - v / 100) * layout.oscH;
      ctx.fillStyle = isDark ? 'rgba(139, 92, 246, 0.06)' : 'rgba(124, 58, 237, 0.05)';
      ctx.fillRect(layout.padLeft, rsiToY(70), layout.plotW, rsiToY(30) - rsiToY(70));
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(15, 23, 42, 0.2)';
      [30, 70].forEach((lvl) => {
        ctx.beginPath();
        ctx.moveTo(layout.padLeft, rsiToY(lvl));
        ctx.lineTo(layout.padLeft + layout.plotW, rsiToY(lvl));
        ctx.stroke();
        ctx.fillStyle = textMuted;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${lvl}`, layout.padLeft + layout.plotW + 8, rsiToY(lvl));
      });
      ctx.setLineDash([]);

      ctx.beginPath();
      let st = false;
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const v = rsi[i];
        if (v === null) continue;
        const x = layout.indexToX(i);
        const y = rsiToY(v);
        if (!st) {
          ctx.moveTo(x, y);
          st = true;
        } else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#A78BFA';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const lastRsi = rsi[displayCandles.length - 1];
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`RSI(14)  ${lastRsi !== null ? lastRsi.toFixed(1) : '—'}`, layout.padLeft + 6, curTop + 4);

      curTop += layout.oscH + layout.oscGap;
    }

    if (indicators.macd) {
      ctx.strokeStyle = axisBorder;
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, curTop);
      ctx.lineTo(layout.padLeft + layout.plotW, curTop);
      ctx.stroke();

      let maxAbs = 0.001;
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const vals = [macd.macd[i], macd.signal[i], macd.hist[i]];
        vals.forEach((v) => {
          if (v !== null && Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
        });
      }
      const zeroY = curTop + layout.oscH / 2;
      const mToY = (v: number) => zeroY - (v / (maxAbs * 1.15)) * (layout.oscH / 2);

      // Zero line
      ctx.strokeStyle = gridColor;
      ctx.beginPath();
      ctx.moveTo(layout.padLeft, zeroY);
      ctx.lineTo(layout.padLeft + layout.plotW, zeroY);
      ctx.stroke();

      // Histogram
      const bw = Math.max(2, layout.stepX * 0.52);
      for (let i = layout.startIdx; i < layout.endIdx; i++) {
        const h = macd.hist[i];
        if (h === null) continue;
        const x = layout.indexToX(i) - bw / 2;
        const y = mToY(h);
        ctx.fillStyle = h >= 0 ? 'rgba(0, 200, 83, 0.5)' : 'rgba(255, 61, 0, 0.5)';
        ctx.fillRect(x, Math.min(y, zeroY), bw, Math.max(1, Math.abs(zeroY - y)));
      }

      // MACD & Signal lines
      const drawOscLine = (arr: (number | null)[], color: string) => {
        ctx.beginPath();
        let st = false;
        for (let i = layout.startIdx; i < layout.endIdx; i++) {
          const v = arr[i];
          if (v === null) continue;
          const x = layout.indexToX(i);
          const y = mToY(v);
          if (!st) {
            ctx.moveTo(x, y);
            st = true;
          } else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      };
      drawOscLine(macd.macd, '#38BDF8');
      drawOscLine(macd.signal, '#FB923C');

      const lm = macd.macd[displayCandles.length - 1];
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`MACD(12,26,9)  ${lm !== null ? lm.toFixed(2) : '—'}`, layout.padLeft + 6, curTop + 4);
    }

    // Crosshair lines & price tag
    if (hoverInfo && hoverInfo.x >= layout.padLeft && hoverInfo.x <= layout.padLeft + layout.plotW) {
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hoverInfo.x, layout.padTop);
      ctx.lineTo(hoverInfo.x, layout.totalH - layout.padBottom);
      ctx.stroke();

      if (hoverInfo.y >= layout.padTop && hoverInfo.y <= layout.padTop + layout.mainH) {
        ctx.beginPath();
        ctx.moveTo(layout.padLeft, hoverInfo.y);
        ctx.lineTo(layout.padLeft + layout.plotW, hoverInfo.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? '#334155' : '#0F172A';
        ctx.beginPath();
        ctx.roundRect(layout.padLeft + layout.plotW + 2, hoverInfo.y - 10, layout.padRight - 6, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(hoverInfo.price.toFixed(2), layout.padLeft + layout.plotW + 7, hoverInfo.y);
      }
      ctx.setLineDash([]);
    }
  }, [
    layout,
    theme,
    displayCandles,
    chartStyle,
    indicators,
    ema20,
    sma50,
    bb,
    rsi,
    macd,
    symbolDrawings,
    draftDrawing,
    symbolOpenOrders,
    symbolPositions,
    dragOrder,
    hoverInfo,
    instrument.ltp,
    instrument.prevClose,
    timeframe,
  ]);

  const findDraggableNearY = (y: number): DragTarget | null => {
    const threshold = 11;
    for (const o of symbolOpenOrders) {
      if (Math.abs(layout.priceToY(o.price) - y) <= threshold) {
        return { kind: 'order', id: o.id, label: `${o.side} LMT`, color: o.side === 'BUY' ? '#00C853' : '#FF3D00', currentPrice: o.price };
      }
    }
    for (const p of symbolPositions) {
      if (p.stopLoss && Math.abs(layout.priceToY(p.stopLoss) - y) <= threshold) {
        return { kind: 'pos_sl', id: p.id, label: 'SL', color: '#FF3D00', currentPrice: p.stopLoss };
      }
      if (p.target && Math.abs(layout.priceToY(p.target) - y) <= threshold) {
        return { kind: 'pos_tp', id: p.id, label: 'TGT', color: '#00C853', currentPrice: p.target };
      }
    }
    return null;
  };

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return { x, y, index: layout.xToIndex(x), price: layout.yToPrice(y) };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, index, price } = getPointerCoords(e);
    if (y > layout.padTop + layout.mainH) return;

    // 1. Check draggable order / SL / TP line first
    if (tool === 'cursor') {
      const hit = findDraggableNearY(y);
      if (hit) {
        setDragOrder(hit);
        return;
      }
      setIsPanning({ startX: x, startOffset: rightOffset });
      return;
    }

    // 2. Drawing tools
    if (tool === 'horizontal') {
      addDrawing({
        id: `drw_${Date.now()}`,
        symbol: instrument.symbol,
        type: 'horizontal',
        p1: { index, price: Number(price.toFixed(2)) },
        color: '#38BDF8',
      });
      pushToast({ title: 'S/R Line Added', message: `${instrument.symbol} @ ${price.toFixed(2)}`, tone: 'info' });
      setTool('cursor');
      return;
    }

    if (tool === 'trendline' || tool === 'fib') {
      setDraftDrawing({
        id: `drw_${Date.now()}`,
        symbol: instrument.symbol,
        type: tool,
        p1: { index, price: Number(price.toFixed(2)) },
        p2: { index, price: Number(price.toFixed(2)) },
        color: tool === 'trendline' ? '#F59E0B' : '#A78BFA',
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y, index, price } = getPointerCoords(e);
    setHoverInfo({ x, y, index, price });

    if (dragOrder) {
      setDragOrder({ ...dragOrder, currentPrice: Number(Math.max(1, price).toFixed(2)) });
      return;
    }

    if (draftDrawing) {
      setDraftDrawing({ ...draftDrawing, p2: { index, price: Number(price.toFixed(2)) } });
      return;
    }

    if (isPanning) {
      const dx = x - isPanning.startX;
      const barShift = Math.round(dx / layout.stepX);
      const maxOffset = Math.max(0, displayCandles.length - 25);
      setRightOffset(Math.max(0, Math.min(maxOffset, isPanning.startOffset + barShift)));
    }
  };

  const handlePointerUp = () => {
    if (dragOrder) {
      if (dragOrder.kind === 'order') {
        modifyOrderPrice(dragOrder.id, dragOrder.currentPrice);
        pushToast({
          title: 'Order Modified on Chart',
          message: `${dragOrder.label} moved to ${formatMoney(dragOrder.currentPrice, instrument.currency)}`,
          tone: 'info',
        });
      } else if (dragOrder.kind === 'pos_sl') {
        modifyPositionBracket(dragOrder.id, 'stopLoss', dragOrder.currentPrice);
        pushToast({
          title: 'Stop-Loss Updated',
          message: `Moved to ${formatMoney(dragOrder.currentPrice, instrument.currency)}`,
          tone: 'warn',
        });
      } else {
        modifyPositionBracket(dragOrder.id, 'target', dragOrder.currentPrice);
        pushToast({
          title: 'Target Updated',
          message: `Moved to ${formatMoney(dragOrder.currentPrice, instrument.currency)}`,
          tone: 'bull',
        });
      }
      setDragOrder(null);
    }

    if (draftDrawing && draftDrawing.p2) {
      addDrawing(draftDrawing);
      setDraftDrawing(null);
      setTool('cursor');
    }

    setIsPanning(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 8 : -8;
    setVisibleCount((prev) => Math.max(24, Math.min(displayCandles.length, prev + delta)));
  };

  const activeCandle =
    hoverInfo && displayCandles[hoverInfo.index]
      ? displayCandles[hoverInfo.index]
      : displayCandles[displayCandles.length - 1];
  const dayChg = instrument.ltp - instrument.prevClose;
  const dayChgPct = (dayChg / instrument.prevClose) * 100;
  const isUp = dayChg >= 0;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
      {/* Top Symbol & Quick Execution Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#131E33]">
        <div className="flex items-center gap-3 min-w-0">
          <select
            aria-label="Select trading symbol"
            value={instrument.symbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            className="bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {instruments.map((i) => (
              <option key={i.symbol} value={i.symbol}>
                {i.symbol} · {i.exchange}
              </option>
            ))}
          </select>

          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-mono tabular-nums text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {formatMoney(instrument.ltp, instrument.currency)}
            </span>
            <span
              className={`font-mono tabular-nums text-xs font-semibold ${
                isUp ? 'text-[#00C853]' : 'text-[#FF3D00]'
              }`}
            >
              {isUp ? '+' : ''}
              {dayChg.toFixed(2)} ({isUp ? '+' : ''}
              {dayChgPct.toFixed(2)}%)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() =>
              addAlert({
                symbol: instrument.symbol,
                condition: 'ABOVE',
                targetPrice: Number((instrument.ltp * 1.005).toFixed(2)),
                note: 'Quick chart alert',
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            title="Set quick alert"
          >
            <BellPlus className="w-3.5 h-3.5" />
            Alert
          </button>
          <button
            onClick={() => openQuickOrder({ symbol: instrument.symbol, side: 'BUY', price: instrument.ltp })}
            className="px-3.5 py-1.5 rounded-lg bg-[#00C853] hover:bg-[#00b248] text-white text-xs font-bold tracking-wide transition-colors whitespace-nowrap"
          >
            BUY
          </button>
          <button
            onClick={() => openQuickOrder({ symbol: instrument.symbol, side: 'SELL', price: instrument.ltp })}
            className="px-3.5 py-1.5 rounded-lg bg-[#FF3D00] hover:bg-[#e53600] text-white text-xs font-bold tracking-wide transition-colors whitespace-nowrap"
          >
            SELL
          </button>
        </div>
      </div>

      {/* Timeframes, Chart Style & Indicators Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div className="flex items-center gap-1 overflow-x-auto terminal-scroll">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeframe === tf
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tf}
            </button>
          ))}
          <span className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1 shrink-0" />
          {(
            [
              { id: 'candlestick', label: 'Candles' },
              { id: 'heikin-ashi', label: 'Heikin-Ashi' },
              { id: 'line', label: 'Line' },
              { id: 'area', label: 'Area' },
            ] as { id: ChartStyle; label: string }[]
          ).map((cs) => (
            <button
              key={cs.id}
              onClick={() => setChartStyle(cs.id)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                chartStyle === cs.id
                  ? 'bg-emerald-500/15 text-[#00A846] dark:text-[#00C853]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cs.label}
            </button>
          ))}
        </div>

        <div className="relative flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setShowIndicatorsMenu((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Indicators
          </button>
          {showIndicatorsMenu && (
            <div className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131E33] shadow-xl p-2 space-y-1">
              {(
                [
                  { key: 'ema20', label: 'EMA 20', color: '#F59E0B' },
                  { key: 'sma50', label: 'SMA 50', color: '#38BDF8' },
                  { key: 'bb', label: 'Bollinger Bands', color: '#0EA5E9' },
                  { key: 'volume', label: 'Volume Bars', color: '#00C853' },
                  { key: 'rsi', label: 'RSI (14)', color: '#A78BFA' },
                  { key: 'macd', label: 'MACD (12,26,9)', color: '#FB923C' },
                ] as { key: keyof IndicatorConfig; label: string; color: string }[]
              ).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setIndicators((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <span className={`font-mono text-[11px] ${indicators[item.key] ? 'text-[#00C853]' : 'text-slate-400'}`}>
                    {indicators[item.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!compact && (
            <button
              onClick={() =>
                openQuickOrder({
                  symbol: instrument.symbol,
                  side: 'BUY',
                  orderType: 'LIMIT',
                  price: Number((instrument.ltp * 0.992).toFixed(2)),
                  stopLoss: Number((instrument.ltp * 0.98).toFixed(2)),
                  target: Number((instrument.ltp * 1.015).toFixed(2)),
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              title="Drop a draggable limit order on chart"
            >
              <Plus className="w-3.5 h-3.5" />
              Limit Order
            </button>
          )}
        </div>
      </div>

      {/* Main Chart Body: Drawing Toolbar + OHLC Readout + Interactive Canvas */}
      <div className="flex min-h-0">
        {/* Left Drawing Toolbar */}
        <div className="flex flex-col items-center gap-1 py-2.5 px-1.5 border-r border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#131E33] shrink-0">
          {(
            [
              { id: 'cursor', icon: Crosshair, label: 'Crosshair / Drag Orders' },
              { id: 'trendline', icon: TrendingUp, label: 'Trendline (drag)' },
              { id: 'horizontal', icon: Minus, label: 'Horizontal S/R Line' },
              { id: 'fib', icon: Activity, label: 'Fibonacci Retracement (drag)' },
            ] as { id: DrawingTool; icon: React.ComponentType<{ className?: string }>; label: string }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTool(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-[#00A846] dark:text-[#00C853]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          <span className="w-5 h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            onClick={() => {
              clearDrawingsForSymbol(instrument.symbol);
              pushToast({ title: 'Drawings Cleared', message: `${instrument.symbol} chart cleared.`, tone: 'info' });
            }}
            title="Clear drawings"
            aria-label="Clear drawings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-red-500/10 hover:text-[#FF3D00] transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Chart Canvas Viewport */}
        <div className="relative flex-1 min-w-0">
          {/* Live OHLC Overlay */}
          {activeCandle && (
            <div className="pointer-events-none absolute left-3 top-2 z-10 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 bg-white/75 dark:bg-[#0F172A]/75 backdrop-blur-sm px-2 py-0.5 rounded">
              <span>
                O <strong className="text-slate-900 dark:text-slate-100">{activeCandle.open.toFixed(2)}</strong>
              </span>
              <span>
                H <strong className="text-[#00C853]">{activeCandle.high.toFixed(2)}</strong>
              </span>
              <span>
                L <strong className="text-[#FF3D00]">{activeCandle.low.toFixed(2)}</strong>
              </span>
              <span>
                C <strong className="text-slate-900 dark:text-slate-100">{activeCandle.close.toFixed(2)}</strong>
              </span>
              <span>
                V <strong className="text-slate-900 dark:text-slate-100">{formatCompactVolume(activeCandle.volume)}</strong>
              </span>
            </div>
          )}

          {tool !== 'cursor' && (
            <div className="pointer-events-none absolute right-24 top-2 z-10 text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-900/90 text-white dark:bg-slate-100 dark:text-slate-900">
              {tool === 'horizontal' ? 'Click on chart to place S/R line' : `Click and drag to draw ${tool}`}
            </div>
          )}

          <div
            ref={containerRef}
            className={`w-full select-none touch-none ${compact ? 'h-[350px]' : 'h-[470px] lg:h-[540px]'}`}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                setHoverInfo(null);
                if (!dragOrder && !draftDrawing) setIsPanning(null);
              }}
              onWheel={handleWheel}
              className={`w-full h-full block ${
                dragOrder ? 'cursor-ns-resize' : tool !== 'cursor' ? 'cursor-crosshair' : 'cursor-crosshair'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Subtle Bottom Chart Hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-[#131E33]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <MousePointer2 className="w-3 h-3" />
            Drag SL / TGT / Limit lines vertically to modify price
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Scroll to zoom · Drag canvas to pan</span>
        </div>
        <div className="inline-flex items-center gap-2 font-mono tabular-nums">
          <BarChart2 className="w-3 h-3" />
          {symbolOpenOrders.length} open · {symbolPositions.length} active · {symbolDrawings.length} drawings
        </div>
      </div>
    </div>
  );
};
