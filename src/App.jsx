import { useState, useCallback, useEffect, useMemo, useRef, startTransition } from "react";
import useSwipeChapter from "./hooks/useSwipeChapter.js";
import { BOOKS, byId, parseRef, suggest } from "./js/books.js";
import { usePrefetchNextChapter } from "./hooks/usePrefetchNextChapter.js";
import { loadBook, PANE_OPTIONS, optionFor } from "./js/data.js";
import { normalizeStrong } from "./js/strongsCode.js";
import JumpBar from "./components/JumpBar/JumpBar.jsx";
import PaneSlot from "./components/PaneSlot/PaneSlot.jsx";
import StrongsPanel from "./components/StrongsPanel/StrongsPanel.jsx";
import SelectionBar from "./components/SelectionBar/SelectionBar.jsx";
import SplitPanes from "./components/SplitPanes/SplitPanes.jsx";
import ChapterNav from "./components/ChapterNav/ChapterNav.jsx";
import LexiconPanel from "./components/LexiconPanel/LexiconPanel.jsx";
import LanguageSelectionModal from "./components/Modals/LanguageSelectionModal.jsx";
import SettingsModal from "./components/SettingsModal/SettingsModal.jsx";
import InfoPanel from "./components/InfoPanel/InfoPanel.jsx";
import CompareModal from "./components/CompareModal/CompareModal.jsx";
import ReturnButton from "./components/ReturnButton/ReturnButton.jsx";
import CleanViewButton from "./components/CleanViewButton/CleanViewButton.jsx";
import { loadSettings, saveSettings, fontStack, loadTheme, applyTheme } from "./js/settings.js";
import { isStandalone, startStarterPack } from "./js/offline.js";
import "./app.css";

const STORAGE_KEYS = {
  LANG: "app_lang",
  REF_POS: "app_ref_pos",
  TOP_PANE: "app_top_pane",
  BOTTOM_PANE: "app_bottom_pane",
  // Optional per-pane defaults chosen in Settings: when set, the app always
  // opens with them (instead of the last-used pane). Empty = remember last used.
  DEFAULT_TOP: "app_default_top",
  DEFAULT_BOTTOM: "app_default_bottom",
  // "1" when the bottom pane is hidden (Settings toggle; the + button brings it back)
  HIDE_BOTTOM: "app_hide_bottom",
};

/** A saved default pane code, if it still exists in PANE_OPTIONS. */
function savedDefault(key) {
  try {
    const code = localStorage.getItem(key);
    return code && optionFor(code) ? code : "";
  } catch {
    return "";
  }
}

export default function App() {
  // 1. Language State
  const [lang, setLang] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.LANG),
  );
  const [showLangModal, setShowLangModal] = useState(
    () => !localStorage.getItem(STORAGE_KEYS.LANG),
  );

  // 2. Position State (Persisted)
  const [refPos, setRefPos] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REF_POS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved refPos", e);
      }
    }
    return { book: "MAT", chapter: 1, verse: null };
  });

  // Top Pane State Initializer
  const [top, setTop] = useState(() => {
    const def = savedDefault(STORAGE_KEYS.DEFAULT_TOP);
    if (def) return def;
    const saved = localStorage.getItem(STORAGE_KEYS.TOP_PANE);
    if (saved) return saved;
    const currentLang = localStorage.getItem(STORAGE_KEYS.LANG);
    return currentLang === "es" ? "rvg-strong" : "kjv-strong";
  });

  // Bottom Pane State Initializer
  const [bottom, setBottom] = useState(() => {
    const def = savedDefault(STORAGE_KEYS.DEFAULT_BOTTOM);
    if (def) return def;
    const saved = localStorage.getItem(STORAGE_KEYS.BOTTOM_PANE);
    if (saved) return saved;
    const currentLang = localStorage.getItem(STORAGE_KEYS.LANG);
    return currentLang === "es" ? "notes:es" : "notes:en";
  });

  const [verseSelection, setVerseSelection] = useState({
    source: null,
    verses: new Set(),
  });

  // Verses showing their Hebrew/Greek underneath (Interlinear), in one pane of one chapter.
  const [greek, setGreek] = useState({ key: "", source: null, verses: new Set() });

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [strongsOn, setStrongsOn] = useState(false);
  const [selection, setSelection] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [settings, setSettings] = useState(loadSettings); // reading text size + font
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [infoPage, setInfoPage] = useState(null); // id from pages.js, or null
  const [lexiconOpen, setLexiconOpen] = useState(false); // Hebrew & Greek Lexicon panel
  // (i) beside a pane picker: only that Bible's section of Bible Translations
  const [infoSection, setInfoSection] = useState(null);
  const openAbout = useCallback((code) => {
    const key = optionFor(code)?.about;
    if (!key) return;
    setSelection(null); // one side panel at a time
    setLexiconOpen(false);
    setInfoSection(key);
    setInfoPage("translations");
  }, []);
  const [bottomHidden, setBottomHidden] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.HIDE_BOTTOM) === "1";
    } catch {
      return false;
    }
  });
  const changeBottomHidden = useCallback((hidden) => {
    try {
      if (hidden) localStorage.setItem(STORAGE_KEYS.HIDE_BOTTOM, "1");
      else localStorage.removeItem(STORAGE_KEYS.HIDE_BOTTOM);
    } catch {
      /* storage unavailable: keep the choice for this session only */
    }
    setBottomHidden(hidden);
    // a verse selection in the pane being hidden would leave a stray selection bar
    if (hidden) setVerseSelection((prev) => (prev.source === bottom ? { source: null, verses: new Set() } : prev));
  }, [bottom]);
  const [defaultPanes, setDefaultPanes] = useState(() => ({
    top: savedDefault(STORAGE_KEYS.DEFAULT_TOP),
    bottom: savedDefault(STORAGE_KEYS.DEFAULT_BOTTOM),
  }));

  // <html lang> follows the app language, so browsers don't think a Spanish
  // screen is English and offer to translate it (see index.html notranslate).
  useEffect(() => {
    document.documentElement.lang = lang || "en";
  }, [lang]);

  // Settings: light / dark theme (app_theme), applied on <html>.
  const [theme, setTheme] = useState(loadTheme);
  useEffect(() => applyTheme(theme), [theme]);

  // Settings: switch the interface language (app_lang). Panes are left as they are.
  const changeLanguage = (next) => {
    localStorage.setItem(STORAGE_KEYS.LANG, next);
    setLang(next);
  };

  // Settings: set (or clear, with "") a pane's default. A chosen default is
  // also shown right away.
  const changeDefaultPane = (which, code) => {
    const key =
      which === "top" ? STORAGE_KEYS.DEFAULT_TOP : STORAGE_KEYS.DEFAULT_BOTTOM;
    if (code) localStorage.setItem(key, code);
    else localStorage.removeItem(key);
    setDefaultPanes((prev) => ({ ...prev, [which]: code }));
    if (code) (which === "top" ? setTop : setBottom)(code);
  };

  // Panes on screen: search (JumpBar) only looks in these, so a hidden bottom
  // pane doesn't add results.
  const visiblePanes = useMemo(
    () => (bottomHidden ? [top] : [top, bottom]),
    [top, bottom, bottomHidden],
  );

  const book = byId[refPos.book] || byId["MAT"];
  const options = open ? suggest(query, lang || "en") : [];

  usePrefetchNextChapter(refPos, book, top, bottom);

  // Sync state changes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REF_POS, JSON.stringify(refPos));
  }, [refPos]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TOP_PANE, top);
  }, [top]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOTTOM_PANE, bottom);
  }, [bottom]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Running as the installed app: make sure the starter pack (KJV w/Strong +
  // English notes, or RVG + Spanish notes) is downloaded for offline use.
  // Runs again once the language is chosen; offline.js only does it once.
  useEffect(() => {
    if (lang && isStandalone()) startStarterPack();
  }, [lang]);

  // Language Selection Handler
  const handleSelectLanguage = (selectedLang) => {
    // 1. Persist the language choice
    localStorage.setItem(STORAGE_KEYS.LANG, selectedLang);
    setLang(selectedLang);
    setShowLangModal(false);

    // 2. Explicitly set top and bottom defaults based on selected language
    const defaultTop = selectedLang === "es" ? "rvg-strong" : "kjv-strong";
    const defaultBottom = selectedLang === "es" ? "notes:es" : "notes:en";

    setTop(defaultTop);
    setBottom(defaultBottom);

    localStorage.setItem(STORAGE_KEYS.TOP_PANE, defaultTop);
    localStorage.setItem(STORAGE_KEYS.BOTTOM_PANE, defaultBottom);
  };

  const go = useCallback((next) => {
    setRefPos(next);
    setQuery("");
    setOpen(false);
  }, []);

  // "Go to passage" from a study note's reference: remember the verse the note
  // was on, so the "Return to …" button can bring the reader back (a stack, so
  // several jumps in a row each go back one step).
  const [backStack, setBackStack] = useState([]);
  const goFromNote = useCallback(
    (next, from) => {
      setBackStack((s) => [...s.slice(-19), from || refPos]);
      go(next);
    },
    [go, refPos],
  );
  const goBack = useCallback(() => {
    const prev = backStack[backStack.length - 1];
    if (!prev) return;
    setBackStack((s) => s.slice(0, -1));
    go(prev);
  }, [backStack, go]);

  // ◀ ▶ in the Strong's panel: the previous / next tagged word of the same
  // chapter in the same pane. wordNav = { key, prev, next, n, total }.
  // 👁 clean view: hide the floating buttons over the text (for screenshots);
  // the eye moves to the lowest left corner to bring them back.
  const [cleanView, setCleanView] = useState(false);
  const [wordNav, setWordNav] = useState(null);
  const selPos = selection?.pos;
  const selSource = selection?.source;
  const selKey = selPos ? `${selSource}|${selPos.book}|${selPos.chapter}|${selPos.verse}|${selPos.index}` : null;
  useEffect(() => {
    if (!selKey) return;
    let alive = true;
    const [source, bk, ch, v, idx] = selKey.split("|");
    const chapter = +ch;
    loadBook(source, byId[bk].n)
      .then((b) => {
        if (!alive) return;
        const words = []; // every tagged word of the chapter, in reading order
        (b?.w?.[chapter] || []).forEach((toks, vi) =>
          (toks || []).forEach((tok, i) => {
            const code = tok.s && normalizeStrong(tok.s);
            if (code) words.push({ book: bk, chapter, verse: vi + 1, index: i, code, tok });
          }),
        );
        const at = words.findIndex((w) => w.verse === +v && w.index === +idx);
        setWordNav({
          key: selKey,
          prev: at > 0 ? words[at - 1] : null,
          next: at >= 0 && at < words.length - 1 ? words[at + 1] : null,
          n: at + 1,
          total: words.length,
        });
      })
      .catch(() => alive && setWordNav(null));
    return () => {
      alive = false;
    };
  }, [selKey]);
  const nav = wordNav && wordNav.key === selKey ? wordNav : null;
  const stepWord = (w) =>
    setSelection((sel) => ({
      ...sel,
      code: w.code,
      word: w.tok.t,
      morph: w.tok.m,
      form: w.tok.g,
      note: w.tok.n,
      pos: { book: w.book, chapter: w.chapter, verse: w.verse, index: w.index },
    }));
  const activeWordFor = (code) =>
    selSource === code && selPos && selPos.book === refPos.book && selPos.chapter === refPos.chapter
      ? { verse: selPos.verse, index: selPos.index }
      : null;

  const selectVerse = useCallback((verse) => {
    setRefPos((prev) => ({
      ...prev,
      verse: prev.verse === verse ? null : verse,
    }));
  }, []);

  // ▲ / ▼ (ChapterNav, middle right): highlight the previous / next verse in both panes.
  // Past the last verse it moves to the next chapter's verse 1; before verse 1, to the
  // previous chapter's last verse. With nothing highlighted, ▼ starts at verse 1.
  const verseCount = async (bookId, chapter) => {
    const code = [top, bottom].find((c) => optionFor(c)?.kind === "bible") || "kjv-strong";
    try {
      const data = await loadBook(code, byId[bookId].n);
      return data?.v?.[chapter]?.length || 0;
    } catch {
      return 0;
    }
  };
  const stepVerse = async (delta) => {
    const { book: id, chapter, verse } = refPos;
    const count = await verseCount(id, chapter);
    let next = verse ? verse + delta : delta > 0 ? 1 : count;
    if (count && next > count) {
      const n = byId[id].n;
      if (chapter < byId[id].chapters) return go({ book: id, chapter: chapter + 1, verse: 1 });
      if (n < 66) return go({ book: BOOKS[n].id, chapter: 1, verse: 1 });
      next = count; // end of the Bible
    } else if (next < 1) {
      const n = byId[id].n;
      const prev = chapter > 1 ? { book: id, chapter: chapter - 1 } : n > 1 ? { book: BOOKS[n - 2].id, chapter: BOOKS[n - 2].chapters } : null;
      if (!prev) return;
      const last = await verseCount(prev.book, prev.chapter);
      return go({ ...prev, verse: last || 1 });
    }
    setRefPos((p) => ({ ...p, verse: next }));
  };

  const submit = (e) => {
    e.preventDefault();
    const parsed = parseRef(query);
    if (parsed) {
      go(parsed);
      return true;
    }
    return false;
  };

  const step = (delta) => {
    let { n } = book,
      c = refPos.chapter + delta;
    if (c < 1) {
      n = Math.max(n - 1, 1);
      c = BOOKS[n - 1].chapters;
    } else if (c > book.chapters) {
      n = Math.min(n + 1, 66);
      c = 1;
    }
    go({ book: BOOKS[n - 1].id, chapter: c, verse: 1 });
  };

  // Swipe sideways across the panes for the next / previous chapter (touch screens).
  const contentRef = useRef(null);
  useSwipeChapter(contentRef, step);

  const pick = (o) => {
    go({
      book: o.id,
      chapter: Math.min(o.chapter, o.chapters),
      verse: o.verse,
    });
  };

  const jumpFromConcordance = (ref) => {
    go(ref);
    setSelection(null);
  };

  const toggleVerse = useCallback((code, verse) => {
    setVerseSelection((prev) => {
      if (prev.source !== code) {
        return {
          source: code,
          verses: new Set([verse]),
        };
      }

      const verses = new Set(prev.verses);
      if (verses.has(verse)) {
        verses.delete(verse);
      } else {
        verses.add(verse);
      }

      return {
        source: verses.size ? code : null,
        verses,
      };
    });
  }, []);

  const chapterKey = `${refPos.book}:${refPos.chapter}`;
  const greekFor = (code) =>
    greek.key === chapterKey && greek.source === code ? greek.verses : undefined;
  // Selection bar "Hebrew"/"Greek": show the original of the selected verses (or hide it
  // again if they all show it already), then clear the selection.
  const toggleGreek = useCallback(() => {
    const { source, verses } = verseSelection;
    setGreek((prev) => {
      const cur = prev.key === chapterKey && prev.source === source ? prev.verses : new Set();
      const next = new Set(cur);
      const allShown = [...verses].every((v) => cur.has(v));
      for (const v of verses) allShown ? next.delete(v) : next.add(v);
      return { key: chapterKey, source, verses: next };
    });
    setVerseSelection({ source: null, verses: new Set() });
  }, [verseSelection, chapterKey]);
  const closeGreek = useCallback((verse) => {
    setGreek((prev) => {
      const next = new Set(prev.verses);
      next.delete(verse);
      return { ...prev, verses: next };
    });
  }, []);

  const copySelectedVerses = useCallback(async () => {
    const { source, verses } = verseSelection;

    if (!source || verses.size === 0) return;

    const opt = byId[refPos.book];
    const paneOption = PANE_OPTIONS.find((o) => o.code === source);

    if (!paneOption || paneOption.kind !== "bible") return;

    try {
      const bookData = await loadBook(source, opt.n);
      const chapterVerses = bookData?.v?.[refPos.chapter];

      if (!chapterVerses) return;

      const sortedVerses = [...verses].sort((a, b) => a - b);

      /*
       * Group consecutive verses together.
       *
       * Example:
       * 3, 4, 5, 8, 10, 11
       *
       * becomes:
       * [3, 4, 5]
       * [8]
       * [10, 11]
       */
      const groups = [];
      let current = [];

      for (const verse of sortedVerses) {
        if (current.length === 0 || verse === current[current.length - 1] + 1) {
          current.push(verse);
        } else {
          groups.push(current);
          current = [verse];
        }
      }

      if (current.length) {
        groups.push(current);
      }

      // Text only — no verse numbers.
      const paragraphs = groups.map((group) =>
        group
          .map((verse) => chapterVerses[verse - 1])
          .filter(Boolean)
          .join(" "),
      );

      // Build the citation.
      const citation = buildCitation(
        byId[refPos.book].en,
        refPos.chapter,
        sortedVerses,
        paneOption.citation,
      );

      const text = `${paragraphs.join("\n\n")}\n\n${citation}`;

      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.error("Could not copy verses:", error);
      return false;
    }
  }, [verseSelection, refPos.book, refPos.chapter]);

  // Compare: open the picked translation in the *other* pane (the pane the
  // verses were selected in keeps its translation), highlight the first
  // selected verse there, and clear the selection.
  const pickFromCompare = useCallback(
    (code) => {
      const { source, verses } = verseSelection;
      if (code !== source) {
        if (top === source) {
          setBottom(code);
          if (bottomHidden) changeBottomHidden(false); // show where the comparison opened
        } else setTop(code);
      }
      const first = Math.min(...verses);
      setRefPos((prev) => ({
        ...prev,
        verse: Number.isFinite(first) ? first : prev.verse,
      }));
      setCompareOpen(false);
      setVerseSelection({ source: null, verses: new Set() });
    },
    [verseSelection, top, bottomHidden, changeBottomHidden],
  );

  const handleCloseStrongs = useCallback(() => {
    startTransition(() => {
      setSelection(null);
    });
  }, []);

  return (
    <div
      className={["app", strongsOn && "strongs-on", cleanView && "clean-view"].filter(Boolean).join(" ")}
      style={{
        // read by .pane-body (PaneSlot.css) and .vnum (BiblePane.css)
        "--reading-scale": settings.scale / 100,
        "--reading-font": fontStack(settings.font),
        "--verse-num-scale": settings.scale / 100, // verse numbers follow the text size
      }}
    >
      {/* First-time Language Selection Modal */}
      {showLangModal && (
        <LanguageSelectionModal
          lang="en"
          onSelectLanguage={handleSelectLanguage}
        />
      )}

      <JumpBar
        query={query}
        onQueryChange={setQuery}
        open={open}
        onOpenChange={setOpen}
        options={options}
        book={book}
        chapter={refPos.chapter}
        panes={visiblePanes}
        placeholder={`${lang === "es" ? book.es : book.en} ${refPos.chapter}`}
        onSubmit={submit}
        onPick={pick}
        strongsOn={strongsOn}
        onToggleStrongs={() => setStrongsOn((v) => !v)}
        lang={lang || "en"}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenPage={(id) => {
          setSelection(null); // one side panel at a time
          setLexiconOpen(false);
          setInfoSection(null); // the whole page, not one Bible's section
          setInfoPage(id);
        }}
        onOpenLexicon={() => {
          setSelection(null); // one side panel at a time
          setInfoPage(null);
          setLexiconOpen(true);
        }}
      />

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
          lang={lang || "en"}
          onLangChange={changeLanguage}
          theme={theme}
          onThemeChange={setTheme}
          defaultPanes={defaultPanes}
          onDefaultPaneChange={changeDefaultPane}
          bottomHidden={bottomHidden}
          onBottomHiddenChange={changeBottomHidden}
          onOpenDownload={() => {
            setSettingsOpen(false);
            setSelection(null); // one side panel at a time
            setLexiconOpen(false);
            setInfoPage("offline");
          }}
        />
      )}

      <div className="content-row" ref={contentRef}>
        <SplitPanes
          hideSecond={bottomHidden}
          overlay={
            <>
              <ChapterNav
                onStep={step}
                onVerseStep={stepVerse}
                lang={lang || "en"}
                bottomHidden={bottomHidden}
                onToggleBottom={() => changeBottomHidden(!bottomHidden)}
                aboveBar={verseSelection.verses.size > 0}
              />
              <CleanViewButton
                on={cleanView}
                lang={lang || "en"}
                aboveBar={verseSelection.verses.size > 0}
                onToggle={() => setCleanView((v) => !v)}
              />
              <ReturnButton
                to={backStack[backStack.length - 1]}
                count={backStack.length}
                lang={lang || "en"}
                aboveBar={verseSelection.verses.size > 0}
                onReturn={goBack}
                onDismiss={() => setBackStack([])}
              />
            </>
          }
        >
          <PaneSlot
            code={top}
            refPos={refPos}
            highlight={refPos.verse}
            selectedVerses={
              verseSelection.source === top ? verseSelection.verses : new Set()
            }
            onSelect={setTop}
            strongsOn={strongsOn}
            onWordClick={(code, word, tok, at) => {
              setInfoPage(null); // one side panel at a time
              setLexiconOpen(false);
              setSelection({
                code,
                word,
                morph: tok?.m,
                form: tok?.g,
                note: tok?.n,
                source: top,
                // where the word is, for ◀ ▶ in the panel (not for interlinear words)
                pos: at ? { book: refPos.book, chapter: refPos.chapter, ...at } : null,
              });
            }}
            onVerseClick={selectVerse}
            onVerseToggle={(verse) => toggleVerse(top, verse)}
            greekVerses={greekFor(top)}
            activeWord={activeWordFor(top)}
            onCloseGreek={closeGreek}
            onGo={goFromNote}
            onAbout={openAbout}
            onClearHighlight={() =>
              setRefPos((prev) => ({ ...prev, verse: null }))
            }
          />
          <PaneSlot
            code={bottom}
            refPos={refPos}
            highlight={refPos.verse}
            selectedVerses={
              verseSelection.source === bottom
                ? verseSelection.verses
                : new Set()
            }
            onSelect={setBottom}
            strongsOn={strongsOn}
            onWordClick={(code, word, tok, at) => {
              setInfoPage(null); // one side panel at a time
              setLexiconOpen(false);
              setSelection({
                code,
                word,
                morph: tok?.m,
                form: tok?.g,
                note: tok?.n,
                source: bottom,
                // where the word is, for ◀ ▶ in the panel (not for interlinear words)
                pos: at ? { book: refPos.book, chapter: refPos.chapter, ...at } : null,
              });
            }}
            onVerseClick={selectVerse}
            onVerseToggle={(verse) => toggleVerse(bottom, verse)}
            greekVerses={greekFor(bottom)}
            activeWord={activeWordFor(bottom)}
            onCloseGreek={closeGreek}
            onGo={goFromNote}
            onAbout={openAbout}
            onClearHighlight={() =>
              setRefPos((prev) => ({ ...prev, verse: null }))
            }
          />
        </SplitPanes>

        {/* Info pages (hamburger menu) dock exactly like the Strong's panel:
            a sidebar inside .content-row on wide screens, a modal over the
            panes on phones (StrongsPanel.css @media 900px). */}
        {infoPage && (
          <InfoPanel
            pageId={infoPage}
            section={infoPage === "translations" ? infoSection : null}
            onShowAll={() => setInfoSection(null)}
            lang={lang || "en"}
            context={`${byId[refPos.book].en} ${refPos.chapter}${refPos.verse ? `:${refPos.verse}` : ""} · ${optionFor(top)?.label || top} / ${optionFor(bottom)?.label || bottom}`}
            onClose={() => {
              setInfoPage(null);
              setInfoSection(null);
            }}
          />
        )}

        {lexiconOpen && (
          <>
            <div className="strongs-backdrop" onClick={() => setLexiconOpen(false)} />
            <LexiconPanel
              lang={lang || "en"}
              onClose={() => setLexiconOpen(false)}
              onJump={(ref) => {
                go(ref);
                // On phones the lexicon covers the Bible: close it to show the verse.
                if (window.matchMedia?.("(max-width: 899px)").matches) setLexiconOpen(false);
              }}
            />
          </>
        )}

        {selection && (
          <>
            <div className="strongs-backdrop" onClick={handleCloseStrongs} />
            <StrongsPanel
              code={selection.code}
              word={selection.word}
              morph={selection.morph}
              form={selection.form}
              note={selection.note}
              source={selection.source}
              lang={lang || "en"}
              currentBookId={refPos.book}
              wordNav={
                selPos
                  ? {
                      onPrev: nav?.prev ? () => stepWord(nav.prev) : null,
                      onNext: nav?.next ? () => stepWord(nav.next) : null,
                      n: nav?.n,
                      total: nav?.total,
                    }
                  : null
              }
              onClose={handleCloseStrongs}
              onJump={jumpFromConcordance}
            />
          </>
        )}
      </div>

      {verseSelection.verses.size > 0 && (
        <SelectionBar
          count={verseSelection.verses.size}
          selectionKey={verseSelection.verses}
          onCopy={copySelectedVerses}
          onCompare={
            optionFor(verseSelection.source)?.kind === "bible"
              ? () => setCompareOpen(true)
              : undefined
          }
          onGreek={
            // in a Bible pane: show the Hebrew (OT) or Greek (NT) of the selected verses
            optionFor(verseSelection.source)?.kind === "bible" ? toggleGreek : undefined
          }
          original={
            byId[refPos.book]?.n <= 39 && optionFor(verseSelection.source)?.otOriginal !== "lxx" ? "hebrew" : "greek"
          }
          onClear={() => setVerseSelection({ source: null, verses: new Set() })}
          lang={lang || "en"}
        />
      )}

      {compareOpen && verseSelection.verses.size > 0 && (
        <CompareModal
          source={verseSelection.source}
          bookId={refPos.book}
          chapter={refPos.chapter}
          verses={verseSelection.verses}
          lang={lang || "en"}
          onPick={pickFromCompare}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
}

function buildCitation(bookName, chapter, verses, version) {
  const ranges = [];

  let start = verses[0];
  let end = verses[0];

  for (let i = 1; i < verses.length; i++) {
    const verse = verses[i];

    if (verse === end + 1) {
      end = verse;
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`);

      start = verse;
      end = verse;
    }
  }

  ranges.push(start === end ? `${start}` : `${start}–${end}`);

  return `${bookName} ${chapter}:${ranges.join(", ")} (${version})`;
}
