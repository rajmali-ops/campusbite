'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Clock,
  ShieldCheck,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Search,
  LogOut,
  Tv,
  Eye,
  EyeOff,
  Sun,
  Moon,
  UtensilsCrossed,
  Ticket,
  User as UserIcon,
  X,
  Plus,
  Minus,
  ChevronRight,
  RotateCcw,
  Receipt,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { User, MenuItem, Order } from '@/types';
import { syncBus } from '@/lib/syncChannel';
import { playOrderReadyChime } from '@/lib/audioChime';
import { CanteenMascot, DishIllustration } from '@/components/DishIllustration';

export default function StudentPortalPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [pastOrders, setPastOrders] = useState<Order[]>([]);
  const [expandedReceipts, setExpandedReceipts] = useState<Record<string, boolean>>({});
  const [reorderToast, setReorderToast] = useState<string>('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // UI & Theme State
  const [activeView, setActiveView] = useState<'menu' | 'order' | 'profile'>('menu');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(false);
  const [pinHidden, setPinHidden] = useState<boolean>(false);

  // Self-Order Cart State
  const [cart, setCart] = useState<Record<string, number>>({});
  const [showCheckout, setShowCheckout] = useState<boolean>(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string>('');

  // Registration / Login Form State
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [authName, setAuthName] = useState<string>('');
  const [authPhone, setAuthPhone] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(false);

  const [previousStatus, setPreviousStatus] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('campusbite_student_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.error('Failed to parse saved user:', e);
      }
    } else {
      setShowAuthModal(true);
    }
  }, []);

  const fetchMenu = useCallback(async () => {
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      if (data.success) {
        setMenuItems(data.items);
      }
    } catch (err) {
      console.error('Failed to fetch menu:', err);
    }
  }, []);

  const fetchActiveOrder = useCallback(
    async (userId: string) => {
      try {
        const res = await fetch(`/api/orders?userId=${userId}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.orders)) {
          const userOrders: Order[] = data.orders;
          const active = userOrders.find((o) => o.status !== 'collected') || null;
          const collected = userOrders
            .filter((o) => o.status === 'collected')
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

          setPastOrders(collected);
          if (active) {
            setActiveOrder(active);
            if (active.status === 'ready' && previousStatus !== 'ready') {
              playOrderReadyChime();
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                try {
                  navigator.vibrate([200, 100, 300]);
                } catch {}
              }
              try {
                confetti({
                  particleCount: 80,
                  spread: 60,
                  origin: { y: 0.6 },
                });
              } catch {}
            }
            setPreviousStatus(active.status);
          } else {
            setActiveOrder(null);
            setPreviousStatus(null);
          }
        } else {
          setActiveOrder(null);
          setPastOrders([]);
          setPreviousStatus(null);
        }
      } catch (err) {
        console.error('Failed to fetch orders:', err);
      }
    },
    [previousStatus]
  );

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  useEffect(() => {
    if (currentUser?.id) {
      fetchActiveOrder(currentUser.id);
      const interval = setInterval(() => {
        fetchActiveOrder(currentUser.id);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [currentUser?.id, fetchActiveOrder]);

  useEffect(() => {
    const unsubscribe = syncBus.subscribe((msg) => {
      if (msg.type === 'INVENTORY_UPDATED' || msg.type === 'ORDER_CREATED') {
        fetchMenu();
      }
      if (currentUser?.id && (msg.type === 'ORDER_CREATED' || msg.type === 'ORDER_STATUS_CHANGED')) {
        fetchActiveOrder(currentUser.id);
      }
    });
    return () => unsubscribe();
  }, [currentUser?.id, fetchActiveOrder, fetchMenu]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const q = loginIdentifier.trim();
    if (!q) {
      setAuthError('Enter your Student ID (e.g. CB-1042) or Mobile Number.');
      return;
    }

    setIsLoadingAuth(true);
    try {
      const res = await fetch(`/api/users?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!data.success || !data.user) {
        setAuthError('No student found for that ID or mobile number. Try Registering.');
        return;
      }
      const user: User = data.user;
      if (authPassword.trim() && user.password && user.password !== authPassword.trim()) {
        setAuthError('Incorrect PIN / Password for this student account.');
        return;
      }
      setCurrentUser(user);
      localStorage.setItem('campusbite_student_user', JSON.stringify(user));
      setShowAuthModal(false);
      setAuthPassword('');
      playOrderReadyChime();
    } catch (err: any) {
      setAuthError(err.message || 'Network error');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authName.trim() || !authPhone.trim()) {
      setAuthError('Please fill in your name and phone number.');
      return;
    }

    setIsLoadingAuth(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          phone: authPhone,
          password: authPassword || '123456',
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        localStorage.setItem('campusbite_student_user', JSON.stringify(data.user));
        setShowAuthModal(false);
        playOrderReadyChime();
      } else {
        setAuthError(data.error || 'Failed to register');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Network error');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('campusbite_student_user');
    setCurrentUser(null);
    setActiveOrder(null);
    setPastOrders([]);
    setCart({});
    setAuthMode('login');
    setShowAuthModal(true);
  };

  const handleReorder = (ord: Order) => {
    const nextCart: Record<string, number> = { ...cart };
    let added = 0;
    const skipped: string[] = [];

    for (const it of ord.items) {
      const liveItem = menuItems.find((m) => m.id === it.id || m.name === it.name);
      if (liveItem && liveItem.isAvailable && liveItem.stockQuantity > 0) {
        nextCart[liveItem.id] = Math.min(
          liveItem.stockQuantity,
          (nextCart[liveItem.id] || 0) + it.quantity
        );
        added++;
      } else {
        skipped.push(it.name);
      }
    }

    if (added === 0) {
      setReorderToast('Items from this past order are currently sold out.');
      setTimeout(() => setReorderToast(''), 3000);
      return;
    }

    setCart(nextCart);
    if (skipped.length > 0) {
      setReorderToast(`Added available items (sold out: ${skipped.join(', ')})`);
      setTimeout(() => setReorderToast(''), 3500);
    }
    setActiveView('menu');
    setShowCheckout(true);
  };

  const addToCart = (item: MenuItem) => {
    if (item.stockQuantity <= 0 || !item.isAvailable) return;
    setCart((prev) => {
      const cur = prev[item.id] || 0;
      if (cur >= item.stockQuantity) return prev;
      return { ...prev, [item.id]: cur + 1 };
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    const item = menuItems.find((m) => m.id === itemId);
    setCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      if (item && next > item.stockQuantity) return prev;
      return { ...prev, [itemId]: next };
    });
  };

  const cartEntries = Object.entries(cart)
    .map(([id, qty]) => ({ item: menuItems.find((m) => m.id === id), qty }))
    .filter((entry): entry is { item: MenuItem; qty: number } => Boolean(entry.item) && entry.qty > 0);

  const cartCount = cartEntries.reduce((sum, e) => sum + e.qty, 0);
  const cartTotal = cartEntries.reduce((sum, e) => sum + e.item.price * e.qty, 0);
  const cartEta = cartEntries.reduce((max, e) => Math.max(max, e.item.prepTimeMins), 0);

  const handlePlaceSelfOrder = async () => {
    if (!currentUser) {
      setShowCheckout(false);
      setShowAuthModal(true);
      return;
    }
    if (cartEntries.length === 0) return;

    setOrderError('');
    setIsPlacingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          items: cartEntries.map((e) => ({ id: e.item.id, quantity: e.qty })),
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setCart({});
        setShowCheckout(false);
        setActiveOrder(data.order);
        setPreviousStatus(data.order.status);
        fetchMenu();
        syncBus.publish('ORDER_CREATED', data.order);
        setActiveView('order');
      } else {
        setOrderError(data.error || 'Could not place order');
      }
    } catch (err: any) {
      setOrderError(err.message || 'Network error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const categories = ['All', 'Snacks', 'Quick Meals', 'Beverages', 'Combos'];
  const filteredMenu = menuItems.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(q) || (item.description || '').toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const featuredItem =
    menuItems.find((m) => m.isAvailable && m.stockQuantity > 0 && m.category === 'Combos') ||
    menuItems.find((m) => m.isAvailable && m.stockQuantity > 0 && m.category === 'Quick Meals') ||
    menuItems.find((m) => m.isAvailable && m.stockQuantity > 0);

  // Theme tokens
  const t = isDarkTheme
    ? {
        bg: 'bg-[#12101C] text-[#F8F5FF]',
        header: 'bg-[#191626] border-[#312C4A]',
        card: 'bg-[#1B1829] border-[#312C4A] shadow-[0_3px_0_#0A0912]',
        surface2: 'bg-[#252138] border-[#312C4A]',
        muted: 'text-[#9890B5]',
        input: 'bg-[#1B1829] border-[#312C4A] text-[#F8F5FF] placeholder-[#78728C]',
        nav: 'bg-[#191626] border-[#312C4A]',
        pillInactive: 'bg-[#1B1829] text-[#D4CEE8] border-[#312C4A]',
        pillActive: 'bg-[#F8F5FF] text-[#12101C] border-[#F8F5FF]',
      }
    : {
        bg: 'bg-[#FBF7F0] text-[#1B182E]',
        header: 'bg-white border-[#E5DDD0]',
        card: 'bg-white border-[#E5DDD0] shadow-[0_3px_0_#E4DACB]',
        surface2: 'bg-[#F4ECE0] border-[#E5DDD0]',
        muted: 'text-[#78728C]',
        input: 'bg-white border-[#E5DDD0] text-[#1B182E] placeholder-[#9890B5]',
        nav: 'bg-white border-[#E5DDD0]',
        pillInactive: 'bg-white text-[#4A4563] border-[#E5DDD0]',
        pillActive: 'bg-[#1B182E] text-white border-[#1B182E]',
      };

  const steps: Array<{ key: Order['status']; label: string }> = [
    { key: 'received', label: 'Received' },
    { key: 'preparing', label: 'Preparing' },
    { key: 'ready', label: 'Ready' },
    { key: 'collected', label: 'Collected' },
  ];
  const currentStepIdx = activeOrder ? steps.findIndex((s) => s.key === activeOrder.status) : -1;

  return (
    <div className={`min-h-screen flex flex-col pb-28 transition-colors duration-200 ${t.bg}`}>
      {/* Top Navbar */}
      <header className={`sticky top-0 z-30 border-b-[1.5px] px-4 py-2.5 ${t.header}`}>
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] flex items-center justify-center shrink-0">
              <CanteenMascot size={24} />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-tight">CampusBite</div>
              <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${t.muted}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] animate-pulse" />
                <span>Canteen Department</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {currentUser ? (
              <button
                onClick={() => setActiveView('profile')}
                className={`h-8 px-2.5 rounded-lg border-[1.5px] text-xs font-bold font-mono flex items-center gap-1.5 ${t.surface2}`}
                title="View Student Digital ID"
              >
                <span>{currentUser.uniqueCode}</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="h-8 px-3 rounded-lg bg-[#F25C2A] text-white text-xs font-bold"
              >
                Sign In
              </button>
            )}

            <button
              onClick={() => setIsDarkTheme((d) => !d)}
              className={`w-8 h-8 rounded-lg border-[1.5px] flex items-center justify-center ${t.surface2}`}
              title="Toggle Daylight / Midnight Anime Theme"
            >
              {isDarkTheme ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              href="/tv"
              className={`w-8 h-8 rounded-lg border-[1.5px] flex items-center justify-center text-sky-500 ${t.surface2}`}
              title="Public HDMI TV Board"
            >
              <Tv className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-4 space-y-4">
        {/* VIEW 1: CANTEEN MENU */}
        {activeView === 'menu' && (
          <>
            {/* Active Order Quick Banner */}
            {activeOrder && (
              <button
                onClick={() => setActiveView('order')}
                className={`w-full text-left rounded-2xl p-3.5 border-[1.5px] flex items-center justify-between transition ${
                  activeOrder.status === 'ready'
                    ? 'bg-[#14532D] border-[#22C55E] text-white shadow-[0_4px_0_#052E16]'
                    : 'bg-[#1B182E] border-[#312C4A] text-[#F8F5FF] shadow-[0_3px_0_#0A0912]'
                }`}
              >
                <div>
                  <div className="text-xs font-extrabold tabular-nums flex items-center gap-2">
                    <span>Token #{activeOrder.tokenNumber}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md uppercase font-extrabold ${
                        activeOrder.status === 'ready'
                          ? 'bg-[#22C55E] text-[#052E16]'
                          : 'bg-[#F25C2A] text-white'
                      }`}
                    >
                      {activeOrder.status === 'ready' ? 'Ready at Counter' : activeOrder.status}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#D4CEE8] mt-1">
                    Pickup PIN:{' '}
                    <span className="font-mono font-bold text-[#FDBA74]">
                      {pinHidden ? '••••' : activeOrder.pickupPin}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#FDBA74] flex items-center gap-0.5">
                  View Pass <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            )}

            {/* Featured Canteen Special Hero */}
            {featuredItem && (
              <div className="rounded-2xl p-4 text-[#FFFDF9] bg-gradient-to-br from-[#1E1A33] via-[#31234A] to-[#462639] border-[1.5px] border-white/10 shadow-[0_4px_0_rgba(27,24,46,0.3)] flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#F25C2A]/25 text-[#FDBA74] border border-[#FDBA74]/30 mb-1.5">
                    Canteen Special · {featuredItem.category}
                  </span>
                  <h2 className="text-base font-extrabold tracking-tight truncate">
                    {featuredItem.name}
                  </h2>
                  <p className="text-[11.5px] text-[#D4CEE8] line-clamp-2 mt-0.5">
                    {featuredItem.description || 'Prepared fresh at the Canteen Department kitchen'}
                  </p>
                  <div className="flex items-center gap-3 mt-3">
                    <span className="text-base font-extrabold text-[#FDBA74] tabular-nums">
                      ₹{featuredItem.price}
                    </span>
                    <span className="text-[11px] text-[#D4CEE8] tabular-nums">
                      {featuredItem.prepTimeMins}m · {featuredItem.stockQuantity} left
                    </span>
                    {(cart[featuredItem.id] || 0) === 0 ? (
                      <button
                        onClick={() => addToCart(featuredItem)}
                        className="h-7 px-3 rounded-lg bg-[#F25C2A] hover:bg-[#D64516] text-white text-xs font-bold transition"
                      >
                        + Add
                      </button>
                    ) : (
                      <div className="flex items-center h-7 rounded-lg bg-[#F25C2A] text-white text-xs font-bold">
                        <button
                          onClick={() => updateCartQty(featuredItem.id, -1)}
                          className="px-2 h-full"
                        >
                          −
                        </button>
                        <span className="px-1 tabular-nums">{cart[featuredItem.id]}</span>
                        <button
                          onClick={() => updateCartQty(featuredItem.id, 1)}
                          className="px-2 h-full"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="w-[74px] h-[74px] rounded-2xl bg-white/10 border-[1.5px] border-white/15 flex items-center justify-center shrink-0 cb-bob">
                  <DishIllustration name={featuredItem.name} category={featuredItem.category} size={54} />
                </div>
              </div>
            )}

            {/* Search & Category Filters */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3 top-3 ${t.muted}`} />
                <input
                  type="text"
                  placeholder="Search Canteen Department menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full h-10 rounded-xl border-[1.5px] pl-9 pr-3 text-xs font-medium focus:outline-none focus:border-[#F25C2A] transition ${t.input}`}
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-8 px-3 rounded-lg border-[1.5px] text-xs font-bold whitespace-nowrap transition ${
                      selectedCategory === cat ? t.pillActive : t.pillInactive
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Section Header */}
            <div className={`flex items-center justify-between text-xs font-bold ${t.muted}`}>
              <span>Canteen Department Menu</span>
              <span className="tabular-nums">{filteredMenu.length} dishes</span>
            </div>

            {/* Menu Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredMenu.map((item) => {
                const isSoldOut = item.stockQuantity <= 0 || !item.isAvailable;
                const qty = cart[item.id] || 0;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border-[1.5px] p-3 flex items-center gap-3 transition ${t.card} ${
                      isSoldOut ? 'opacity-55' : 'hover:border-[#F25C2A]'
                    }`}
                  >
                    <div
                      className={`w-[72px] h-[72px] rounded-xl border-[1.5px] flex items-center justify-center shrink-0 relative ${t.surface2}`}
                    >
                      <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 rounded-[2px] border-[1.5px] border-[#15803D] bg-white flex items-center justify-center">
                        <span className="w-1 h-1 rounded-full bg-[#15803D]" />
                      </span>
                      <DishIllustration name={item.name} category={item.category} size={52} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold truncate">{item.name}</h4>
                        <span className="text-sm font-extrabold tabular-nums shrink-0">
                          ₹{item.price}
                        </span>
                      </div>

                      <p className={`text-[11.5px] truncate mt-0.5 ${t.muted}`}>
                        {item.description || item.category}
                      </p>

                      <div className="flex items-center justify-between mt-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                          <span className={`tabular-nums flex items-center gap-0.5 ${t.muted}`}>
                            <Clock className="w-3 h-3" /> {item.prepTimeMins}m
                          </span>
                          {isSoldOut ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 font-bold">
                              Sold out
                            </span>
                          ) : item.stockQuantity <= 5 ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 font-bold tabular-nums">
                              {item.stockQuantity} left
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold tabular-nums">
                              {item.stockQuantity} left
                            </span>
                          )}
                        </div>

                        {isSoldOut ? (
                          <button
                            disabled
                            className={`h-8 px-3 rounded-lg border-[1.5px] text-xs font-bold cursor-not-allowed ${t.surface2} ${t.muted}`}
                          >
                            Out
                          </button>
                        ) : qty === 0 ? (
                          <button
                            onClick={() => addToCart(item)}
                            className="h-8 px-3 rounded-lg border-[1.5px] border-[#F25C2A] bg-[#F25C2A]/10 hover:bg-[#F25C2A] text-[#F25C2A] hover:text-white text-xs font-extrabold transition"
                          >
                            + Add
                          </button>
                        ) : (
                          <div className="flex items-center h-8 rounded-lg bg-[#F25C2A] text-white text-xs font-extrabold">
                            <button
                              onClick={() => updateCartQty(item.id, -1)}
                              className="w-7 h-full flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[18px] text-center tabular-nums">{qty}</span>
                            <button
                              onClick={() => updateCartQty(item.id, 1)}
                              disabled={qty >= item.stockQuantity}
                              className="w-7 h-full flex items-center justify-center disabled:opacity-40"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* VIEW 2: ACTIVE ORDER PASS */}
        {activeView === 'order' && (
          <div className="space-y-4">
            {activeOrder ? (
              <div
                className={`rounded-2xl p-5 text-[#F8F5FF] bg-[#1B182E] border-[1.5px] shadow-[0_6px_0_rgba(18,16,28,0.35)] ${
                  activeOrder.status === 'ready'
                    ? 'border-[#22C55E] ring-2 ring-[#22C55E]/25'
                    : 'border-[#312C4A]'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-[#9890B5]">
                      Canteen Department · {activeOrder.estimatedReadyAt}
                    </div>
                    <div className="font-mono text-4xl font-extrabold tabular-nums mt-0.5">
                      #{activeOrder.tokenNumber}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg uppercase ${
                      activeOrder.status === 'ready'
                        ? 'bg-[#22C55E] text-[#052E16]'
                        : 'bg-[#312C4A] text-[#F8F5FF]'
                    }`}
                  >
                    {activeOrder.status === 'ready' ? 'READY' : activeOrder.status}
                  </span>
                </div>

                {/* Anti-Theft PIN Box */}
                <div className="mt-4 p-3.5 rounded-xl bg-white/5 border border-dashed border-[#FDBA74]/45 flex items-center justify-between">
                  <div>
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#D4CEE8] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" /> Secret Pickup PIN
                    </div>
                    <div
                      className={`font-mono text-2xl font-extrabold tracking-[0.22em] text-[#FDBA74] mt-0.5 transition ${
                        pinHidden ? 'blur-sm select-none' : ''
                      }`}
                    >
                      {activeOrder.pickupPin}
                    </div>
                  </div>
                  <button
                    onClick={() => setPinHidden((h) => !h)}
                    className="h-8 px-2.5 rounded-lg border border-white/15 bg-white/10 text-xs font-bold flex items-center gap-1"
                  >
                    {pinHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{pinHidden ? 'Reveal' : 'Hide'}</span>
                  </button>
                </div>

                {activeOrder.status === 'ready' && (
                  <div className="mt-3 p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#DCFCE7] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                      <span>
                        Ready at Counter #1 · Quote PIN{' '}
                        <strong className="font-mono">{activeOrder.pickupPin}</strong>
                      </span>
                    </div>
                    <button
                      onClick={playOrderReadyChime}
                      className="h-7 px-2.5 rounded-lg bg-[#22C55E] text-[#052E16] text-xs font-bold flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Chime
                    </button>
                  </div>
                )}

                {/* 4-Step Connected Stepper */}
                <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-4 gap-1">
                  {steps.map((st, idx) => {
                    const isDone = idx < currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    const isReadyCurrent = isCurrent && activeOrder.status === 'ready';
                    return (
                      <div key={st.key} className="flex flex-col items-center gap-1.5">
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold ${
                            isDone || isReadyCurrent
                              ? 'bg-[#22C55E] border-[#22C55E] text-[#052E16]'
                              : isCurrent
                              ? 'bg-[#F25C2A] border-[#FDBA74] text-white'
                              : 'bg-[#2C2745] border-[#4A436D] text-[#9890B5]'
                          }`}
                        >
                          {isDone ? '✓' : idx + 1}
                        </div>
                        <span
                          className={`text-[10.5px] font-semibold ${
                            isDone || isCurrent ? 'text-white' : 'text-[#9890B5]'
                          }`}
                        >
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Items Breakdown */}
                <div className="mt-4 pt-3 border-t border-white/10 space-y-1.5 text-xs text-[#D4CEE8]">
                  {activeOrder.items.map((it, i) => (
                    <div key={i} className="flex justify-between">
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span className="tabular-nums">₹{it.price * it.quantity}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-extrabold text-white pt-1.5 border-t border-white/10">
                    <span>Total</span>
                    <span className="tabular-nums">₹{activeOrder.totalAmount}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border-[1.5px] p-8 text-center space-y-3 ${t.card}`}>
                <div className="w-12 h-12 rounded-2xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] mx-auto flex items-center justify-center">
                  <CanteenMascot size={28} />
                </div>
                <h3 className="text-base font-extrabold">No Active Order</h3>
                <p className={`text-xs max-w-xs mx-auto ${t.muted}`}>
                  Add dishes from the Canteen Department menu or quote{' '}
                  <strong className="font-mono text-[#F25C2A]">
                    {currentUser?.uniqueCode || 'CB-XXXX'}
                  </strong>{' '}
                  at the counter.
                </p>
                <button
                  onClick={() => setActiveView('menu')}
                  className="h-10 px-5 rounded-xl bg-[#F25C2A] text-white text-xs font-extrabold"
                >
                  Browse Canteen Menu
                </button>
              </div>
            )}

            {reorderToast && (
              <div className="p-2.5 rounded-xl bg-[#1B182E] border border-[#22C55E] text-[#86EFAC] text-xs font-bold text-center">
                {reorderToast}
              </div>
            )}

            {/* Order History Section */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-3 gap-2">
                <div className={`rounded-xl border-[1.5px] p-3 text-center ${t.card}`}>
                  <div className="text-base font-extrabold tabular-nums text-[#F25C2A]">
                    {activeOrder ? 1 : 0}
                  </div>
                  <div className={`text-[10.5px] font-bold ${t.muted}`}>Active</div>
                </div>
                <div className={`rounded-xl border-[1.5px] p-3 text-center ${t.card}`}>
                  <div className="text-base font-extrabold tabular-nums">{pastOrders.length}</div>
                  <div className={`text-[10.5px] font-bold ${t.muted}`}>Past Orders</div>
                </div>
                <div className={`rounded-xl border-[1.5px] p-3 text-center ${t.card}`}>
                  <div className="text-base font-extrabold tabular-nums text-[#15803D]">
                    ₹
                    {pastOrders.reduce((s, o) => s + o.totalAmount, 0) +
                      (activeOrder ? activeOrder.totalAmount : 0)}
                  </div>
                  <div className={`text-[10.5px] font-bold ${t.muted}`}>Total Spent</div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#78728C]">
                  Order History ({pastOrders.length})
                </h3>
              </div>

              {pastOrders.length === 0 ? (
                <div className={`rounded-2xl border-[1.5px] p-6 text-center text-xs ${t.card} ${t.muted}`}>
                  Your completed orders will appear here with receipts and 1-tap reorder.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pastOrders.map((ord) => {
                    const isOpen = Boolean(expandedReceipts[ord.id]);
                    return (
                      <div key={ord.id} className={`rounded-2xl border-[1.5px] p-3.5 space-y-2.5 ${t.card}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-extrabold tabular-nums">
                                Token #{ord.tokenNumber}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#ECFDF3] text-[#15803D]">
                                Collected
                              </span>
                            </div>
                            <div className={`text-[11px] mt-0.5 ${t.muted}`}>
                              {new Date(ord.createdAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                          <div className="text-sm font-extrabold tabular-nums">₹{ord.totalAmount}</div>
                        </div>

                        <div className={`text-xs ${t.muted}`}>
                          {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                        </div>

                        {isOpen && (
                          <div className={`rounded-xl border border-dashed p-2.5 text-[11px] space-y-1 ${t.surface2}`}>
                            <div className="flex justify-between font-bold">
                              <span>Digital Receipt</span>
                              <span className="font-mono opacity-80">{ord.id.slice(0, 12)}</span>
                            </div>
                            {ord.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between">
                                <span>
                                  {it.quantity}× {it.name}
                                </span>
                                <span className="font-mono tabular-nums">₹{it.price * it.quantity}</span>
                              </div>
                            ))}
                            <div className="flex justify-between pt-1 border-t border-inherit font-bold">
                              <span>Pickup PIN Verified</span>
                              <span className="font-mono">{ord.pickupPin}</span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 border-t border-inherit">
                          <button
                            onClick={() =>
                              setExpandedReceipts((prev) => ({ ...prev, [ord.id]: !prev[ord.id] }))
                            }
                            className={`text-[11.5px] font-bold inline-flex items-center gap-1 ${t.muted}`}
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>{isOpen ? 'Hide Receipt' : 'View Receipt'}</span>
                          </button>

                          <button
                            onClick={() => handleReorder(ord)}
                            className="h-7 px-3 rounded-lg bg-[#FFF0EA] border border-[#F25C2A] text-[#F25C2A] text-[11.5px] font-extrabold inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reorder</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: STUDENT DIGITAL PASS */}
        {activeView === 'profile' && (
          <div className="space-y-4">
            {currentUser ? (
              <div className="rounded-2xl p-6 text-center text-[#F8F5FF] bg-[#1B182E] border-[1.5px] border-[#312C4A] shadow-[0_6px_0_rgba(18,16,28,0.35)] space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9890B5]">
                  Canteen Department Digital Pass
                </span>
                <h2 className="text-xl font-extrabold">{currentUser.name}</h2>
                <div className="font-mono text-2xl font-extrabold text-[#FDBA74]">
                  {currentUser.uniqueCode}
                </div>
                <p className="text-xs text-[#D4CEE8]">{currentUser.phone}</p>

                <div className="mx-auto w-32 h-32 bg-white rounded-xl p-2.5 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <rect x="4" y="4" width="28" height="28" rx="4" fill="#1B182E" />
                    <rect x="10" y="10" width="16" height="16" rx="2" fill="#FFFFFF" />
                    <rect x="14" y="14" width="8" height="8" fill="#F25C2A" />
                    <rect x="68" y="4" width="28" height="28" rx="4" fill="#1B182E" />
                    <rect x="74" y="10" width="16" height="16" rx="2" fill="#FFFFFF" />
                    <rect x="78" y="14" width="8" height="8" fill="#F25C2A" />
                    <rect x="4" y="68" width="28" height="28" rx="4" fill="#1B182E" />
                    <rect x="10" y="74" width="16" height="16" rx="2" fill="#FFFFFF" />
                    <rect x="14" y="78" width="8" height="8" fill="#15803D" />
                    <rect x="40" y="8" width="8" height="8" fill="#1B182E" />
                    <rect x="52" y="16" width="8" height="8" fill="#1B182E" />
                    <rect x="40" y="28" width="16" height="8" fill="#1B182E" />
                    <rect x="8" y="42" width="12" height="8" fill="#1B182E" />
                    <rect x="28" y="40" width="12" height="12" fill="#F25C2A" />
                    <rect x="46" y="44" width="10" height="10" fill="#1B182E" />
                    <rect x="64" y="40" width="14" height="8" fill="#1B182E" />
                    <rect x="84" y="44" width="10" height="14" fill="#1B182E" />
                    <rect x="42" y="62" width="10" height="10" fill="#1B182E" />
                    <rect x="60" y="60" width="12" height="12" fill="#15803D" />
                    <rect x="78" y="66" width="16" height="8" fill="#1B182E" />
                    <rect x="40" y="80" width="16" height="14" fill="#1B182E" />
                    <rect x="64" y="82" width="12" height="12" fill="#1B182E" />
                    <rect x="82" y="82" width="12" height="12" fill="#1B182E" />
                  </svg>
                </div>

                <p className="text-[11.5px] text-[#D4CEE8]">
                  Quote <strong className="font-mono text-white">{currentUser.uniqueCode}</strong>{' '}
                  at the Canteen Counter if your battery is low.
                </p>

                <button
                  onClick={handleLogout}
                  className="mt-2 h-9 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" /> Switch Student / Sign Out
                </button>
              </div>
            ) : (
              <div className={`rounded-2xl border-[1.5px] p-6 text-center space-y-3 ${t.card}`}>
                <h3 className="text-base font-extrabold">Not Signed In</h3>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="h-10 px-5 rounded-xl bg-[#F25C2A] text-white text-xs font-extrabold"
                >
                  Register / Sign In
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Sticky Cart Bar */}
      {activeView === 'menu' && cartCount > 0 && (
        <button
          onClick={() => {
            setOrderError('');
            setShowCheckout(true);
          }}
          className="fixed bottom-[70px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[640px] h-12 rounded-xl bg-[#1B182E] text-white px-4 flex items-center justify-between shadow-xl border-[1.5px] border-[#312C4A] z-35"
        >
          <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
            <span>
              {cartCount} item{cartCount > 1 ? 's' : ''} · ₹{cartTotal}
            </span>
            <span className="text-[#9890B5] font-medium">~{cartEta} min</span>
          </div>
          <span className="text-xs font-extrabold text-[#FDBA74] flex items-center gap-0.5">
            Checkout <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* Bottom Mobile Nav */}
      <nav className={`fixed bottom-0 inset-x-0 border-t-[1.5px] z-40 ${t.nav}`}>
        <div className="max-w-2xl mx-auto h-15 grid grid-cols-3">
          <button
            onClick={() => setActiveView('menu')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              activeView === 'menu' ? 'text-[#F25C2A]' : t.muted
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <button
            onClick={() => setActiveView('order')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold relative ${
              activeView === 'order' ? 'text-[#F25C2A]' : t.muted
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>My Order</span>
            {activeOrder && (
              <span className="absolute top-1.5 right-[calc(50%-18px)] w-2 h-2 rounded-full bg-[#22C55E]" />
            )}
          </button>

          <button
            onClick={() => setActiveView('profile')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              activeView === 'profile' ? 'text-[#F25C2A]' : t.muted
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Student ID</span>
          </button>
        </div>
      </nav>

      {/* CHECKOUT DRAWER */}
      {showCheckout && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCheckout(false);
          }}
          className="fixed inset-0 z-50 bg-[#12101C]/70 backdrop-blur-sm flex items-end sm:items-center justify-center"
        >
          <div
            className={`w-full max-w-md rounded-t-2xl sm:rounded-2xl border-[1.5px] p-5 space-y-4 ${
              isDarkTheme ? 'bg-[#1B1829] border-[#312C4A]' : 'bg-white border-[#E5DDD0]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">Order Summary</h3>
                <p className={`text-xs ${t.muted}`}>
                  {currentUser
                    ? `${currentUser.name} (${currentUser.uniqueCode})`
                    : 'Sign in required to place order'}
                </p>
              </div>
              <button
                onClick={() => setShowCheckout(false)}
                className={`w-8 h-8 rounded-lg border-[1.5px] flex items-center justify-center ${t.surface2}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orderError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                {orderError}
              </div>
            )}

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {cartEntries.map(({ item, qty }) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl border-[1.5px] ${t.surface2}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <DishIllustration name={item.name} category={item.category} size={34} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className={`text-[11px] tabular-nums ${t.muted}`}>
                        ₹{item.price} × {qty}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-extrabold tabular-nums">₹{item.price * qty}</span>
                    <div className="flex items-center h-7 rounded-lg bg-[#F25C2A] text-white text-xs font-bold">
                      <button onClick={() => updateCartQty(item.id, -1)} className="px-2 h-full">
                        −
                      </button>
                      <span className="px-1 tabular-nums">{qty}</span>
                      <button
                        onClick={() => updateCartQty(item.id, 1)}
                        disabled={qty >= item.stockQuantity}
                        className="px-2 h-full disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t-[1.5px] border-inherit flex items-center justify-between">
              <div>
                <div className={`text-xs font-semibold ${t.muted}`}>Total payable at Counter</div>
                <div className={`text-[11px] ${t.muted}`}>Includes secret 4-digit Pickup PIN</div>
              </div>
              <div className="text-xl font-extrabold tabular-nums">₹{cartTotal}</div>
            </div>

            <button
              onClick={handlePlaceSelfOrder}
              disabled={isPlacingOrder || cartEntries.length === 0}
              className="w-full h-11 rounded-xl bg-[#F25C2A] hover:bg-[#D64516] text-white text-sm font-extrabold transition disabled:opacity-50"
            >
              {isPlacingOrder
                ? 'Placing Order...'
                : currentUser
                ? 'Place Order & Generate Token'
                : 'Sign In to Place Order'}
            </button>
          </div>
        </div>
      )}

      {/* REGISTRATION / SIGN IN MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B1829] border-[1.5px] border-[#312C4A] text-[#F8F5FF] rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] mx-auto flex items-center justify-center">
                <CanteenMascot size={30} />
              </div>
              <h3 className="text-lg font-extrabold">Canteen Department</h3>
              <p className="text-xs text-[#9890B5]">
                {authMode === 'login'
                  ? 'Sign in with your permanent CB-XXXX ID or mobile number.'
                  : 'Register once to get your permanent CB-XXXX Canteen ID.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#12101C] border border-[#312C4A] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`h-8 rounded-lg text-xs font-bold transition ${
                  authMode === 'login' ? 'bg-[#F25C2A] text-white' : 'text-[#9890B5] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`h-8 rounded-lg text-xs font-bold transition ${
                  authMode === 'register' ? 'bg-[#F25C2A] text-white' : 'text-[#9890B5] hover:text-white'
                }`}
              >
                Register ID
              </button>
            </div>

            {authError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#D4CEE8] block mb-1">
                    Student ID or Mobile Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CB-1042 or 9876543210"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full bg-[#12101C] border-[1.5px] border-[#312C4A] rounded-xl px-3 py-2 text-sm text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#D4CEE8] block mb-1">
                    PIN / Password (Optional)
                  </label>
                  <input
                    type="password"
                    placeholder="Enter PIN if set"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-[#12101C] border-[1.5px] border-[#312C4A] rounded-xl px-3 py-2 text-sm text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoadingAuth}
                  className="w-full py-2.5 rounded-xl bg-[#F25C2A] hover:bg-[#D64516] text-white font-extrabold text-sm transition disabled:opacity-50"
                >
                  {isLoadingAuth ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#D4CEE8] block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full bg-[#12101C] border-[1.5px] border-[#312C4A] rounded-xl px-3 py-2 text-sm text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#D4CEE8] block mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    className="w-full bg-[#12101C] border-[1.5px] border-[#312C4A] rounded-xl px-3 py-2 text-sm text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#D4CEE8] block mb-1">
                    PIN / Password (Optional)
                  </label>
                  <input
                    type="password"
                    placeholder="4 to 6 digit PIN"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-[#12101C] border-[1.5px] border-[#312C4A] rounded-xl px-3 py-2 text-sm text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoadingAuth}
                  className="w-full py-2.5 rounded-xl bg-[#F25C2A] hover:bg-[#D64516] text-white font-extrabold text-sm transition disabled:opacity-50"
                >
                  {isLoadingAuth ? 'Generating Your ID...' : 'Get My Canteen ID'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
