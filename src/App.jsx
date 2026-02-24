import React, { useState, useEffect } from 'react';
import {
  Users,
  CalendarCheck,
  Image as ImageIcon,
  Plus,
  Trash2,
  Check,
  Edit2,
  Share2,
  Info,
  Archive,
  RotateCcw,
  LayoutGrid,
  List,
  FileText,
  LayoutDashboard,
  TrendingUp,
  AlertTriangle,
  Swords,
  MessageSquare,
  ArrowUpDown,
  Star,
  Camera,
  UploadCloud,
  Crosshair,
  X,
  History,
  Lock,
  Unlock,
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';

const myFirebaseConfig = {
  apiKey: 'AIzaSyDEOBBkclSWyn4DDkL1zqIlaQ9MmON6v7o',
  authDomain: 'titanz-tracker.firebaseapp.com',
  projectId: 'titanz-tracker',
  storageBucket: 'titanz-tracker.firebasestorage.app',
  messagingSenderId: '791581616704',
  appId: '1:791581616704:web:6d62171651cae0d65bcda5',
  measurementId: 'G-H553L8Y450',
};

const getFirebaseConfig = () => {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    } catch (e) {
      return myFirebaseConfig;
    }
  }
  return myFirebaseConfig;
};

const firebaseConfig = getFirebaseConfig();
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rawAppId = typeof __app_id !== 'undefined' ? __app_id : 'titanz-s645';
const appId = String(rawAppId).replace(/\//g, '_');

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [playerTab, setPlayerTab] = useState('active');
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(true);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [players, setPlayers] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedPlayerHistory, setSelectedPlayerHistory] = useState(null);
  const [sortConfig, setSortConfig] = useState({
    key: 'rank',
    direction: 'desc',
  });

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== 'undefined' &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Auth Error:', error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !isAuthReady) return;
    const unsubPlayers = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'players'),
      (snapshot) => {
        const p = [];
        snapshot.forEach((doc) => p.push({ id: doc.id, ...doc.data() }));
        setPlayers(p);
      }
    );
    const unsubEvents = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'events'),
      (snapshot) => {
        const e = [];
        snapshot.forEach((doc) => e.push({ id: doc.id, ...doc.data() }));
        setEvents(
          e.sort((a, b) => String(b.date).localeCompare(String(a.date)))
        );
      }
    );
    return () => {
      unsubPlayers();
      unsubEvents();
    };
  }, [user, isAuthReady]);

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassword === 'admin123') {
      setIsReadOnly(false);
      setShowAdminModal(false);
      setAdminPassword('');
      setToastMessage('System Odblokowany');
    } else {
      setToastMessage('Błędne hasło!');
    }
    setTimeout(() => setToastMessage(''), 3000);
  };

  const getParticipationStats = (p) => {
    if (!events.length) return { allTime: 0 };
    let ea = 0,
      aa = 0;
    events.forEach((e) => {
      const parts = e.participants || [];
      const part = parts.includes(p.id);
      if (p.onVacation && !part) return;
      ea++;
      if (part) aa++;
    });
    return { allTime: ea === 0 ? 0 : Math.round((aa / ea) * 100) };
  };

  const [importText, setImportText] = useState('');
  const [parsedImport, setParsedImport] = useState([]);
  const handleImportTextChange = (t) => {
    setImportText(t);
    const lines = t.split('\n');
    const res = [];
    let r = 'R1';
    lines.forEach((l) => {
      let c = l.trim();
      if (c.length < 2) return;
      if (c.includes('👑')) r = 'R5';
      else if (c.includes('🛡️')) r = 'R4';
      else if (c.includes('⚔️')) r = 'R3';
      else if (c.includes('🌟')) r = 'R2';
      else if (c.includes('👤')) r = 'R1';
      else
        res.push({
          name: c,
          rank: r,
          isDuplicate: players.some(
            (p) => String(p.name).toLowerCase() === c.toLowerCase()
          ),
        });
    });
    setParsedImport(res);
  };

  const handleConfirmImport = async () => {
    for (const p of parsedImport.filter((x) => !x.isDuplicate)) {
      const id =
        Date.now().toString() + Math.random().toString(36).substr(2, 5);
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'players', id),
        {
          id,
          name: p.name,
          rank: p.rank,
          status: 'active',
          joinDate: new Date().toISOString().split('T')[0],
          bp: '',
          kills: '',
          losses: '',
          onVacation: false,
          history: [],
        }
      );
    }
    setImportText('');
    setParsedImport([]);
    setActiveTab('players');
  };

  if (!isAuthReady)
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        Inicjalizacja...
      </div>
    );

  const activePlayers = players.filter((p) => p.status !== 'archived');
  const archivedPlayers = players.filter((p) => p.status === 'archived');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      {toastMessage && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 bg-blue-600 px-6 py-2 rounded-full z-50 shadow-xl">
          {String(toastMessage)}
        </div>
      )}
      <nav className="bg-slate-800 p-4 flex justify-between items-center border-b border-slate-700 sticky top-0 z-40">
        <h1 className="text-xl font-black tracking-tighter">TITANZ TRACKER</h1>
        <div className="flex gap-2">
          {['dashboard', 'players', 'events', 'import'].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-3 py-1.5 rounded-lg capitalize font-bold ${
                activeTab === t ? 'bg-blue-600 text-white' : 'text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
          {isReadOnly ? (
            <button
              onClick={() => setShowAdminModal(true)}
              className="bg-slate-700 px-3 py-1.5 rounded-lg ml-2"
            >
              <Lock size={16} />
            </button>
          ) : (
            <button
              onClick={() => setIsReadOnly(true)}
              className="bg-red-600 px-3 py-1.5 rounded-lg ml-2"
            >
              <Unlock size={16} />
            </button>
          )}
        </div>
      </nav>
      <main className="p-6 max-w-7xl mx-auto space-y-6">
        {activeTab === 'dashboard' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl">
              <h3 className="text-emerald-400 font-black mb-4 uppercase text-xs">
                TOP 5 GRACZY
              </h3>
              {players
                .sort(
                  (a, b) =>
                    getParticipationStats(b).allTime -
                    getParticipationStats(a).allTime
                )
                .slice(0, 5)
                .map((p, i) => (
                  <div
                    key={p.id}
                    className="flex justify-between p-3 bg-slate-900/40 rounded-xl mb-2"
                  >
                    <span className="font-bold text-slate-300">
                      #{i + 1} {p.name}
                    </span>
                    <span className="font-black text-emerald-400">
                      {getParticipationStats(p).allTime}%
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}
        {activeTab === 'players' && (
          <div className="bg-slate-800 rounded-3xl border border-slate-700 overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-slate-900 text-[10px] uppercase text-slate-500 font-black">
                <tr>
                  <th className="p-4">Gracz</th>
                  <th className="p-4 text-center">BP</th>
                  <th className="p-4 text-center">Udział %</th>
                  <th className="p-4 text-right">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {(playerTab === 'active' ? activePlayers : archivedPlayers).map(
                  (p) => (
                    <tr key={p.id} className="hover:bg-blue-600/5 group">
                      <td className="p-4 font-bold text-white">{p.name}</td>
                      <td className="p-4 text-center font-mono text-blue-400">
                        {Number(p.bp || 0).toLocaleString()}
                      </td>
                      <td className="p-4 text-center font-black text-emerald-400">
                        {getParticipationStats(p).allTime}%
                      </td>
                      <td className="p-4 text-right">
                        {!isReadOnly && (
                          <button
                            onClick={async () =>
                              await deleteDoc(
                                doc(
                                  db,
                                  'artifacts',
                                  appId,
                                  'public',
                                  'data',
                                  'players',
                                  p.id
                                )
                              )
                            }
                            className="text-red-400 p-2"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
        {activeTab === 'import' && !isReadOnly && (
          <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700">
            <h3 className="font-black mb-4 uppercase text-xs">
              Wklej listę z gry
            </h3>
            <textarea
              value={importText}
              onChange={(e) => handleImportTextChange(e.target.value)}
              className="w-full h-80 bg-slate-900 p-4 rounded-2xl border border-slate-700 outline-none text-slate-300 font-mono text-sm"
            />
            <button
              onClick={handleConfirmImport}
              className="w-full bg-blue-600 py-4 rounded-2xl font-black mt-4"
            >
              DODAJ DO BAZY
            </button>
          </div>
        )}
      </main>
      {showAdminModal && (
        <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl w-full max-w-sm p-10 text-center">
            <h3 className="text-xl font-black mb-6">HASŁO ADMINA</h3>
            <form onSubmit={handleAdminLogin}>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full bg-slate-900 p-4 rounded-2xl border border-slate-700 text-center text-2xl font-black mb-6"
                autoFocus
              />
              <button
                type="submit"
                className="w-full bg-blue-600 py-4 rounded-2xl font-black"
              >
                ODBLOKUJ
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
