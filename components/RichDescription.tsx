import { descriptionLines } from "@/lib/api";

/**
 * A creator's video description, with its shape and its links intact.
 *
 * ── WHAT WAS WRONG BEFORE ───────────────────────────────────────────
 *
 * The description went through htmlToPlainText, which collapses every
 * run of whitespace into one space - newlines included. That helper is
 * right for a meta description, where the whole point is one flat
 * line, and wrong for body text: a YouTube description is a list of
 * sponsors, links and chapters, and flattened it becomes a single
 * four-hundred-word paragraph with `whitespace-pre-line` on it doing
 * nothing, because there were no newlines left to preserve.
 *
 * ── AND WHY THE LINKS ARE nofollow ugc ──────────────────────────────
 *
 * Because they are somebody else's. A creator's description is mostly
 * affiliate and sponsor links, and a page that passes ranking to every
 * one of them is a page Google has a word for. `ugc` says who wrote
 * them, `nofollow` says we are not vouching for them, and the pair is
 * exactly what the guidance asks for on third-party content.
 *
 * noopener noreferrer because they open in a new tab, and a tab opened
 * with `target=_blank` can reach back through `window.opener`.
 */
export function RichDescription({ text }: { text: string }) {
  const lines = descriptionLines(text);

  if (lines.length === 0) return null;

  return (
    <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-neutral-700">
      {lines.map((line, i) =>
        line === "" ? (
          // A blank line is a paragraph break the creator typed. Kept
          // as space rather than an empty <p>, which collapses.
          <div key={i} className="h-2" aria-hidden />
        ) : (
          <p key={i} className="break-words">
            {linkify(line)}
          </p>
        ),
      )}
    </div>
  );
}

// A URL, stopping before the punctuation that usually follows one.
//
// The trailing class deliberately excludes . , ; : ! ? ) ] so that
// "see https://example.com/x." links the address and leaves the full
// stop as a full stop. Nobody writes a URL that ends in a comma, and
// plenty of people end a sentence with one.
const URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;

/**
 * How a link reads on the page.
 *
 * The href stays whole - it has to, it is the actual address - but a
 * 90-character tracking URL printed in full is a wall of noise in the
 * middle of a sentence. The host and the first part of the path is
 * enough for somebody to know where they are being sent, which is the
 * only thing the text of a link owes them.
 */
function linkLabel(href: string): string {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, "");
    const path = url.pathname.replace(/\/$/, "");

    if (!path || path === "/") return host;

    const full = `${host}${path}`;

    return full.length <= 42 ? full : `${full.slice(0, 41)}…`;
  } catch {
    // Not parseable as a URL. Shown as written rather than dropped -
    // whatever it is, the creator typed it on purpose.
    return href;
  }
}

function linkify(line: string) {
  const out: React.ReactNode[] = [];

  let last = 0;
  let match: RegExpExecArray | null;

  // A fresh regex per call: a /g regex carries lastIndex between
  // calls, and sharing one across lines makes it skip matches in
  // every other line.
  const pattern = new RegExp(URL_PATTERN.source, "gi");

  while ((match = pattern.exec(line)) !== null) {
    const href = match[0];

    if (match.index > last) {
      out.push(line.slice(last, match.index));
    }

    out.push(
      <a
        key={`${match.index}-${href}`}
        href={href}
        target="_blank"
        rel="nofollow ugc noopener noreferrer"
        className="font-medium text-gold-500 underline decoration-gold-500/30 underline-offset-2 transition hover:decoration-gold-500"
      >
        {linkLabel(href)}
      </a>,
    );

    last = match.index + href.length;
  }

  if (last < line.length) out.push(line.slice(last));

  return out;
}
