'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Tv,
  Search,
  Plus,
  Minus,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Layers,
  ExternalLink,
  UserCheck,
  PackagePlus,
  ArrowRight,
  Lock,
  KeyRound,
  Delete,
  RotateCcw,
  Pencil,
  PlusCircle,
  X,
  BarChart3,
  Download,
} from 'lucide-react';
import { User, MenuItem, Order, OrderStatus } from '@/types';
import { syncBus } from '@/lib/syncChannel';
import { playOrderReadyChime } from '@/lib/audioChime';
import { CanteenMascot, DishIllustration } from '@/components/DishIllustration';

export default function StaffDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [staffPinInput, setStaffPinInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [isVerifyingAuth, setIsVerifyingAuth] = useState<boolean>(false);

  const [showPinChangeModal, setShowPinChangeModal] = useState<boolean>(false);
  const [currentPinInput, setCurrentPinInput] = useState<string>('');
  const [newPinInput, setNewPinInput] = useState<string>('');
  const [pinChangeMsg, setPinChangeMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [isResettingTokens, setIsResettingTokens] = useState<boolean>(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string>('');

  const [showAddItemModal, setShowAddItemModal] = useState<boolean>(false);
  const [newItemName, setNewItemName] = useState<string>('');
  const [newItemCategory, setNewItemCategory] = useState<'Snacks' | 'Quick Meals' | 'Beverages' | 'Combos'>('Snacks');
  const [newItemPrice, setNewItemPrice] = useState<string>('');
  const [newItemStock, setNewItemStock] = useState<string>('');
  const [newItemPrepTime, setNewItemPrepTime] = useState<string>('5');
  const [newItemDesc, setNewItemDesc] = useState<string>('');
  const [addItemError, setAddItemError] = useState<string>('');

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editItemName, setEditItemName] = useState<string>('');
  const [editItemCategory, setEditItemCategory] = useState<'Snacks' | 'Quick Meals' | 'Beverages' | 'Combos'>('Snacks');
  const [editItemPrice, setEditItemPrice] = useState<string>('');
  const [editItemStock, setEditItemStock] = useState<string>('');
  const [editItemPrepTime, setEditItemPrepTime] = useState<string>('5');
  const [editItemDesc, setEditItemDesc] = useState<string>('');
  const [editItemAvailable, setEditItemAvailable] = useState<boolean>(true);
  const [editItemError, setEditItemError] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'pos' | 'kitchen' | 'inventory' | 'analytics'>('pos');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [cart, setCart] = useState<{ item: MenuItem; quantity: number }[]>([]);
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [posError, setPosError] = useState<string>('');
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [selectedPosCategory, setSelectedPosCategory] = useState<string>('All');

  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [inputPin, setInputPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  useEffect(() => {
    const savedAuth = sessionStorage.getItem('campusbite_staff_auth');
    if (savedAuth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handlePinSubmit = async (pinToVerify?: string) => {
    const pin = pinToVerify || staffPinInput;
    if (!pin) {
      setAuthError('Please enter the Staff PIN.');
      return;
    }

    setAuthError('');
    setIsVerifyingAuth(true);
    try {
      const res = await fetch('/api/staff/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem('campusbite_staff_auth', 'true');
        setStaffPinInput('');
      } else {
        setAuthError(data.error || 'Incorrect Staff PIN');
        setStaffPinInput('');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Verification error');
    } finally {
      setIsVerifyingAuth(false);
    }
  };

  const handleNumpadPress = (num: string) => {
    if (staffPinInput.length < 8) {
      const updated = staffPinInput + num;
      setStaffPinInput(updated);
      setAuthError('');
      if (updated.length === 4) {
        handlePinSubmit(updated);
      }
    }
  };

  const handleNumpadDelete = () => setStaffPinInput((prev) => prev.slice(0, -1));

  const handleLockTerminal = () => {
    sessionStorage.removeItem('campusbite_staff_auth');
    setIsAuthenticated(false);
    setStaffPinInput('');
    setAuthError('');
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinChangeMsg(null);
    try {
      const res = await fetch('/api/staff/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPin: currentPinInput, newPin: newPinInput }),
      });
      const data = await res.json();
      if (data.success) {
        setPinChangeMsg({ text: 'Staff PIN updated successfully!', isError: false });
        setCurrentPinInput('');
        setNewPinInput('');
        setTimeout(() => setShowPinChangeModal(false), 1500);
      } else {
        setPinChangeMsg({ text: data.error || 'Failed to update PIN', isError: true });
      }
    } catch (err: any) {
      setPinChangeMsg({ text: err.message || 'Network error', isError: true });
    }
  };

  const fetchMenu = useCallback(async () => {
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      if (data.success) setMenuItems(data.items);
    } catch (err) {
      console.error('Failed to fetch menu:', err);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success) setOrders(data.orders);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.success) setUsers(data.users);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchMenu();
      fetchOrders();
      fetchUsers();
      const interval = setInterval(() => fetchOrders(), 4000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, fetchMenu, fetchOrders, fetchUsers]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const unsub = syncBus.subscribe((msg) => {
      if (msg.type === 'ORDER_CREATED' || msg.type === 'ORDER_STATUS_CHANGED') {
        fetchOrders();
        fetchMenu();
      }
      if (msg.type === 'INVENTORY_UPDATED') {
        fetchMenu();
      }
    });
    return () => unsub();
  }, [isAuthenticated, fetchOrders, fetchMenu]);

  const handleStudentSearch = (query: string) => {
    setSearchQuery(query);
    const clean = query.trim().toUpperCase();
    if (!clean) {
      setSelectedUser(null);
      return;
    }
    const found = users.find(
      (u) =>
        u.uniqueCode.toUpperCase() === clean ||
        u.phone === clean ||
        u.name.toUpperCase().includes(clean)
    );
    setSelectedUser(found || null);
  };

  const addToCart = (item: MenuItem) => {
    if (item.stockQuantity <= 0 || !item.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stockQuantity) return prev;
        return prev.map((i) => (i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.item.id === itemId) {
            const newQty = i.quantity + delta;
            if (newQty > i.item.stockQuantity) return i;
            return { ...i, quantity: newQty };
          }
          return i;
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((acc, curr) => acc + curr.item.price * curr.quantity, 0);

  const handlePlaceOrder = async () => {
    if (!selectedUser) {
      setPosError('Please select or look up a student first.');
      return;
    }
    if (cart.length === 0) {
      setPosError('Cart is empty. Tap items to add.');
      return;
    }

    setPosError('');
    setIsPlacingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          items: cart.map((c) => ({ id: c.item.id, quantity: c.quantity })),
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setLastPlacedOrder(data.order);
        setCart([]);
        fetchMenu();
        fetchOrders();
        syncBus.publish('ORDER_CREATED', data.order);
      } else {
        setPosError(data.error || 'Failed to place order');
      }
    } catch (err: any) {
      setPosError(err.message || 'Network error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        fetchOrders();
        syncBus.publish('ORDER_STATUS_CHANGED', data.order);
        if (status === 'ready') playOrderReadyChime();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const submitVerifyPin = async (pinVal: string) => {
    if (!verifyingOrderId || !pinVal) return;
    setPinError('');
    try {
      const res = await fetch(`/api/orders/${verifyingOrderId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinVal }),
      });
      const data = await res.json();
      if (data.success) {
        setVerifyingOrderId(null);
        setInputPin('');
        fetchOrders();
        syncBus.publish('ORDER_STATUS_CHANGED', data.order);
      } else {
        setPinError(data.error || 'Invalid PIN');
        setInputPin('');
      }
    } catch (err: any) {
      setPinError(err.message || 'Network error');
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitVerifyPin(inputPin);
  };

  const handleRestock = async (itemId: string, addQty: number) => {
    try {
      const res = await fetch('/api/menu/restock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, addQty }),
      });
      const data = await res.json();
      if (data.success) {
        fetchMenu();
        syncBus.publish('INVENTORY_UPDATED', data.item);
      }
    } catch (err) {
      console.error('Failed to restock:', err);
    }
  };

  const handleResetDailyTokens = async () => {
    setIsResettingTokens(true);
    try {
      const res = await fetch('/api/orders/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setResetSuccessMsg('Daily tokens reset to #1.');
        fetchOrders();
        fetchMenu();
        syncBus.publish('ORDER_STATUS_CHANGED', {});
        setTimeout(() => {
          setShowResetModal(false);
          setResetSuccessMsg('');
        }, 1400);
      } else {
        alert(data.error || 'Failed to reset tokens');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    } finally {
      setIsResettingTokens(false);
    }
  };

  const handleCreateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddItemError('');
    if (!newItemName.trim() || !newItemPrice || !newItemStock) {
      setAddItemError('Please fill in Name, Price, and Initial Stock.');
      return;
    }
    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newItemName,
          category: newItemCategory,
          price: Number(newItemPrice),
          stockQuantity: Number(newItemStock),
          prepTimeMins: Number(newItemPrepTime) || 5,
          description: newItemDesc,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchMenu();
        syncBus.publish('INVENTORY_UPDATED', data.item);
        setShowAddItemModal(false);
        setNewItemName('');
        setNewItemPrice('');
        setNewItemStock('');
        setNewItemDesc('');
        setNewItemPrepTime('5');
      } else {
        setAddItemError(data.error || 'Failed to create menu item');
      }
    } catch (err: any) {
      setAddItemError(err.message || 'Network error');
    }
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setEditItemName(item.name);
    setEditItemCategory(item.category);
    setEditItemPrice(item.price.toString());
    setEditItemStock(item.stockQuantity.toString());
    setEditItemPrepTime(item.prepTimeMins.toString());
    setEditItemDesc(item.description || '');
    setEditItemAvailable(item.isAvailable);
    setEditItemError('');
  };

  const handleUpdateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setEditItemError('');
    try {
      const res = await fetch(`/api/menu/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editItemName,
          category: editItemCategory,
          price: Number(editItemPrice),
          stockQuantity: Number(editItemStock),
          prepTimeMins: Number(editItemPrepTime) || 5,
          description: editItemDesc,
          isAvailable: editItemAvailable,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchMenu();
        syncBus.publish('INVENTORY_UPDATED', data.item);
        setEditingItem(null);
      } else {
        setEditItemError(data.error || 'Failed to update item');
      }
    } catch (err: any) {
      setEditItemError(err.message || 'Network error');
    }
  };

  const handleDeleteMenuItem = async (itemId: string, itemName: string) => {
    if (!confirm(`Delete "${itemName}" from the Canteen Department menu?`)) return;
    try {
      const res = await fetch(`/api/menu/${itemId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchMenu();
        syncBus.publish('INVENTORY_UPDATED', {});
      } else {
        alert(data.error || 'Failed to delete item');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    }
  };

  const openHdmiTvDisplay = () => {
    window.open('/tv', 'CampusBiteTVDisplay', 'width=1920,height=1080,menubar=no,toolbar=no,location=no');
  };

  const exportDailySalesCsv = () => {
    const rows = [['Token', 'OrderID', 'StudentCode', 'StudentName', 'Status', 'TotalINR', 'CreatedAt', 'Items']];
    orders.forEach((o) => {
      rows.push([
        String(o.tokenNumber),
        o.id,
        o.uniqueCode,
        `"${(o.userName || '').replace(/"/g, '""')}"`,
        o.status,
        String(o.totalAmount),
        o.createdAt,
        `"${o.items.map((i) => `${i.quantity}x ${i.name}`).join('; ').replace(/"/g, '""')}"`,
      ]);
    });
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campusbite-daily-sales.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const posCategories = ['All', 'Snacks', 'Quick Meals', 'Beverages', 'Combos'];
  const filteredPosMenu = menuItems.filter((i) =>
    selectedPosCategory === 'All' ? true : i.category === selectedPosCategory
  );

  const activeCount = orders.filter((o) => o.status !== 'collected').length;
  const readyCount = orders.filter((o) => o.status === 'ready').length;
  const todayRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  // ==============================================================
  // LOCK SCREEN
  // ==============================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#12101C] text-[#F8F5FF] flex flex-col justify-center items-center p-4 select-none">
        <div className="max-w-sm w-full bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] mx-auto flex items-center justify-center">
              <CanteenMascot size={30} />
            </div>
            <h2 className="text-lg font-extrabold tracking-tight">Canteen Department POS</h2>
            <p className="text-xs text-[#948CB3]">Enter 4-digit Master PIN to unlock terminal</p>
          </div>

          <div className="flex flex-col items-center space-y-2">
            <div className="flex justify-center gap-3 py-1">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                    staffPinInput.length > idx
                      ? 'bg-[#F25C2A] border-[#F25C2A] scale-110'
                      : 'border-[#4A436D] bg-[#12101C]'
                  }`}
                />
              ))}
            </div>

            <input
              type="password"
              maxLength={8}
              autoFocus
              value={staffPinInput}
              onChange={(e) => {
                setStaffPinInput(e.target.value);
                setAuthError('');
                if (e.target.value.length === 4) handlePinSubmit(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handlePinSubmit();
              }}
              className="w-full text-center tracking-widest font-mono text-xs text-[#948CB3] bg-transparent focus:outline-none"
              placeholder="(or type PIN)"
            />
          </div>

          {authError && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs text-center font-semibold">
              {authError}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleNumpadPress(digit)}
                className="h-12 rounded-xl bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-white font-mono font-bold text-lg active:scale-95 transition"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStaffPinInput('')}
              className="h-12 rounded-xl bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-[#948CB3] text-xs font-bold"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleNumpadPress('0')}
              className="h-12 rounded-xl bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-white font-mono font-bold text-lg"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleNumpadDelete}
              className="h-12 rounded-xl bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-[#948CB3] flex items-center justify-center"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => handlePinSubmit()}
            disabled={isVerifyingAuth || staffPinInput.length === 0}
            className="w-full h-11 rounded-xl bg-[#F25C2A] hover:bg-[#D64516] text-white font-extrabold text-sm transition disabled:opacity-40"
          >
            {isVerifyingAuth ? 'Verifying...' : 'Unlock POS Terminal'}
          </button>

          <div className="text-center space-y-1 text-xs text-[#948CB3]">
            <div>
              Default Master PIN: <strong className="text-[#FDBA74] font-mono">1234</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==============================================================
  // AUTHENTICATED DASHBOARD
  // ==============================================================
  return (
    <div className="min-h-screen bg-[#12101C] text-[#F8F5FF] flex flex-col">
      {/* Header */}
      <header className="bg-[#191626] border-b-[1.5px] border-[#332D4F] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] flex items-center justify-center shrink-0">
            <CanteenMascot size={24} />
          </div>
          <div>
            <h1 className="text-sm font-extrabold">Canteen Department POS</h1>
            <div className="text-[11.5px] text-[#948CB3] font-semibold tabular-nums flex items-center gap-2">
              <span>
                <strong className="text-white">{activeCount}</strong> Active
              </span>
              <span>·</span>
              <span>
                <strong className="text-[#22C55E]">{readyCount}</strong> Ready
              </span>
              <span>·</span>
              <span>
                <strong className="text-[#FDBA74]">₹{todayRevenue}</strong> Today
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setShowResetModal(true)}
            className="h-8 px-2.5 rounded-lg bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-xs font-bold text-[#FDBA74] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset #1</span>
          </button>

          <button
            onClick={openHdmiTvDisplay}
            className="h-8 px-2.5 rounded-lg bg-[#231F36] hover:bg-[#2C2745] border-[1.5px] border-[#332D4F] text-xs font-bold text-sky-400 inline-flex items-center gap-1.5"
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Public TV</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </button>

          <button
            onClick={handleLockTerminal}
            className="h-8 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border-[1.5px] border-rose-500/35 text-xs font-bold text-rose-300 inline-flex items-center gap-1"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-[#191626]/70 border-b-[1.5px] border-[#332D4F] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('pos')}
          className={`h-8 px-3.5 rounded-lg text-xs font-bold transition whitespace-nowrap inline-flex items-center gap-1.5 ${
            activeTab === 'pos'
              ? 'bg-[#F25C2A] text-white'
              : 'text-[#948CB3] hover:text-white hover:bg-[#231F36]'
          }`}
        >
          Counter POS
        </button>

        <button
          onClick={() => setActiveTab('kitchen')}
          className={`h-8 px-3.5 rounded-lg text-xs font-bold transition whitespace-nowrap inline-flex items-center gap-1.5 ${
            activeTab === 'kitchen'
              ? 'bg-[#F25C2A] text-white'
              : 'text-[#948CB3] hover:text-white hover:bg-[#231F36]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Kitchen Queue</span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-black/25 text-[10px] font-mono tabular-nums">
              {activeCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`h-8 px-3.5 rounded-lg text-xs font-bold transition whitespace-nowrap inline-flex items-center gap-1.5 ${
            activeTab === 'inventory'
              ? 'bg-[#F25C2A] text-white'
              : 'text-[#948CB3] hover:text-white hover:bg-[#231F36]'
          }`}
        >
          <PackagePlus className="w-3.5 h-3.5" />
          <span>Inventory & Menu</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`h-8 px-3.5 rounded-lg text-xs font-bold transition whitespace-nowrap inline-flex items-center gap-1.5 ${
            activeTab === 'analytics'
              ? 'bg-[#F25C2A] text-white'
              : 'text-[#948CB3] hover:text-white hover:bg-[#231F36]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Sales Analytics</span>
        </button>
      </div>

      {/* Workspace */}
      <main className="flex-1 p-4 max-w-7xl w-full mx-auto">
        {/* TAB 1: COUNTER POS */}
        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left 2 Cols: Lookup + 3-Col Dish Grid */}
            <div className="lg:col-span-2 space-y-4">
              {/* Student Lookup */}
              <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                    Student Lookup
                  </span>
                  {selectedUser && (
                    <span className="text-[11px] font-bold text-[#22C55E] inline-flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" /> {selectedUser.name} ({selectedUser.uniqueCode})
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#948CB3]" />
                    <input
                      type="text"
                      placeholder="Enter Student ID (CB-1042), phone, or name..."
                      value={searchQuery}
                      onChange={(e) => handleStudentSearch(e.target.value)}
                      className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg pl-9 pr-3 text-xs text-white placeholder-[#78728C] focus:outline-none focus:border-[#F25C2A] font-mono"
                    />
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {users.slice(0, 3).map((u) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          setSelectedUser(u);
                          setSearchQuery(u.uniqueCode);
                        }}
                        className={`h-9 px-2.5 rounded-lg border-[1.5px] text-[11px] font-bold transition ${
                          selectedUser?.id === u.id
                            ? 'bg-[#F25C2A] text-white border-[#F25C2A]'
                            : 'bg-[#231F36] text-[#D4CEE8] border-[#332D4F] hover:border-[#F25C2A]'
                        }`}
                      >
                        {u.uniqueCode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Filter */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                  Tap Dishes to Add
                </span>
                <div className="flex gap-1 overflow-x-auto">
                  {posCategories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedPosCategory(cat)}
                      className={`h-7 px-2.5 rounded-lg text-[11.5px] font-bold transition ${
                        selectedPosCategory === cat
                          ? 'bg-[#231F36] text-white border-[1.5px] border-[#F25C2A]'
                          : 'text-[#948CB3] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-Column High-Density Dish Grid with SVGs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredPosMenu.map((item) => {
                  const isSoldOut = item.stockQuantity <= 0 || !item.isAvailable;
                  const inCart = cart.find((c) => c.item.id === item.id);
                  return (
                    <button
                      key={item.id}
                      disabled={isSoldOut}
                      onClick={() => addToCart(item)}
                      className={`p-2.5 rounded-xl border-[1.5px] text-left transition flex flex-col justify-between min-h-[104px] ${
                        isSoldOut
                          ? 'bg-[#191626]/40 border-[#332D4F]/50 opacity-40 cursor-not-allowed'
                          : inCart
                          ? 'bg-[#22C55E]/10 border-[#22C55E]'
                          : 'bg-[#231F36] border-[#332D4F] hover:border-[#F25C2A]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <DishIllustration name={item.name} category={item.category} size={30} />
                        <span
                          className={`text-[10.5px] font-bold tabular-nums ${
                            isSoldOut
                              ? 'text-rose-400'
                              : item.stockQuantity <= 5
                              ? 'text-amber-400'
                              : 'text-[#22C55E]'
                          }`}
                        >
                          {isSoldOut ? 'Out' : item.stockQuantity}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold leading-snug line-clamp-2 mt-1.5">
                        {item.name}
                      </h4>

                      <div className="flex items-center justify-between w-full mt-1">
                        <span className="text-xs font-extrabold text-[#FDBA74] tabular-nums">
                          ₹{item.price}
                        </span>
                        {inCart && (
                          <span className="px-1.5 py-0.5 rounded bg-[#22C55E] text-[#052E16] text-[10.5px] font-extrabold tabular-nums">
                            ×{inCart.quantity}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Col: Counter Order Summary */}
            <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2.5 border-b-[1.5px] border-[#332D4F]">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#948CB3]">
                    Counter Order
                  </h3>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-xs font-bold text-[#948CB3] hover:text-rose-400"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="my-3 p-2.5 rounded-lg bg-[#12101C] border-[1.5px] border-[#332D4F] text-xs flex items-center justify-between">
                  <span className="text-[#948CB3]">Customer</span>
                  {selectedUser ? (
                    <span className="font-bold text-white">
                      {selectedUser.name}{' '}
                      <span className="font-mono text-[#FDBA74]">({selectedUser.uniqueCode})</span>
                    </span>
                  ) : (
                    <span className="text-[#78728C]">Select student</span>
                  )}
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="text-center py-10 text-[#948CB3] text-xs">
                      Tap dishes to add to counter order
                    </div>
                  ) : (
                    cart.map(({ item, quantity }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-[#231F36] border border-[#332D4F] text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold truncate">{item.name}</p>
                          <p className="text-[11px] text-[#948CB3] tabular-nums">
                            ₹{item.price} × {quantity} = ₹{item.price * quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-6 h-6 rounded bg-[#12101C] border border-[#332D4F] flex items-center justify-center"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-bold tabular-nums">{quantity}</span>
                          <button
                            onClick={() => updateCartQty(item.id, 1)}
                            className="w-6 h-6 rounded bg-[#12101C] border border-[#332D4F] flex items-center justify-center"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t-[1.5px] border-[#332D4F] space-y-3">
                {posError && (
                  <p className="text-xs text-rose-300 bg-rose-500/15 p-2 rounded-lg border border-rose-500/30">
                    {posError}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#948CB3]">Total Due</span>
                  <span className="text-xl font-extrabold text-[#FDBA74] tabular-nums">
                    ₹{cartTotal}
                  </span>
                </div>

                <button
                  disabled={isPlacingOrder || cart.length === 0 || !selectedUser}
                  onClick={handlePlaceOrder}
                  className="w-full h-11 rounded-xl bg-[#F25C2A] hover:bg-[#D64516] text-white font-extrabold text-xs transition disabled:opacity-40 flex items-center justify-center gap-1.5"
                >
                  {isPlacingOrder ? (
                    'Punching...'
                  ) : (
                    <>
                      <span>Issue Token (₹{cartTotal})</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {lastPlacedOrder && (
                  <div className="p-2.5 rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/35 text-xs">
                    <div className="flex justify-between font-extrabold text-[#86EFAC]">
                      <span>Order Issued</span>
                      <span className="font-mono">Token #{lastPlacedOrder.tokenNumber}</span>
                    </div>
                    <div className="text-[11px] text-[#D4CEE8] mt-0.5">
                      {lastPlacedOrder.userName} ({lastPlacedOrder.uniqueCode}) · PIN{' '}
                      <strong className="font-mono text-[#FDBA74]">{lastPlacedOrder.pickupPin}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KITCHEN QUEUE */}
        {activeTab === 'kitchen' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold">Canteen Kitchen & Pickup Queue</h3>
                <p className="text-xs text-[#948CB3]">
                  Advance stages and verify 4-digit Pickup PINs on handover
                </p>
              </div>
              <button
                onClick={fetchOrders}
                className="h-8 px-3 rounded-lg bg-[#191626] border-[1.5px] border-[#332D4F] text-xs font-bold text-[#D4CEE8] inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1. Received */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-300 text-xs font-extrabold">
                  <span>1. Received</span>
                  <span className="font-mono">
                    {orders.filter((o) => o.status === 'received').length}
                  </span>
                </div>
                {orders.filter((o) => o.status === 'received').length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#948CB3] border border-[#332D4F] rounded-xl">
                    No incoming orders
                  </div>
                ) : (
                  orders
                    .filter((o) => o.status === 'received')
                    .map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xl font-extrabold">#{ord.tokenNumber}</span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#231F36] text-[#FDBA74]">
                            {ord.uniqueCode}
                          </span>
                        </div>
                        <p className="text-xs font-bold">{ord.userName}</p>
                        <div className="pt-2 border-t border-[#332D4F] space-y-1 text-xs text-[#D4CEE8]">
                          {ord.items.map((it, i) => (
                            <div key={i} className="flex justify-between">
                              <span>
                                <strong className="tabular-nums">{it.quantity}×</strong> {it.name}
                              </span>
                              <span className="tabular-nums text-[#948CB3]">
                                ₹{it.price * it.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => updateStatus(ord.id, 'preparing')}
                          className="w-full h-9 rounded-lg bg-[#F25C2A] hover:bg-[#D64516] text-white font-extrabold text-xs transition"
                        >
                          Start Preparing
                        </button>
                      </div>
                    ))
                )}
              </div>

              {/* 2. Preparing */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F25C2A]/15 border border-[#F25C2A]/35 text-[#FDBA74] text-xs font-extrabold">
                  <span>2. Preparing</span>
                  <span className="font-mono">
                    {orders.filter((o) => o.status === 'preparing').length}
                  </span>
                </div>
                {orders.filter((o) => o.status === 'preparing').length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#948CB3] border border-[#332D4F] rounded-xl">
                    Kitchen is clear
                  </div>
                ) : (
                  orders
                    .filter((o) => o.status === 'preparing')
                    .map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-[#191626] border-[1.5px] border-[#F25C2A]/45 rounded-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xl font-extrabold text-[#FDBA74]">
                            #{ord.tokenNumber}
                          </span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#231F36] text-[#D4CEE8]">
                            {ord.uniqueCode}
                          </span>
                        </div>
                        <p className="text-xs font-bold">{ord.userName}</p>
                        <div className="pt-2 border-t border-[#332D4F] space-y-1 text-xs text-[#D4CEE8]">
                          {ord.items.map((it, i) => (
                            <div key={i} className="flex justify-between">
                              <span>
                                <strong className="tabular-nums">{it.quantity}×</strong> {it.name}
                              </span>
                              <span className="tabular-nums text-[#948CB3]">
                                ₹{it.price * it.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => updateStatus(ord.id, 'ready')}
                          className="w-full h-9 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Ready & Chime
                        </button>
                      </div>
                    ))
                )}
              </div>

              {/* 3. Ready */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#86EFAC] text-xs font-extrabold">
                  <span>3. Ready for Pickup</span>
                  <span className="font-mono">
                    {orders.filter((o) => o.status === 'ready').length}
                  </span>
                </div>
                {orders.filter((o) => o.status === 'ready').length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#948CB3] border border-[#332D4F] rounded-xl">
                    No orders waiting
                  </div>
                ) : (
                  orders
                    .filter((o) => o.status === 'ready')
                    .map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-[#191626] border-[1.5px] border-[#22C55E]/60 rounded-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xl font-extrabold text-[#22C55E]">
                            #{ord.tokenNumber}
                          </span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#86EFAC]">
                            {ord.uniqueCode}
                          </span>
                        </div>
                        <p className="text-xs font-bold">{ord.userName}</p>
                        <div className="pt-2 border-t border-[#332D4F] space-y-1 text-xs text-[#D4CEE8]">
                          {ord.items.map((it, i) => (
                            <div key={i} className="flex justify-between">
                              <span>
                                <strong className="tabular-nums">{it.quantity}×</strong> {it.name}
                              </span>
                              <span className="tabular-nums text-[#948CB3]">
                                ₹{it.price * it.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => {
                            setVerifyingOrderId(ord.id);
                            setInputPin('');
                            setPinError('');
                          }}
                          className="w-full h-9 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Verify Pickup PIN
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INVENTORY & MENU */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  Canteen Department Menu & Stock
                  <span className="text-xs px-2 py-0.5 rounded bg-[#231F36] text-[#FDBA74] font-mono">
                    {menuItems.length}
                  </span>
                </h3>
                <p className="text-xs text-[#948CB3]">
                  Add, edit, restock, or delete items. Changes sync live to Student Portal.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setShowAddItemModal(true)}
                  className="h-8 px-3 rounded-lg bg-[#22C55E] text-[#052E16] text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Add Item
                </button>
                <button
                  onClick={() => setShowPinChangeModal(true)}
                  className="h-8 px-3 rounded-lg bg-[#231F36] border-[1.5px] border-[#332D4F] text-xs font-bold text-[#D4CEE8] inline-flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#FDBA74]" /> Master PIN
                </button>
              </div>
            </div>

            <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#12101C] text-[#948CB3] font-bold border-b-[1.5px] border-[#332D4F]">
                  <tr>
                    <th className="py-3 px-4">Dish</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Prep</th>
                    <th className="py-3 px-4 text-center">Restock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#332D4F]/60">
                  {menuItems.map((item) => {
                    const isSoldOut = item.stockQuantity <= 0 || !item.isAvailable;
                    return (
                      <tr key={item.id} className="hover:bg-[#231F36]/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <DishIllustration name={item.name} category={item.category} size={30} />
                            <div>
                              <span className="font-bold block">{item.name}</span>
                              {item.description && (
                                <span className="text-[11px] text-[#948CB3] line-clamp-1">
                                  {item.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#D4CEE8]">{item.category}</td>
                        <td className="py-3 px-4 font-bold text-[#FDBA74] tabular-nums">
                          ₹{item.price}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-bold px-2 py-0.5 rounded tabular-nums ${
                              isSoldOut
                                ? 'bg-rose-500/15 text-rose-300'
                                : item.stockQuantity <= 5
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-[#22C55E]/15 text-[#86EFAC]'
                            }`}
                          >
                            {item.stockQuantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#948CB3] tabular-nums">
                          {item.prepTimeMins}m
                        </td>
                        <td className="py-3 px-4 text-center space-x-1">
                          <button
                            onClick={() => handleRestock(item.id, 10)}
                            className="px-2 py-1 rounded bg-[#231F36] border border-[#332D4F] hover:border-[#F25C2A] text-[11px] font-bold"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => handleRestock(item.id, 25)}
                            className="px-2 py-1 rounded bg-[#231F36] border border-[#332D4F] hover:border-[#F25C2A] text-[11px] font-bold"
                          >
                            +25
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-lg bg-[#231F36] border border-[#332D4F] text-sky-400"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteMenuItem(item.id, item.name)}
                            className="p-1.5 rounded-lg bg-[#231F36] border border-[#332D4F] text-rose-400"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: DAILY SALES ANALYTICS */}
        {activeTab === 'analytics' && (() => {
          const collectedRevenue = orders
            .filter((o) => o.status === 'collected')
            .reduce((s, o) => s + o.totalAmount, 0);
          const pendingRevenue = todayRevenue - collectedRevenue;
          const avgOrder = orders.length ? Math.round(todayRevenue / orders.length) : 0;
          const collectedCount = orders.filter((o) => o.status === 'collected').length;
          const preparingCount = orders.filter((o) => o.status === 'preparing').length;
          const receivedCount = orders.filter((o) => o.status === 'received').length;

          const itemTotals: Record<string, { name: string; qty: number; rev: number }> = {};
          const catTotals: Record<string, number> = {
            Snacks: 0,
            'Quick Meals': 0,
            Beverages: 0,
            Combos: 0,
          };

          orders.forEach((ord) => {
            ord.items.forEach((it) => {
              if (!itemTotals[it.name]) itemTotals[it.name] = { name: it.name, qty: 0, rev: 0 };
              itemTotals[it.name].qty += it.quantity;
              itemTotals[it.name].rev += it.price * it.quantity;
              const m = menuItems.find((x) => x.id === it.id || x.name === it.name);
              const cat = m ? m.category : 'Snacks';
              catTotals[cat] = (catTotals[cat] || 0) + it.price * it.quantity;
            });
          });

          const topItems = Object.values(itemTotals).sort((a, b) => b.rev - a.rev).slice(0, 6);
          const maxItemRev = topItems[0]?.rev || 1;
          const maxCatRev = Math.max(1, ...Object.values(catTotals));

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold">Daily Sales Analytics</h3>
                  <p className="text-xs text-[#948CB3]">
                    Live revenue, top-selling dishes, and transaction ledger
                  </p>
                </div>
                <button
                  onClick={exportDailySalesCsv}
                  className="h-8 px-3 rounded-lg bg-[#F25C2A] hover:bg-[#D64516] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                    Total Revenue
                  </div>
                  <div className="text-2xl font-extrabold text-[#22C55E] tabular-nums mt-1">
                    ₹{todayRevenue}
                  </div>
                  <div className="text-[11px] text-[#948CB3] mt-1 tabular-nums">
                    Collected ₹{collectedRevenue} · Pending ₹{pendingRevenue}
                  </div>
                </div>

                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                    Total Orders
                  </div>
                  <div className="text-2xl font-extrabold tabular-nums mt-1">{orders.length}</div>
                  <div className="text-[11px] text-[#948CB3] mt-1 tabular-nums">
                    Avg Ticket ₹{avgOrder}
                  </div>
                </div>

                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                    Fulfilled
                  </div>
                  <div className="text-2xl font-extrabold text-[#FDBA74] tabular-nums mt-1">
                    {collectedCount}/{orders.length}
                  </div>
                  <div className="text-[11px] text-[#948CB3] mt-1 tabular-nums">
                    {readyCount} Ready · {preparingCount} Prep · {receivedCount} New
                  </div>
                </div>

                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#948CB3]">
                    Menu Health
                  </div>
                  <div className="text-2xl font-extrabold text-sky-400 tabular-nums mt-1">
                    {menuItems.filter((m) => m.stockQuantity > 0 && m.isAvailable).length}/
                    {menuItems.length}
                  </div>
                  <div className="text-[11px] text-[#948CB3] mt-1">Dishes in stock</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#D4CEE8]">
                    Top Selling Dishes
                  </h4>
                  {topItems.length === 0 ? (
                    <p className="text-xs text-[#948CB3]">No order data recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {topItems.map((it) => (
                        <div key={it.name}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-bold">{it.name}</span>
                            <span className="text-[#948CB3] tabular-nums">
                              {it.qty} sold · <strong className="text-white">₹{it.rev}</strong>
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#12101C] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#F25C2A]"
                              style={{ width: `${Math.round((it.rev / maxItemRev) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#D4CEE8]">
                    Category Revenue Breakdown
                  </h4>
                  <div className="space-y-3">
                    {Object.entries(catTotals).map(([cat, rev]) => (
                      <div key={cat}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-bold">{cat}</span>
                          <span className="font-bold text-[#86EFAC] tabular-nums">₹{rev}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#12101C] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#22C55E]"
                            style={{ width: `${Math.round((rev / maxCatRev) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-xl overflow-x-auto">
                <div className="px-4 py-3 border-b border-[#332D4F] flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#D4CEE8]">
                    Recent Transactions
                  </h4>
                  <span className="text-[11px] text-[#948CB3] tabular-nums">
                    {orders.length} total
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12101C] text-[#948CB3] font-bold border-b border-[#332D4F]">
                    <tr>
                      <th className="py-2.5 px-4">Token</th>
                      <th className="py-2.5 px-4">Student</th>
                      <th className="py-2.5 px-4">Items</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#332D4F]/60">
                    {orders.slice(0, 15).map((o) => (
                      <tr key={o.id}>
                        <td className="py-2.5 px-4 font-mono font-bold">#{o.tokenNumber}</td>
                        <td className="py-2.5 px-4">
                          {o.userName}{' '}
                          <span className="font-mono text-[11px] text-[#948CB3]">{o.uniqueCode}</span>
                        </td>
                        <td className="py-2.5 px-4 text-[#D4CEE8]">
                          {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </td>
                        <td className="py-2.5 px-4 uppercase text-[10px] font-bold">
                          <span className="px-2 py-0.5 rounded bg-[#231F36] text-[#FDBA74]">
                            {o.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold tabular-nums">
                          ₹{o.totalAmount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </main>

      {/* ADD ITEM MODAL */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#332D4F]">
              <h3 className="text-sm font-extrabold">Add New Menu Item</h3>
              <button onClick={() => setShowAddItemModal(false)} className="text-[#948CB3]">
                <X className="w-4 h-4" />
              </button>
            </div>
            {addItemError && (
              <p className="text-xs p-2 rounded-lg bg-rose-500/15 text-rose-300">{addItemError}</p>
            )}
            <form onSubmit={handleCreateMenuItem} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Item Name (e.g. Masala Dosa)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={newItemCategory}
                  onChange={(e: any) => setNewItemCategory(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-2.5 text-xs"
                >
                  <option value="Snacks">Snacks</option>
                  <option value="Quick Meals">Quick Meals</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Combos">Combos</option>
                </select>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Price (₹)"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="Initial Stock"
                  value={newItemStock}
                  onChange={(e) => setNewItemStock(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Prep Mins"
                  value={newItemPrepTime}
                  onChange={(e) => setNewItemPrepTime(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Description (optional)"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="flex-1 h-9 rounded-lg bg-[#231F36] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 rounded-lg bg-[#22C55E] text-[#052E16] text-xs font-extrabold"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ITEM MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#332D4F]">
              <h3 className="text-sm font-extrabold">Modify Menu Item</h3>
              <button onClick={() => setEditingItem(null)} className="text-[#948CB3]">
                <X className="w-4 h-4" />
              </button>
            </div>
            {editItemError && (
              <p className="text-xs p-2 rounded-lg bg-rose-500/15 text-rose-300">{editItemError}</p>
            )}
            <form onSubmit={handleUpdateMenuItem} className="space-y-3">
              <input
                type="text"
                required
                value={editItemName}
                onChange={(e) => setEditItemName(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={editItemCategory}
                  onChange={(e: any) => setEditItemCategory(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-2.5 text-xs"
                >
                  <option value="Snacks">Snacks</option>
                  <option value="Quick Meals">Quick Meals</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Combos">Combos</option>
                </select>
                <input
                  type="number"
                  min="1"
                  required
                  value={editItemPrice}
                  onChange={(e) => setEditItemPrice(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="0"
                  required
                  value={editItemStock}
                  onChange={(e) => setEditItemStock(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  value={editItemPrepTime}
                  onChange={(e) => setEditItemPrepTime(e.target.value)}
                  className="h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
                />
              </div>
              <input
                type="text"
                value={editItemDesc}
                onChange={(e) => setEditItemDesc(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs"
              />
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#12101C] border border-[#332D4F] text-xs font-semibold">
                <span>Available for Ordering</span>
                <input
                  type="checkbox"
                  checked={editItemAvailable}
                  onChange={(e) => setEditItemAvailable(e.target.checked)}
                  className="w-4 h-4 accent-[#22C55E]"
                />
              </label>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 h-9 rounded-lg bg-[#231F36] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 rounded-lg bg-[#F25C2A] text-white text-xs font-extrabold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET DAILY TOKENS MODAL */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-base font-extrabold">Reset daily tokens to #1?</h3>
            <p className="text-xs text-[#948CB3]">
              Clears today&apos;s active orders from Kitchen & TV Board and starts tokens at{' '}
              <strong className="font-mono text-[#FDBA74]">#1</strong>.
            </p>
            {resetSuccessMsg ? (
              <div className="p-2.5 rounded-lg bg-[#22C55E]/15 text-[#86EFAC] text-xs font-bold text-center">
                {resetSuccessMsg}
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResetModal(false)}
                  className="flex-1 h-9 rounded-lg bg-[#231F36] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  disabled={isResettingTokens}
                  onClick={handleResetDailyTokens}
                  className="flex-1 h-9 rounded-lg bg-[#F25C2A] text-white text-xs font-extrabold"
                >
                  {isResettingTokens ? 'Resetting...' : 'Reset to #1'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHANGE MASTER PIN MODAL */}
      {showPinChangeModal && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Change Master PIN</h3>
              <button onClick={() => setShowPinChangeModal(false)} className="text-[#948CB3]">
                <X className="w-4 h-4" />
              </button>
            </div>
            {pinChangeMsg && (
              <p
                className={`text-xs p-2 rounded-lg text-center ${
                  pinChangeMsg.isError ? 'bg-rose-500/15 text-rose-300' : 'bg-[#22C55E]/15 text-[#86EFAC]'
                }`}
              >
                {pinChangeMsg.text}
              </p>
            )}
            <form onSubmit={handleChangePin} className="space-y-3">
              <input
                type="password"
                required
                placeholder="Current PIN"
                value={currentPinInput}
                onChange={(e) => setCurrentPinInput(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs font-mono"
              />
              <input
                type="password"
                required
                placeholder="New PIN (4+ digits)"
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                className="w-full h-9 bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-lg px-3 text-xs font-mono"
              />
              <button
                type="submit"
                className="w-full h-9 rounded-lg bg-[#F25C2A] text-white text-xs font-extrabold"
              >
                Update PIN
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PICKUP PIN VERIFICATION MODAL */}
      {verifyingOrderId && (
        <div className="fixed inset-0 z-50 bg-[#12101C]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191626] border-[1.5px] border-[#332D4F] rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                  Handover Verification
                </div>
                <h3 className="text-base font-extrabold">Enter 4-Digit Pickup PIN</h3>
              </div>
              <button onClick={() => setVerifyingOrderId(null)} className="text-[#948CB3]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {pinError && (
              <p className="text-xs text-rose-300 bg-rose-500/15 p-2 rounded-lg text-center font-semibold">
                {pinError}
              </p>
            )}

            <form onSubmit={handleVerifyPin} className="space-y-3">
              <input
                type="text"
                maxLength={4}
                autoFocus
                placeholder="4821"
                value={inputPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setInputPin(val);
                  if (val.length === 4) submitVerifyPin(val);
                }}
                className="w-full text-center tracking-[0.3em] text-2xl font-mono font-extrabold bg-[#12101C] border-[1.5px] border-[#332D4F] rounded-xl py-2.5 text-white focus:outline-none focus:border-[#22C55E]"
              />

              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const next = (inputPin + d).slice(0, 4);
                      setInputPin(next);
                      if (next.length === 4) submitVerifyPin(next);
                    }}
                    className="h-10 rounded-lg bg-[#231F36] border border-[#332D4F] font-mono font-bold text-base"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setInputPin('')}
                  className="h-10 rounded-lg bg-[#231F36] border border-[#332D4F] text-xs font-bold text-[#948CB3]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = (inputPin + '0').slice(0, 4);
                    setInputPin(next);
                    if (next.length === 4) submitVerifyPin(next);
                  }}
                  className="h-10 rounded-lg bg-[#231F36] border border-[#332D4F] font-mono font-bold text-base"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setInputPin((p) => p.slice(0, -1))}
                  className="h-10 rounded-lg bg-[#231F36] border border-[#332D4F] text-xs font-bold text-[#948CB3]"
                >
                  Del
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#22C55E] text-[#052E16] font-extrabold text-xs"
              >
                Confirm Handover
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
