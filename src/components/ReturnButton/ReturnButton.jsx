import { byId, bookName } from "../../js/books.js";
import "./ReturnButton.css";

/**
 * "↩ Return to Matthew 5:21": shown over the panes after "Go to passage" in a
 * study note's reference pop-up, to go back to the verse the note was on.
 * Several jumps in a row stack up; each tap goes back one. × forgets them all.
 */
export default function ReturnButton({ to, count = 1, lang = "en", aboveBar = false, onReturn, onDismiss }) {
  if (!to) return null;
  const es = lang === "es";
  const book = byId[to.book];
  const ref = `${bookName(book, es ? "es" : "en")} ${to.chapter}${to.verse ? `:${to.verse}` : ""}`;
  const label = es ? `Volver a ${ref}` : `Return to ${ref}`;
  return (
    <div className={aboveBar ? "return-chip above-bar" : "return-chip"}>
      <button type="button" className="return-go" onClick={onReturn} title={label}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{label}</span>
        {count > 1 && <span className="return-count">{count}</span>}
      </button>
      <button
        type="button"
        className="return-x"
        onClick={onDismiss}
        aria-label={es ? "Cerrar" : "Dismiss"}
        title={es ? "Cerrar" : "Dismiss"}
      >
        ×
      </button>
    </div>
  );
}
