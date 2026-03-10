/**
 * SDG47 – Spotify & YT Music Widget | Style 4 (Pill Bar)
 * FIXES:
 * • styleElToken direkt als Funktion (kein lokaler Funktions-Wrapper)
 * • applyWidgetConfig ruft styleElToken() nur auf wenn bereits initialisiert (Guard)
 * • applyCovers-Interval entfernt — Background wird korrekt bei jedem Song-Wechsel gesetzt
 * • getGlobals() → getGlobal() (Singular) + korrekte Response-Struktur (res.variable.value)
 *   → Einstellungen werden beim Start jetzt tatsächlich aus Streamer.bot geladen
 */
document.addEventListener("DOMContentLoaded", () => {
  try {
    const params = new URLSearchParams(location.search);
    const client = new StreamerbotClient({
      host: params.get("host") || "127.0.0.1",
      port: parseInt(params.get("port") || 8080, 10),
      endpoint: params.get("endpoint") || "/",
      password: params.get("password") || "",
      autoReconnect: true,
      immediate: true,
      onConnect: async () => {
        console.log("✅ Verbunden!");
        // ── SHIML_SB_WIDGET_CONFIG beim Start laden ────────────────────
        // FIX: getGlobal() (Singular, persisted=true) — korrekte API-Methode.
        // getGlobals() ignoriert den name-Filter und liefert die falsche Struktur.
        try {
          const res = await client.getGlobal("SHIML_SB_WIDGET_CONFIG", true);
          // Korrekte Response-Struktur: res.variable.value (nicht res.variables[].value)
          const raw = res?.variable?.value ?? res?.value ?? null;
          if (raw) {
            const cfg = typeof raw === "string" ? JSON.parse(raw) : raw;
            console.log("✅ SHIML_SB_WIDGET_CONFIG geladen:", cfg);
            applyWidgetConfig(cfg);
          } else {
            console.warn(
              "⚠️ SHIML_SB_WIDGET_CONFIG leer oder nicht gesetzt — Standardwerte aktiv.",
            );
          }
        } catch (e) {
          console.warn("SHIML_SB_WIDGET_CONFIG beim Start nicht lesbar:", e);
        }
      },
      onDisconnect: () => console.warn("⚠️ Getrennt…"),
      onError: () => console.error("❌ Fehler!"),
    });

    // Pfade zu den lokalen Icon-Dateien — ggf. anpassen
    const pathFileSpotify =
      "Img Ordner/Icon Img Ordner/Spotify Icon Ordner/LogosSpotifyIcon.png";
    const pathFileYouTube =
      "Img Ordner/Icon Img Ordner/YouTube Icon Ordner/Youtube Music Icon.png";
    const spotifyAlt = "Spotify";
    const youtubeAlt = "YouTube Music";

    let songImageUrl = "";
    let musicImgBool = true; // true = Spotify Standard, false = YouTube Music Standard

    // ── Widget-Config ─────────────────────────────────────────────────────
    // Standardwerte — überschrieben sobald Streamer.bot den Global sendet
    let rotateAnimationMs = "60000ms"; // Rotations-Dauer
    let postionRotateBool = true; // true = Uhrzeigersinn, false = Gegenuhrzeigersinn

    // FIX: styleElToken Guard — verhindert Aufruf vor Initialisierung
    let styleElToken = null;

    function applyWidgetConfig(cfg) {
      if (!cfg) return;
      const ms = Math.max(5000, parseInt(cfg.s4_rotateMs ?? 60000, 10));
      const dir = (cfg.s4_rotateDir ?? "cw").toLowerCase();
      rotateAnimationMs = `${ms}ms`;
      postionRotateBool = dir !== "ccw";

      if (!styleElToken) return; // noch nicht initialisiert

      // 1. CSS mit neuen @keyframes + Dauer neu schreiben
      styleElToken();

      // 2. Animation-Neustart erzwingen:
      //    .music-icon-container ist der rotierende Elternteil von musicIconImg.
      //    Kurz auf "none" + Reflow + zurücksetzen damit der Browser die
      //    gecachte laufende Animation verwirft und mit neuer Dauer/Richtung neu startet.
      const iconContainer = musicIconImg?.parentElement;
      if (iconContainer) {
        iconContainer.style.animation = "none";
        void iconContainer.offsetHeight; // Reflow → Browser verwirft gecachte Animation
        iconContainer.style.animation = "";
      }
    }

    let _pendingTransition = null,
      _transitionActive = false;
    let prevIsPlaying = null,
      prevProgressMs = null,
      prevTrackId = null;
    let vizInterval = null;

    const PROGRESS_BACK_TOLERANCE = 1500;
    const TRANSITION_RESTART_DELAY = 40;

    const html = document.documentElement;
    const head = document.head;
    const body = document.body;
    const get = (id) => document.getElementById(id);

    const copy = "copy";
    const dragstart = "dragstart";
    const keydown = "keydown";
    const select = "select";
    const none = "none";
    const def = "default";

    const fontFamilyVar = "--font-family-var";
    const robotoBold = getComputedStyle(html)
      .getPropertyValue(fontFamilyVar)
      .trim();

    // ── htmlToken: Style-Injection ────────────────────────────────────────
    (function htmlToken() {
      // FIX: styleElToken direkt als Funktion — zuverlässige Closure auf alle Variablen
      styleElToken = function () {
        const cssWidthVar = getComputedStyle(html)
          .getPropertyValue("--width-var")
          .trim();
        const cssHeightVar = getComputedStyle(html)
          .getPropertyValue("--height-var")
          .trim();
        const cssBorderRadiusVar = getComputedStyle(html)
          .getPropertyValue("--border-radius-var")
          .trim();
        const cssBrPaddingVar = getComputedStyle(html)
          .getPropertyValue("--border-radius-padding-var")
          .trim();
        const cssBrMarginVar = getComputedStyle(html)
          .getPropertyValue("--border-radius-margin-var")
          .trim();
        const cssBorderVar = getComputedStyle(html)
          .getPropertyValue("--border-var")
          .trim();
        const cssPaddingVar = getComputedStyle(html)
          .getPropertyValue("--padding-block-inline-var")
          .trim();
        const cssMarginVar = getComputedStyle(html)
          .getPropertyValue("--margin-top-left-bottom-right-var")
          .trim();
        const cssFilterVar = getComputedStyle(html)
          .getPropertyValue("--filter-var")
          .trim();
        const cssBdFilterVar = getComputedStyle(html)
          .getPropertyValue("--backdrop-filter-var")
          .trim();
        const cssWkBdFilterVar = getComputedStyle(html)
          .getPropertyValue("--webkit-backdrop-filter-var")
          .trim();

        const rotatePosition = postionRotateBool ? "360deg" : "-360deg";

        const styleData = `
@import url("sdg47-spotify-&-youtube-widget-style-4.css");

.sub-background-contianer {
  -webkit-background-composite: padding !important;
  background:
    url("${songImageUrl}") center / cover no-repeat,
    linear-gradient(100deg, rgba(0,247,255,0.25) 0%, rgba(20,10,40,0.88) 40%, rgba(119,0,255,0.28) 100%) !important;
  background-blend-mode: darken, normal !important;
  filter: brightness(30%) blur(14px) saturate(130%) !important;
  width: ${cssWidthVar} !important;
  height: ${cssHeightVar} !important;
  display: flex !important;
  align-items: center !important; align-content: center !important;
  justify-items: center !important; justify-content: center !important;
  border: 2px solid rgb(255,255,255) !important;
  border-radius: ${cssBorderRadiusVar} !important;
  padding: ${cssBrPaddingVar} !important;
  margin: ${cssBrMarginVar} !important;
  -webkit-user-select: ${none} !important; user-select: ${none} !important;
  cursor: ${def} !important; pointer-events: ${none} !important;
}

.music-icon-container {
  background: rgba(0,0,0,0) !important;
  filter: ${cssFilterVar} !important;
  -webkit-backdrop-filter: ${cssWkBdFilterVar} !important;
  backdrop-filter: ${cssBdFilterVar} !important;
  width: 130px !important; height: 130px !important;
  display: flex !important;
  align-items: center !important; align-content: center !important;
  justify-items: center !important; justify-content: center !important;
  flex-shrink: 0 !important;
  border: ${cssBorderVar} !important;
  padding: ${cssPaddingVar} !important;
  margin: ${cssMarginVar} !important;
  animation: rotate ${rotateAnimationMs} linear infinite !important;
  transition: animation ${rotateAnimationMs} linear !important;
  -webkit-user-select: ${none} !important; user-select: ${none} !important;
  cursor: ${def} !important; pointer-events: ${none} !important;
}

.music-icon {
  color: rgba(0,0,0,0) !important;
  text-decoration: none !important;
}

.transition-target { will-change: opacity; }

.transition-fade-out {
  animation: transition-fade-out 300ms cubic-bezier(0.445, 0.05, 0.55, 0.95) forwards !important;
}
.transition-fade-in {
  animation: transition-fade-in 320ms cubic-bezier(0.445, 0.05, 0.55, 0.95) forwards !important;
}

@keyframes transition-fade-out {
  0%   { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes transition-fade-in {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to   { transform: rotate(${rotatePosition}); }
}
        `;

        const style = document.querySelector("style");
        if (!style) {
          console.warn("Style-Tag im Head-Tag nicht gefunden!");
          return;
        }
        style.innerHTML = styleData;
      };

      styleElToken(); // Initiales Rendering

      (function bodyToken() {
        [copy, dragstart, keydown, select].forEach((event) => {
          if (body) body.addEventListener(event, (e) => e.preventDefault());
        });
        if (body && robotoBold) {
          Object.assign(body.style, {
            fontFamily: robotoBold,
            webkitUserSelect: none,
            userSelect: none,
            cursor: def,
            pointerEvents: none,
          });
        }
      })();
    })();

    // ── DOM-Referenzen ────────────────────────────────────────────────────
    const mainBackgroundDiv = get("mainBackgroundContainerId");
    const mainBlurDiv = get("mainBlurContainerId");
    const subBackgroundDiv = get("subBackgroundContainerId");
    const subVisualizerDiv = get("subVisualizerContainerId");
    const mainControlDiv = get("mainControlContainerId");
    const backgroundColorContainer = get("backgroundColorContainerId");
    const musicIconImg = get("musicIconId");
    const songArtistHOne = get("songArtistHOneId");

    // ── Init ──────────────────────────────────────────────────────────────
    if (songArtistHOne) songArtistHOne.textContent = "";
    if (musicIconImg) {
      musicIconImg.src = musicImgBool ? pathFileSpotify : pathFileYouTube;
      musicIconImg.alt = musicImgBool ? spotifyAlt : youtubeAlt;
    }

    // Visualizer-Bars erzeugen
    if (subVisualizerDiv) {
      for (let i = 0; i < 60; i++) {
        const bar = document.createElement("div");
        bar.classList.add("bar");
        subVisualizerDiv.appendChild(bar);
      }
      startVisualizer();
    }

    // ── Helpers ───────────────────────────────────────────────────────────
    function sanitize(str) {
      const s = str || "";
      return s.length > 55 ? s.slice(0, 55).trim() + "…" : s;
    }
    function sleep(ms) {
      return new Promise((r) => setTimeout(r, ms));
    }

    // ── Glow cycling ──────────────────────────────────────────────────────
    function applyGlows() {
      const rnd = () => Math.floor(Math.random() * 256);
      const g = `drop-shadow(0 0 5px rgba(255,255,255,0.25)) drop-shadow(0 0 12px rgba(${rnd()},${rnd()},${rnd()},0.55)) drop-shadow(0 0 12px rgba(${rnd()},${rnd()},${rnd()},0.45))`;
      const trans = "filter 1.5s ease";
      [mainBackgroundDiv, mainBlurDiv, songArtistHOne].forEach((el) => {
        if (el) {
          el.style.filter = g;
          el.style.transition = trans;
        }
      });
    }
    applyGlows();
    setInterval(applyGlows, 1500);

    // FIX: applyCovers-Interval entfernt — Background wird direkt bei Song-Wechsel gesetzt
    // Helper-Funktion zum Background-Setzen (wird in handleSongData wiederverwendet)
    function setSubBackground(imgUrl) {
      if (!subBackgroundDiv) return;
      const _bg = imgUrl
        ? `url("${imgUrl}") center / cover no-repeat, linear-gradient(100deg, rgba(0,247,255,0.25) 0%, rgba(20,10,40,0.88) 40%, rgba(119,0,255,0.28) 100%)`
        : `linear-gradient(100deg, rgba(0,247,255,0.25) 0%, rgba(20,10,40,0.88) 40%, rgba(119,0,255,0.28) 100%)`;
      subBackgroundDiv.style.background = _bg;
      subBackgroundDiv.style.backgroundBlendMode = "darken, normal";
      subBackgroundDiv.style.filter =
        "brightness(30%) blur(14px) saturate(130%)";
    }

    // ── Music Icon Update ─────────────────────────────────────────────────
    function updateMusicIcon(source) {
      if (!musicIconImg) return;
      if (source === "ytmusic") {
        musicIconImg.src = pathFileYouTube;
        musicIconImg.alt = youtubeAlt;
      } else {
        musicIconImg.src = pathFileSpotify;
        musicIconImg.alt = spotifyAlt;
      }
    }

    // ── Visualizer ────────────────────────────────────────────────────────
    function updateBars() {
      if (!subVisualizerDiv) return;
      const bars = subVisualizerDiv.querySelectorAll(".bar");
      const rnd = () => Math.floor(Math.random() * 256);
      const [r1, g1, b1] = [rnd(), rnd(), rnd()];
      const [r2, g2, b2] = [rnd(), rnd(), rnd()];
      bars.forEach((bar, i) => {
        const v = Math.max(
          0.05,
          (Math.random() * 0.8 + 0.1) *
            (0.5 + 0.5 * Math.sin(Date.now() / 220 + i)),
        );
        bar.style.transform = `scaleY(${v})`;
        const half = bars.length / 2;
        const dist = Math.abs(i - half) / half;
        const alpha = 0.15 + (1 - dist) * 0.4;
        bar.style.background =
          i % 2 === 0
            ? `rgba(${r1},${g1},${b1},${alpha})`
            : `rgba(${r2},${g2},${b2},${alpha})`;
      });
    }
    function startVisualizer() {
      if (vizInterval) return;
      updateBars();
      vizInterval = setInterval(updateBars, 200);
    }
    function stopVisualizer() {
      clearInterval(vizInterval);
      vizInterval = null;
      subVisualizerDiv
        ?.querySelectorAll(".bar")
        .forEach((b) => (b.style.transform = "scaleY(0.05)"));
    }

    // ── Song-Text Transition ──────────────────────────────────────────────
    async function performTransition(s, direction) {
      if (_transitionActive) {
        _pendingTransition = { s, direction };
        return;
      }
      _transitionActive = true;
      try {
        const slideOut =
          direction === "prev" ? "translateX(20px)" : "translateX(-20px)";
        const slideIn =
          direction === "prev" ? "translateX(-20px)" : "translateX(20px)";
        if (songArtistHOne) {
          songArtistHOne.style.transition = "opacity 280ms, transform 280ms";
          songArtistHOne.style.opacity = "0";
          songArtistHOne.style.transform = slideOut;
        }
        if (musicIconImg) {
          musicIconImg.style.transition = "opacity 300ms";
          musicIconImg.style.opacity = "0.3";
        }
        await sleep(240);

        updateMusicIcon(s.source || "spotify");
        if (styleElToken) styleElToken();
        const songText = sanitize(s.trackName || "");
        const artistText = sanitize(s.artists || "");
        if (songArtistHOne) {
          songArtistHOne.textContent =
            songText && artistText
              ? `${songText} – ${artistText}`
              : songText || artistText;
          songArtistHOne.style.transform = slideIn;
          void songArtistHOne.offsetHeight;
          songArtistHOne.style.transition = "opacity 380ms, transform 380ms";
          songArtistHOne.style.transform = "translateX(0)";
          songArtistHOne.style.opacity = "1";
        }
        if (musicIconImg) {
          musicIconImg.style.transition = "opacity 300ms";
          musicIconImg.style.opacity = "1";
        }
      } catch (e) {
        console.error(e);
      } finally {
        await sleep(TRANSITION_RESTART_DELAY);
        _transitionActive = false;
        if (_pendingTransition) {
          const n = _pendingTransition;
          _pendingTransition = null;
          performTransition(n.s, n.direction).catch(console.error);
        }
      }
    }

    // ── Global-Variable Listener ──────────────────────────────────────────

    // FIX: isTrackRepeated fehlte komplett in Style 4 — dadurch löste progressWentBack
    // bei jedem Loop fälschlicherweise einen "prev"-Transition aus.
    function isTrackRepeated(pTrackId, pProgressMs, s) {
      return (
        !!pTrackId &&
        pTrackId === s.trackId &&
        (s.progressMs || 0) <= 2000 &&
        pProgressMs != null &&
        pProgressMs > Math.max(0, (s.durationMs || 0) - 3000)
      );
    }

    client.on("Misc.GlobalVariableUpdated", ({ data }) => {
      if (!data || !data.name) return;

      // Widget-Config live aktualisieren
      if (data.name === "SHIML_SB_WIDGET_CONFIG") {
        try {
          const cfg =
            typeof data.newValue === "string"
              ? JSON.parse(data.newValue)
              : data.newValue;
          applyWidgetConfig(cfg);
        } catch (e) {
          console.error("Parse-Fehler SHIML_SB_WIDGET_CONFIG:", e);
        }
        return;
      }

      if (data.name !== "SHIML_SB_INFO") return;
      try {
        const parsed =
          typeof data.newValue === "string"
            ? JSON.parse(data.newValue)
            : data.newValue;
        if (!parsed || !parsed.songInfo) return;
        const s = parsed.songInfo;

        const trackChanged = prevTrackId !== null && s.trackId !== prevTrackId;
        // FIX: Wiederholung vor progressWentBack prüfen — Loop springt zurück zu ~0ms,
        // was sonst als "prev" fehlinterpretiert wird und einen Transition auslöst.
        const trackRepeated = isTrackRepeated(prevTrackId, prevProgressMs, s);
        const progressWentBack =
          !trackRepeated &&
          prevProgressMs !== null &&
          (s.progressMs || 0) + PROGRESS_BACK_TOLERANCE < prevProgressMs;

        let direction = "auto";
        if (trackChanged) direction = "next";
        if (progressWentBack) direction = "prev";
        // trackRepeated → direction bleibt "auto", kein Transition

        if (trackChanged || progressWentBack || prevTrackId === null) {
          songImageUrl = s.coverImageUrl || "";
          if (styleElToken) styleElToken();
          setSubBackground(songImageUrl);
        }

        // FIX: trackRepeated nicht mehr in der Bedingung
        if (trackChanged || progressWentBack || prevTrackId === null) {
          performTransition(s, direction).catch(console.error);
        } else {
          // Auch bei Wiederholung: Text still-update (kein visueller Wechsel)
          const songText = sanitize(s.trackName || "");
          const artistText = sanitize(s.artists || "");
          if (songArtistHOne) {
            songArtistHOne.textContent =
              songText && artistText
                ? `${songText} – ${artistText}`
                : songText || artistText;
          }
          updateMusicIcon(s.source || "spotify");
          if (styleElToken) styleElToken();
        }

        if (s.isPlaying) startVisualizer();
        else stopVisualizer();

        prevTrackId = s.trackId;
        prevProgressMs = s.progressMs;
        prevIsPlaying = s.isPlaying;
      } catch (e) {
        console.error("Parse-Fehler SHIML_SB_INFO:", e);
      }
    });

    // ── elementToken: Security ────────────────────────────────────────────
    (function elementToken() {
      const elementArray = [
        mainBackgroundDiv,
        mainBlurDiv,
        subVisualizerDiv,
        mainControlDiv,
        backgroundColorContainer,
        musicIconImg,
        songArtistHOne,
      ];
      const eventArray = [copy, dragstart, keydown, select];
      elementArray.forEach((element) => {
        if (!element) return;
        eventArray.forEach((event) =>
          element.addEventListener(event, (e) => e.preventDefault()),
        );
      });
      elementArray.filter(Boolean).forEach((element) => {
        if (element && robotoBold) {
          Object.assign(element.style, {
            fontFamily: robotoBold,
            webkitUserSelect: none,
            userSelect: none,
            cursor: def,
            pointerEvents: none,
          });
        }
      });
    })();
  } catch (error) {
    console.error("Haupt-Fehler:", error);
  }
});
