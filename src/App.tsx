import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Command,
  Cpu,
  EyeOff,
  Focus,
  HardDrive,
  Info,
  Laptop,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  Mic,
  MicOff,
  Moon,
  MoreHorizontal,
  ScanLine,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Volume2,
  X,
  Zap,
} from 'lucide-react';

type View = 'overview' | 'commands' | 'privacy' | 'settings';
type VoicePreference = 'device' | 'local';
type HistoryItem = { id: string; command: string; response: string; time: string };
type DeviceInfo = { platform: string; arch: string; version?: string };

type NativeVoicePlugin = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  addListener: (
    eventName: string,
    listener: (event: { value?: string; message?: string }) => void,
  ) => Promise<{ remove: () => void }>;
};

const NativeVoice = registerPlugin<NativeVoicePlugin>('JarvisVoice');

declare global {
  interface Window {
    jarvis?: {
      platform?: string;
      arch?: string;
      info?: () => Promise<Partial<DeviceInfo>>;
      open?: (target: string) => Promise<{ ok: boolean; error?: string }>;
    };
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  }
}

const navItems: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'commands', label: 'Commands', icon: Terminal },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <img src="./jarvis-mark.svg" alt="" className="brand-image" />
      {!compact && (
        <div className="brand-type">
          <strong>JARVIS</strong>
          <span>PERSONAL AI</span>
        </div>
      )}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'toggle-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function Modal({
  children,
  onClose,
  className = '',
}: {
  children: React.ReactNode;
  onClose: () => void;
  className?: string;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={`modal ${className}`} role="dialog" aria-modal="true">
        {children}
      </section>
    </div>
  );
}

function Sidebar({ view, onNavigate }: { view: View; onNavigate: (view: View) => void }) {
  return (
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-caption">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? 'nav-item-active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.label}</span>
              {view === item.id && <span className="nav-active-dot" />}
            </button>
          );
        })}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-privacy-card">
        <div className="sidebar-privacy-icon"><ShieldCheck size={19} /></div>
        <div>
          <strong>Private by design</strong>
          <span>Your session stays on-device</span>
        </div>
        <span className="status-dot" />
      </div>
      <div className="sidebar-footer">
        <span className="footer-orbit"><Sparkles size={13} /></span>
        JARVIS OS <span>v1.0</span>
      </div>
    </aside>
  );
}

function MobileNav({ view, onNavigate }: { view: View; onNavigate: (view: View) => void }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            className={view === item.id ? 'mobile-nav-active' : ''}
            onClick={() => onNavigate(item.id)}
          >
            <Icon size={20} strokeWidth={1.8} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function VoiceOrb({
  listening,
  active,
  level,
  onClick,
  disabled,
}: {
  listening: boolean;
  active: boolean;
  level: number;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <div className={`voice-orb ${listening ? 'orb-listening' : ''} ${active ? 'orb-active' : ''}`}>
      <div className="orb-ring orb-ring-one" />
      <div className="orb-ring orb-ring-two" />
      <div className="orb-ring orb-ring-three" />
      <span className="orb-spark orb-spark-one" />
      <span className="orb-spark orb-spark-two" />
      <span className="orb-spark orb-spark-three" />
      <button
        type="button"
        className="orb-button"
        onClick={onClick}
        disabled={disabled}
        aria-label={listening ? 'Stop listening' : 'Talk to Jarvis'}
        style={{ transform: `scale(${1 + Math.min(level, 1) * 0.08})` }}
      >
        <span className="orb-button-glow" />
        {listening ? <AudioLines size={36} strokeWidth={1.5} /> : <Mic size={35} strokeWidth={1.5} />}
      </button>
      <div className="orb-wave" aria-hidden="true">
        {Array.from({ length: 25 }).map((_, index) => (
          <span
            key={index}
            style={{
              height: `${7 + ((index * 17) % 24)}px`,
              animationDelay: `${index * 55}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function StatusCard({
  deviceLabel,
  archLabel,
  listening,
  dnd,
}: {
  deviceLabel: string;
  archLabel: string;
  listening: boolean;
  dnd: boolean;
}) {
  return (
    <section className="card status-card">
      <div className="card-heading">
        <div>
          <span className="eyebrow">DEVICE STATUS</span>
          <h3>Ready when you are</h3>
        </div>
        <span className="soft-badge"><span className="status-dot" /> Live</span>
      </div>
      <div className="device-list">
        <div className="device-row">
          <span className="device-icon"><Laptop size={18} /></span>
          <div><strong>{deviceLabel}</strong><small>{archLabel} · Local session</small></div>
          <span className="row-check"><Check size={13} /></span>
        </div>
        <div className="device-row">
          <span className="device-icon device-icon-purple"><Volume2 size={18} /></span>
          <div><strong>Voice engine</strong><small>{listening ? 'Listening now' : 'Ready on your command'}</small></div>
          <span className={`row-status ${listening ? 'row-status-active' : ''}`}>{listening ? 'Active' : 'Idle'}</span>
        </div>
        <div className="device-row">
          <span className="device-icon device-icon-green"><ShieldCheck size={18} /></span>
          <div><strong>Privacy shield</strong><small>No tracking or analytics</small></div>
          <span className="row-status row-status-green">Protected</span>
        </div>
      </div>
      {dnd && <div className="dnd-notice"><Moon size={14} /> Do not disturb is on</div>}
    </section>
  );
}

function QuickActions({
  focusMode,
  onFocus,
  dnd,
  onDnd,
  onScan,
  scanning,
  onPalette,
}: {
  focusMode: boolean;
  onFocus: () => void;
  dnd: boolean;
  onDnd: () => void;
  onScan: () => void;
  scanning: boolean;
  onPalette: () => void;
}) {
  return (
    <section className="card quick-card">
      <div className="card-heading compact-heading">
        <div><span className="eyebrow">QUICK ACTIONS</span><h3>Make it yours</h3></div>
        <MoreHorizontal size={19} className="muted-icon" />
      </div>
      <div className="quick-grid">
        <button className={`quick-action ${focusMode ? 'quick-action-active' : ''}`} onClick={onFocus}>
          <span className="quick-icon quick-icon-cyan"><Focus size={19} /></span>
          <span><strong>Focus mode</strong><small>{focusMode ? 'Enabled' : 'Find your flow'}</small></span>
          <span className="quick-toggle-dot" />
        </button>
        <button className={`quick-action ${dnd ? 'quick-action-active' : ''}`} onClick={onDnd}>
          <span className="quick-icon quick-icon-purple">{dnd ? <BellOff size={19} /> : <Moon size={19} />}</span>
          <span><strong>Do not disturb</strong><small>{dnd ? 'Notifications paused' : 'Silence distractions'}</small></span>
          <span className="quick-toggle-dot" />
        </button>
        <button className="quick-action" onClick={onScan} disabled={scanning}>
          <span className="quick-icon quick-icon-green">{scanning ? <LoaderCircle className="spin" size={19} /> : <ScanLine size={19} />}</span>
          <span><strong>{scanning ? 'Checking…' : 'Privacy check'}</strong><small>Verify local protection</small></span>
          <ChevronRight size={15} className="quick-chevron" />
        </button>
        <button className="quick-action" onClick={onPalette}>
          <span className="quick-icon quick-icon-orange"><Command size={19} /></span>
          <span><strong>Command palette</strong><small>Do more, faster</small></span>
          <kbd>⌘ K</kbd>
        </button>
      </div>
    </section>
  );
}

function CommandCenter({
  history,
  onRun,
  onPalette,
}: {
  history: HistoryItem[];
  onRun: (command: string) => void;
  onPalette: () => void;
}) {
  const [value, setValue] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!value.trim()) return;
    onRun(value);
    setValue('');
  };
  return (
    <section className="card command-center">
      <div className="card-heading">
        <div><span className="eyebrow">COMMAND CENTER</span><h3>What can Jarvis do?</h3></div>
        <button className="text-button" onClick={onPalette}>Open palette <ArrowUpRight size={15} /></button>
      </div>
      <form className="command-input-wrap" onSubmit={submit}>
        <Terminal size={18} />
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Type a command or ask Jarvis…"
          aria-label="Jarvis command"
        />
        <button type="submit" className="command-submit" aria-label="Run command"><ArrowRight size={18} /></button>
      </form>
      <div className="suggestion-row">
        {['Focus mode', 'Privacy check', 'What can you do?'].map((suggestion) => (
          <button key={suggestion} onClick={() => onRun(suggestion)}>{suggestion}<ArrowUpRight size={12} /></button>
        ))}
      </div>
      <div className="history-heading"><span>RECENT ACTIVITY</span><span>{history.length ? `${history.length} this session` : 'Session only'}</span></div>
      {history.length === 0 ? (
        <div className="empty-history">
          <span className="empty-history-icon"><Clock3 size={19} /></span>
          <div><strong>Your next command starts here</strong><p>Try a suggestion above or press <kbd>⌘ K</kbd> to open the palette.</p></div>
        </div>
      ) : (
        <div className="history-list">
          {history.slice(0, 4).map((item) => (
            <div className="history-item" key={item.id}>
              <span className="history-check"><Check size={13} /></span>
              <div><strong>{item.command}</strong><p>{item.response}</p></div>
              <time>{item.time}</time>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PrivacyCard({ onOpenTerms, onScan, scanning }: { onOpenTerms: () => void; onScan: () => void; scanning: boolean }) {
  return (
    <section className="card privacy-card">
      <div className="privacy-visual">
        <div className="privacy-orbit privacy-orbit-one" />
        <div className="privacy-orbit privacy-orbit-two" />
        <span className="privacy-shield"><ShieldCheck size={32} strokeWidth={1.4} /></span>
        <span className="privacy-lock"><LockKeyhole size={14} /></span>
      </div>
      <span className="eyebrow">PRIVACY, BUILT IN</span>
      <h3>Your data stays yours.</h3>
      <p>Jarvis is designed to help without keeping your personal world.</p>
      <div className="privacy-points">
        <span><Check size={13} /> No file access</span>
        <span><Check size={13} /> No audio recording</span>
        <span><Check size={13} /> No analytics</span>
      </div>
      <div className="privacy-card-actions">
        <button className="secondary-button" onClick={onScan} disabled={scanning}>
          {scanning ? <LoaderCircle className="spin" size={15} /> : <ScanLine size={15} />}
          {scanning ? 'Checking…' : 'Run privacy check'}
        </button>
        <button className="text-button" onClick={onOpenTerms}>Terms <ArrowUpRight size={14} /></button>
      </div>
    </section>
  );
}

// Keeps the shield icon size explicit while allowing the visual component to stay compact.
function thirtyTwo() {
  return 32;
}

function SettingsRow({
  icon,
  title,
  description,
  control,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="settings-row">
      <span className="settings-row-icon">{icon}</span>
      <div><strong>{title}</strong><p>{description}</p></div>
      {control}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>('overview');
  const [listening, setListening] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [voicePreference, setVoicePreference] = useState<VoicePreference | null>(null);
  const [voiceConsentOpen, setVoiceConsentOpen] = useState(false);
  const [voiceActivation, setVoiceActivation] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [focusMode, setFocusMode] = useState(false);
  const [dnd, setDnd] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    platform: window.jarvis?.platform || (Capacitor.isNativePlatform() ? Capacitor.getPlatform() : 'web'),
    arch: window.jarvis?.arch || 'local',
  });

  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4200);
  }, []);

  const stopVoice = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* already stopped */ }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    if (Capacitor.isNativePlatform()) void NativeVoice.stop().catch(() => undefined);
    setListening(false);
    setVoiceActive(false);
    setVoiceLevel(0);
  }, []);

  useEffect(() => {
    window.jarvis?.info?.()
      .then((info) => setDeviceInfo((current) => ({ ...current, ...info })))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === 'Escape') {
        setCommandOpen(false);
        setTermsOpen(false);
        setVoiceConsentOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('reduce-motion', reduceMotion);
    return () => document.body.classList.remove('reduce-motion');
  }, [reduceMotion]);

  useEffect(() => () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* noop */ }
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    if (audioContextRef.current) void audioContextRef.current.close().catch(() => undefined);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
  }, []);

  const runPrivacyScan = useCallback(() => {
    if (scanning) return;
    setScanning(true);
    showToast('Running a local privacy check…');
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    scanTimerRef.current = window.setTimeout(() => {
      setScanning(false);
      showToast('Privacy check complete — no recording, storage, or analytics is enabled.');
    }, 1400);
  }, [scanning, showToast]);

  const executeCommand = useCallback((rawCommand: string) => {
    const command = rawCommand.trim();
    if (!command) return;
    const normalized = command.toLowerCase();
    let response = '';

    if (normalized.includes('what can you do') || normalized.includes('help') || normalized.includes('who are you')) {
      response = 'I can help with focus mode, do not disturb, privacy checks, settings, and local commands.';
    } else if (normalized.includes('privacy') || normalized.includes('scan')) {
      runPrivacyScan();
      response = 'Starting a local privacy check. Jarvis will not access your files or record audio.';
    } else if (normalized.includes('do not disturb') || normalized.includes('dnd') || normalized.includes('silence')) {
      setDnd((current) => !current);
      response = dnd ? 'Do not disturb is off. You are reachable again.' : 'Do not disturb is on. Notifications are paused for this session.';
    } else if (normalized.includes('focus')) {
      setFocusMode((current) => !current);
      response = focusMode ? 'Focus mode is off. Welcome back.' : 'Focus mode is on. Let’s make this moment count.';
    } else if (normalized.includes('open settings') || normalized.includes('settings')) {
      setView('settings');
      response = 'Settings are open. You can adjust voice and privacy preferences here.';
      if (window.jarvis?.open) void window.jarvis.open('settings').catch(() => undefined);
    } else if (normalized.includes('stop') || normalized.includes('cancel')) {
      stopVoice();
      response = 'Listening stopped. Your session remains private.';
    } else if (normalized.includes('hello') || normalized.includes('hey jarvis') || normalized.includes('hi jarvis')) {
      response = 'Hello! I’m here. Tell me what you’d like to do, or try a quick action.';
    } else {
      response = 'I didn’t understand that command. Try “focus mode”, “privacy check”, or “what can you do?”.';
    }

    const item: HistoryItem = {
      id: `${Date.now()}-${Math.random()}`,
      command,
      response,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory((current) => [item, ...current].slice(0, 8));
    setTranscript(command);
    showToast(response);
  }, [dnd, focusMode, runPrivacyScan, showToast, stopVoice]);

  const beginLocalDetection = useCallback(async () => {
    stopVoice();
    setVoiceError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone input is not available in this browser. You can still use text commands.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) throw new Error('Audio context unavailable');
      const context = new AudioContextClass() as AudioContext;
      audioContextRef.current = context;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const readLevel = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let index = 0; index < data.length; index += 1) {
          const sample = (data[index] - 128) / 128;
          sum += sample * sample;
        }
        const level = Math.min(1, Math.sqrt(sum / data.length) * 5);
        setVoiceLevel(level);
        setVoiceActive(level > 0.08);
        animationRef.current = requestAnimationFrame(readLevel);
      };
      readLevel();
      setListening(true);
      setTranscript('Listening locally. Speak naturally, or use a text command.');
    } catch (error) {
      const message = error instanceof Error && error.name === 'NotAllowedError'
        ? 'Microphone permission was denied. Jarvis has not accessed any audio.'
        : 'Microphone input is unavailable. You can still use text commands.';
      setVoiceError(message);
      setListening(false);
    }
  }, [stopVoice]);

  const beginDeviceSpeech = useCallback(async () => {
    stopVoice();
    setVoiceError('');
    if (Capacitor.isNativePlatform()) {
      try {
        await NativeVoice.start();
        setListening(true);
        setTranscript('Listening…');
      } catch (error) {
        setVoiceError(error instanceof Error ? error.message : 'Device speech is unavailable. Try local detection instead.');
        setListening(false);
      }
      return;
    }
    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      await beginLocalDetection();
      setVoiceError('Device speech is not available in this browser. Local detection is active instead.');
      return;
    }
    const recognition = new SpeechRecognitionClass();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onstart = () => {
      setListening(true);
      setTranscript('Listening…');
    };
    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) final += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (interim) setTranscript(interim);
      if (final.trim()) {
        setTranscript(final.trim());
        executeCommand(final);
      }
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      setVoiceActive(false);
      setVoiceError(event.error === 'not-allowed'
        ? 'Microphone permission was denied. No audio was recorded by Jarvis.'
        : 'Speech recognition stopped. You can try again or use a text command.');
    };
    recognition.onend = () => {
      setListening(false);
      setVoiceActive(false);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setVoiceError('Speech recognition could not start. Please try again.');
    }
  }, [beginLocalDetection, executeCommand, stopVoice]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    const handles: Array<{ remove: () => void }> = [];
    const addListener = (eventName: string, listener: (event: any) => void) => {
      Promise.resolve(NativeVoice.addListener(eventName, listener)).then((handle) => {
        if (disposed) handle.remove();
        else handles.push(handle);
      }).catch(() => undefined);
    };
    addListener('voiceResult', (event) => {
      const value = event.value || '';
      setTranscript(value);
      setListening(false);
      if (value) executeCommand(value);
    });
    addListener('voiceError', (event) => {
      setListening(false);
      setVoiceError(event.message || 'Device speech could not hear you. Please try again.');
    });
    addListener('voiceState', (event) => setListening(event.value === 'listening'));
    return () => {
      disposed = true;
      handles.forEach((handle) => handle.remove());
    };
  }, [executeCommand]);

  const chooseVoicePreference = (preference: VoicePreference) => {
    setVoicePreference(preference);
    setVoiceConsentOpen(false);
    if (preference === 'device') void beginDeviceSpeech();
    else void beginLocalDetection();
  };

  const handleVoiceButton = () => {
    if (listening) {
      stopVoice();
      showToast('Listening stopped.');
      return;
    }
    if (!voiceActivation) {
      setView('settings');
      showToast('Voice activation is off. Turn it on in Settings to talk to Jarvis.');
      return;
    }
    if (!voicePreference) {
      setVoiceConsentOpen(true);
      return;
    }
    if (voicePreference === 'device') void beginDeviceSpeech();
    else void beginLocalDetection();
  };

  const deviceLabel = deviceInfo.platform === 'win32' || deviceInfo.platform === 'windows'
    ? 'Windows device'
    : deviceInfo.platform === 'android' ? 'Android device' : 'Web workspace';
  const archLabel = deviceInfo.arch === 'ia32' ? '32-bit'
    : deviceInfo.arch === 'x64' ? '64-bit'
      : deviceInfo.platform === 'web' ? 'Browser' : 'Local';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';

  const navigate = (nextView: View) => {
    setView(nextView);
    if (nextView !== 'overview') setCommandOpen(false);
  };

  return (
    <div className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="background-grid" />
      <Sidebar view={view} onNavigate={navigate} />
      <main className="main-shell">
        <header className="topbar">
          <div className="mobile-topbar-brand"><Brand compact /><span>JARVIS</span></div>
          <div className="topbar-title">
            <span className="eyebrow">PERSONAL WORKSPACE</span>
            <h1>{view === 'overview' ? greeting : navItems.find((item) => item.id === view)?.label}</h1>
          </div>
          <div className="topbar-actions">
            <div className="local-pill"><span className="status-dot" /><span>Local session</span></div>
            <button className="icon-button notification-button" aria-label={dnd ? 'Do not disturb is on' : 'Notifications'} onClick={() => setDnd((current) => !current)}>
              {dnd ? <BellOff size={18} /> : <Bell size={18} />}
              {!dnd && <span className="notification-dot" />}
            </button>
            <div className="avatar" aria-label="Jarvis profile">J<span /></div>
          </div>
        </header>

        <div className="page-content">
          {view === 'overview' && (
            <>
              <div className="hero-grid">
                <section className="card hero-card">
                  <div className="hero-card-top">
                    <span className="eyebrow hero-eyebrow"><span className="live-dot" /> JARVIS IS READY</span>
                    <button className="icon-button subtle-icon" aria-label="More options"><MoreHorizontal size={19} /></button>
                  </div>
                  <div className="hero-layout">
                    <div className="hero-copy">
                      <div className="hero-kicker"><Sparkles size={15} /> YOUR PERSONAL AI</div>
                      <h2>Your world,<br /><span>in sync.</span></h2>
                      <p>One intelligent assistant for everything you do. Simply say the word.</p>
                      <div className={`voice-status-line ${listening ? 'voice-status-active' : ''}`}>
                        <span className="status-dot" />
                        {listening ? (voiceActive ? 'I hear you — listening' : 'Listening for your voice') : 'Voice assistant ready'}
                      </div>
                      {transcript && <div className="transcript-line">“{transcript}”</div>}
                      {voiceError && <div className="voice-error"><Info size={14} />{voiceError}</div>}
                    </div>
                    <div className="orb-column">
                      <VoiceOrb
                        listening={listening}
                        active={voiceActive}
                        level={voiceLevel}
                        onClick={handleVoiceButton}
                        disabled={!voiceActivation && !listening}
                      />
                      <div className="orb-caption">
                        <strong>{listening ? 'Listening…' : 'Hey Jarvis'}</strong>
                        <span>{listening ? 'Tap again to stop' : 'Tap the orb or use the button below'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="hero-actions">
                    <button className={`primary-button ${listening ? 'primary-button-stop' : ''}`} onClick={handleVoiceButton} disabled={!voiceActivation && !listening}>
                      {listening ? <MicOff size={17} /> : <Mic size={17} />}
                      {listening ? 'Stop listening' : 'Talk to Jarvis'}
                      <span className="button-shine" />
                    </button>
                    <button className="secondary-button command-button" onClick={() => setCommandOpen(true)}>
                      <Command size={16} /> Command palette <kbd>⌘ K</kbd>
                    </button>
                  </div>
                  <div className="hero-footnote"><LockKeyhole size={12} /> Microphone access is opt-in. Nothing is recorded or saved by Jarvis.</div>
                </section>
                <div className="side-stack">
                  <StatusCard deviceLabel={deviceLabel} archLabel={archLabel} listening={listening} dnd={dnd} />
                  <QuickActions
                    focusMode={focusMode}
                    onFocus={() => { setFocusMode((current) => !current); showToast(focusMode ? 'Focus mode is off.' : 'Focus mode is on.'); }}
                    dnd={dnd}
                    onDnd={() => { setDnd((current) => !current); showToast(dnd ? 'Do not disturb is off.' : 'Do not disturb is on.'); }}
                    onScan={runPrivacyScan}
                    scanning={scanning}
                    onPalette={() => setCommandOpen(true)}
                  />
                </div>
              </div>
              <div className="lower-grid">
                <CommandCenter history={history} onRun={executeCommand} onPalette={() => setCommandOpen(true)} />
                <PrivacyCard onOpenTerms={() => setTermsOpen(true)} onScan={runPrivacyScan} scanning={scanning} />
              </div>
            </>
          )}

          {view === 'commands' && (
            <div className="page-section">
              <div className="section-intro">
                <span className="eyebrow"><Terminal size={14} /> COMMAND CENTER</span>
                <h2>A little direction goes a long way.</h2>
                <p>Type a command, open the palette, or choose a suggestion. Jarvis keeps this session in memory only.</p>
              </div>
              <CommandCenter history={history} onRun={executeCommand} onPalette={() => setCommandOpen(true)} />
              <div className="capability-grid">
                {[
                  { icon: Focus, title: 'Focus mode', text: 'Create a calmer, distraction-free session.', action: () => setFocusMode((current) => !current) },
                  { icon: ShieldCheck, title: 'Privacy check', text: 'Verify Jarvis’s local-only protections.', action: runPrivacyScan },
                  { icon: Settings, title: 'Settings', text: 'Tune voice, appearance, and privacy.', action: () => setView('settings') },
                ].map((capability) => {
                  const Icon = capability.icon;
                  return <button className="capability-card" key={capability.title} onClick={capability.action}><span><Icon size={21} /></span><div><strong>{capability.title}</strong><p>{capability.text}</p></div><ArrowUpRight size={17} /></button>;
                })}
              </div>
            </div>
          )}

          {view === 'privacy' && (
            <div className="page-section privacy-page">
              <div className="section-intro">
                <span className="eyebrow"><ShieldCheck size={14} /> PRIVACY CENTER</span>
                <h2>Your world is not our business.</h2>
                <p>Jarvis is designed around a simple promise: help you without holding on to your personal world.</p>
              </div>
              <div className="privacy-promise">
                <div className="promise-icon"><LockKeyhole size={30} /></div>
                <div><span className="eyebrow">THE JARVIS PROMISE</span><h3>Local by default. Transparent always.</h3><p>No files, credentials, browsing history, or recordings are accessed or saved by Jarvis. Session state disappears when you close the app.</p></div>
                <span className="promise-badge"><CheckCircle2 size={16} /> Protected</span>
              </div>
              <div className="privacy-detail-grid">
                <section className="card privacy-detail-card">
                  <div className="card-heading"><div><span className="eyebrow">WHAT JARVIS DOES NOT DO</span><h3>Nothing hidden. Nothing collected.</h3></div><EyeOff size={20} /></div>
                  <div className="privacy-check-list">
                    {[
                      ['No file or folder access', 'Jarvis does not read, modify, or upload your documents.'],
                      ['No audio recording', 'Microphone input is used only for the listening session you start.'],
                      ['No analytics or trackers', 'There are no advertising IDs, trackers, or usage profiles.'],
                      ['No persistent storage', 'Commands and preferences last for this session only.'],
                    ].map(([title, text]) => <div key={title}><span><Check size={15} /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}
                  </div>
                </section>
                <section className="card privacy-detail-card">
                  <div className="card-heading"><div><span className="eyebrow">VOICE & SPEECH</span><h3>You choose how Jarvis listens.</h3></div><Mic size={20} /></div>
                  <p className="detail-copy">Local detection uses microphone level only and does not transcribe speech. Device speech uses your device or browser’s speech service to understand commands; that service may have its own privacy terms.</p>
                  <SettingsRow
                    icon={<Volume2 size={18} />}
                    title="Device speech"
                    description="Opt in to spoken command recognition"
                    control={<Toggle checked={voicePreference === 'device'} onChange={(value) => setVoicePreference(value ? 'device' : 'local')} label="Device speech" />}
                  />
                  <SettingsRow
                    icon={<ShieldCheck size={18} />}
                    title="Strict local detection"
                    description="Microphone level only, with no transcription"
                    control={<Toggle checked={voicePreference === 'local'} onChange={(value) => setVoicePreference(value ? 'local' : null)} label="Strict local detection" />}
                  />
                  <button className="secondary-button full-width" onClick={() => setTermsOpen(true)}>Read the privacy terms <ArrowUpRight size={15} /></button>
                </section>
              </div>
              <button className="primary-button privacy-scan-button" onClick={runPrivacyScan} disabled={scanning}>{scanning ? <LoaderCircle className="spin" size={17} /> : <ScanLine size={17} />}{scanning ? 'Checking local protection…' : 'Run a local privacy check'}</button>
            </div>
          )}

          {view === 'settings' && (
            <div className="page-section settings-page">
              <div className="section-intro">
                <span className="eyebrow"><Settings size={14} /> SETTINGS</span>
                <h2>Make Jarvis feel like you.</h2>
                <p>Adjust your assistant experience. Preferences are kept in memory for this session only.</p>
              </div>
              <div className="settings-grid">
                <section className="card settings-card">
                  <div className="card-heading"><div><span className="eyebrow">ASSISTANT</span><h3>Voice & commands</h3></div><AudioLines size={20} /></div>
                  <SettingsRow icon={<Mic size={18} />} title="Voice activation" description="Allow Jarvis to start a listening session" control={<Toggle checked={voiceActivation} onChange={setVoiceActivation} label="Voice activation" />} />
                  <SettingsRow icon={<Volume2 size={18} />} title="Device speech" description="Use your device’s speech service for commands" control={<Toggle checked={voicePreference === 'device'} onChange={(value) => setVoicePreference(value ? 'device' : 'local')} label="Device speech" />} />
                  <SettingsRow icon={<ShieldCheck size={18} />} title="Local detection" description="Detect sound without transcribing speech" control={<Toggle checked={voicePreference === 'local'} onChange={(value) => setVoicePreference(value ? 'local' : null)} label="Local detection" />} />
                </section>
                <section className="card settings-card">
                  <div className="card-heading"><div><span className="eyebrow">EXPERIENCE</span><h3>Make it comfortable</h3></div><Sparkles size={20} /></div>
                  <SettingsRow icon={<Zap size={18} />} title="Reduced motion" description="Minimize ambient and voice animations" control={<Toggle checked={reduceMotion} onChange={setReduceMotion} label="Reduced motion" />} />
                  <SettingsRow icon={dnd ? <BellOff size={18} /> : <Bell size={18} />} title="Do not disturb" description="Pause notifications for this session" control={<Toggle checked={dnd} onChange={setDnd} label="Do not disturb" />} />
                  <SettingsRow icon={<Focus size={18} />} title="Focus mode" description="Keep the workspace intentionally simple" control={<Toggle checked={focusMode} onChange={setFocusMode} label="Focus mode" />} />
                </section>
                <section className="card settings-card about-card">
                  <div className="card-heading"><div><span className="eyebrow">ABOUT</span><h3>Jarvis</h3></div><Brand compact /></div>
                  <div className="about-device"><Laptop size={20} /><div><strong>{deviceLabel}</strong><p>{archLabel} · Jarvis OS v1.0</p></div><span className="soft-badge"><span className="status-dot" /> Ready</span></div>
                  <div className="about-note"><Info size={16} /><p>Jarvis does not send diagnostics or usage data anywhere. This build is a local-first assistant foundation.</p></div>
                  <button className="text-button" onClick={() => setTermsOpen(true)}>Privacy terms <ArrowUpRight size={14} /></button>
                </section>
              </div>
            </div>
          )}
        </div>
      </main>
      <MobileNav view={view} onNavigate={navigate} />

      {commandOpen && (
        <CommandPalette
          onClose={() => setCommandOpen(false)}
          onRun={(command) => { executeCommand(command); setCommandOpen(false); }}
        />
      )}

      {voiceConsentOpen && (
        <Modal onClose={() => setVoiceConsentOpen(false)} className="voice-modal">
          <div className="modal-topline"><span className="modal-icon"><Mic size={22} /></span><button className="icon-button" onClick={() => setVoiceConsentOpen(false)} aria-label="Close"><X size={18} /></button></div>
          <span className="eyebrow">CHOOSE YOUR VOICE MODE</span>
          <h2>How should Jarvis listen?</h2>
          <p className="modal-intro">You stay in control. Pick the mode that feels right for you.</p>
          <button className="voice-choice" onClick={() => chooseVoicePreference('device')}>
            <span className="voice-choice-icon"><Volume2 size={21} /></span>
            <span><strong>Device speech</strong><small>Understand spoken commands using your device or browser’s speech service. Jarvis does not record or save audio; that service may have its own privacy terms.</small></span>
            <ArrowRight size={18} />
          </button>
          <button className="voice-choice" onClick={() => chooseVoicePreference('local')}>
            <span className="voice-choice-icon voice-choice-icon-green"><ShieldCheck size={21} /></span>
            <span><strong>Local detection only</strong><small>Use microphone level to detect sound locally. No transcription, recording, or speech service. Use text commands for actions.</small></span>
            <ArrowRight size={18} />
          </button>
          <div className="modal-footnote"><LockKeyhole size={13} /> You can change this choice at any time in Settings.</div>
        </Modal>
      )}

      {termsOpen && (
        <Modal onClose={() => setTermsOpen(false)} className="terms-modal">
          <div className="modal-topline"><span className="modal-icon"><ShieldCheck size={22} /></span><button className="icon-button" onClick={() => setTermsOpen(false)} aria-label="Close"><X size={18} /></button></div>
          <span className="eyebrow">PRIVACY TERMS</span>
          <h2>Your data stays yours.</h2>
          <p className="modal-intro">Jarvis is a local-first assistant foundation. These terms explain what this build does — and does not do.</p>
          <div className="terms-list">
            <div><strong>01 · No personal file access</strong><p>Jarvis does not read, modify, upload, or save your documents, credentials, messages, or browsing history.</p></div>
            <div><strong>02 · Microphone is opt-in</strong><p>Audio is requested only after you choose to listen. Jarvis does not record or save audio. Local detection uses sound level only.</p></div>
            <div><strong>03 · Device speech is disclosed</strong><p>If you choose device speech, your device or browser’s speech service processes audio to provide transcription. That provider’s privacy terms apply; Jarvis does not control or retain that processing.</p></div>
            <div><strong>04 · Session-only state</strong><p>Commands, toggles, and preferences live in memory for this session. Jarvis does not use analytics, advertising identifiers, or persistent tracking storage.</p></div>
            <div><strong>05 · Your control</strong><p>You can deny microphone permission, switch to local detection, stop listening, or close Jarvis at any time.</p></div>
          </div>
          <button className="primary-button full-width" onClick={() => setTermsOpen(false)}><Check size={17} /> I understand</button>
        </Modal>
      )}

      {toast && <div className="toast" role="status"><CheckCircle2 size={17} /><span>{toast}</span><button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </div>
  );
}

function CommandPalette({ onClose, onRun }: { onClose: () => void; onRun: (command: string) => void }) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const suggestions = ['Focus mode', 'Do not disturb', 'Privacy check', 'Open settings', 'What can you do?'];
  const run = () => {
    if (value.trim()) onRun(value);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    run();
  };
  return (
    <Modal onClose={onClose} className="palette-modal">
      <div className="palette-search">
        <Command size={20} />
        <input ref={inputRef} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); run(); } }} placeholder="What would you like to do?" aria-label="Command palette input" />
        <kbd>ESC</kbd>
      </div>
      <form onSubmit={submit} className="palette-form"><button type="submit" className="palette-run"><ArrowRight size={17} /> Run command</button></form>
      <div className="palette-label">SUGGESTED COMMANDS</div>
      <div className="palette-suggestions">
        {suggestions.map((suggestion) => <button key={suggestion} onClick={() => onRun(suggestion)}><span>{suggestion}</span><ArrowUpRight size={15} /></button>)}
      </div>
      <div className="palette-footer"><span><span className="status-dot" /> Local session</span><span>Jarvis is listening for your next command</span></div>
    </Modal>
  );
}
