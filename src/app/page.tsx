"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown, Heart, Mail, Music2, Pause, Play, Sparkles, Volume2, VolumeX, X
} from "lucide-react";
import { birthdayConfig as config } from "@/config/birthday";

const candleCount = 5;
const notePositions = [
  { left: "20%", top: "27%", rotate: "-12deg" },
  { left: "52%", top: "21%", rotate: "9deg" },
  { left: "35%", top: "42%", rotate: "5deg" },
  { left: "62%", top: "44%", rotate: "-8deg" },
  { left: "17%", top: "57%", rotate: "8deg" },
  { left: "46%", top: "62%", rotate: "-6deg" },
  { left: "68%", top: "66%", rotate: "11deg" },
  { left: "32%", top: "76%", rotate: "-9deg" }
];

export default function BirthdayPage() {
  const reduceMotion = useReducedMotion();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [opened, setOpened] = useState(false);
  const [candles, setCandles] = useState<boolean[]>(Array(candleCount).fill(true));
  const [letterOpen, setLetterOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const [bottleShaking, setBottleShaking] = useState(false);
  const [hugged, setHugged] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start"
    });
  };

  const startMusic = () => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;
    audio.muted = muted;
    audio.play().then(() => setPlaying(true)).catch(() => {
      setPlaying(false);
      setAudioUnavailable(true);
    });
  };

  const openEnvelope = () => {
    if (opened) return;
    setOpened(true);
    startMusic();
    window.setTimeout(() => scrollTo("birthday"), reduceMotion ? 100 : 950);
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;
    if (audio.paused) {
      audio.muted = muted;
      audio.play().then(() => setPlaying(true)).catch(() => {
        setPlaying(false);
        setAudioUnavailable(true);
      });
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (audioRef.current) audioRef.current.muted = nextMuted;
  };

  const extinguishCandle = (index: number) => {
    setCandles((current) => current.map((lit, i) => (i === index ? false : lit)));
  };

  const shakeBottle = () => {
    setBottleShaking(true);
    const choice = Math.floor(Math.random() * config.bottleNotes.length);
    window.setTimeout(() => {
      setBottleShaking(false);
      setActiveNote(choice);
    }, reduceMotion ? 50 : 850);
  };

  const currentNote = activeNote === null ? null : config.bottleNotes[activeNote];

  return (
    <main className="site-shell">
      <audio
        ref={audioRef}
        src={config.music.src}
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setAudioUnavailable(true);
          setPlaying(false);
        }}
      />

      <AnimatePresence>
        {!opened && (
          <motion.section
            className="opening-screen"
            key="opening"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: reduceMotion ? 0 : 0.7 }}
            aria-label="A birthday surprise for Abby"
          >
            <div className="opening-doodle doodle-one">✿</div>
            <div className="opening-doodle doodle-two">♡</div>
            <div className="opening-doodle doodle-three">✧</div>
            <motion.div
              className="opening-content"
              initial={{ y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.7 }}
            >
              <span className="eyebrow opening-eyebrow">A little something, just for you</span>
              <h1>Hey, {config.herName}!</h1>
              <p className="opening-subtitle">{config.openingLine}</p>
              <button className="envelope-button" onClick={openEnvelope} aria-label="Open your birthday surprise">
                <motion.span
                  className="envelope-art"
                  animate={reduceMotion ? {} : { y: [0, -9, 0], rotate: [0, 1.2, 0] }}
                  transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                >
                  <span className="envelope-back" />
                  <span className="envelope-letter">
                    <span>For {config.herName}</span>
                    <Heart size={20} fill="currentColor" />
                  </span>
                  <motion.span
                    className="envelope-flap"
                    animate={opened ? { rotateX: 180 } : { rotateX: 0 }}
                    transition={{ duration: 0.55 }}
                  />
                  <span className="envelope-front" />
                  <span className="envelope-seal"><Heart size={25} fill="currentColor" /></span>
                  <span className="envelope-flower">✿</span>
                </motion.span>
                <span className="envelope-cta">Open your surprise ♡</span>
              </button>
              <p className="tiny-note">P.S. This little world was made for you.</p>
            </motion.div>
            <div className="opening-footer">made with a little extra love <Heart size={13} fill="currentColor" /></div>
          </motion.section>
        )}
      </AnimatePresence>

      {opened && (
        <div className="music-player" role="group" aria-label="Background music controls">
          <button className="music-main" onClick={toggleMusic} aria-label={playing ? "Pause music" : "Play music"} disabled={audioUnavailable}>
            {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
          </button>
          <div className="music-copy">
            <span className="music-title">{config.music.title}</span>
            <span className="music-artist">{audioUnavailable ? "Add your audio file to enable music" : config.music.artist}</span>
          </div>
          <button className="music-mute" onClick={toggleMute} aria-label={muted ? "Unmute music" : "Mute music"} disabled={audioUnavailable}>
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <span className="music-note"><Music2 size={14} /></span>
        </div>
      )}

      <section id="birthday" className="birthday-section section-olive">
        <div className="icing-top" aria-hidden="true">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
            <path d="M0 0H1440V28C1395 28 1415 70 1370 70C1328 70 1340 35 1300 35C1260 35 1275 90 1230 90C1185 90 1200 42 1155 42C1110 42 1125 72 1080 72C1035 72 1040 28 995 28C950 28 965 82 920 82C875 82 885 48 840 48C795 48 810 92 765 92C720 92 730 35 685 35C640 35 655 70 610 70C565 70 575 24 530 24C485 24 500 88 455 88C410 88 420 42 375 42C330 42 345 75 300 75C255 75 265 28 220 28C175 28 190 88 145 88C100 88 110 48 65 48C20 48 35 70 0 70Z" fill="#E9A0B2" />
          </svg>
        </div>
        <div className="section-inner birthday-inner">
          <motion.div className="party-scene" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: reduceMotion ? 0 : 0.7 }}>
            <div className="balloon balloon-pink"><span /></div>
            <div className="balloon balloon-cream"><span /></div>
            <div className="balloon balloon-rose"><span /></div>
            <div className="party-sparkle sparkle-a">✦</div>
            <div className="party-sparkle sparkle-b">✧</div>
            <div className="party-sparkle sparkle-c">♡</div>
            <div className="party-hat">🎉</div>
            <div className="cake-illustration" aria-label="Birthday cake with five candles">
              <div className="cake-candles">
                {candles.map((lit, index) => (
                  <button
                    key={index}
                    className={"candle " + (lit ? "is-lit" : "is-out")}
                    onClick={() => extinguishCandle(index)}
                    aria-label={(lit ? "Extinguish" : "Candle") + " candle " + (index + 1)}
                    disabled={!lit}
                  >
                    {lit && <span className="flame" />}
                  </button>
                ))}
              </div>
              <div className="cake-top" />
              <div className="cake-middle"><span className="cake-drip drip-one" /><span className="cake-drip drip-two" /><span className="cake-drip drip-three" /></div>
              <div className="cake-bottom"><span>♡</span><span>✿</span><span>♡</span></div>
              <div className="cake-plate" />
            </div>
            <div className="confetti confetti-one" />
            <div className="confetti confetti-two" />
            <div className="confetti confetti-three" />
            <div className="confetti confetti-four" />
            <div className="confetti confetti-five" />
          </motion.div>
          <motion.div className="birthday-copy" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: reduceMotion ? 0 : 0.12 }}>
            <span className="eyebrow cream-eyebrow">the day we get to celebrate you</span>
            <h2 className="birthday-title">{config.birthdayHeadline}</h2>
            <p className="birthday-subtitle">{config.birthdaySubheading}</p>
            <p className="birthday-intro">{config.birthdayIntroduction}</p>
            <p className="wish-instruction">Make a wish! And no cheating by wishing for unlimited shopping. ♡</p>
            <div className="candle-progress" aria-live="polite">
              {candles.every((lit) => !lit) ? (
                <motion.p initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="wish-message">
                  {config.birthdayWish}
                </motion.p>
              ) : (
                <span>Tap the little candles to blow them out · {candles.filter(Boolean).length} left</span>
              )}
            </div>
            <button className="button button-cream" onClick={() => scrollTo("memories")}>Our seven months <ArrowDown size={16} /></button>
          </motion.div>
        </div>
        <div className="icing-bottom" aria-hidden="true">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
            <path d="M0 0H1440V35C1395 35 1405 90 1360 90C1315 90 1330 45 1285 45C1240 45 1250 75 1205 75C1160 75 1170 28 1125 28C1080 28 1095 85 1050 85C1005 85 1015 48 970 48C925 48 935 90 890 90C845 90 860 30 815 30C770 30 780 72 735 72C690 72 700 38 655 38C610 38 620 88 575 88C530 88 545 30 500 30C455 30 465 72 420 72C375 72 390 40 345 40C300 40 310 90 265 90C220 90 235 35 190 35C145 35 155 76 110 76C65 76 75 30 30 30H0Z" fill="#FFF4E4" />
          </svg>
        </div>
      </section>

      <section id="memories" className="memories-section section-cream">
        <div className="section-inner">
          <motion.div className="section-heading" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <span className="eyebrow olive-eyebrow">a little scrapbook of us</span>
            <h2>{config.relationshipHeading} <span className="heading-heart">♡</span></h2>
            <p>{config.relationshipIntro}</p>
          </motion.div>
          <div className="polaroid-grid">
            {config.gallery.map((memory, index) => (
              <motion.figure
                className={"polaroid polaroid-" + (index + 1)}
                key={memory.id}
                initial={{ opacity: 0, y: 22, rotate: index % 2 === 0 ? -4 : 4 }}
                whileInView={{ opacity: 1, y: 0, rotate: index % 2 === 0 ? -2 : 2 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: reduceMotion ? 0 : index * 0.06, duration: reduceMotion ? 0 : 0.45 }}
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
                <figcaption>
                  <span className="polaroid-label">{memory.label}</span>
                  <span>{memory.caption}</span>
                </figcaption>
                <span className="tape" aria-hidden="true" />
              </motion.figure>
            ))}
          </div>
          <p className="gallery-note"><Sparkles size={15} /> Your real photos and screenshots can be added in <code>src/config/birthday.ts</code>.</p>
          <button className="button button-olive" onClick={() => scrollTo("letter")}>A letter for you <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="letter" className="letter-section section-olive">
        <div className="section-inner letter-inner">
          <motion.div className="section-heading section-heading-light" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <span className="eyebrow cream-eyebrow">from my heart to yours</span>
            <h2>{config.letterHeading}</h2>
            <p>A little letter, tucked inside just for you.</p>
          </motion.div>
          <div className={"letter-envelope " + (letterOpen ? "letter-is-open" : "")}>
            <div className="letter-envelope-back" />
            <AnimatePresence mode="wait">
              {letterOpen ? (
                <motion.article
                  key="letter"
                  className="letter-paper"
                  initial={{ opacity: 0, y: 45, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: reduceMotion ? 0 : 0.55 }}
                >
                  <span className="letter-stamp">♡</span>
                  <p className="letter-dear">Dear {config.herName},</p>
                  {config.letterParagraphs.map((paragraph, index) => (
                    <motion.p
                      key={index}
                      className="letter-paragraph"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: reduceMotion ? 0 : 0.22 + index * 0.16 }}
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                  <p className="letter-signoff">{config.letterClosing}<br />With love,<br /><span>{config.myName} ♡</span></p>
                  <div className="letter-flower">✿</div>
                </motion.article>
              ) : (
                <motion.div key="closed" className="letter-cover" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Mail size={35} strokeWidth={1.2} />
                  <span>A letter for {config.herName}</span>
                  <span className="letter-cover-heart">♡</span>
                </motion.div>
              )}
            </AnimatePresence>
            {!letterOpen && <div className="letter-flap" />}
          </div>
          <button className="button button-blush" onClick={() => setLetterOpen((value) => !value)}>
            {letterOpen ? "Fold the letter ♡" : "Open your letter ♡"}
          </button>
          <button className="text-link light-link" onClick={() => scrollTo("notes")}>There are more little things <ArrowDown size={15} /></button>
        </div>
      </section>

      <section id="notes" className="notes-section section-pink">
        <div className="section-inner notes-inner">
          <motion.div className="section-heading" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <span className="eyebrow olive-eyebrow">tiny pieces of affection</span>
            <h2>{config.bottleHeading}</h2>
            <p>{config.bottleSubtitle}</p>
            <span className="notes-hint">Tap any little note, or give the bottle a shake.</span>
          </motion.div>
          <motion.div
            className={"message-bottle " + (bottleShaking ? "bottle-shaking" : "")}
            animate={bottleShaking && !reduceMotion ? { rotate: [-5, 5, -4, 4, 0], x: [-4, 4, -3, 3, 0] } : {}}
            transition={{ duration: 0.8 }}
          >
            <div className="bottle-neck" />
            <div className="bottle-lip" />
            <div className="bottle-body">
              <div className="bottle-shine" />
              {config.bottleNotes.map((note, index) => (
                <button
                  className="tiny-note-paper"
                  key={note.id}
                  style={{
                    left: notePositions[index].left,
                    top: notePositions[index].top,
                    transform: "rotate(" + notePositions[index].rotate + ")",
                    backgroundColor: note.color
                  }}
                  onClick={() => setActiveNote(index)}
                  aria-label={"Open note " + note.id + ": " + note.title}
                >
                  <span>{note.symbol}</span>
                </button>
              ))}
              <div className="bottle-label">for you <Heart size={14} fill="currentColor" /></div>
            </div>
            <div className="bottle-base" />
          </motion.div>
          <button className="button button-olive shake-button" onClick={shakeBottle}>
            <Sparkles size={17} /> Shake the bottle
          </button>
          <p className="discover-count">8 little notes, all waiting to be found ♡</p>
          <div className="note-index" aria-label="All eight notes">
            {config.bottleNotes.map((note, index) => (
              <button key={note.id} onClick={() => setActiveNote(index)} className="note-index-button" aria-label={"Discover note " + note.id}>
                {note.symbol}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="hug" className="hug-section section-cream">
        <div className="section-inner hug-inner">
          <motion.div className="section-heading" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <span className="eyebrow olive-eyebrow">a hug across the miles</span>
            <h2>{config.hugHeading}</h2>
            <p>{config.hugPrompt}</p>
          </motion.div>
          <motion.button
            className={"big-heart " + (hugged ? "heart-hugged" : "")}
            onClick={() => setHugged(true)}
            whileTap={reduceMotion ? {} : { scale: 0.88 }}
            animate={hugged && !reduceMotion ? { scale: [1, 1.16, 1] } : {}}
            transition={{ duration: 0.55 }}
            aria-label="Tap to receive a virtual hug"
          >
            <Heart size={104} fill="currentColor" strokeWidth={1} />
            <span className="heart-sparkle heart-sparkle-one">✦</span>
            <span className="heart-sparkle heart-sparkle-two">♡</span>
            <span className="heart-sparkle heart-sparkle-three">✧</span>
          </motion.button>
          <AnimatePresence>
            {hugged && (
              <motion.div className="hug-message" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {config.hugMessage}
              </motion.div>
            )}
          </AnimatePresence>
          <p className="tap-heart-hint">{hugged ? "One more, whenever you need it ♡" : "Tap the heart to unwrap your hug"}</p>
          <button className="button button-olive" onClick={() => scrollTo("meeting")}>One day, together <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="meeting" className="meeting-section">
        <div className="night-sky">
          <div className="moon">☾</div>
          {Array.from({ length: 18 }, (_, index) => (
            <span key={index} className={"night-star night-star-" + (index + 1)}>✦</span>
          ))}
          <div className="connected-stars"><span /><i /><span /></div>
        </div>
        <div className="section-inner meeting-inner">
          <span className="eyebrow cream-eyebrow">a little hope on the horizon</span>
          <h2>{config.meetHeading}</h2>
          <p>{config.meetMessage}</p>
          <div className="meeting-signoff">Until then, one day at a time. <Heart size={16} fill="currentColor" /></div>
          <button className="button button-blush" onClick={() => scrollTo("final")}>There's one more surprise <ArrowDown size={16} /></button>
        </div>
      </section>

      <section id="final" className="final-section section-pink">
        <div className="section-inner final-inner">
          <motion.div className="section-heading" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <span className="eyebrow olive-eyebrow">just when you thought we were done</span>
            <h2>{config.finalHeading}</h2>
            <p>I saved one last little thing for you.</p>
          </motion.div>
          <button className={"gift-box " + (giftOpened ? "gift-is-open" : "")} onClick={() => setGiftOpened(true)} aria-label="Open the final birthday gift">
            <motion.span className="gift-lid" animate={giftOpened && !reduceMotion ? { y: -52, rotate: -16, x: 14 } : {}} transition={{ duration: 0.55 }} />
            <span className="gift-box-body"><span className="gift-ribbon-vertical" /><span className="gift-ribbon-horizontal" /></span>
            <span className="gift-bow">♡</span>
            {giftOpened && <span className="gift-confetti">✦　♡　✧　✿</span>}
          </button>
          <p className="gift-hint">{giftOpened ? "A little something from me to you ♡" : "Tap to open your last surprise"}</p>
          <AnimatePresence>
            {giftOpened && (
              <motion.article className="final-message-card" initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: reduceMotion ? 0 : 0.55 }}>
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

      <AnimatePresence>
        {currentNote && (
          <motion.div className="note-modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActiveNote(null)}>
            <motion.article
              className="note-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="note-modal-title"
              initial={{ opacity: 0, y: 25, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.96 }}
              onClick={(event) => event.stopPropagation()}
              style={{ backgroundColor: currentNote.color }}
            >
              <button className="modal-close" onClick={() => setActiveNote(null)} aria-label="Close note"><X size={19} /></button>
              <span className="modal-note-symbol">{currentNote.symbol}</span>
              <span className="eyebrow olive-eyebrow">a little note for you</span>
              <h3 id="note-modal-title">{currentNote.title}</h3>
              <p>{currentNote.message}</p>
              <div className="modal-actions">
                <button className="button button-olive" onClick={() => setActiveNote((activeNote! + 1) % config.bottleNotes.length)}>Another little note</button>
                <button className="modal-done" onClick={() => setActiveNote(null)}>Close ♡</button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
