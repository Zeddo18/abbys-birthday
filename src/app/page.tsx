"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Heart, Mail, Music2, Pause, Play, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { birthdayConfig as config } from "@/config/birthday";

const supportedMusicHosts = new Set(["open.spotify.com", "music.youtube.com", "music.apple.com"]);

function getSupportedMusicLink(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !supportedMusicHosts.has(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const candleCount = 5;

const notePositions = [
  { left: "20%", top: "27%", rotate: -12 },
  { left: "52%", top: "21%", rotate: 9 },
  { left: "35%", top: "42%", rotate: 5 },
  { left: "62%", top: "44%", rotate: -8 },
  { left: "17%", top: "57%", rotate: 8 },
  { left: "46%", top: "62%", rotate: -6 },
  { left: "68%", top: "66%", rotate: 11 },
  { left: "32%", top: "76%", rotate: -9 }
];

const hugParticles = [
  { x: -88, y: -76, symbol: "♡", delay: 0 },
  { x: -54, y: -112, symbol: "✦", delay: 0.04 },
  { x: -18, y: -126, symbol: "♡", delay: 0.08 },
  { x: 24, y: -120, symbol: "✧", delay: 0.02 },
  { x: 67, y: -94, symbol: "♡", delay: 0.1 },
  { x: 96, y: -54, symbol: "✦", delay: 0.06 },
  { x: 78, y: 10, symbol: "♡", delay: 0.12 },
  { x: -84, y: 20, symbol: "✧", delay: 0.08 }
];

const giftConfetti = Array.from({ length: 20 }, (_, index) => {
  const angle = (index / 20) * Math.PI * 2;
  const distance = 76 + (index % 4) * 17;
  return {
    id: index,
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance - 28),
    rotate: index * 67,
    color: ["#FFF4E4", "#E9A0B2", "#F4D9A0", "#526B32"][index % 4]
  };
});

export default function BirthdayPage() {
  const reducedMotion = useReducedMotion() ?? false;
  const musicLink = getSupportedMusicLink(config.musicLink);
  const audioRef = useRef<HTMLAudioElement>(null);
  const openingTimer = useRef<number | null>(null);
  const bottleTimer = useRef<number | null>(null);
  const pendingNote = useRef<number | null>(null);
  const giftTimer = useRef<number | null>(null);
  const hugTimer = useRef<number | null>(null);

  const [opening, setOpening] = useState(false);
  const [opened, setOpened] = useState(false);
  const [candles, setCandles] = useState<boolean[]>(Array(candleCount).fill(true));
  const [letterOpen, setLetterOpen] = useState(false);
  const [letterClosing, setLetterClosing] = useState(false);
  const letterExpanded = letterOpen || letterClosing;
  const [letterReading, setLetterReading] = useState(false);
  const [visibleMotionSections, setVisibleMotionSections] = useState<string[]>([]);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const [discoveredNoteIds, setDiscoveredNoteIds] = useState<number[]>([]);
  const [activeMemory, setActiveMemory] = useState<number | null>(null);
  const [bottleShaking, setBottleShaking] = useState(false);
  const [hugged, setHugged] = useState(false);
  const [hugBurst, setHugBurst] = useState(0);
  const [hugParticlesVisible, setHugParticlesVisible] = useState(false);
  const [giftShaking, setGiftShaking] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);
  const [giftBurst, setGiftBurst] = useState(0);
  const [musicExpanded, setMusicExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);

  // Pause decorative loops outside the viewport; explicit interactions still run.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section[id]"));
    if (typeof IntersectionObserver === "undefined") {
      setVisibleMotionSections(sections.map(section => section.id));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("motion-offscreen", !entry.isIntersecting);
      }
      setVisibleMotionSections(previous => {
        const next = new Set(previous);
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).id;
          if (entry.isIntersecting) next.add(id);
          else next.delete(id);
        }
        return [...next];
      });
    }, { rootMargin: "120px 0px", threshold: 0 });
    sections.forEach(section => observer.observe(section));
    return () => {
      observer.disconnect();
      sections.forEach(section => section.classList.remove("motion-offscreen"));
    };
  }, []);
  const idleMotion = (id: string) => !reducedMotion && visibleMotionSections.includes(id);

  // Keep the floating controls from covering the letter on small screens.
  useEffect(() => {
    if (!letterExpanded) {
      setLetterReading(false);
      return;
    }
    const paper = document.querySelector<HTMLElement>('[data-testid="letter-paper"]');
    if (!paper) return;
    const update = () => {
      const bounds = paper.getBoundingClientRect();
      setLetterReading(bounds.top < window.innerHeight && bounds.bottom > 0);
    };
    update();
    if (typeof IntersectionObserver === "undefined") {
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      return () => {
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      };
    }
    const observer = new IntersectionObserver(([entry]) => setLetterReading(entry.isIntersecting));
    observer.observe(paper);
    return () => observer.disconnect();
  }, [letterExpanded]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const videos = Array.from(document.querySelectorAll<HTMLVideoElement>("[data-testid='memory-video']"));
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          video.muted = true;
          void video.play().catch(() => {
            // Autoplay can be blocked by browser/device policy; native controls remain available.
          });
        } else {
          video.pause();
        }
      });
    }, { threshold: [0, 0.5, 1] });
    videos.forEach((video) => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
    };
  }, []);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (reducedMotion || !("IntersectionObserver" in window)) {
      document.documentElement.classList.remove("motion-ready");
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );

    document.documentElement.classList.add("motion-ready");
    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (activeNote === null && activeMemory === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveNote(null);
        setActiveMemory(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeNote, activeMemory]);

  useEffect(() => {
    return () => {
      if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
      if (bottleTimer.current !== null) window.clearTimeout(bottleTimer.current);
      if (giftTimer.current !== null) window.clearTimeout(giftTimer.current);
      if (hugTimer.current !== null) window.clearTimeout(hugTimer.current);
    };
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
  };

  const scrollToBirthday = () => {
    // AnimatePresence calls onExitComplete before the exiting node has fully
    // released its layout space in Safari/WebKit. Wait two frames so the
    // birthday section has reflowed to the top before measuring the target.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const birthday = document.getElementById("birthday");
        if (!birthday) return;
        const top = Math.max(0, Math.round(birthday.getBoundingClientRect().top + window.scrollY));
        window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
      });
    });
  };

  const openEnvelope = () => {
    if (opening || opened) return;

    // Request playback synchronously during this envelope click, before
    // changing state or starting the visual transition. Android Chrome
    // requires the play() request to originate from the user gesture.
    const audio = audioRef.current;
    if (audio && !audioUnavailable) {
      try {
        const playRequest = audio.play();
        void playRequest.then(() => {
          setPlaying(true);
          setPlaybackBlocked(false);
        }).catch(() => {
          setPlaying(false);
          if (audio.error) {
            setAudioUnavailable(true);
            setPlaybackBlocked(false);
          } else {
            setPlaybackBlocked(true);
            setMusicExpanded(true);
          }
        });
      } catch {
        setPlaying(false);
        setPlaybackBlocked(true);
        setMusicExpanded(true);
      }
    } else {
      setMusicExpanded(true);
    }

    setOpening(true);
    openingTimer.current = window.setTimeout(() => {
      setOpened(true);
    }, reducedMotion ? 0 : 940);
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      setPlaybackBlocked(false);
      return;
    }

    try {
      const playRequest = audio.play();
      void playRequest.then(() => {
        setPlaying(true);
        setPlaybackBlocked(false);
      }).catch(() => {
        setPlaying(false);
        if (audio.error) {
          setAudioUnavailable(true);
          setPlaybackBlocked(false);
        } else {
          setPlaybackBlocked(true);
          setMusicExpanded(true);
        }
      });
    } catch {
      setPlaying(false);
      setPlaybackBlocked(true);
      setMusicExpanded(true);
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    if (audioRef.current) audioRef.current.muted = nextMuted;
    setMuted(nextMuted);
  };

  const extinguishCandle = (index: number) => {
    setCandles((current) => current.map((lit, i) => (i === index ? false : lit)));
  };

  const revealNote = (index: number) => {
    const note = config.bottleNotes[index];
    if (!note) return;
    setDiscoveredNoteIds((current) => current.includes(note.id) ? current : [...current, note.id]);
    setActiveNote(index);
  };

  const nextNoteIndex = () => {
    const undiscovered = config.bottleNotes
      .map((note, index) => ({ note, index }))
      .filter(({ note }) => !discoveredNoteIds.includes(note.id));
    if (undiscovered.length > 0) {
      return undiscovered[Math.floor(Math.random() * undiscovered.length)].index;
    }
    if (activeNote === null) return 0;
    return (activeNote + 1) % config.bottleNotes.length;
  };

  const startBottleShake = (choice: number) => {
    if (bottleTimer.current !== null) return;
    setBottleShaking(true);
    bottleTimer.current = window.setTimeout(() => {
      bottleTimer.current = null;
      setBottleShaking(false);
      revealNote(choice);
    }, reducedMotion ? 0 : 880);
  };

  const shakeBottle = () => {
    if (bottleShaking || pendingNote.current !== null) return;
    startBottleShake(nextNoteIndex());
  };

  const revealAnotherNote = () => {
    if (bottleShaking || pendingNote.current !== null) return;
    pendingNote.current = nextNoteIndex();
    setActiveNote(null);
  };

  const handleNoteExit = () => {
    const choice = pendingNote.current;
    if (choice === null) return;
    pendingNote.current = null;
    document.querySelector('[data-testid="message-bottle"]')?.scrollIntoView({
      block: "center", behavior: "instant"
    });
    startBottleShake(choice);
  };

  const toggleLetter = () => {
    if (letterClosing) return;
    if (!letterOpen) {
      setLetterOpen(true);
      return;
    }
    setLetterClosing(true);
    document.querySelector('[data-testid="letter-envelope"]')?.scrollIntoView({
      block: "start", behavior: "instant"
    });
    setLetterOpen(false);
  };

  const handleHug = () => {
    setHugged(true);
    setHugBurst((current) => current + 1);
    setHugParticlesVisible(true);
    if (hugTimer.current !== null) window.clearTimeout(hugTimer.current);
    hugTimer.current = window.setTimeout(() => setHugParticlesVisible(false), reducedMotion ? 0 : 1050);
  };

  const handleGiftOpen = () => {
    if (giftOpened || giftShaking) return;
    setGiftShaking(true);
    if (giftTimer.current !== null) window.clearTimeout(giftTimer.current);

    giftTimer.current = window.setTimeout(() => {
      setGiftShaking(false);
      setGiftOpened(true);
      setGiftBurst((current) => current + 1);
    }, reducedMotion ? 0 : 680);
  };

  const currentNote = activeNote === null ? null : config.bottleNotes[activeNote];
  const currentMemory = activeMemory === null ? null : config.gallery[activeMemory];

  return (
    <main className="site-shell">
      <audio
        ref={audioRef}
        src={config.musicAudioPath}
        preload="none"
        loop
        onPlay={() => {
          setPlaying(true);
          setPlaybackBlocked(false);
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setAudioUnavailable(true);
          setPlaying(false);
          setPlaybackBlocked(false);
          setMusicExpanded(true);
        }}
        data-testid="birthday-audio"
      />
      <AnimatePresence onExitComplete={scrollToBirthday}>
        {!opened && (
          <motion.section
            className="opening-screen"
            key="opening"
            initial={false}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.015, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.46, ease: [0.22, 0.8, 0.2, 1] }}
            aria-label="A birthday surprise for Abby"
            data-testid="opening-screen"
          >
            <div className="opening-doodle doodle-one">✿</div>
            <div className="opening-doodle doodle-two">♡</div>
            <div className="opening-doodle doodle-three">✧</div>
            <motion.div className="opening-content" initial={false}>
              <span className="eyebrow opening-eyebrow">A little something, just for you</span>
              <h1>Hey, {config.herName}!</h1>
              <p className="opening-subtitle">{config.openingLine}</p>
              <button
                className="envelope-button"
                onClick={openEnvelope}
                aria-label={opening ? "Opening your birthday surprise" : "Open your birthday surprise"}
                disabled={opening}
                data-testid="open-envelope"
              >
                <motion.span
                  className="envelope-art"
                  animate={opening
                    ? { y: 0, rotate: 0, scale: 1.02 }
                    : reducedMotion
                      ? { y: 0, rotate: 0 }
                      : { y: [0, -5, 0], rotate: [0, 0.7, 0] }}
                  transition={opening
                    ? { duration: reducedMotion ? 0 : 0.8, ease: [0.2, 0.8, 0.2, 1] }
                    : { duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                  data-testid="envelope-art"
                >
                  <span className="envelope-back" />
                  <motion.span
                    className="envelope-letter"
                    style={{ zIndex: opening ? 6 : 2 }}
                    animate={opening ? { y: -132, scale: 1.04, opacity: 1 } : { y: 0, scale: 1, opacity: 1 }}
                    transition={{ duration: reducedMotion ? 0 : 0.82, delay: reducedMotion ? 0 : 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                    data-testid="envelope-letter"
                  >
                    <span>For {config.herName}</span>
                    <Heart size={20} fill="currentColor" />
                  </motion.span>
                  <motion.span
                    className="envelope-flap"
                    animate={{ rotateX: opening ? -180 : 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.68, ease: [0.2, 0.8, 0.2, 1] }}
                    data-testid="envelope-flap"
                  />
                  <span className="envelope-front" />
                  <motion.span
                    className="envelope-seal"
                    animate={opening ? { scale: 0.72, opacity: 0, rotate: -18 } : { scale: 1, opacity: 1, rotate: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.28, delay: reducedMotion ? 0 : 0.12 }}
                  >
                    <Heart size={25} fill="currentColor" />
                  </motion.span>
                  <span className="envelope-flower">✿</span>
                </motion.span>
                <span className="envelope-cta">{opening ? "Opening your surprise..." : "Open your surprise ♡"}</span>
              </button>
              <p className="tiny-note">P.S. This little world was made for you.</p>
            </motion.div>
            <div className="opening-footer">made with a little extra love <Heart size={13} fill="currentColor" /></div>
          </motion.section>
        )}
      </AnimatePresence>

      {opened && (
        <motion.div
          className={"music-player " + (musicExpanded ? "music-expanded" : "music-collapsed") + (letterReading ? " music-letter-reading" : "")}
          role="group"
          aria-label="Birthday music player"
          data-testid="music-player"
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: "easeOut" }}
        >
          <button
            className="music-expand"
            onClick={() => setMusicExpanded((expanded) => !expanded)}
            aria-expanded={musicExpanded}
            aria-label={musicExpanded ? "Collapse music controls" : "Expand music controls"}
            data-testid="music-player-toggle"
          >
            <Music2 size={19} aria-hidden="true" />
          </button>
          <AnimatePresence initial={false}>
            {musicExpanded && (
              <motion.div
                className="music-details"
                key="music-details"
                data-testid="music-details"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
              >
                <div className="music-copy">
                  <span className="music-title">{config.music.title} ♡</span>
                  <span className="music-artist">{config.music.artist}</span>
                  <span className="music-status" data-testid="music-status" aria-live="polite">
                    {playing ? "Playing" : "Paused"}
                  </span>
                </div>
                <div className="music-controls">
                  <button
                    className="music-main"
                    onClick={toggleMusic}
                    aria-label={playing ? "Pause music" : "Play music"}
                    disabled={audioUnavailable}
                    data-testid="music-play-toggle"
                  >
                    {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                  </button>
                  <button
                    className="music-mute"
                    onClick={toggleMute}
                    aria-label={muted ? "Unmute music" : "Mute music"}
                    aria-pressed={muted}
                    disabled={audioUnavailable}
                    data-testid="music-mute-toggle"
                  >
                    {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                  </button>
                  <label className="music-volume-label">
                    <Volume2 size={15} aria-hidden="true" />
                    <input
                      className="music-volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volume}
                      onChange={(event) => setVolume(Number(event.currentTarget.value))}
                      aria-label="Music volume"
                      disabled={audioUnavailable}
                      data-testid="music-volume"
                    />
                  </label>
                </div>
                {playbackBlocked && !audioUnavailable && (
                  <button className="music-retry" onClick={toggleMusic} data-testid="music-retry">
                    Tap to play our song ♡
                  </button>
                )}
                {audioUnavailable && musicLink && (
                  <a
                    className="music-listen"
                    href={musicLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Listen to ${config.music.title} by ${config.music.artist} on Spotify`}
                    data-testid="music-listen"
                  >
                    <Music2 size={16} aria-hidden="true" />
                    <span>Listen on Spotify ♡</span>
                  </a>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <section id="birthday" className="birthday-section section-olive">
        <div className="icing-top" aria-hidden="true">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
            <path d="M0 0H1440V28C1395 28 1415 70 1370 70C1328 70 1340 35 1300 35C1260 35 1275 90 1230 90C1185 90 1200 42 1155 42C1110 42 1125 72 1080 72C1035 72 1040 28 995 28C950 28 965 82 920 82C875 82 885 48 840 48C795 48 810 92 765 92C720 92 730 35 685 35C640 35 655 70 610 70C565 70 575 24 530 24C485 24 500 88 455 88C410 88 420 42 375 42C330 42 345 75 300 75C255 75 265 28 220 28C175 28 190 88 145 88C100 88 110 48 65 48C20 48 35 70 0 70Z" fill="#E9A0B2" />
          </svg>
        </div>
        <div className="section-inner birthday-inner">
          <div className="party-scene" data-reveal data-testid="party-scene">
            <div className="balloon balloon-pink"><span /></div>
            <div className="balloon balloon-cream"><span /></div>
            <div className="balloon balloon-rose"><span /></div>
            <div className="party-sparkle sparkle-a">✦</div>
            <div className="party-sparkle sparkle-b">✧</div>
            <div className="party-sparkle sparkle-c">♡</div>
            <div className="cake-illustration" aria-label="Birthday cake with five candles" data-testid="birthday-cake">
              <div className="cake-candles">
                {candles.map((lit, index) => (
                  <button
                    key={index}
                    className="candle-button"
                    onClick={() => extinguishCandle(index)}
                    aria-label={lit ? "Extinguish candle " + (index + 1) : "Candle " + (index + 1) + " extinguished"}
                    disabled={!lit}
                    data-testid={"candle-" + (index + 1)}
                    aria-pressed={!lit}
                  >
                    <span className={"candle-stick " + (lit ? "is-lit" : "is-out")}>
                      <AnimatePresence initial={false}>
                        {lit && (
                          <motion.span
                            className="flame"
                            key="flame"
                            initial={{ opacity: 0, scale: 0.4, y: 5 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.2, y: -8 }}
                            transition={{ duration: reducedMotion ? 0 : 0.28 }}
                          />
                        )}
                      </AnimatePresence>
                    </span>
                  </button>
                ))}
              </div>
              <div className="cake-top" />
              <div className="cake-middle"><span className="cake-drip drip-one" /><span className="cake-drip drip-two" /><span className="cake-drip drip-three" /></div>
              <div className="cake-bottom"><span>♡</span><span>✿</span><span>♡</span></div>
              <div className="cake-plate" />
            </div>
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} className={"confetti confetti-" + (index + 1)} aria-hidden="true" data-testid="birthday-confetti" />
            ))}
          </div>
          <div className="birthday-copy" data-reveal>
            <span className="eyebrow cream-eyebrow">the day we get to celebrate you</span>
            <h2 className="birthday-title">{config.birthdayHeadline}</h2>
            <p className="birthday-subtitle">{config.birthdaySubheading}</p>
            <p className="birthday-intro">{config.birthdayIntroduction}</p>
            <p className="wish-instruction">Make a wish! And no cheating by wishing for unlimited shopping. ♡</p>
            <div className="candle-progress" aria-live="polite" data-testid="candle-progress">
              {candles.every((lit) => !lit) ? (
                <motion.p initial={false} animate={reducedMotion ? {} : { opacity: [0.5, 1], scale: [0.98, 1] }} transition={{ duration: reducedMotion ? 0 : 0.45 }} className="wish-message">
                  {config.birthdayWish}
                </motion.p>
              ) : (
                <span>Tap the little candles to blow them out · {candles.filter(Boolean).length} left</span>
              )}
            </div>
            <button className="button button-cream" onClick={() => scrollTo("memories")}>Our seven months <ArrowDown size={16} /></button>
          </div>
        </div>
        <div className="icing-bottom" aria-hidden="true">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
            <path d="M0 0H1440V35C1395 35 1405 90 1360 90C1315 90 1330 45 1285 45C1240 45 1250 75 1205 75C1160 75 1170 28 1125 28C1080 28 1095 85 1050 85C1005 85 1015 48 970 48C925 48 935 90 890 90C845 90 860 30 815 30C770 30 780 72 735 72C690 72 700 38 655 38C610 38 620 88 575 88C530 88 545 30 500 30C455 30 465 72 420 72C375 72 390 40 345 40C300 40 310 90 265 90C220 90 235 35 190 35C145 35 155 76 110 76C65 76 75 30 30 30H0Z" fill="#FFF4E4" />
          </svg>
        </div>
      </section>

      <section id="memories" className="memories-section section-cream">
        <div className="section-inner">
          <div className="section-heading" data-reveal>
            <span className="eyebrow olive-eyebrow">a little scrapbook of us</span>
            <h2>{config.relationshipHeading} <span className="heading-heart">♡</span></h2>
            <p>{config.relationshipIntro}</p>
          </div>
          <div className="polaroid-grid" hidden={!config.gallery.some(memory => Boolean(memory.image))}>
            {config.gallery.map((memory, index) => memory.image ? (
              <figure
                className={"polaroid polaroid-" + (index + 1)}
                key={memory.id}
                data-reveal="photo"
                data-testid={"memory-" + (index + 1)}
                style={{ transitionDelay: reducedMotion ? "0ms" : Math.min(index, 3) * 40 + "ms" }}
              >
                <motion.button
                  type="button"
                  className="polaroid-open"
                  onClick={() => setActiveMemory(index)}
                  whileHover={reducedMotion ? {} : { scale: 1.02, rotate: 0, y: -2 }}
                  whileTap={reducedMotion ? {} : { scale: 0.985 }}
                  transition={{ duration: reducedMotion ? 0 : 0.16 }}
                  aria-label={"Open scrapbook memory: " + memory.label}
                  data-testid="memory-open"
                >
                  <div className="polaroid-photo">
                    {memory.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={memory.image} alt={memory.label} loading="lazy" />
                    ) : (
                      <div className="photo-placeholder">
                        <span className="placeholder-sparkle">✧</span>
                        <Heart size={28} strokeWidth={1.3} />
                        <span>Add our photo</span>
                      </div>
                    )}
                  </div>
                  <span className="polaroid-caption">
                    <span className="polaroid-label">{memory.label}</span>
                    <span>{memory.caption}</span>
                  </span>
                </motion.button>
                <span className="tape" aria-hidden="true" />
              </figure>
            ) : null)}
          </div>
        </div>
      </section>

      <section id="video-memories" className="video-memories-section section-cream">
        <div className="section-inner">
          <div className="section-heading" data-reveal>
            <span className="eyebrow olive-eyebrow">little moments in motion</span>
            <h2>Our Video Memories <span className="heading-heart">♡</span></h2>
            <p>A few moments to replay whenever you want.</p>
          </div>
          <div className="video-memory-grid">
            {config.videos.map((video) => (
              <article className="video-memory-card" key={video.id} data-reveal data-testid="video-memory-card">
                <div className="video-memory-frame">
                  <video src={video.src} controls muted loop playsInline preload="metadata" data-testid="memory-video" aria-label={video.label} />
                </div>
                <h3>{video.label}</h3>
                <p>{video.caption}</p>
              </article>
            ))}
          </div>
          <p className="video-autoplay-note">Videos play silently when they appear on screen. Use the video controls to turn the sound on.</p>
          <button className="button button-olive video-letter-button" onClick={() => scrollTo("letter")} data-testid="video-letter-next">A letter for you <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="letter" className="letter-section section-olive">
        <div className="section-inner letter-inner">
          <div className="section-heading section-heading-light" data-reveal>
            <span className="eyebrow cream-eyebrow">from my heart to yours</span>
            <h2>{config.letterHeading}</h2>
            <p>A little letter, tucked inside just for you.</p>
          </div>
          <div className={"letter-envelope " + (letterExpanded ? "letter-is-open" : "")} data-testid="letter-envelope">
            <div className="letter-envelope-back" />
            <AnimatePresence initial={false} onExitComplete={() => setLetterClosing(false)}>
              {letterOpen && (
              <motion.article
                key="letter-paper"
                className="letter-paper"
                data-testid="letter-paper"
                initial={reducedMotion ? false : { opacity: 0, y: 30, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.985 }}
                transition={{ duration: reducedMotion ? 0 : 0.44, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <span className="letter-stamp">♡</span>
                <p className="letter-dear">Dear {config.herName},</p>
                {config.letterParagraphs.map((paragraph, index) => (
                  <p className="letter-paragraph" key={index}>{paragraph}</p>
                ))}
                <p className="letter-signoff">{config.letterClosing}<br />With love,<br /><span data-testid="letter-signature">{config.senderSignature} ♡</span></p>
                <div className="letter-flower">✿</div>
              </motion.article>
              )}
            </AnimatePresence>
            {!letterExpanded && (
              <div className="letter-cover">
                <Mail size={35} strokeWidth={1.2} />
                <span>A letter for {config.herName}</span>
                <span className="letter-cover-heart">♡</span>
              </div>
            )}
            <motion.div
              className={"letter-flap " + (letterExpanded ? "letter-flap-open" : "")}
              animate={{ rotateX: letterExpanded ? -180 : 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.72, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ zIndex: letterExpanded ? 1 : 3 }}
              data-testid="letter-flap"
            />
          </div>
          <button className="button button-blush" onClick={toggleLetter} disabled={letterClosing} aria-expanded={letterOpen} data-testid="letter-toggle">
            {letterOpen ? "Fold the letter ♡" : "Open your letter ♡"}
          </button>
          <button className="text-link light-link" onClick={() => scrollTo("notes")}>There are more little things <ArrowDown size={15} /></button>
        </div>
      </section>

      <section id="notes" className="notes-section section-pink">
        <div className="section-inner notes-inner">
          <div className="section-heading" data-reveal>
            <span className="eyebrow olive-eyebrow">tiny pieces of affection</span>
            <h2>{config.bottleHeading}</h2>
            <p>{config.bottleSubtitle}</p>
            <span className="notes-hint">Tap any little note, or give the bottle a shake.</span>
          </div>
          <motion.div
            className="message-bottle"
            animate={bottleShaking || !idleMotion("notes")
                ? { rotate: 0, x: 0, y: 0 }
                : { y: [0, -4, 0], rotate: [0, 1, 0] }}
            transition={{ duration: !bottleShaking && idleMotion("notes") ? 4.2 : 0, repeat: !bottleShaking && idleMotion("notes") ? Infinity : 0, ease: "easeInOut" }}
            data-shaking={bottleShaking ? "true" : "false"}
            data-reveal
            data-testid="message-bottle"
          >
            <div className="bottle-neck" />
            <div className="bottle-lip" />
            <div className="bottle-body">
              <div className="bottle-shine" />
              {config.bottleNotes.map((note, index) => (
                <motion.button
                  type="button"
                  className="tiny-note-paper"
                  key={note.id}
                  style={{
                    left: notePositions[index].left,
                    top: notePositions[index].top,
                    rotate: notePositions[index].rotate,
                    backgroundColor: note.color
                  }}
                  animate={bottleShaking
                    ? reducedMotion
                      ? { x: 0, y: 0, rotate: notePositions[index].rotate }
                      : {
                          x: [0, index % 2 === 0 ? -10 : 10, index % 2 === 0 ? 8 : -8, 0],
                          y: [0, index % 2 === 0 ? -9 : 9, index % 2 === 0 ? 7 : -7, 0],
                          rotate: [notePositions[index].rotate, notePositions[index].rotate + 18, notePositions[index].rotate - 14, notePositions[index].rotate]
                        }
                    : { x: 0, y: 0, rotate: notePositions[index].rotate }}
                  transition={bottleShaking
                    ? { duration: reducedMotion ? 0 : 0.88, ease: "easeInOut" }
                    : { duration: reducedMotion ? 0 : 0.16, ease: "easeOut" }}
                  onClick={() => revealNote(index)}
                  disabled={bottleShaking}
                  whileTap={reducedMotion ? {} : { scale: 1.05 }}
                  aria-label={"Open note " + note.id + ": " + note.title}
                  data-testid={"bottle-note-" + note.id}
                >
                  <span>{note.symbol}</span>
                </motion.button>
              ))}
              <div className="bottle-label">for you <Heart size={14} fill="currentColor" /></div>
            </div>
            <div className="bottle-base" />
          </motion.div>
          <button className="button button-olive shake-button" onClick={shakeBottle} disabled={bottleShaking} data-testid="shake-bottle">
            <Sparkles size={17} /> Shake the bottle
          </button>
          <p className="discover-count" data-testid="note-discovery-count" aria-live="polite">{discoveredNoteIds.length} of {config.bottleNotes.length} notes discovered ♡</p>
          <div className="note-index" aria-label="All little notes">
            {config.bottleNotes.map((note, index) => (
              <button
                key={note.id}
                onClick={() => revealNote(index)}
                disabled={bottleShaking}
                className={"note-index-button " + (discoveredNoteIds.includes(note.id) ? "is-discovered" : "")}
                aria-label={"Discover note " + note.id + ": " + note.title}
                aria-pressed={discoveredNoteIds.includes(note.id)}
              >
                {note.symbol}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="hug" className="hug-section section-cream">
        <div className="section-inner hug-inner">
          <div className="section-heading" data-reveal>
            <span className="eyebrow olive-eyebrow">a hug across the miles</span>
            <h2>{config.hugHeading}</h2>
            <p>{config.hugPrompt}</p>
          </div>
          <div className="hug-animation-wrap" data-reveal>
            <AnimatePresence>
              {hugParticlesVisible && (
                <motion.div className="hug-particles" key={hugBurst} aria-hidden="true" data-testid="hug-particles">
                  {hugParticles.map((particle, index) => (
                    <motion.span
                      key={hugBurst + "-" + index}
                      className="hug-particle"
                      initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.3, 1, 0.65], x: particle.x, y: particle.y }}
                      transition={{ duration: reducedMotion ? 0 : 0.9, delay: reducedMotion ? 0 : particle.delay, ease: "easeOut" }}
                    >
                      {particle.symbol}
                    </motion.span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <motion.button
              key={hugBurst}
              className={"big-heart " + (hugged ? "heart-hugged" : "")}
              onClick={handleHug}
              whileTap={reducedMotion ? {} : { scale: 0.88 }}
              animate={hugged
                ? { scale: [1, 1.1, 1], rotate: [0, -2, 2, 0] }
                : !idleMotion("hug")
                  ? { scale: 1 }
                  : { scale: [1, 1.025, 1] }}
              transition={{ duration: hugged ? (reducedMotion ? 0 : 0.72) : idleMotion("hug") ? 1.8 : 0, repeat: hugged || !idleMotion("hug") ? 0 : Infinity, ease: "easeInOut" }}
              aria-label="Tap to receive a virtual hug"
              data-testid="hug-heart"
            >
              <Heart size={104} fill="currentColor" strokeWidth={1} />
              <span className="heart-sparkle heart-sparkle-one">✦</span>
              <span className="heart-sparkle heart-sparkle-two">♡</span>
              <span className="heart-sparkle heart-sparkle-three">✧</span>
            </motion.button>
          </div>
          <AnimatePresence>
            {hugged && (
              <motion.div
                className="hug-message"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: reducedMotion ? 0 : 0.42 }}
                data-testid="hug-message"
              >
                {config.hugMessage}
              </motion.div>
            )}
          </AnimatePresence>
          <p className="tap-heart-hint">{hugged ? "One more, whenever you need it ♡" : "Tap the heart to unwrap your hug"}</p>
          <button className="button button-olive" onClick={() => scrollTo("meeting")}>One day, together <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="meeting" className="meeting-section">
        <div className="night-sky" aria-hidden="true">
          <div className="moon" data-testid="moon">☾</div>
          {Array.from({ length: 18 }, (_, index) => (
            <span key={index} className={"night-star night-star-" + (index + 1)} data-testid="night-star">✦</span>
          ))}
          {Array.from({ length: 8 }, (_, index) => (
            <span key={index} className={"sky-particle sky-particle-" + (index + 1)} data-testid="sky-particle" />
          ))}
          <div className="connected-stars" data-testid="connected-stars"><span /><i /><span /></div>
        </div>
        <div className="section-inner meeting-inner" data-reveal>
          <span className="eyebrow cream-eyebrow">a little hope on the horizon</span>
          <h2>{config.meetHeading}</h2>
          <p>{config.meetMessage}</p>
          <div className="meeting-signoff">Until then, one day at a time. <Heart size={16} fill="currentColor" /></div>
          <button className="button button-blush" onClick={() => scrollTo("final")}>There's one more surprise <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="final" className="final-section section-pink">
        <div className="section-inner final-inner">
          <div className="section-heading" data-reveal>
            <span className="eyebrow olive-eyebrow">just when you thought we were done</span>
            <h2>{config.finalHeading}</h2>
            <p>I saved one last little thing for you.</p>
          </div>
          <motion.button
            className={"gift-box " + (giftShaking ? "gift-is-shaking" : "") + (giftOpened ? " gift-is-open" : "")}
            onClick={handleGiftOpen}
            animate={giftOpened
              ? { y: 0 }
              : !idleMotion("final") || giftShaking
                ? { y: 0 }
                : { y: [0, -3, 0] }}
            transition={{ duration: giftOpened || giftShaking || !idleMotion("final") ? 0 : 2.8, repeat: giftOpened || giftShaking || !idleMotion("final") ? 0 : Infinity, ease: "easeInOut" }}
            aria-label={giftOpened ? "Birthday gift opened" : giftShaking ? "Opening birthday gift" : "Open the final birthday gift"}
            disabled={giftOpened || giftShaking}
            data-testid="gift-box"
          >
            <motion.span
              className="gift-lid"
              animate={giftOpened
                ? { y: -58, rotate: -18, x: 18, opacity: 0.96 }
                : giftShaking && !reducedMotion
                  ? { rotate: [0, -5, 5, -4, 4, 0] }
                  : { y: 0, rotate: 0, x: 0, opacity: 1 }}
              transition={{ duration: reducedMotion ? 0 : giftOpened ? 0.62 : 0.58, ease: [0.2, 0.8, 0.2, 1] }}
              data-testid="gift-lid"
            />
            <span className="gift-box-body"><span className="gift-ribbon-vertical" /><span className="gift-ribbon-horizontal" /></span>
            <span className="gift-bow">♡</span>
            <AnimatePresence>
              {giftOpened && (
                <motion.span className="gift-confetti" key={giftBurst} aria-hidden="true" data-testid="gift-confetti">
                  {giftConfetti.map((piece) => (
                    <motion.span
                      key={piece.id}
                      className="gift-confetti-piece"
                      style={{ backgroundColor: piece.color }}
                      initial={{ opacity: 0, scale: 0.35, x: 0, y: 0 }}
                      animate={reducedMotion
                        ? { opacity: 1, scale: 1, x: piece.x, y: piece.y, rotate: piece.rotate }
                        : { opacity: [0, 1, 0], scale: [0.35, 1, 0.55], x: piece.x, y: piece.y, rotate: piece.rotate }}
                      transition={{ duration: reducedMotion ? 0 : 1.25, ease: "easeOut", delay: reducedMotion ? 0 : (piece.id % 5) * 0.018 }}
                    />
                  ))}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          <p className="gift-hint">{giftOpened ? "A little something from me to you ♡" : "Tap to open your last surprise"}</p>
          <AnimatePresence>
            {giftOpened && (
              <motion.article
                className="final-message-card"
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.58, ease: "easeOut" }}
                data-testid="gift-message"
              >
                <div className="final-card-flower">✿</div>
                {config.finalMessage.map((paragraph, index) => (
                  <p key={index} className={index === 0 ? "final-message-title" : ""}>{paragraph}</p>
                ))}
                <div className="final-card-heart"><Heart fill="currentColor" size={21} /></div>
              </motion.article>
            )}
          </AnimatePresence>
          <div className="final-footer">made for {config.herName} <Heart size={14} fill="currentColor" /></div>
        </div>
      </section>

      <AnimatePresence onExitComplete={handleNoteExit}>
        {currentNote && (
          <motion.div
            className="note-modal-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            onClick={() => setActiveNote(null)}
            data-testid="note-backdrop"
          >
            <motion.article
              className="note-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="note-modal-title"
              initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
              style={{ backgroundColor: currentNote.color }}
              data-testid="note-dialog"
            >
              <button className="modal-close" onClick={() => setActiveNote(null)} aria-label="Close note"><X size={19} /></button>
              <span className="modal-note-symbol">{currentNote.symbol}</span>
              <span className="eyebrow olive-eyebrow">a little note for you</span>
              <h3 id="note-modal-title">{currentNote.title}</h3>
              <p>{currentNote.message}</p>
              <div className="modal-actions">
                <button className="button button-olive" onClick={revealAnotherNote}>Another little note</button>
                <button className="modal-done" onClick={() => setActiveNote(null)}>Close ♡</button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {currentMemory && (
          <motion.div
            className="photo-lightbox-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveMemory(null)}
            data-testid="photo-lightbox"
          >
            <motion.article
              className="photo-lightbox"
              role="dialog"
              aria-modal="true"
              aria-labelledby="photo-lightbox-title"
              initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: reducedMotion ? 0 : 0.24, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <button className="modal-close" onClick={() => setActiveMemory(null)} aria-label="Close photo" data-testid="photo-lightbox-close"><X size={19} /></button>
              <div className="lightbox-photo">
                {currentMemory.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={currentMemory.image} alt={currentMemory.label} />
                ) : (
                  <div className="photo-placeholder lightbox-placeholder">
                    <Heart size={42} strokeWidth={1.2} />
                    <span>Your favorite memory goes here ♡</span>
                  </div>
                )}
              </div>
              <h3 id="photo-lightbox-title">{currentMemory.label}</h3>
              <p>{currentMemory.caption}</p>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
