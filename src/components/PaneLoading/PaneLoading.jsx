import "./PaneLoading.css";

// Psalm 24:1-4, KJV / RVG wording as in the app's Bibles
const PSALM = {
  en: {
    ref: "Psalm 24:1-4",
    lines: [
      "The earth is the LORD’s, and the fulness thereof; the world, and they that dwell therein.",
      "For he hath founded it upon the seas, and established it upon the floods.",
      "Who shall ascend into the hill of the LORD? or who shall stand in his holy place?",
      "He that hath clean hands, and a pure heart; who hath not lifted up his soul unto vanity, nor sworn deceitfully.",
    ],
    label: "Loading…",
  },
  es: {
    ref: "Salmo 24:1-4",
    lines: [
      "De Jehová es la tierra y su plenitud; el mundo y los que en él habitan.",
      "Porque Él la fundó sobre los mares, y la afirmó sobre los ríos.",
      "¿Quién subirá al monte de Jehová? ¿O quién estará en su lugar santo?",
      "El limpio de manos, y puro de corazón; el que no ha elevado su alma a la vanidad, ni jurado con engaño.",
    ],
    label: "Cargando…",
  },
};

/**
 * What a pane shows while its text loads: Psalm 24:1-4 in large display type.
 * It fades in after a short delay (CSS), so a chapter that loads at once from
 * the cache doesn't flash the psalm for a split second.
 */
export default function PaneLoading({ lang = "en" }) {
  const p = PSALM[lang] || PSALM.en;
  return (
    <div className="pane-loading" role="status" aria-label={p.label}>
      <blockquote lang={lang}>
        {p.lines.map((line, i) => (
          <p key={i}>
            {/* LORD in small capitals, as the KJV prints the divine name */}
            {line.split(/(LORD)/).map((part, j) => (part === "LORD" ? <span key={j} className="pl-sc">Lord</span> : part))}
          </p>
        ))}
        <footer>{p.ref}</footer>
      </blockquote>
    </div>
  );
}
