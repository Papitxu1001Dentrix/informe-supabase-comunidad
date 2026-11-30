/**
 * ============================================================================
 * SUPABASE: INFORME NARRATIVO FORMATIVO Y GUÍA ABIERTA
 * Motor Interactivo Principal — 100 % Nativo, Accesible y Privado (Cliente)
 * Alineación: WAI-AA / WCAG 2.1 · Real Decreto 1112/2018 · ISO/IEC 27001
 * Autoría: Juan Daniel Blázquez Antón (Dentrix / Papitxu1001Dentrix)
 * Licencia: CC BY 4.0 Internacional
 * ============================================================================
 */

(function () {
  "use strict";

  /* --------------------------------------------------------------------------
     1. DICCIONARIO DE INTERFAZ Y PREFERENCIAS DE IDIOMA DEL NAVEGADOR
     -------------------------------------------------------------------------- */
  const UI_STRINGS = {
    es: {
      searchPlaceholder: "Ej. PostgreSQL, Realtime, RAG, JWT, Salud...",
      clearBtn: "Limpiar",
      readBtn: "Leer artículo",
      pauseBtn: "Pausar",
      resumeBtn: "Reanudar",
      stopBtn: "Detener",
      syncBtn: "Sincronizar",
      langNoticeAuto: "Idioma sincronizado automáticamente con la preferencia del navegador",
      langNoticeManual: "Idioma de interfaz ajustado manualmente mediante propiedades del navegador",
      searchEmpty: "Mostrando todas las secciones del informe.",
      searchResults: (count, term) =>
        count === 0
          ? `No se encontraron coincidencias para "${term}".`
          : `Se encontraron ${count} bloque(s) relacionados con "${term}".`,
      speechUnsupported: "El navegador actual no dispone de síntesis de voz integrada.",
      speechReading: "Lectura documental en curso.",
      speechPaused: "Lectura documental en pausa.",
      speechStopped: "Lectura documental detenida.",
      localCalcNote: "Cálculo 100% local en el navegador del visitante, sin envío de datos a servidores externos."
    },
    eu: {
      searchPlaceholder: "Adib. PostgreSQL, Realtime, RAG, JWT, Osasuna...",
      clearBtn: "Garbitu",
      readBtn: "Artikulua irakurri",
      pauseBtn: "Pausatu",
      resumeBtn: "Jarraitu",
      stopBtn: "Gelditu",
      syncBtn: "Sinkronizatu",
      langNoticeAuto: "Hizkuntza nabigatzailearen hobespenekin automatikoki sinkronizatuta",
      langNoticeManual: "Interfazearen hizkuntza eskuz egokituta nabigatzailearen propietateen bidez",
      searchEmpty: "Txosteneko atal guztiak erakusten.",
      searchResults: (count, term) =>
        count === 0
          ? `Ez da emaitzarik aurkitu "${term}" bilaketarako.`
          : `${count} bloke aurkitu dira "${term}" bilaketarekin lotuta.`,
      speechUnsupported: "Nabigatzaile honek ez du ahots-sintesi integraturik.",
      speechReading: "Dokumentuaren irakurketa martxan.",
      speechPaused: "Dokumentuaren irakurketa pausatuta.",
      speechStopped: "Dokumentuaren irakurketa geldituta.",
      localCalcNote: "Kalkulua %100ean bisitariaren nabigatzailean egiten da, kanpoko zerbitzarietara daturik bidali gabe."
    },
    en: {
      searchPlaceholder: "E.g., PostgreSQL, Realtime, RAG, JWT, Health...",
      clearBtn: "Clear",
      readBtn: "Read article",
      pauseBtn: "Pause",
      resumeBtn: "Resume",
      stopBtn: "Stop",
      syncBtn: "Sync",
      langNoticeAuto: "Language automatically synced with browser preferences",
      langNoticeManual: "Interface language manually set using browser properties",
      searchEmpty: "Displaying all report sections.",
      searchResults: (count, term) =>
        count === 0
          ? `No matches found for "${term}".`
          : `Found ${count} block(s) matching "${term}".`,
      speechUnsupported: "The current browser does not support built-in speech synthesis.",
      speechReading: "Document reading in progress.",
      speechPaused: "Document reading paused.",
      speechStopped: "Document reading stopped.",
      localCalcNote: "100% local calculation in the visitor's browser, with zero data sent to external servers."
    }
  };

  let activeLocale = "es";

  function detectBrowserLocale() {
    const rawLang =
      (Array.isArray(navigator.languages) && navigator.languages[0]) ||
      navigator.language ||
      "es-ES";
    const normalized = rawLang.toLowerCase();
    if (normalized.startsWith("eu")) return "eu";
    if (normalized.startsWith("en")) return "en";
    return "es";
  }

  function applyLanguagePreference(mode) {
    const selector = document.getElementById("selector-idioma-nav");
    const notice = document.getElementById("aviso-traduccion-nav");
    const searchInput = document.getElementById("buscador-guia");
    const clearBtn = document.getElementById("limpiar-busqueda");
    const readBtn = document.getElementById("btn-leer");
    const pauseBtn = document.getElementById("btn-pausar");
    const stopBtn = document.getElementById("btn-detener");
    const syncBtn = document.getElementById("btn-sincronizar-nav");

    const selectedMode = mode || (selector ? selector.value : "auto");
    const resolved = selectedMode === "auto" ? detectBrowserLocale() : selectedMode;
    activeLocale = UI_STRINGS[resolved] ? resolved : "es";

    document.documentElement.lang = activeLocale;
    const dict = UI_STRINGS[activeLocale];

    if (searchInput) searchInput.placeholder = dict.searchPlaceholder;
    if (clearBtn) clearBtn.textContent = dict.clearBtn;
    if (readBtn) readBtn.textContent = dict.readBtn;
    if (pauseBtn && !pauseBtn.dataset.paused) pauseBtn.textContent = dict.pauseBtn;
    if (stopBtn) stopBtn.textContent = dict.stopBtn;
    if (syncBtn) syncBtn.textContent = dict.syncBtn;

    if (notice) {
      const browserRaw = navigator.language || "es-ES";
      notice.textContent =
        selectedMode === "auto"
          ? `${dict.langNoticeAuto} (${browserRaw}).`
          : `${dict.langNoticeManual} (${activeLocale.toUpperCase()}).`;
    }
  }

  /* --------------------------------------------------------------------------
     2. BUSCADOR INSTANTÁNEO ACCESIBLE
     -------------------------------------------------------------------------- */
  function initSearch() {
    const input = document.getElementById("buscador-guia");
    const clearBtn = document.getElementById("limpiar-busqueda");
    const status = document.getElementById("estado-busqueda");
    const sections = Array.from(document.querySelectorAll(".doc-section"));
    const subItems = Array.from(document.querySelectorAll(".sub-block, .info-card"));

    if (!input || sections.length === 0) return;

    function normalizeText(text) {
      return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    }

    function performFilter() {
      const rawQuery = input.value.trim();
      const query = normalizeText(rawQuery);
      const dict = UI_STRINGS[activeLocale] || UI_STRINGS.es;

      // Limpiar estados previos
      sections.forEach((sec) => {
        sec.classList.remove("search-match", "search-hidden");
      });
      subItems.forEach((item) => {
        item.classList.remove("search-match", "search-hidden");
      });

      if (!query) {
        if (status) status.textContent = dict.searchEmpty;
        return;
      }

      let matchedCount = 0;

      sections.forEach((sec) => {
        // Mantener siempre visible el bloque de gobernanza/licencia para cumplimiento normativo
        if (sec.id === "gobernanza-accesibilidad") return;

        const secText = normalizeText(sec.textContent || "");
        const hasMatch = secText.includes(query);

        if (hasMatch) {
          sec.classList.add("search-match");
          matchedCount += 1;

          // Resaltar también sub-tarjetas internas coincidentes
          const innerBlocks = sec.querySelectorAll(".sub-block, .info-card");
          innerBlocks.forEach((inner) => {
            if (normalizeText(inner.textContent || "").includes(query)) {
              inner.classList.add("search-match");
            }
          });
        } else {
          sec.classList.add("search-hidden");
        }
      });

      if (status) {
        status.textContent = dict.searchResults(matchedCount, rawQuery);
      }
    }

    input.addEventListener("input", performFilter);

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        input.value = "";
        performFilter();
        input.focus();
      });
    }
  }

  /* --------------------------------------------------------------------------
     3. LECTOR DOCUMENTAL INTEGRADO POR VOZ (WEB SPEECH API)
     -------------------------------------------------------------------------- */
  function initDocumentReader() {
    const btnRead = document.getElementById("btn-leer");
    const btnPause = document.getElementById("btn-pausar");
    const btnStop = document.getElementById("btn-detener");
    const rateSelect = document.getElementById("velocidad-voz");
    const status = document.getElementById("estado-busqueda");

    if (!btnRead || !btnPause || !btnStop) return;

    if (!("speechSynthesis" in window)) {
      btnRead.disabled = true;
      btnRead.title = UI_STRINGS[activeLocale].speechUnsupported;
      return;
    }

    const synth = window.speechSynthesis;
    let sectionsQueue = [];
    let currentIndex = 0;
    let isReading = false;

    function clearReadingHighlight() {
      document.querySelectorAll(".reading-active").forEach((el) => {
        el.classList.remove("reading-active");
      });
    }

    function resetControls() {
      isReading = false;
      currentIndex = 0;
      clearReadingHighlight();
      btnRead.disabled = false;
      btnPause.disabled = true;
      btnStop.disabled = true;
      delete btnPause.dataset.paused;
      btnPause.textContent = (UI_STRINGS[activeLocale] || UI_STRINGS.es).pauseBtn;
    }

    function speakNextSection() {
      if (!isReading || currentIndex >= sectionsQueue.length) {
        resetControls();
        return;
      }

      clearReadingHighlight();
      const targetSection = sectionsQueue[currentIndex];
      targetSection.classList.add("reading-active");
      targetSection.scrollIntoView({ behavior: "smooth", block: "nearest" });

      const cleanText = (targetSection.innerText || targetSection.textContent || "")
        .replace(/\s+/g, " ")
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang =
        activeLocale === "eu" ? "eu-ES" : activeLocale === "en" ? "en-US" : "es-ES";
      utterance.rate = rateSelect ? parseFloat(rateSelect.value) || 1 : 1;

      utterance.onend = function () {
        if (!isReading) return;
        currentIndex += 1;
        speakNextSection();
      };

      utterance.onerror = function () {
        resetControls();
      };

      synth.speak(utterance);
    }

    btnRead.addEventListener("click", function () {
      synth.cancel();
      sectionsQueue = Array.from(document.querySelectorAll(".doc-section")).filter(
        (sec) => !sec.classList.contains("search-hidden")
      );

      if (sectionsQueue.length === 0) return;

      isReading = true;
      currentIndex = 0;
      btnRead.disabled = true;
      btnPause.disabled = false;
      btnStop.disabled = false;

      if (status) {
        status.textContent = (UI_STRINGS[activeLocale] || UI_STRINGS.es).speechReading;
      }

      speakNextSection();
    });

    btnPause.addEventListener("click", function () {
      const dict = UI_STRINGS[activeLocale] || UI_STRINGS.es;
      if (synth.speaking && !synth.paused) {
        synth.pause();
        btnPause.dataset.paused = "true";
        btnPause.textContent = dict.resumeBtn;
        if (status) status.textContent = dict.speechPaused;
      } else if (synth.paused) {
        synth.resume();
        delete btnPause.dataset.paused;
        btnPause.textContent = dict.pauseBtn;
        if (status) status.textContent = dict.speechReading;
      }
    });

    btnStop.addEventListener("click", function () {
      synth.cancel();
      resetControls();
      if (status) {
        status.textContent = (UI_STRINGS[activeLocale] || UI_STRINGS.es).speechStopped;
      }
    });

    window.addEventListener("beforeunload", function () {
      synth.cancel();
    });
  }

  /* --------------------------------------------------------------------------
     4. TELEMETRÍA ÉTICA Y LOCAL DEL VISITANTE EN EL PIE DE PÁGINA
     -------------------------------------------------------------------------- */
  function initFooterTelemetry() {
    const dtEl = document.getElementById("visitor-datetime");
    const langEl = document.getElementById("visitor-language");
    const originEl = document.getElementById("visitor-origin");

    // Idioma y lista de idiomas preferidos del navegador
    if (langEl) {
      const primary = navigator.language || "No especificado";
      const allLangs =
        Array.isArray(navigator.languages) && navigator.languages.length > 0
          ? navigator.languages.join(", ")
          : primary;
      langEl.textContent = `${primary} (Preferencias: ${allLangs})`;
    }

    // Zona horaria y procedencia regional deducida localmente sin rastreo externo
    if (originEl) {
      try {
        const resolved = Intl.DateTimeFormat().resolvedOptions();
        const tz = resolved.timeZone || "Zona horaria local";
        const offsetMinutes = -new Date().getTimezoneOffset();
        const sign = offsetMinutes >= 0 ? "+" : "-";
        const absHours = String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, "0");
        const absMins = String(Math.abs(offsetMinutes) % 60).padStart(2, "0");
        originEl.textContent = `${tz} (UTC${sign}${absHours}:${absMins})`;
      } catch (_err) {
        originEl.textContent = "Detección local estándar del navegador";
      }
    }

    // Reloj dinámico actualizado cada segundo
    function updateClock() {
      if (!dtEl) return;
      try {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat(navigator.language || "es-ES", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        dtEl.textContent = formatter.format(now);
      } catch (_err) {
        dtEl.textContent = new Date().toLocaleString();
      }
    }

    updateClock();
    window.setInterval(updateClock, 1000);
  }

  /* --------------------------------------------------------------------------
     5. RESALTADO ACTIVO DEL ÍNDICE LATERAL DURANTE EL DESPLAZAMIENTO
     -------------------------------------------------------------------------- */
  function initTocObserver() {
    const tocLinks = Array.from(document.querySelectorAll(".toc-list a"));
    if (tocLinks.length === 0 || !("IntersectionObserver" in window)) return;

    const mapById = new Map();
    tocLinks.forEach((link) => {
      const hash = link.getAttribute("href");
      if (hash && hash.startsWith("#")) {
        mapById.set(hash.slice(1), link);
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const activeLink = mapById.get(entry.target.id);
            if (activeLink) {
              tocLinks.forEach((l) => l.classList.remove("active"));
              activeLink.classList.add("active");
            }
          }
        });
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0.05 }
    );

    mapById.forEach((_link, id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* --------------------------------------------------------------------------
     6. INICIALIZACIÓN GLOBAL AL CARGAR EL DOM
     -------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    const langSelector = document.getElementById("selector-idioma-nav");
    const syncBtn = document.getElementById("btn-sincronizar-nav");

    applyLanguagePreference("auto");

    if (langSelector) {
      langSelector.addEventListener("change", function () {
        applyLanguagePreference(langSelector.value);
      });
    }

    if (syncBtn) {
      syncBtn.addEventListener("click", function () {
        if (langSelector) langSelector.value = "auto";
        applyLanguagePreference("auto");
      });
    }

    initSearch();
    initDocumentReader();
    initFooterTelemetry();
    initTocObserver();
  });
})();
