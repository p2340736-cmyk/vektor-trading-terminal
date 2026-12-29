export interface FlutterArtifact {
  id: string;
  title: string;
  path: string;
  language: 'text' | 'yaml' | 'dart' | 'markdown';
  summary: string;
  code: string;
}

export const FLUTTER_ARTIFACTS: FlutterArtifact[] = [
  {
    id: 'structure',
    title: 'Folder Structure',
    path: 'PROJECT_STRUCTURE.txt',
    language: 'text',
    summary: 'Clean Architecture modular layout with Riverpod state management and feature-first folders.',
    code: `vektor_trade/
├── android/
│   └── app/src/main/AndroidManifest.xml     # USE_BIOMETRIC, INTERNET permissions
├── assets/
│   ├── charts/tradingview_lightweight.html  # Bundled Lightweight Charts JS bridge
│   └── fonts/                               # Plus Jakarta Sans + JetBrains Mono
├── lib/
│   ├── main.dart                            # App bootstrap, ProviderScope, Hive init
│   ├── core/
│   │   ├── constants/api_endpoints.dart     # Broker base URLs & WS endpoints
│   │   ├── network/
│   │   │   ├── dio_client.dart              # Auth interceptor & retry policy
│   │   │   └── market_ws_service.dart       # Abstract WebSocket interface + mock/live impl
│   │   ├── security/
│   │   │   ├── biometric_service.dart       # local_auth (Fingerprint / FaceID)
│   │   │   └── secure_storage_service.dart  # Encrypted MPIN & JWT token vault
│   │   ├── theme/
│   │   │   ├── app_colors.dart              # #0F172A slate, #00C853 bull, #FF3D00 bear
│   │   │   └── app_theme.dart               # ThemeData.dark() & ThemeData.light()
│   │   └── utils/
│   │       ├── formatters.dart              # Indian ₹ / US $ tabular formatting
│   │       └── indicators.dart              # EMA, SMA, RSI, MACD, Bollinger math
│   ├── data/
│   │   ├── datasources/
│   │   │   ├── broker_api_adapter.dart      # Angel One / Upstox / Kite adapter interface
│   │   │   ├── angel_one_smart_api.dart     # SmartAPI implementation
│   │   │   ├── upstox_api_client.dart       # Upstox v2 REST + Protobuf WS
│   │   │   └── kite_connect_client.dart     # Zerodha Kite Connect v3 adapter
│   │   ├── models/                          # Freezed / JSON DTOs (Instrument, Order, Candle)
│   │   └── repositories/                    # MarketRepositoryImpl, OrderRepositoryImpl
│   ├── domain/
│   │   ├── entities/                        # Pure Dart domain entities
│   │   ├── repositories/                    # Abstract contracts
│   │   └── usecases/                        # PlaceOrderUseCase, CalculateMarginUseCase
│   └── features/
│       ├── auth/                            # Login, 4-digit MPIN pad, Biometric gate
│       ├── home/                            # Dashboard, Indices strip, Portfolio card
│       ├── watchlist/                       # Multi-watchlist tabs, tick flash rows, search
│       ├── charts/                          # Live Pro Chart, indicators, drawing tools
│       ├── portfolio/                       # Holdings, Positions, Option Chain viewer
│       ├── orders/                          # QuickOrderSheet (swipe confirm), OrderBook, Alerts
│       └── shell/
│           └── main_nav_shell.dart          # 5-tab BottomNavigationBar + IndexedStack
└── pubspec.yaml`,
  },
  {
    id: 'pubspec',
    title: 'pubspec.yaml',
    path: 'pubspec.yaml',
    language: 'yaml',
    summary: 'All production packages for state management, charts, WebSockets, biometric security, and storage.',
    code: `name: vektor_trade
description: Play Store quality Android trading app with TradingView-style charting and fast execution.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'
  flutter: '>=3.22.0'

dependencies:
  flutter:
    sdk: flutter

  # State Management & DI
  flutter_riverpod: ^2.5.1
  riverpod_annotation: ^2.3.5

  # Navigation
  go_router: ^14.2.0

  # Networking & Live Market WebSockets
  dio: ^5.5.0+1
  web_socket_channel: ^3.0.0
  connectivity_plus: ^6.0.3

  # Charting (Native + TradingView Lightweight Charts WebView bridge)
  fl_chart: ^0.68.0
  webview_flutter: ^4.8.0

  # Local Storage & Security
  hive_flutter: ^1.1.0
  flutter_secure_storage: ^9.2.2
  local_auth: ^2.2.0

  # Push / Local Price Alerts
  flutter_local_notifications: ^17.2.1+2

  # UI, Typography & Utils
  google_fonts: ^6.2.1
  intl: ^0.19.0
  equatable: ^2.0.5
  lucide_icons: ^0.257.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0
  build_runner: ^2.4.11
  riverpod_generator: ^2.4.0

flutter:
  uses-material-design: true
  assets:
    - assets/charts/`,
  },
  {
    id: 'main',
    title: 'main.dart',
    path: 'lib/main.dart',
    language: 'dart',
    summary: 'Entry point wiring Riverpod ProviderScope, Hive cache, dark/light ThemeMode, and biometric lock.',
    code: `import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'core/theme/app_theme.dart';
import 'features/shell/main_nav_shell.dart';

/// Persisted theme controller (Dark Mode default).
final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.dark);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize encrypted-friendly local cache for watchlists, drawings & theme
  await Hive.initFlutter();
  await Hive.openBox('vektor_settings');
  await Hive.openBox('vektor_watchlists');

  // Lock portrait mode for consistent thumb ergonomics
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
  ]);

  runApp(
    const ProviderScope(
      child: VektorTradeApp(),
    ),
  );
}

class VektorTradeApp extends ConsumerWidget {
  const VektorTradeApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);

    return MaterialApp(
      title: 'Vektor Trade',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: themeMode,
      home: const MainNavShell(),
    );
  }
}`,
  },
  {
    id: 'theme',
    title: 'Dark/Light Theme',
    path: 'lib/core/theme/app_theme.dart',
    language: 'dart',
    summary: 'TradingView deep slate #0F172A Dark Theme + clean Light Theme with #00C853 / #FF3D00 semantic tokens.',
    code: `import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

abstract class AppColors {
  static const Color bull = Color(0xFF00C853);
  static const Color bear = Color(0xFFFF3D00);

  // Dark Mode (Default)
  static const Color darkBg = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF131E33);
  static const Color darkElevated = Color(0xFF1E293B);
  static const Color darkBorder = Color(0xFF26334A);

  // Light Mode
  static const Color lightBg = Color(0xFFF8FAFC);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightBorder = Color(0xFFE2E8F0);
}

class AppTheme {
  static ThemeData get darkTheme {
    final base = ThemeData.dark(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: AppColors.darkBg,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.bull,
        secondary: Color(0xFF38BDF8),
        surface: AppColors.darkSurface,
        error: AppColors.bear,
      ),
      textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme).apply(
        bodyColor: const Color(0xFFF1F5F9),
        displayColor: Colors.white,
      ),
      cardTheme: CardThemeData(
        color: AppColors.darkSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.darkBorder, width: 1),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.darkBg,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
      ),
      dividerColor: AppColors.darkBorder,
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: AppColors.darkSurface,
        selectedItemColor: AppColors.bull,
        unselectedItemColor: Color(0xFF94A3B8),
        type: BottomNavigationBarType.fixed,
        elevation: 0,
      ),
    );
  }

  static ThemeData get lightTheme {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: AppColors.lightBg,
      colorScheme: const ColorScheme.light(
        primary: AppColors.bull,
        secondary: Color(0xFF0284C7),
        surface: AppColors.lightSurface,
        error: AppColors.bear,
      ),
      textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme).apply(
        bodyColor: const Color(0xFF0F172A),
        displayColor: const Color(0xFF0F172A),
      ),
      cardTheme: CardThemeData(
        color: AppColors.lightSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.lightBorder, width: 1),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.lightBg,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      dividerColor: AppColors.lightBorder,
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: AppColors.lightSurface,
        selectedItemColor: AppColors.bull,
        unselectedItemColor: Color(0xFF64748B),
        type: BottomNavigationBarType.fixed,
        elevation: 0,
      ),
    );
  }
}`,
  },
  {
    id: 'shell',
    title: 'Main Nav Shell',
    path: 'lib/features/shell/main_nav_shell.dart',
    language: 'dart',
    summary: '5-tab BottomNavigationBar (Home, Watchlist, Charts, Portfolio, Orders) preserving scroll/chart state.',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../main.dart';
import '../charts/presentation/live_chart_screen.dart';

class MainNavShell extends ConsumerStatefulWidget {
  const MainNavShell({super.key});

  @override
  ConsumerState<MainNavShell> createState() => _MainNavShellState();
}

class _MainNavShellState extends ConsumerState<MainNavShell> {
  int _index = 0;

  // Replace placeholders with HomeScreen, WatchlistScreen, PortfolioScreen, OrdersScreen
  late final List<Widget> _pages = const [
    _PlaceholderTab(title: 'Home Dashboard'),
    _PlaceholderTab(title: 'Watchlists & Live Feed'),
    LiveChartScreen(symbol: 'RELIANCE'),
    _PlaceholderTab(title: 'Portfolio & Option Chain'),
    _PlaceholderTab(title: 'Order Book & Alerts'),
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = ref.watch(themeModeProvider) == ThemeMode.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Vektor',
          style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: -0.4),
        ),
        actions: [
          IconButton(
            tooltip: 'Toggle Theme',
            icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
            onPressed: () {
              ref.read(themeModeProvider.notifier).state =
                  isDark ? ThemeMode.light : ThemeMode.dark;
            },
          ),
        ],
      ),
      body: IndexedStack(
        index: _index,
        children: _pages,
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
        ),
        child: BottomNavigationBar(
          currentIndex: _index,
          onTap: (i) => setState(() => _index = i),
          items: const [
            BottomNavigationBarItem(icon: Icon(Icons.dashboard_outlined), activeIcon: Icon(Icons.dashboard), label: 'Home'),
            BottomNavigationBarItem(icon: Icon(Icons.bookmark_border), activeIcon: Icon(Icons.bookmark), label: 'Watchlist'),
            BottomNavigationBarItem(icon: Icon(Icons.candlestick_chart_outlined), activeIcon: Icon(Icons.candlestick_chart), label: 'Charts'),
            BottomNavigationBarItem(icon: Icon(Icons.work_outline), activeIcon: Icon(Icons.work), label: 'Portfolio'),
            BottomNavigationBarItem(icon: Icon(Icons.receipt_long_outlined), activeIcon: Icon(Icons.receipt_long), label: 'Orders'),
          ],
        ),
      ),
    );
  }
}

class _PlaceholderTab extends StatelessWidget {
  final String title;
  const _PlaceholderTab({required this.title});

  @override
  Widget build(BuildContext context) => Center(child: Text(title));
}`,
  },
  {
    id: 'chart',
    title: 'Live Chart Screen',
    path: 'lib/features/charts/presentation/live_chart_screen.dart',
    language: 'dart',
    summary: 'Pro charting screen with timeframe switcher, indicators, drawing tools, WebView bridge & Quick Order.',
    code: `import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../../core/theme/app_theme.dart';
import '../../orders/presentation/quick_order_sheet.dart';

class LiveChartScreen extends StatefulWidget {
  final String symbol;
  const LiveChartScreen({super.key, required this.symbol});

  @override
  State<LiveChartScreen> createState() => _LiveChartScreenState();
}

class _LiveChartScreenState extends State<LiveChartScreen> {
  static const _timeframes = ['1m', '5m', '15m', '1H', '1D', '1W'];
  String _selectedTf = '15m';
  String _chartType = 'candlestick'; // candlestick | heikin | line | area
  bool _showEma = true;
  bool _showRsi = true;
  bool _showVolume = true;
  double _ltp = 1286.45;

  late final WebViewController _webController;

  @override
  void initState() {
    super.initState();
    _webController = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..addJavaScriptChannel(
        'OrderBridge',
        onMessageReceived: (JavaScriptMessage msg) {
          // Handles dragged Stop-Loss / Target price updates from Lightweight Charts JS
          final data = jsonDecode(msg.message) as Map<String, dynamic>;
          debugPrint('Modified order \${data["orderId"]} -> \${data["price"]}');
        },
      )
      ..loadFlutterAsset('assets/charts/tradingview_lightweight.html');
  }

  void _pushChartConfig() {
    final payload = jsonEncode({
      'symbol': widget.symbol,
      'tf': _selectedTf,
      'type': _chartType,
      'indicators': {'ema20': _showEma, 'rsi': _showRsi, 'volume': _showVolume},
    });
    _webController.runJavaScript('window.vektorApplyConfig && window.vektorApplyConfig($payload);');
  }

  void _openOrderSheet(String side) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => QuickOrderSheet(
        symbol: widget.symbol,
        exchange: 'NSE',
        ltp: _ltp,
        initialSide: side,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Timeframe & Indicator bar
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            children: [
              ..._timeframes.map((tf) => Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(tf),
                      selected: _selectedTf == tf,
                      onSelected: (_) {
                        setState(() => _selectedTf = tf);
                        _pushChartConfig();
                      },
                    ),
                  )),
              FilterChip(
                label: const Text('EMA 20'),
                selected: _showEma,
                onSelected: (v) {
                  setState(() => _showEma = v);
                  _pushChartConfig();
                },
              ),
              const SizedBox(width: 6),
              FilterChip(
                label: const Text('RSI'),
                selected: _showRsi,
                onSelected: (v) {
                  setState(() => _showRsi = v);
                  _pushChartConfig();
                },
              ),
            ],
          ),
        ),
        // Chart viewport (TradingView Lightweight Charts via WebView)
        Expanded(child: WebViewWidget(controller: _webController)),
        // Fast BUY / SELL execution bar in thumb zone
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.bull,
                      minimumSize: const Size.fromHeight(48),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: () => _openOrderSheet('BUY'),
                    child: const Text('BUY', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.bear,
                      minimumSize: const Size.fromHeight(48),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: () => _openOrderSheet('SELL'),
                    child: const Text('SELL', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}`,
  },
  {
    id: 'order_sheet',
    title: 'QuickOrderSheet',
    path: 'lib/features/orders/presentation/quick_order_sheet.dart',
    language: 'dart',
    summary: 'Bottom sheet order window with CNC/MIS/NRML, Market/Limit/SL/SL-M, Margin Calc & Swipe-to-Buy/Sell.',
    code: `import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/theme/app_theme.dart';

class QuickOrderSheet extends StatefulWidget {
  final String symbol;
  final String exchange;
  final double ltp;
  final String initialSide; // 'BUY' or 'SELL'

  const QuickOrderSheet({
    super.key,
    required this.symbol,
    required this.exchange,
    required this.ltp,
    required this.initialSide,
  });

  @override
  State<QuickOrderSheet> createState() => _QuickOrderSheetState();
}

class _QuickOrderSheetState extends State<QuickOrderSheet> {
  late String _side = widget.initialSide;
  String _product = 'MIS'; // CNC | MIS | NRML
  String _orderType = 'MARKET'; // MARKET | LIMIT | SL | SL-M
  int _qty = 10;
  final double _availableMargin = 485000;
  double _swipeRatio = 0.0;

  double get _marginRequired {
    final leverage = _product == 'CNC' ? 1.0 : (_product == 'MIS' ? 0.2 : 0.25);
    return widget.ltp * _qty * leverage;
  }

  void _confirmOrder() {
    HapticFeedback.mediumImpact();
    Navigator.of(context).pop();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$_side $_qty \${widget.symbol} ($_product · $_orderType) submitted'),
        backgroundColor: _side == 'BUY' ? AppColors.bull : AppColors.bear,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isBuy = _side == 'BUY';
    final accent = isBuy ? AppColors.bull : AppColors.bear;

    return Container(
      padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(context).viewInsets.bottom + 24),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(color: Colors.grey.shade600, borderRadius: BorderRadius.circular(2)),
            ),
          ),
          const SizedBox(height: 16),
          Text('\${widget.symbol}  ·  \${widget.exchange}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),

          // Product Selector
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'CNC', label: Text('CNC')),
              ButtonSegment(value: 'MIS', label: Text('MIS 5x')),
              ButtonSegment(value: 'NRML', label: Text('NRML')),
            ],
            selected: {_product},
            onSelectionChanged: (s) => setState(() => _product = s.first),
          ),
          const SizedBox(height: 12),

          // Order Type Selector
          Wrap(
            spacing: 8,
            children: ['MARKET', 'LIMIT', 'SL', 'SL-M'].map((t) {
              return ChoiceChip(
                label: Text(t),
                selected: _orderType == t,
                onSelected: (_) => setState(() => _orderType = t),
              );
            }).toList(),
          ),
          const SizedBox(height: 16),

          // Margin Preview
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Margin Req: ₹\${_marginRequired.toStringAsFixed(0)}'),
                Text('Avail: ₹\${_availableMargin.toStringAsFixed(0)}'),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // Swipe-to-Confirm Slider
          LayoutBuilder(
            builder: (ctx, constraints) {
              final maxSlide = constraints.maxWidth - 56;
              return GestureDetector(
                onHorizontalDragUpdate: (d) {
                  setState(() {
                    _swipeRatio = (_swipeRatio + d.delta.dx / maxSlide).clamp(0.0, 1.0);
                  });
                },
                onHorizontalDragEnd: (_) {
                  if (_swipeRatio > 0.82) {
                    _confirmOrder();
                  } else {
                    setState(() => _swipeRatio = 0.0);
                  }
                },
                child: Container(
                  height: 54,
                  decoration: BoxDecoration(
                    color: accent.withOpacity(0.14),
                    borderRadius: BorderRadius.circular(28),
                    border: Border.all(color: accent.withOpacity(0.4)),
                  ),
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Text(
                        'SWIPE TO $_side $_qty \${widget.symbol}',
                        style: TextStyle(color: accent, fontWeight: FontWeight.w800, fontSize: 12),
                      ),
                      Positioned(
                        left: 4 + _swipeRatio * maxSlide,
                        child: Container(
                          width: 46,
                          height: 46,
                          decoration: BoxDecoration(color: accent, shape: BoxShape.circle),
                          child: const Icon(Icons.chevron_right, color: Colors.white),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}`,
  },
  {
    id: 'guide',
    title: 'Broker API Guide',
    path: 'docs/BROKER_INTEGRATION_GUIDE.md',
    language: 'markdown',
    summary: 'Step-by-step adapter guide to plug in Angel One SmartAPI, Upstox API v2, or Zerodha Kite Connect.',
    code: `# Real Broker API Integration Guide

Replace the mock repositories inside \`lib/data/datasources/\` with any of the three Indian broker adapters below. Your UI and Riverpod providers stay untouched because everything depends on \`BrokerApiAdapter\` and \`MarketWsService\`.

## 1. Angel One SmartAPI
- **Auth:** POST \`https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword\` with TOTP + \`X-PrivateKey\`. Store \`jwtToken\` & \`feedToken\` inside \`flutter_secure_storage\`.
- **Live Feed (WebSocket 2.0):** Connect to \`wss://smartapisocket.angelone.in/smart-stream\` with headers \`Authorization\`, \`x-api-key\`, \`x-client-code\`, \`x-feed-token\`. Decode binary little-endian packets (mode 1 = LTP, mode 2 = Quote, mode 3 = SnapQuote).
- **Place Order:** POST \`/rest/secure/angelbroking/order/v1/placeOrder\` mapping:
  - \`CNC\` -> \`DELIVERY\`, \`MIS\` -> \`INTRADAY\`, \`NRML\` -> \`CARRYFORWARD\`
  - \`SL-M\` -> \`STOPLOSS_MARKET\`, \`SL\` -> \`STOPLOSS_LIMIT\`

## 2. Upstox API v2
- **Auth:** OAuth 2.0 authorization code flow via \`/v2/login/authorization/dialog\`. Exchange code on your backend proxy (never embed \`client_secret\` in the APK).
- **Live Feed:** Call GET \`/v2/feed/market-data-feed/authorize\` to get a single-use WSS URL, then decode Protobuf ticks into your \`TickEvent\` stream.
- **Place Order:** POST \`https://api.upstox.com/v2/order/place\` with \`product\` (\`D\`, \`I\`), \`order_type\` (\`MARKET\`, \`LIMIT\`, \`SL\`, \`SL-M\`), and \`instrument_token\`.
- **Option Chain:** GET \`/v2/option/chain?instrument_key=NSE_INDEX|Nifty 50&expiry_date=YYYY-MM-DD\`.

## 3. Zerodha Kite Connect v3
- **Auth:** Open Kite Login URL, capture \`request_token\`, exchange on your server with SHA-256 checksum (\`api_key + request_token + api_secret\`) for \`access_token\`.
- **Live Feed (KiteTicker):** Connect to \`wss://ws.kite.trade?api_key=KEY&access_token=TOKEN\`. Parse binary quote packets (divisor 100 for equity, 10000000 for CDS).
- **Place Order:** POST \`https://api.kite.trade/orders/regular\` with \`variety=regular\`, \`exchange\`, \`tradingsymbol\`, \`transaction_type\`, \`product\`, \`order_type\`.

## 4. Security Checklist Before Play Store Release
1. Keep broker API secrets & OAuth token exchanges on a backend server (Cloud Run / Node / Go), never hardcoded in Dart.
2. Enable Android \`USE_BIOMETRIC\` and verify signatures via \`local_auth\` before unlocking trading actions.
3. Enforce SSL certificate pinning on \`dio_client.dart\` and obfuscate release builds:
   \`flutter build appbundle --release --obfuscate --split-debug-info=build/symbols\`.`,
  },
];
