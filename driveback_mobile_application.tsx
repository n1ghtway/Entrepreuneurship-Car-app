import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('cam');
  const [isRecording, setIsRecording] = useState(true);
  const [recSeconds, setRecSeconds] = useState(0);
  const [speed, setSpeed] = useState(52);
  const [gSensor, setGSensor] = useState('0.1 g');
  const [clips, setClips] = useState([
    { id: 1, time: 'Aujourd’hui 08:12', label: 'Auto-sauvegardé · impact détecté', locked: true },
    { id: 2, time: 'Hier 18:40', label: 'Sauvegardé manuellement', locked: true }
  ]);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [showSOS, setShowSOS] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const videoRef = useRef(null);

  const [maintenanceItems, setMaintenanceItems] = useState([
    { id: 0, title: 'Vidange moteur', status: 'Dans ~1 200 km', badge: 'soon', badgeText: 'Bientôt', desc: 'L\'huile usée use le moteur. Programmez une visite d\'ici un mois pour étaler les coûts.', minPrice: 60, maxPrice: 90, quote: '', result: null },
    { id: 1, title: 'Vérification batterie', status: 'Sous 2 semaines', badge: 'soon', badgeText: 'Bientôt', desc: 'Les batteries anciennes lâchent souvent par temps froid. Un test rapide coûte généralement peu.', minPrice: 0, maxPrice: 20, quote: '', result: null },
    { id: 2, title: 'Pression des pneus', status: 'Vérifié il y a 5 jours', badge: 'ok', badgeText: 'OK', desc: 'Rien à faire pour le moment. Prochain rappel dans 3 semaines.', minPrice: 0, maxPrice: 5, quote: '', result: null },
    { id: 3, title: 'Contrôle technique', status: 'Dans 3 semaines', badge: 'now', badgeText: 'Réserver', desc: 'La date limite approche. Réservez un créneau dès maintenant pour éviter une amende.', minPrice: 80, maxPrice: 100, quote: '', result: null }
  ]);
  const [openMaintenanceId, setOpenMaintenanceId] = useState(null);

  const [tripSeconds, setTripSeconds] = useState(47 * 60);
  const [fatigueLimitHours, setFatigueLimitHours] = useState('120');
  const fatigueLimitSec = parseInt(fatigueLimitHours) * 60;

  // Active la caméra frontale/arrière du téléphone si disponible
  useEffect(() => {
    let streamObj = null;
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' }, 
          audio: false 
        });
        streamObj = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraActive(true);
      } catch (err) {
        console.warn("Caméra non accessible, utilisation du mode simulé.", err);
        setCameraError("Caméra non disponible (permissions refusées ou absente). Mode simulation actif.");
        setCameraActive(false);
      }
    }
    setupCamera();

    return () => {
      if (streamObj) {
        streamObj.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (isRecording) {
        setRecSeconds(prev => prev + 1);
      }
      setTripSeconds(prev => prev + 1);

      setSpeed(prev => {
        const delta = Math.floor(Math.random() * 7) - 3;
        return Math.max(40, Math.min(62, prev + delta));
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatFatigueTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    return `${h} h ${m} min`;
  };

  const handleSimulateImpact = () => {
    if (!isRecording) {
      showToast('Veuillez démarrer l\'enregistrement d\'abord');
      return;
    }
    setGSensor('3.8 g');
    const now = new Date();
    const timeStr = `Aujourd’hui ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setClips(prev => [{ id: Date.now(), time: timeStr, label: 'Auto-sauvegardé · impact détecté', locked: true }, ...prev]);
    showToast('Impact détecté · clip enregistré et verrouillé');
    setTimeout(() => {
      setGSensor('0.1 g');
    }, 2500);
  };

  const handleCheckQuote = (id) => {
    const item = maintenanceItems.find(i => i.id === id);
    const val = parseFloat(item.quote);
    if (isNaN(val)) {
      setMaintenanceItems(prev => prev.map(i => i.id === id ? { ...i, result: 'Veuillez entrer un montant valide.' } : i));
      return;
    }
    const maxFair = item.maxPrice * 1.15;
    if (val <= maxFair) {
      setMaintenanceItems(prev => prev.map(i => i.id === id ? { ...i, result: 'Prix équitable. Dans la fourchette habituelle.' } : i));
    } else {
      setMaintenanceItems(prev => prev.map(i => i.id === id ? { ...i, result: 'Supérieur à la moyenne. Demandez un devis détaillé.' } : i));
    }
  };

  return (
    <div className="w-screen h-screen m-0 p-0 overflow-hidden bg-[#f7f9f5] dark:bg-[#122221] font-['Manrope',system-ui,sans-serif] text-[#12302e] dark:text-[#cfe0dc] flex flex-col justify-between select-none">
      
      {/* App Header */}
      <header className="flex items-center gap-3 px-4 pt-3 pb-2 bg-transparent z-10 shrink-0">
        <div className="w-8 h-8 rounded-full bg-[#c9e84a] text-[#12302e] grid place-items-center font-extrabold text-sm shadow-sm">D</div>
        <b className="text-[17px] tracking-tight flex-1">driveback</b>
        <button 
          onClick={() => {
            setMicActive(true);
            showToast('Écoute… essayez “Naviguer vers la maison”');
            setTimeout(() => setMicActive(false), 3000);
          }}
          className={`w-8 h-8 rounded-full bg-white dark:bg-[#193230] border border-[#dfe5dc] dark:border-[#28504c] grid place-items-center transition ${micActive ? 'bg-[#c9e84a] text-[#12302e]' : ''}`}
          aria-label="Contrôle vocal"
        >
          <svg className="w-4 h-4 stroke-current fill-none stroke-[2] stroke-linecap-round" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
        </button>
        <div className="w-8 h-8 rounded-full bg-[#c9e84a] text-[#12302e] grid place-items-center text-xs font-extrabold shadow-sm">LC</div>
      </header>

      {/* Connection Bar */}
      <div className="mx-4 mb-2 bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-xl px-3 py-2 text-xs flex items-center gap-2 text-[#5d716d] dark:text-[#9fb5b1] shadow-sm shrink-0">
        <div className="w-2 h-2 rounded-full bg-[#2f9e6b] animate-pulse"></div>
        <span>Ancien téléphone connecté · iPhone 11 de Lucas</span>
      </div>

      {/* Main Content Area (Tabs) */}
      <main className="flex-1 overflow-y-auto px-4 pb-4 pt-1">

        {/* TAB 1: DASHCAM */}
        {activeTab === 'cam' && (
          <div className="space-y-3 animate-fadeIn">
            <h2 className="text-[22px] font-extrabold tracking-tight mt-1 mb-2">Dashcam</h2>
            
            {/* Live Camera Feed */}
            <div className="rounded-[18px] overflow-hidden relative bg-[#222] aspect-[16/10] shadow-md border border-[#dfe5dc] dark:border-[#274e4a]">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover"
              />

              {/* Si la caméra échoue, affichage d'un SVG de secours */}
              {!cameraActive && (
                <div className="absolute inset-0 bg-[#333] flex flex-col items-center justify-center p-4 text-center">
                  <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-label="Vue de la route" className="absolute inset-0 w-full h-full opacity-60">
                    <defs>
                      <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#6fa8d6"/>
                        <stop offset="1" stopColor="#dbe9f0"/>
                      </linearGradient>
                    </defs>
                    <rect width="320" height="200" fill="url(#sk)"/>
                    <rect y="95" width="320" height="105" fill="#b99a4e"/>
                    <path d="M0 95 L90 70 L130 95Z M320 95 L230 72 L190 95Z" fill="#7d8f55"/>
                    <polygon points="145,95 175,95 300,200 20,200" fill="#4b4f55"/>
                    <line x1="160" y1="97" x2="160" y2="200" stroke="#fff" strokeWidth="4" strokeDasharray="14 16"/>
                  </svg>
                  <span className="relative z-10 text-white text-xs bg-black/60 px-3 py-1.5 rounded-lg backdrop-blur-sm">
                    {cameraError || "Activation de la caméra..."}
                  </span>
                </div>
              )}

              {/* REC Chip */}
              <div className="absolute top-2.5 left-2.5 bg-black/75 text-white rounded-full px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 backdrop-blur-sm">
                <div className={`w-2 h-2 rounded-full bg-[#d64545] ${isRecording ? 'animate-ping' : 'opacity-40'}`}></div>
                <span>{isRecording ? `REC ${formatTime(recSeconds)}` : 'PAUSE'}</span>
              </div>

              {/* G-Sensor Chip */}
              <div className="absolute top-2.5 right-2.5 bg-black/75 text-white rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                G-sensor {gSensor}
              </div>

              {/* Speedometer Overlay Chip */}
              <div className="absolute bottom-2.5 left-2.5 bg-black/75 text-white rounded-xl px-3 py-1 font-extrabold text-[18px] backdrop-blur-sm flex items-baseline gap-1">
                <span>{speed}</span>
                <small className="text-[10px] font-semibold opacity-80">km/h</small>
              </div>
            </div>

            {/* Controls */}
            <div className="flex gap-2.5">
              <button 
                onClick={() => setIsRecording(!isRecording)}
                className="flex-1 bg-[#12302e] dark:bg-[#c9e84a] text-white dark:text-[#12302e] rounded-2xl p-3.5 font-bold text-sm text-left shadow hover:opacity-95 transition"
              >
                {isRecording ? 'Enregistrement' : 'En pause'}
                <small className="block font-normal opacity-75 text-[11px] mt-0.5">
                  {isRecording ? 'Appuyer pour arrêter' : 'Appuyer pour enregistrer'}
                </small>
              </button>
              <button 
                onClick={handleSimulateImpact}
                className="w-24 bg-[#c9e84a] dark:bg-[#1f3f3d] text-[#12302e] dark:text-[#cfe0dc] rounded-2xl font-bold text-xs p-2 text-center shadow hover:opacity-90 transition border border-transparent dark:border-[#32615c]"
              >
                Simuler impact<br/><span className="font-normal opacity-80 text-[10px]">démo</span>
              </button>
            </div>

            {/* SOS Emergency Button */}
            <button 
              onClick={() => setShowSOS(true)}
              className="w-full mt-1 bg-[#fdecec] dark:bg-[#3a1a1a] text-[#a02525] dark:text-[#ff8888] rounded-2xl p-3 font-bold text-[13px] border border-[#f5c6c6] dark:border-[#522222] shadow-sm hover:bg-[#fbd6d6] transition"
            >
              Urgence · appeler le 112 et partager ma position
            </button>

            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5d716d] dark:text-[#8ea4a0] pt-2">Clips sauvegardés</h3>
            
            {/* Clips List */}
            <div className="space-y-2">
              {clips.map(clip => (
                <div key={clip.id} className="bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-2xl p-3 flex items-center gap-3 shadow-sm">
                  <div className="w-11 h-8 rounded-lg bg-gradient-to-br from-[#9cc4de] to-[#6b7b73] shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <b className="text-[13px] block truncate">{clip.time}</b>
                    <span className="text-[#5d716d] dark:text-[#9fb5b1] text-[12px] block truncate">{clip.label}</span>
                  </div>
                  <span className="text-[11px] bg-[#f1f4ee] dark:bg-[#203c39] px-2 py-0.5 rounded-full shrink-0 font-medium">Verrouillé</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: NAVIGATION (Google Maps iframe integration) */}
        {activeTab === 'nav' && (
          <div className="space-y-3 animate-fadeIn">
            <h2 className="text-[22px] font-extrabold tracking-tight mt-1 mb-2">Navigation</h2>
            
            {/* Google Maps Embed Thumbnail */}
            <div 
              onClick={() => setIsMapFullscreen(true)}
              role="button" 
              tabIndex={0} 
              className="rounded-[18px] overflow-hidden relative bg-[#e9eee4] h-[220px] shadow-md border border-[#dfe5dc] dark:border-[#274e4a] cursor-pointer group"
            >
              <iframe 
                title="Google Maps Navigation"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2624.991625693759!2d2.3488!3d48.8534!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDjCsDUxJzEyLjIiTiAywrAyMCc1NS43IkU!5e0!3m2!1sfr!2sfr!4v1650000000000!5m2!1sfr!2sfr" 
                className="w-full h-full border-0 pointer-events-none" 
                allowFullScreen="" 
                loading="lazy"
              ></iframe>

              {/* Direction banner */}
              <div className="absolute left-2.5 top-2.5 right-[65px] bg-[#12302e] text-white rounded-xl px-3 py-2 text-[13px] font-bold shadow">
                Tournez à droite dans 300 m
                <small className="block font-normal opacity-75 text-[11px]">Boulevard Lundy · 12 min · 4.8 km</small>
              </div>

              {/* Speed limit sign */}
              <div className="absolute right-2.5 top-2.5 w-[46px] h-[46px] rounded-full bg-white border-4 border-[#d64545] text-[#12302e] grid place-items-center font-extrabold text-[16px] shadow">
                50
              </div>

              {/* REC Status */}
              <div className="absolute bottom-2.5 left-2.5 bg-black/75 text-white rounded-full px-2 py-0.5 text-[10px] font-semibold flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-[#d64545] animate-pulse"></div>
                <span>{formatTime(recSeconds)}</span>
              </div>

              {/* Expand prompt */}
              <div className="absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[10px] px-2 py-1 rounded-md backdrop-blur-sm group-hover:bg-black/80 transition">
                Plein écran
              </div>
            </div>

            {/* Speed Card */}
            <div className="bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-2xl p-3.5 flex items-center gap-4 shadow-sm">
              <div className="text-[34px] font-extrabold tracking-tighter">{speed}</div>
              <div className="text-[12px] text-[#5d716d] dark:text-[#9fb5b1]">
                km/h<br/>Limite 50 km/h
              </div>
            </div>

            {/* Speed Alert Box */}
            {speed > 50 && (
              <div className="bg-[#d64545] text-white rounded-2xl p-3 font-bold text-[13px] shadow-md animate-bounce">
                Ralentissez · la limite ici est de 50 km/h
              </div>
            )}

            {/* Offline Map Pill */}
            <div className="inline-flex items-center gap-2 bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-full px-3 py-1.5 text-xs shadow-sm">
              <div className="w-2 h-2 rounded-full bg-[#2f9e6b]"></div>
              <span>Carte Google Maps en direct</span>
            </div>
          </div>
        )}

        {/* TAB 3: MAINTENANCE */}
        {activeTab === 'mnt' && (
          <div className="space-y-3 animate-fadeIn">
            <h2 className="text-[22px] font-extrabold tracking-tight mt-1 mb-1">Maintenance</h2>
            <p className="text-[13px] text-[#5d716d] dark:text-[#9fb5b1] mb-2">
              Appuyez sur un élément pour une explication claire et une vérification de prix (estimations démo).
            </p>

            <div className="space-y-2.5">
              {maintenanceItems.map((item) => {
                const isOpen = openMaintenanceId === item.id;
                let badgeClass = 'bg-[#e0f3e8] text-[#1c6b47] dark:bg-[#163829] dark:text-[#66dca4]';
                if (item.badge === 'soon') badgeClass = 'bg-[#fdf0d0] text-[#855a00] dark:bg-[#3d3015] dark:text-[#ffd260]';
                if (item.badge === 'now') badgeClass = 'bg-[#fdecec] text-[#a02525] dark:bg-[#3a1a1a] dark:text-[#ff8888]';

                return (
                  <div key={item.id} className="bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-2xl p-3.5 shadow-sm transition">
                    <button 
                      onClick={() => setOpenMaintenanceId(isOpen ? null : item.id)}
                      className="w-full flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <div className="flex-1 min-w-0">
                        <b className="text-[14px] block truncate">{item.title}</b>
                        <span className="text-[12px] text-[#5d716d] dark:text-[#9fb5b1] block truncate">{item.status}</span>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${badgeClass}`}>
                        {item.badgeText}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-3 pt-3 border-t border-[#dfe5dc] dark:border-[#274e4a] text-[13px] leading-relaxed space-y-2.5 animate-fadeIn">
                        <p>{item.desc}</p>
                        <p className="font-bold">Prix habituel : €{item.minPrice}–{item.maxPrice}</p>
                        
                        <div className="bg-[#f7f9f5] dark:bg-[#122221] p-3 rounded-xl border border-[#dfe5dc] dark:border-[#274e4a]">
                          <span className="block text-xs font-semibold mb-1.5">Vous avez un devis de garage ?</span>
                          <div className="flex gap-2">
                            <input 
                              type="number" 
                              min="0" 
                              placeholder="€" 
                              value={item.quote}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMaintenanceItems(prev => prev.map(i => i.id === item.id ? { ...i, quote: val } : i));
                              }}
                              className="w-24 px-3 py-1.5 border border-[#dfe5dc] dark:border-[#274e4a] rounded-xl bg-white dark:bg-[#18302e] text-sm font-inherit focus:outline-none focus:ring-2 focus:ring-[#12302e]"
                            />
                            <button 
                              onClick={() => handleCheckQuote(item.id)}
                              className="bg-[#12302e] dark:bg-[#c9e84a] text-white dark:text-[#12302e] rounded-xl px-3 py-1.5 font-bold text-xs shadow hover:opacity-90 transition"
                            >
                              Est-ce équitable ?
                            </button>
                          </div>
                          {item.result && (
                            <div className={`mt-2 font-bold text-xs ${item.result.includes('Prix équitable') ? 'text-[#2f9e6b] dark:text-[#52d295]' : 'text-[#d64545]'}`}>
                              {item.result}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: TRIP / FATIGUE */}
        {activeTab === 'trip' && (
          <div className="space-y-4 animate-fadeIn flex flex-col items-center">
            <h2 className="text-[22px] font-extrabold tracking-tight mt-1 mb-0 self-start">Trajet</h2>
            
            {/* Circular Progress Ring */}
            <div className="relative w-[190px] h-[190px] my-1">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="95" cy="95" r="80" fill="none" stroke="#e3e9df" strokeWidth="12" />
                <circle 
                  cx="95" cy="95" r="80" fill="none" 
                  stroke="#12302e" 
                  strokeWidth="12" strokeLinecap="round" 
                  strokeDasharray={2 * Math.PI * 80}
                  strokeDashoffset={2 * Math.PI * 80 * (1 - Math.min(tripSeconds / fatigueLimitSec, 1))}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[36px] font-extrabold tracking-tight">{formatTime(tripSeconds)}</span>
                <small className="text-xs font-semibold text-[#5d716d] dark:text-[#9fb5b1]">temps de conduite</small>
              </div>
            </div>

            {/* Fatigue Alert */}
            {tripSeconds >= fatigueLimitSec && (
              <div className="w-full bg-[#e8a317] dark:bg-[#4a360f] text-[#2a1c00] dark:text-[#ffeaad] rounded-2xl p-3 font-semibold text-[13px] shadow-sm animate-pulse">
                <b>Il est temps de faire une pause.</b> Vous conduisez depuis {formatFatigueTime(tripSeconds)}. Prochaine aire de repos dans 4 km.
              </div>
            )}

            {/* Fatigue Interval Selector */}
            <div className="w-full bg-white dark:bg-[#18302e] border border-[#dfe5dc] dark:border-[#274e4a] rounded-2xl p-3.5 flex items-center justify-between text-[13px] shadow-sm">
              <span className="font-medium">Rappel de fatigue tous les</span>
              <select 
                value={fatigueLimitHours}
                onChange={(e) => setFatigueLimitHours(e.target.value)}
                className="px-3 py-1.5 border border-[#dfe5dc] dark:border-[#274e4a] rounded-xl bg-white dark:bg-[#122221] text-sm font-inherit focus:outline-none"
              >
                <option value="90">1 h 30</option>
                <option value="120">2 h</option>
                <option value="180">3 h</option>
              </select>
            </div>

            {/* Action Buttons */}
            <div className="w-full flex gap-2.5">
              <button 
                onClick={() => setTripSeconds(fatigueLimitSec - 300)}
                className="flex-1 bg-[#12302e] dark:bg-[#c9e84a] text-white dark:text-[#12302e] rounded-2xl p-3 font-bold text-xs text-left shadow transition"
              >
                Sauter (démo)
                <small className="block font-normal opacity-70 text-[10px] mt-0.5">Avancer à la limite</small>
              </button>
              <button 
                onClick={() => {
                  setTripSeconds(0);
                  showToast('Pause enregistrée · minuteur réinitialisé');
                }}
                className="w-32 bg-[#c9e84a] dark:bg-[#1f3f3d] text-[#12302e] dark:text-[#cfe0dc] rounded-2xl font-bold text-xs p-3 text-center shadow transition border border-transparent dark:border-[#32615c]"
              >
                Pause prise
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Bottom Tab Navigation Bar */}
      <nav className="flex border-t border-[#dfe5dc] dark:border-[#274e4a] bg-white dark:bg-[#152927] px-2 py-2 select-none shrink-0" role="tablist">
        <button 
          role="tab" 
          aria-selected={activeTab === 'cam'}
          onClick={() => setActiveTab('cam')}
          className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold transition ${activeTab === 'cam' ? 'bg-[#c9e84a] text-[#12302e]' : 'text-[#5d716d] dark:text-[#9fb5b1]'}`}
        >
          <svg className="w-5 h-5 stroke-current fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="12" rx="3"/><circle cx="12" cy="13" r="3"/></svg>
          Dashcam
        </button>
        <button 
          role="tab" 
          aria-selected={activeTab === 'nav'}
          onClick={() => setActiveTab('nav')}
          className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold transition ${activeTab === 'nav' ? 'bg-[#c9e84a] text-[#12302e]' : 'text-[#5d716d] dark:text-[#9fb5b1]'}`}
        >
          <svg className="w-5 h-5 stroke-current fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 24 24"><path d="M12 3l7 17-7-4-7 4z"/></svg>
          Navigation
        </button>
        <button 
          role="tab" 
          aria-selected={activeTab === 'mnt'}
          onClick={() => setActiveTab('mnt')}
          className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold transition ${activeTab === 'mnt' ? 'bg-[#c9e84a] text-[#12302e]' : 'text-[#5d716d] dark:text-[#9fb5b1]'}`}
        >
          <svg className="w-5 h-5 stroke-current fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 24 24"><path d="M14 6a4 4 0 0 0 4 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-1-2z"/></svg>
          Maintenance
        </button>
        <button 
          role="tab" 
          aria-selected={activeTab === 'trip'}
          onClick={() => setActiveTab('trip')}
          className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold transition ${activeTab === 'trip' ? 'bg-[#c9e84a] text-[#12302e]' : 'text-[#5d716d] dark:text-[#9fb5b1]'}`}
        >
          <svg className="w-5 h-5 stroke-current fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          Trajet
        </button>
      </nav>

      {/* Fullscreen Map Overlay */}
      {isMapFullscreen && (
        <div className="absolute inset-0 z-30 bg-[#e9eee4] dark:bg-[#122221] flex flex-col animate-fadeIn">
          <div className="flex items-center justify-between p-4 bg-white/80 dark:bg-[#18302e]/80 backdrop-blur-sm border-b border-[#dfe5dc] dark:border-[#274e4a]">
            <div className="bg-[#12302e] text-white rounded-xl px-3 py-2 text-[12px] font-bold">
              Tournez à droite dans 300 m<small className="block font-normal opacity-75 text-[10px]">Boulevard Lundy · 4.8 km</small>
            </div>
            <button 
              onClick={() => setIsMapFullscreen(false)}
              className="bg-[#12302e] dark:bg-[#c9e84a] text-white dark:text-[#12302e] rounded-xl px-3.5 py-2 font-bold text-xs shadow"
            >
              Fermer la carte
            </button>
          </div>
          
          <div className="flex-1 relative overflow-hidden">
            <iframe 
              title="Google Maps Fullscreen"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2624.991625693759!2d2.3488!3d48.8534!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDjCsDUxJzEyLjIiTiAywrAyMCc1NS43IkU!5e0!3m2!1sfr!2sfr!4v1650000000000!5m2!1sfr!2sfr" 
              className="w-full h-full border-0" 
              allowFullScreen="" 
              loading="lazy"
            ></iframe>

            <div className="absolute bottom-6 left-4 right-4 flex items-center justify-between pointer-events-none">
              <div className="w-[50px] h-[50px] rounded-full bg-white border-4 border-[#d64545] text-[#12302e] grid place-items-center font-extrabold text-lg shadow-lg pointer-events-auto">
                50
              </div>
              <div className="bg-[#12302e] text-white rounded-2xl px-4 py-2 font-extrabold text-[24px] shadow-lg flex items-baseline gap-1 pointer-events-auto">
                <span>{speed}</span>
                <small className="text-[10px] font-semibold">km/h</small>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SOS Emergency Modal Sheet */}
      {showSOS && (
        <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end animate-fadeIn">
          <div className="bg-white dark:bg-[#18302e] rounded-t-[28px] p-5 w-full shadow-2xl border-t border-[#dfe5dc] dark:border-[#274e4a]">
            <h4 className="text-lg font-extrabold mb-1">Envoyer une alerte d'urgence ?</h4>
            <p className="text-xs text-[#5d716d] dark:text-[#9fb5b1] mb-4">
              Appelle le 112 et partage votre position en direct avec votre contact d'urgence.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowSOS(false)}
                className="flex-1 bg-[#eef1ec] dark:bg-[#203c39] text-[#12302e] dark:text-white rounded-2xl p-3.5 font-bold text-sm transition"
              >
                Annuler
              </button>
              <button 
                onClick={() => {
                  setShowSOS(false);
                  showToast('Mode démo · aucun appel réel n’a été passé');
                }}
                className="flex-1 bg-[#d64545] text-white rounded-2xl p-3.5 font-bold text-sm shadow transition"
              >
                Appeler le 112
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="absolute left-4 right-4 bottom-20 z-50 bg-[#12302e] dark:bg-[#c9e84a] text-white dark:text-[#12302e] rounded-2xl p-3 text-xs font-semibold shadow-xl transition-all animate-fadeIn">
          {toastMessage}
        </div>
      )}

    </div>
  );
}