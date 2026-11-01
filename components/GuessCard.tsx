import Image from "next/image";

import type { ApiGuessGame } from "@/lib/api";
import { guessCloseLabel, guessShortDate } from "@/lib/api";

// The app's own palette, from guess_screen.dart and theme_provider.dart.
// Hard-coded rather than themed because this card is a deliberate copy of
// one screen in one app, not a piece of this site's design system — if the
// app's card changes, this should be changed to match it, not drift with
// the website around it.
const INK = "#111113"; // card
const PANEL = "#1E1E21"; // option tile
const EDGE = "#3A3A3E"; // option border
const RULE = "#2A2A2E"; // footer divider
const MUTED = "#9E9E9E"; // Colors.grey.shade500
const GOLD = "#AE9159"; // ThemeProvider.primaryColor
const RIGHT = "#4CAF50"; // the correct answer, after close

/**
 * Today's puzzle, drawn the way the app draws it — and nothing more.
 *
 * Deliberately not playable. A guess has to be recorded against an
 * account to be worth points, and this page has no account: anybody
 * arriving here followed a link from a group chat. Options that looked
 * tappable would promise a game that cannot be finished, so they are
 * plain elements with no hover, no cursor and no handler. The card says
 * what the game is; the app is where it is played.
 */
export function GuessCard({ game }: { game: ApiGuessGame }) {
  // The API withholds the answer and the clear photograph until close,
  // so "revealed" here is not a decision this component gets to make —
  // it is a description of what it was sent.
  const revealed = game.is_closed;
  const hero = revealed && game.reveal_image ? game.reveal_image : game.image;
  const closesAt = guessCloseLabel(game.closes_at);

  return (
    <article
      className="overflow-hidden rounded-[18px]"
      style={{ backgroundColor: INK }}
    >
      {/* Date, and how long is left */}
      <header className="flex items-center gap-3 px-[18px] pb-3 pt-4">
        <h2 className="flex-1 text-base font-extrabold text-white">
          {guessShortDate(game.date)}
        </h2>
        <span className="text-[14.5px]" style={{ color: MUTED }}>
          {revealed ? "Closed" : closesAt ? `Closes ${closesAt}` : "Open"}
        </span>
      </header>

      {/* The car */}
      <div className="px-[14px]">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black/40">
          {hero ? (
            <Image
              src={hero}
              alt={
                revealed
                  ? (game.answer ?? "The car")
                  : "The car to guess, cropped"
              }
              fill
              priority
              sizes="(min-width: 640px) 572px, 100vw"
              className="object-cover"
            />
          ) : null}
        </div>
      </div>

      {/* Where the app puts "Pick one below" */}
      <p
        className="pt-[18px] text-center text-base font-extrabold"
        style={{ color: GOLD }}
      >
        {revealed ? "The results are in" : "Play in the app"}
      </p>

      {/* The four options */}
      <div className="grid grid-cols-2 gap-[10px] px-[14px] pt-[14px]">
        {game.options.map((option, index) => {
          const isAnswer = revealed && index === game.answer_index;

          return (
            <div
              key={`${index}-${option}`}
              className="flex min-h-[62px] items-center justify-center rounded-xl px-3 py-2.5 text-center text-[15px] font-bold leading-[1.2] text-white"
              style={{
                backgroundColor: PANEL,
                border: `${isAnswer ? 2 : 1}px solid ${isAnswer ? RIGHT : EDGE}`,
              }}
            >
              {option}
            </div>
          );
        })}
      </div>

      {/* When the answer lands, and what it is worth */}
      <footer
        className="mt-4 flex items-center gap-3 px-[18px] pb-[14px] pt-[13px]"
        style={{ borderTop: `1px solid ${RULE}` }}
      >
        <span className="flex-1 text-sm" style={{ color: MUTED }}>
          {revealed
            ? `Answer: ${game.answer || "—"}`
            : `Answer revealed at ${closesAt ?? "7pm"}`}
        </span>
        <span
          className="text-[14.5px] font-extrabold"
          style={{ color: GOLD }}
        >
          +{game.points} pts
        </span>
      </footer>
    </article>
  );
}
