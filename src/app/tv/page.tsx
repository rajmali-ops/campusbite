'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, Volume2, VolumeX, Maximize, ChefHat, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Order } from '@/types';
import { syncBus } from '@/lib/syncChannel';
import { playOrderReadyChime } from '@/lib/audioChime';
import { CanteenMascot } from '@/components/DishIllustration';

export default function PublicTvDisplayPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const prevReadyTokensRef = useRef<number[]>([]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        const activeOrders = data.orders.filter((o: Order) => o.status !== 'collected');
        setOrders(activeOrders);

        const currentReadyTokens = activeOrders
          .filter((o: Order) => o.status === 'ready')
          .map((o: Order) => o.tokenNumber);

        const newlyReady = currentReadyTokens.filter(
          (t: number) => !prevReadyTokensRef.current.includes(t)
        );

        if (newlyReady.length > 0 && prevReadyTokensRef.current.length > 0) {
          playOrderReadyChime();
          try {
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.4 },
            });
          } catch {}
        }

        prevReadyTokensRef.current = currentReadyTokens;
      }
    } catch (err) {
      console.error('Failed to fetch orders on TV display:', err);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 3000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  useEffect(() => {
    const unsub = syncBus.subscribe((msg) => {
      if (msg.type === 'ORDER_CREATED' || msg.type === 'ORDER_STATUS_CHANGED') {
        fetchOrders();
      }
    });
    return () => unsub();
  }, [fetchOrders]);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen().catch((err) => {
        console.error('Error attempting to exit fullscreen:', err);
      });
    }
  };

  const handleEnableAudio = () => {
    playOrderReadyChime();
    setHasInteracted(true);
    setAudioEnabled(true);
  };

  const preparingOrders = orders.filter(
    (o) => o.status === 'received' || o.status === 'preparing'
  );
  const readyOrders = orders.filter((o) => o.status === 'ready');

  return (
    <div
      onClick={() => {
        if (!hasInteracted) handleEnableAudio();
      }}
      className="min-h-screen bg-[#12101C] text-[#F8F5FF] flex flex-col select-none overflow-hidden"
    >
      {/* Header */}
      <header className="bg-[#191626] border-b-[1.5px] border-[#332D4F] px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFF0EA] border-[1.5px] border-[#F25C2A] flex items-center justify-center">
            <CanteenMascot size={28} />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight flex items-center gap-3">
              CAMPUSBITE · CANTEEN DEPARTMENT
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#22C55E]/15 text-[#86EFAC] border border-[#22C55E]/35 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                LIVE
              </span>
            </h1>
            <p className="text-xs text-[#948CB3]">Dining Hall HDMI Token Dispatch Board</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-lg font-extrabold text-[#FDBA74] bg-[#12101C] px-4 py-2 rounded-xl border-[1.5px] border-[#332D4F] tabular-nums">
            <Clock className="w-4 h-4 text-[#948CB3]" />
            <span>{currentTime}</span>
          </div>

          <button
            onClick={handleEnableAudio}
            className={`p-2.5 rounded-xl border-[1.5px] transition ${
              audioEnabled
                ? 'bg-[#22C55E]/15 border-[#22C55E]/35 text-[#86EFAC]'
                : 'bg-[#231F36] border-[#332D4F] text-[#948CB3]'
            }`}
            title="Toggle / Test Audio Chime"
          >
            {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          <button
            onClick={toggleFullScreen}
            className="p-2.5 rounded-xl bg-[#231F36] hover:bg-[#2C2745] text-white border-[1.5px] border-[#332D4F] transition"
            title="Toggle Fullscreen Mode"
          >
            <Maximize className="w-5 h-5" />
          </button>
        </div>
      </header>

      {!hasInteracted && (
        <div className="bg-[#F25C2A]/15 border-b border-[#F25C2A]/35 py-1.5 px-4 text-center text-xs text-[#FDBA74] font-semibold">
          Click anywhere once to enable HDMI audio chimes for ready orders.
        </div>
      )}

      {/* Split Columns */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 p-6 overflow-hidden">
        {/* Preparing */}
        <section className="bg-[#191626] rounded-2xl border-[1.5px] border-[#332D4F] p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b-[1.5px] border-[#332D4F] shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F25C2A]/15 border border-[#F25C2A]/35 text-[#FDBA74] flex items-center justify-center">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#FDBA74]">NOW PREPARING</h2>
                <p className="text-xs text-[#948CB3]">Orders cooking in Canteen Kitchen</p>
              </div>
            </div>
            <span className="font-mono text-2xl font-extrabold text-[#D4CEE8] bg-[#12101C] px-4 py-1 rounded-xl border-[1.5px] border-[#332D4F] tabular-nums">
              {preparingOrders.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto mt-5 pr-1">
            {preparingOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#948CB3] space-y-2">
                <ChefHat className="w-10 h-10 opacity-35" />
                <p className="text-sm font-semibold">All orders prepared</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {preparingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-[#231F36] rounded-2xl border-[1.5px] border-[#F25C2A]/45 p-5 text-center flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#948CB3] block mb-1">Token</span>
                      <span className="text-5xl font-extrabold text-[#FDBA74] font-mono tabular-nums block">
                        #{ord.tokenNumber}
                      </span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#332D4F] flex items-center justify-between text-xs text-[#948CB3]">
                      <span className="font-mono text-[11px]">{ord.uniqueCode}</span>
                      <span className="text-[#FDBA74] font-bold text-[11px]">
                        {ord.status === 'received' ? 'Queued' : 'Cooking'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Ready */}
        <section className="bg-[#14532D]/20 rounded-2xl border-[1.5px] border-[#22C55E]/50 p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b-[1.5px] border-[#22C55E]/35 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#86EFAC] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#86EFAC]">READY FOR PICKUP</h2>
                <p className="text-xs text-[#86EFAC]/75">Quote your 4-digit PIN at Counter #1</p>
              </div>
            </div>
            <span className="font-mono text-2xl font-extrabold text-[#86EFAC] bg-[#052E16]/60 px-4 py-1 rounded-xl border border-[#22C55E]/35 tabular-nums">
              {readyOrders.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto mt-5 pr-1">
            {readyOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#948CB3] space-y-2">
                <CheckCircle2 className="w-10 h-10 opacity-35" />
                <p className="text-sm font-semibold">No ready orders waiting</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {readyOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-[#14532D]/45 rounded-2xl border-2 border-[#22C55E] p-5 text-center flex flex-col justify-between shadow-lg"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-[#86EFAC] uppercase tracking-wider block mb-1">
                        Ready
                      </span>
                      <span className="text-5xl font-extrabold text-white font-mono tabular-nums block">
                        #{ord.tokenNumber}
                      </span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#22C55E]/30 flex items-center justify-between text-xs text-[#86EFAC]">
                      <span className="font-mono font-bold">{ord.uniqueCode}</span>
                      <span className="text-[11px] bg-[#22C55E]/20 px-2 py-0.5 rounded font-bold">
                        Counter 1
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-[#191626] border-t-[1.5px] border-[#332D4F] px-6 py-2.5 flex items-center justify-between text-xs text-[#948CB3] shrink-0">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-ping" />
          When your token appears green, collect at Counter #1 with your 4-digit Pickup PIN
        </span>
        <span className="font-mono text-[11px]">CampusBite · Canteen Department</span>
      </footer>
    </div>
  );
}
