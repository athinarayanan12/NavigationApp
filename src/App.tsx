/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Navigation, 
  MapPin, 
  Volume2, 
  VolumeX, 
  Bell, 
  BellOff, 
  History, 
  Compass,
  Info,
  ShieldAlert,
  Loader2,
  Trophy,
  LayoutGrid,
  Radio,
  Clock,
  Signal
} from 'lucide-react';
import { getNearbyLandmarks, Landmark } from './services/geminiService';

export default function App() {
  const [coords, setCoords] = useState<{lat: number, lng: number} | null>(null);
  const [speed, setSpeed] = useState<number>(0);
  const [landmarks, setLandmarks] = useState<Landmark[]>([]);
  const [history, setHistory] = useState<Landmark[]>([]);
  const [isDriving, setIsDriving] = useState(false);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(true);
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));

  const lastFetchRef = useRef<number>(0);
  const MIN_FETCH_INTERVAL = 60000;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const requestPermissions = async () => {
    if ('Notification' in window) {
      await Notification.requestPermission();
      setIsNotificationsEnabled(Notification.permission === 'granted');
    }
  };

  const speak = useCallback((text: string) => {
    if (!isSpeechEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }, [isSpeechEnabled]);

  const notify = useCallback((landmark: Landmark) => {
    if (!isNotificationsEnabled || Notification.permission !== 'granted') return;
    new Notification(`Passing: ${landmark.name}`, {
      body: landmark.description
    });
  }, [isNotificationsEnabled]);

  const checkLandmarks = useCallback(async (lat: number, lng: number) => {
    const now = Date.now();
    if (now - lastFetchRef.current < MIN_FETCH_INTERVAL) return;
    
    setLoading(true);
    lastFetchRef.current = now;
    
    try {
      const newLandmarks = await getNearbyLandmarks(lat, lng);
      if (newLandmarks.length > 0) {
        setLandmarks(newLandmarks);
        const top = newLandmarks[0];
        notify(top);
        speak(`Coming up on your drive: ${top.name}. ${top.fact}`);
        
        setHistory(prev => {
          const names = new Set(prev.map(l => l.name));
          const filtered = newLandmarks.filter(l => !names.has(l.name));
          return [...filtered, ...prev].slice(0, 20);
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [notify, speak]);

  useEffect(() => {
    if (!isDriving) {
      setCoords(null);
      setSpeed(0);
      return;
    }

    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, speed: gpsSpeed } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        setSpeed(gpsSpeed ? Math.round(gpsSpeed * 3.6) : 0);
        checkLandmarks(latitude, longitude);
      },
      (err) => {
        setError(err.message);
        setIsDriving(false);
      },
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isDriving, checkLandmarks]);

  return (
    <div className="flex h-screen w-full bg-[#09090b] text-zinc-100 font-sans overflow-hidden" id="sleek_root">
      {/* System Sidebar (Android Auto Style) */}
      <aside className="w-20 bg-[#121214] border-r border-zinc-800 flex flex-col items-center py-8 space-y-12">
        <div className="w-10 h-10 bg-zinc-700 rounded-full flex items-center justify-center">
          <div className="w-4 h-4 bg-white rounded-sm"></div>
        </div>
        <div className="space-y-10 flex flex-col items-center">
          <Navigation className="w-8 h-8 text-blue-500" />
          <LayoutGrid className="w-8 h-8 text-zinc-500" />
          <Radio className="w-8 h-8 text-zinc-500" />
        </div>
        <div className="mt-auto">
          <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-900/20">
            <Volume2 className="w-6 h-6 text-white" />
          </div>
        </div>
      </aside>

      {/* Main Display Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Status Bar */}
        <header className="h-16 px-8 flex justify-between items-center bg-zinc-900/30 backdrop-blur-md border-b border-zinc-800/50">
          <div className="flex items-center space-x-4">
            <span className="text-2xl font-semibold">{currentTime}</span>
            <span className="text-zinc-500 text-lg">|</span>
            <span className="text-zinc-400 font-medium tracking-tight">
              {isDriving ? 'Discovery Mode Active' : 'Ready to Drive'}
            </span>
          </div>
          <div className="flex items-center space-x-6 text-zinc-400">
            {loading && <Loader2 className="w-5 h-5 animate-spin text-blue-500" />}
            <Signal className="w-6 h-6" />
            <span className="text-lg font-medium">LTE</span>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-8 grid grid-cols-12 gap-6 overflow-hidden">
          
          {/* Map / Speed Zone */}
          <div className="col-span-7 bg-[#1c1c1f] rounded-[32px] relative overflow-hidden border border-zinc-800 flex flex-col items-center justify-center shadow-inner">
            {/* Map Decoration */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-[800px] h-1 border-t-2 border-zinc-500 rotate-45"></div>
              <div className="absolute top-1/2 left-0 w-full h-1 border-t-2 border-zinc-500 -rotate-12"></div>
              <div className="absolute top-0 left-1/3 h-full w-1 border-l-2 border-zinc-500"></div>
            </div>

            {/* Central HUD */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-9xl font-mono font-bold tracking-tighter text-white" id="speed_value">{speed}</span>
                <span className="text-2xl font-mono text-zinc-500 uppercase">km/h</span>
              </div>
              
              <button 
                onClick={() => {
                  if (!isDriving) requestPermissions();
                  setIsDriving(!isDriving);
                }}
                className={`px-12 py-5 rounded-full font-bold text-lg uppercase tracking-widest transition-all duration-300 flex items-center gap-3 shadow-2xl ${
                  isDriving 
                  ? 'bg-zinc-800 text-red-500 border-2 border-red-500/30' 
                  : 'bg-blue-600 text-white hover:bg-blue-500 active:scale-95'
                }`}
                id="drive_action"
              >
                {isDriving ? <Compass className="animate-spin-slow" /> : <Navigation />}
                {isDriving ? 'Stop Drive' : 'Start Drive'}
              </button>
            </div>

            {/* Current Context Bar */}
            {coords && (
              <div className="absolute bottom-6 left-6 bg-zinc-900/80 backdrop-blur-xl px-6 py-4 rounded-2xl border border-zinc-700/50 shadow-2xl">
                <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Current Coordinates</p>
                <p className="text-lg font-mono font-bold text-blue-400">
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </p>
              </div>
            )}
          </div>

          {/* Right Panel: Discovery & Settings */}
          <div className="col-span-5 flex flex-col space-y-6 overflow-hidden">
            
            {/* Active Landmark / Discovery Card */}
            <div className="flex-1 bg-zinc-900 border-2 border-blue-500/30 rounded-[32px] p-8 flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center space-x-3 mb-6">
                <div className={`w-3 h-3 rounded-full ${isDriving ? 'bg-blue-500 animate-pulse' : 'bg-zinc-700'}`}></div>
                <span className="text-blue-400 font-bold tracking-widest text-xs uppercase">Nearby Discovery</span>
              </div>
              
              <div className="flex-1 overflow-y-auto no-scrollbar">
                <AnimatePresence mode="wait">
                  {landmarks.length > 0 ? (
                    <motion.div
                      key={landmarks[0].name}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="space-y-4"
                    >
                      <h2 className="text-4xl font-bold leading-tight tracking-tight uppercase">{landmarks[0].name}</h2>
                      <p className="text-zinc-400 text-xl leading-relaxed">
                        {landmarks[0].description}
                      </p>
                      
                      <div className="mt-8 p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                        <div className="flex items-center gap-2 mb-2 text-blue-400">
                          <Info size={16} />
                          <span className="text-[10px] uppercase font-bold tracking-widest">Driver Fact</span>
                        </div>
                        <p className="text-sm italic text-zinc-300">{landmarks[0].fact}</p>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                      <MapPin size={64} className="mb-4" />
                      <p className="text-xl">Discovering local gems as you drive...</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-4 mt-8">
                <button 
                  onClick={() => setIsSpeechEnabled(!isSpeechEnabled)}
                  className={`py-5 rounded-2xl flex flex-col items-center justify-center transition-all ${
                    isSpeechEnabled ? 'bg-zinc-800 text-white' : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                  }`}
                >
                  {isSpeechEnabled ? <Volume2 className="mb-2" /> : <VolumeX className="mb-2" />}
                  <span className="text-xs font-bold uppercase tracking-widest">Listen</span>
                </button>
                <button 
                   onClick={() => setIsNotificationsEnabled(!isNotificationsEnabled)}
                   className={`py-5 rounded-2xl flex flex-col items-center justify-center transition-all ${
                    isNotificationsEnabled ? 'bg-blue-600 text-white' : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                  }`}
                >
                  {isNotificationsEnabled ? <Bell className="mb-2" /> : <BellOff className="mb-2" />}
                  <span className="text-xs font-bold uppercase tracking-widest">Alerts</span>
                </button>
              </div>
            </div>

            {/* Secondary Discovery Bar */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-[28px] p-6 flex justify-between items-center shadow-xl">
              <div className="flex items-center space-x-4">
                <div className="bg-zinc-800 p-3 rounded-full">
                  <Clock className="w-6 h-6 text-zinc-400" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Sightings to Date</p>
                  <p className="text-xl font-bold">{history.length}</p>
                </div>
              </div>
              <button 
                onClick={() => setHistory([])}
                className="text-zinc-500 font-bold px-4 py-2 hover:text-zinc-300 text-xs tracking-widest uppercase"
              >
                Reset
              </button>
            </div>
            
          </div>
        </main>
      </div>

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-x-0 bottom-0 p-8 glass border-t border-red-500/30 flex items-center justify-between z-[100]">
          <div className="flex items-center gap-4">
            <ShieldAlert className="text-red-500 w-8 h-8" />
            <div>
              <p className="font-bold text-red-500">SYSTEM ERROR</p>
              <p className="text-sm text-zinc-400">{error}</p>
            </div>
          </div>
          <button onClick={() => setError(null)} className="px-6 py-2 bg-red-500 text-white font-bold rounded-lg">DISMISS</button>
        </div>
      )}
    </div>
  );
}
