import { useState, useEffect } from "react";
import { byId } from "../../js/books.js";
import { loadBook, optionFor, noteLabelFor, loadOriginal, GREEK_NT_CREDIT, GREEK_OT_CREDIT, HEBREW_OT_CREDIT } from "../../js/data.js";
import Interlinear from "../Interlinear/Interlinear.jsx";
import { normalizeStrong } from "../../js/strongsCode.js";
import "./BiblePane.css";
import { scrollToVerse } from "../../js/scrollToVerse.js";
import PaneLoading from "../PaneLoading/PaneLoading.jsx";

export default function BiblePane({
  code,
  refPos,
  highlight,
  selectedVerses,
  scroller,
  strongsOn,
  onWordClick,
  onVerseClick,
  onVerseToggle,
  greekVerses, // Set of verse numbers showing the original (Hebrew OT / Greek NT) underneath
  onCloseGreek, // (verse) => hide that verse's original
  uiLang = "en",
  activeWord = null, // { verse, index }: the word open in the Strong's panel (◀ ▶ step through them)
}) {
  const [book, setBook] = useState(null);
  const [greek, setGreek] = useState(null); // { n, w } Hebrew/Greek book, loaded when first needed
  const bookNum = byId[refPos.book].n;
  const isOT = bookNum <= 39;
  // The Septuagint pane shows its own Greek in the Old Testament, not the Hebrew.
  const greekOT = isOT && optionFor(code)?.otOriginal === "lxx";
  const origKey = `${bookNum}:${greekOT ? "lxx" : "std"}`;
  const wantGreek = greekVerses?.size > 0;
  // The interlinear's English/Spanish words always come from one Bible per language,
  // whatever this pane shows: the KJV for English panes, the RVG for Spanish ones.
  // (the Septuagint's Old Testament takes them from itself: its words are tagged
  // with the Greek's numbers, which the KJV's Old Testament doesn't have)
  const glossCode = greekOT ? code : optionFor(code)?.lang === "es" ? "rvg-strong" : "kjv-strong";
  const [gloss, setGloss] = useState(null); // { key, w } tokens of that Bible's book
  const [error, setError] = useState(null);
  // Translator notes (`n` on a token, e.g. RVO): verses whose note box is open
  const [openNotes, setOpenNotes] = useState(() => new Set());
  const toggleNote = (v) =>
    setOpenNotes((prev) => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v);
      else next.add(v);
      return next;
    });

  useEffect(() => {
    let alive = true;
    setBook(null);
    setError(null);
    setOpenNotes(new Set());
    loadBook(code, byId[refPos.book].n)
      .then((b) => {
        if (alive) setBook(b || { v: {} });
      })
      .catch((e) => {
        if (alive) {
          setBook({ v: {} });
          setError(e.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [code, refPos.book, refPos.chapter]);

  useEffect(() => {
    if (!wantGreek || greek?.n === origKey) return;
    let alive = true;
    loadOriginal(bookNum, greekOT)
      .then((g) => alive && setGreek({ n: origKey, w: g?.w || {} }))
      .catch(() => alive && setGreek({ n: origKey, w: {} }));
    return () => {
      alive = false;
    };
  }, [wantGreek, bookNum, greekOT, origKey, greek?.n]);
  const glossKey = `${glossCode}/${bookNum}`;
  useEffect(() => {
    if (!wantGreek || glossCode === code || gloss?.key === glossKey) return;
    let alive = true;
    loadBook(glossCode, bookNum)
      .then((b) => alive && setGloss({ key: glossKey, w: b?.w || {} }))
      .catch(() => alive && setGloss({ key: glossKey, w: {} }));
    return () => {
      alive = false;
    };
  }, [wantGreek, glossCode, code, bookNum, glossKey, gloss?.key]);
  // Keep the word open in the Strong's panel in view as ◀ ▶ step through the chapter.
  const activeKey = activeWord ? `${activeWord.verse}-${activeWord.index}` : null;
  useEffect(() => {
    if (!activeKey) return;
    const el = scroller?.current?.querySelector(`[data-w="${activeKey}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeKey, scroller, book]);
  const greekChapter = wantGreek && greek?.n === origKey ? greek.w[refPos.chapter] || [] : null;

  const verses = book?.v[refPos.chapter];
  const tokensByVerse = strongsOn ? book?.w?.[refPos.chapter] : null;
  const italics = !!optionFor(code)?.italics; // KJV: supplied words in italics
  const allTokens = book?.w?.[refPos.chapter]; // translator notes show with Strong's on or off
  const noteLabel = noteLabelFor(code, optionFor(code)?.lang); // "Nota del traductor" only for the RVO

  useEffect(() => {
    if (!verses || !highlight) return;
    const box = scroller.current;
    return scrollToVerse(box, box?.querySelector(`[data-v="${highlight}"]`));
  }, [verses, highlight, scroller]);

  if (error)
    return (
      <p className="err">
        Missing data file — run the build script for “{code}”.
      </p>
    );
  if (!verses) return <PaneLoading lang={optionFor(code)?.lang === "es" ? "es" : "en"} />;

  const copyright = optionFor(code)?.copyright;

  const verseEls = verses.map((text, i) => {
    if (!text) return null;
    const tokens = tokensByVerse?.[i];
    const notes = (allTokens?.[i] || []).filter((t) => t.n).map((t) => t.n);
    // icon: Strong's off -> one speech-bubble button at the end of the verse
    // (a bigger target); Strong's on -> a * after each word with a note.
    const mark = (key, icon = false) => (
      <button
        key={key}
        type="button"
        className={icon ? "tn-mark tn-icon" : "tn-mark"}
        aria-label={noteLabel}
        aria-expanded={openNotes.has(i + 1)}
        onClick={(e) => {
          e.stopPropagation();
          toggleNote(i + 1);
        }}
      >
        {icon ? (
          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          "*"
        )}
      </button>
    );
    return (
      <p
        key={i}
        data-v={i + 1}
        className={[
          "verse",
          highlight === i + 1 ? "hit" : "",
          selectedVerses?.has(i + 1) ? "selected" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={(e) => {
          e.stopPropagation();
          onVerseToggle?.(i + 1);
        }}
      >
        <span
          className="vnum"
          onClick={(e) => {
            e.stopPropagation();
            onVerseClick?.(i + 1);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onVerseClick?.(i + 1);
            }
          }}
        >
          {i + 1}
        </span>
        {tokens
          ? renderTokens(tokens, onWordClick, mark, italics, i + 1, activeKey)
          : renderPlain(allTokens?.[i], text, italics, openNotes.has(i + 1) ? mark : null) || text}
        {!tokens && notes.length > 0 && mark("tn-end", true)}
        {greekChapter && greekVerses.has(i + 1) && (
          <Interlinear
            words={greekChapter[i]}
            tokens={
              glossCode === code
                ? allTokens?.[i]
                : gloss?.key === glossKey
                  ? gloss.w[refPos.chapter]?.[i]
                  : undefined
            }
            glossLabel={greekOT ? null : glossCode === "rvg-strong" ? "RVG" : "KJV"}
            hebrew={isOT && !greekOT}
            greekLabel={greekOT ? "LXX" : "KJTR"}
            lang={uiLang}
            onWordClick={onWordClick}
            onClose={() => onCloseGreek?.(i + 1)}
          />
        )}
        {notes.length > 0 && openNotes.has(i + 1) && (
          <span className="tn-box" onClick={(e) => e.stopPropagation()}>
            <span className="tn-label">{noteLabel}:</span>{" "}
            {notes.join(" ")}
          </span>
        )}
      </p>
    );
  });

  return (
    <>
      {verseEls}
      {copyright && <p className="pane-copyright">{copyright}</p>}
      {greekChapter && (
        <p className="pane-copyright">{(greekOT ? GREEK_OT_CREDIT : isOT ? HEBREW_OT_CREDIT : GREEK_NT_CREDIT)[uiLang] || GREEK_NT_CREDIT.en}</p>
      )}
    </>
  );
}

/** Render a verse's tokens as spans, with a single space between each.
 *  Tagged words get a `.sw` span (clickable/underlined only while Strong's
 *  mode is on, via the .strongs-on CSS toggle — see app.css). */
/** Strong's off: the verse as plain text, with the translators' supplied words in
 *  italics (if `italics`) and, while the verse's note is open (`mark` given), a *
 *  after each word the note is about. Returns null (show the plain text) if there
 *  is nothing to mark up or the tokens don't spell the verse. */
function renderPlain(tokens, text, italics, mark) {
  const it = italics && tokens?.some((t) => t.it);
  const marks = mark && tokens?.some((t) => t.n);
  if (!it && !marks) return null;
  const joined = tokens.map((t, i) => (i === 0 || t.j ? "" : " ") + t.t).join("");
  if (joined !== text) return null;
  return tokens.map((t, i) => {
    const sp = i === 0 || t.j ? "" : " ";
    return (
      <span key={i}>
        {sp}
        {it && t.it ? <em className="supplied">{t.t}</em> : t.t}
        {marks && t.n && mark(`tn${i}`)}
      </span>
    );
  });
}

function renderTokens(tokens, onWordClick, mark, italics, verse, activeKey) {
  return tokens.flatMap((tok, i) => {
    const code = tok.s && normalizeStrong(tok.s);
    const supplied = italics && tok.it ? " supplied" : "";
    const active = activeKey === `${verse}-${i}` ? " sw-active" : "";
    const word = code ? (
      <span
        key={i}
        className={`strongs-underline${supplied}${active}`}
        data-strong={code}
        data-w={`${verse}-${i}`}
        onClick={(e) => {
          e.stopPropagation();
          onWordClick(code, tok.t, tok, { verse, index: i });
        }}
      >
        {tok.t}
      </span>
    ) : (
      <span key={i} className={supplied.trim() || undefined}>
        {tok.t}
      </span>
    );
    // `n` = translator note on this word: a * right after it opens the note
    const out = tok.n ? [word, mark(`tn${i}`)] : [word];
    // `j` = no space in the source before this token (a tag boundary inside a word)
    return i === 0 || tok.j ? out : [<span key={`sp${i}`}> </span>, ...out];
  });
}
