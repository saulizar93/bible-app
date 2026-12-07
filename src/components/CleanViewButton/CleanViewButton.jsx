import "./CleanViewButton.css";

const T = {
  en: { hide: "Hide the buttons over the text (for screenshots)", show: "Show the buttons again" },
  es: { hide: "Ocultar los botones sobre el texto (para capturas de pantalla)", show: "Volver a mostrar los botones" },
};

/**
 * 👁 at the lower left of the top pane (phones) / of the left pane (wide screens).
 * On: the floating buttons over the panes (← →, ▲ ▼, − / +, "Return to …") are
 * hidden by the .clean-view class on .app, and this button moves to the lowest
 * left corner (the bottom pane's, when there are two), where it stays visible to
 * bring them back. The icon shows an open eye while the buttons are hidden.
 */
export default function CleanViewButton({ on, lang = "en", aboveBar = false, onToggle }) {
  const t = T[lang] || T.en;
  const label = on ? t.show : t.hide;
  return (
    <button
      type="button"
      className={["chapter-nav", "clean-toggle", on && "on", aboveBar && "above-bar"].filter(Boolean).join(" ")}
      onClick={onToggle}
      aria-pressed={on}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {!on && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
