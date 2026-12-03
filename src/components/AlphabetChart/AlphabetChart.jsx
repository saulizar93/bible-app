import "./AlphabetChart.css";

/**
 * The Greek or Hebrew alphabet as a quick reference: letter, name and sound,
 * opened from the "α" / "א" button beside the word in the Strong's and lexicon
 * panels. Transliterations are the ones the app's interlinear uses
 * (greekTranslit.js / hebrewTranslit.js).
 */

// [capital, small, Greek name, English name, Spanish name, translit, sound EN, sound ES]
const GREEK = [
  ["Α", "α", "ἄλφα", "Alpha", "Alfa", "a", "a in father", "a de casa"],
  ["Β", "β", "βῆτα", "Beta", "Beta", "b", "b", "b"],
  ["Γ", "γ", "γάμμα", "Gamma", "Gamma", "g", "g in go; n before γ κ ξ χ", "g de gato; n ante γ κ ξ χ"],
  ["Δ", "δ", "δέλτα", "Delta", "Delta", "d", "d", "d"],
  ["Ε", "ε", "ἒ ψιλόν", "Epsilon", "Épsilon", "e", "short e, get", "e breve"],
  ["Ζ", "ζ", "ζῆτα", "Zeta", "Dseta", "z", "dz / z", "ds / z sonora"],
  ["Η", "η", "ἦτα", "Eta", "Eta", "ē", "long e, they", "e larga"],
  ["Θ", "θ", "θῆτα", "Theta", "Theta", "th", "th in think", "z de España (th inglesa)"],
  ["Ι", "ι", "ἰῶτα", "Iota", "Iota", "i", "i in machine", "i"],
  ["Κ", "κ", "κάππα", "Kappa", "Kappa", "k", "k", "k / c de casa"],
  ["Λ", "λ", "λάμβδα", "Lambda", "Lambda", "l", "l", "l"],
  ["Μ", "μ", "μῦ", "Mu", "Mi", "m", "m", "m"],
  ["Ν", "ν", "νῦ", "Nu", "Ni", "n", "n", "n"],
  ["Ξ", "ξ", "ξῖ", "Xi", "Xi", "x", "ks, as in box", "ks, como x de taxi"],
  ["Ο", "ο", "ὂ μικρόν", "Omicron", "Ómicron", "o", "short o", "o breve"],
  ["Π", "π", "πῖ", "Pi", "Pi", "p", "p", "p"],
  ["Ρ", "ρ", "ῥῶ", "Rho", "Rho", "r", "r (rolled); ῥ = rh", "r; ῥ = rh"],
  ["Σ", "σ ς", "σίγμα", "Sigma", "Sigma", "s", "s; ς at the end of a word", "s; ς al final de palabra"],
  ["Τ", "τ", "ταῦ", "Tau", "Tau", "t", "t", "t"],
  ["Υ", "υ", "ὖ ψιλόν", "Upsilon", "Ípsilon", "y / u", "French u; u in αυ ευ ου", "u francesa; u en αυ ευ ου"],
  ["Φ", "φ", "φῖ", "Phi", "Fi", "ph", "f", "f"],
  ["Χ", "χ", "χῖ", "Chi", "Ji", "ch", "ch in Bach", "j de jamón"],
  ["Ψ", "ψ", "ψῖ", "Psi", "Psi", "ps", "ps, as in lips", "ps"],
  ["Ω", "ω", "ὦ μέγα", "Omega", "Omega", "ō", "long o, tone", "o larga"],
];

const GREEK_NOTES = {
  en: [
    ["ἁ", "Rough breathing (῾) on a first vowel or ρ: add h before it: ἁμαρτία hamartía, ῥῆμα rhēma."],
    ["ἀ", "Smooth breathing (᾿): no sound."],
    ["ά ὰ ᾶ", "Accents (acute, grave, circumflex) mark the stressed syllable."],
    ["ᾳ ῃ ῳ", "Iota subscript: a small ι written under α, η, ω (ai, ēi, ōi); silent in reading."],
    ["αι ει οι ου αυ ευ", "Diphthongs: ai, ei, oi, ou (u in you), au, eu."],
    ["; ·", "Greek ; is a question mark; the raised dot · is a semicolon or colon."],
  ],
  es: [
    ["ἁ", "Espíritu áspero (῾) sobre la primera vocal o la ρ: se añade una h (aspirada) antes: ἁμαρτία hamartía, ῥῆμα rhēma."],
    ["ἀ", "Espíritu suave (᾿): no suena."],
    ["ά ὰ ᾶ", "Los acentos (agudo, grave, circunflejo) marcan la sílaba tónica."],
    ["ᾳ ῃ ῳ", "Iota suscrita: una ι pequeña bajo α, η, ω (ai, ēi, ōi); no se pronuncia al leer."],
    ["αι ει οι ου αυ ευ", "Diptongos: ai, ei, oi, ou (= u), au, eu."],
    ["; ·", "El ; griego es signo de interrogación; el punto alto · es punto y coma o dos puntos."],
  ],
};

// [letter, final form, English name, Spanish name, translit, sound EN, sound ES]
const HEBREW = [
  ["א", "", "Aleph", "Álef", "ʼ", "silent (glottal stop); carries a vowel", "muda (golpe de glotis); lleva una vocal"],
  ["ב", "", "Bet", "Bet", "b / v", "b with a dot (בּ), v without (ב)", "b con punto (בּ), v sin él (ב)"],
  ["ג", "", "Gimel", "Guímel", "g", "g in go", "g de gato"],
  ["ד", "", "Dalet", "Dálet", "d", "d", "d"],
  ["ה", "", "He", "He", "h", "h; often silent at the end of a word", "h aspirada; muda a menudo al final"],
  ["ו", "", "Vav", "Vav", "v", "v; also the vowels o (וֹ) and u (וּ)", "v; también las vocales o (וֹ) y u (וּ)"],
  ["ז", "", "Zayin", "Zayin", "z", "z in zeal", "z sonora (zumbido)"],
  ["ח", "", "Chet", "Jet", "ch", "ch in Bach", "j de jamón"],
  ["ט", "", "Tet", "Tet", "t", "t", "t"],
  ["י", "", "Yod", "Yod", "y", "y in yes; also the vowel i", "y de yo; también la vocal i"],
  ["כ", "ך", "Kaf", "Kaf", "k / kh", "k with a dot (כּ), ch in Bach without (כ)", "k con punto (כּ), j sin él (כ)"],
  ["ל", "", "Lamed", "Lámed", "l", "l", "l"],
  ["מ", "ם", "Mem", "Mem", "m", "m", "m"],
  ["נ", "ן", "Nun", "Nun", "n", "n", "n"],
  ["ס", "", "Samekh", "Sámej", "s", "s", "s"],
  ["ע", "", "Ayin", "Áyin", "ʽ", "silent (once a throat sound); carries a vowel", "muda (antes un sonido gutural); lleva una vocal"],
  ["פ", "ף", "Pe", "Pe", "p / f", "p with a dot (פּ), f without (פ)", "p con punto (פּ), f sin él (פ)"],
  ["צ", "ץ", "Tsade", "Tsade", "ts", "ts in cats", "ts"],
  ["ק", "", "Qof", "Qof", "q", "k, from deeper in the throat", "k, más atrás en la garganta"],
  ["ר", "", "Resh", "Resh", "r", "r", "r"],
  ["ש", "", "Shin / Sin", "Shin / Sin", "sh / s", "sh with the dot on the right (שׁ), s on the left (שׂ)", "sh con el punto a la derecha (שׁ), s a la izquierda (שׂ)"],
  ["ת", "", "Tav", "Tav", "t", "t", "t"],
];

// vowel points, shown on bet: [sample, English name, Spanish name, sound]
const VOWELS = [
  ["בָ", "Qamats", "Qamets", "a"],
  ["בַ", "Patach", "Pátaj", "a"],
  ["בֵ", "Tsere", "Tseré", "e"],
  ["בֶ", "Segol", "Segol", "e"],
  ["בִ", "Hireq", "Jíreq", "i"],
  ["בֹ  בוֹ", "Holam", "Jólem", "o"],
  ["בֻ  בוּ", "Qibbuts / Shureq", "Qibuts / Shureq", "u"],
  ["בְ", "Shva", "Shevá", "e / —"],
  ["בֲ", "Hateph patach", "Jatef pátaj", "a"],
  ["בֱ", "Hateph segol", "Jatef segol", "e"],
  ["בֳ", "Hateph qamats", "Jatef qamets", "o"],
];

const HEBREW_NOTES = {
  en: [
    ["←", "Hebrew is read from right to left."],
    ["ך ם ן ף ץ", "Five letters take a different form at the end of a word."],
    ["בְ", "Shva: a short e at the start of a syllable (bereʼshit), silent at its end."],
    ["בּ", "Dagesh (a dot inside): b, k, p instead of v, kh, f; in other letters it doubles the letter."],
    ["יהוה", "The divine name, YHWH: printed with the vowels of Adonai, read as Adonai (\"Lord\") in the synagogue; the KJV prints LORD."],
  ],
  es: [
    ["←", "El hebreo se lee de derecha a izquierda."],
    ["ך ם ן ף ץ", "Cinco letras cambian de forma al final de una palabra."],
    ["בְ", "Shevá: una e breve al comienzo de la sílaba (bereʼshit), muda al final."],
    ["בּ", "Daguesh (un punto dentro): b, k, p en lugar de v, j, f; en otras letras duplica la letra."],
    ["יהוה", "El nombre divino, YHWH: escrito con las vocales de Adonai y leído Adonai («Señor») en la sinagoga; la RVG escribe Jehová."],
  ],
};

export default function AlphabetChart({ hebrew = false, lang = "en", onClose }) {
  const es = lang === "es";
  const tx = (en, sp) => (es ? sp : en);
  return (
    <div className="abc" onClick={(e) => e.stopPropagation()}>
      <div className="abc-head">
        <p className="abc-title">
          {hebrew ? tx("The Hebrew alphabet", "El alfabeto hebreo") : tx("The Greek alphabet", "El alfabeto griego")}
        </p>
        {onClose && (
          <button type="button" className="abc-close" onClick={onClose} aria-label={tx("Close", "Cerrar")}>
            ×
          </button>
        )}
      </div>

      {hebrew ? (
        <>
          <div className="abc-grid">
            {HEBREW.map(([l, fin, en, sp, tr, sEn, sEs]) => (
              <div key={l} className="abc-cell">
                <span className="abc-letter hebrew" lang="hbo" dir="rtl">
                  {l}
                  {fin && <span className="abc-final"> {fin}</span>}
                </span>
                <span className="abc-name">{tx(en, sp)}</span>
                <span className="abc-tr">{tr}</span>
                <span className="abc-sound">{tx(sEn, sEs)}</span>
              </div>
            ))}
          </div>
          <p className="abc-sub">{tx("Vowels", "Vocales")}</p>
          <div className="abc-grid abc-vowels">
            {VOWELS.map(([s, en, sp, snd]) => (
              <div key={en} className="abc-cell">
                <span className="abc-letter hebrew" lang="hbo" dir="rtl">
                  {s}
                </span>
                <span className="abc-name">{tx(en, sp)}</span>
                <span className="abc-tr">{snd}</span>
              </div>
            ))}
          </div>
          <Notes rows={HEBREW_NOTES[es ? "es" : "en"]} hebrew />
        </>
      ) : (
        <>
          <div className="abc-grid">
            {GREEK.map(([cap, sm, gr, en, sp, tr, sEn, sEs]) => (
              <div key={en} className="abc-cell">
                <span className="abc-letter" lang="grc">
                  {cap} {sm}
                </span>
                <span className="abc-name">
                  {tx(en, sp)} <span lang="grc">{gr}</span>
                </span>
                <span className="abc-tr">{tr}</span>
                <span className="abc-sound">{tx(sEn, sEs)}</span>
              </div>
            ))}
          </div>
          <Notes rows={GREEK_NOTES[es ? "es" : "en"]} />
        </>
      )}
    </div>
  );
}

function Notes({ rows, hebrew = false }) {
  return (
    <dl className="abc-notes">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt lang={hebrew ? "hbo" : "grc"} dir={hebrew && k !== "←" ? "rtl" : undefined} className={hebrew ? "hebrew" : undefined}>
            {k}
          </dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The small round button that opens the chart: α for Greek, א for Hebrew. */
export function AlphabetButton({ hebrew = false, open, lang = "en", onClick }) {
  const label =
    lang === "es"
      ? hebrew ? "Ver el alfabeto hebreo" : "Ver el alfabeto griego"
      : hebrew ? "Show the Hebrew alphabet" : "Show the Greek alphabet";
  return (
    <button
      type="button"
      className={open ? "abc-btn on" : "abc-btn"}
      aria-expanded={!!open}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <span lang={hebrew ? "hbo" : "grc"}>{hebrew ? "א" : "α"}</span>
    </button>
  );
}
