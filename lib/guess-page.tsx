import type { Metadata } from "next";

import { SiteHeader } from "@/components/SiteHeader";
import { OpenInAppCTA } from "@/components/OpenInAppCTA";
import { GuessCard } from "@/components/GuessCard";
import { getGuessGame, guessDateLabel, type ApiGuessGame } from "@/lib/api";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// The query form, deliberately: the app reads these parameters before it
// looks at the path, so this works on builds whose path handling is older
// or broken. See dl-* in deeplinks_helper.dart.
//
// Undated, even from a dated page. The app opens on the current game and
// keeps the last week in its own history, so there is nothing a date in
// the deep link would change.
export const DEEP_LINK = "drivelife://app/?dl-guess=1";

/**
 * Shared by /guess and /guess/[date], which differ only in which day
 * they ask for. Keeping one builder is what stops the dated page
 * quietly growing a different description from the undated one.
 */
export function guessMetadata(
  game: ApiGuessGame | null,
  path: string
): Metadata {
  const url = `${SITE_URL}${path}`;
  const title = "Guess the car";

  // Never the answer, even once the game has closed. This string is what
  // gets pasted into a group chat, and a preview card that gives away the
  // car is the one thing a puzzle share must not do.
  const description = game
    ? game.is_closed
      ? `${guessDateLabel(game.date)}'s Guess the car is over. See what it was on DriveLife.`
      : `Today's Guess the car is up on DriveLife. ${game.points} points if you get it right.`
    : "A new car to guess every day on DriveLife.";

  // The puzzle image before close; after it, the reveal. Both are the
  // honest picture of what somebody arrives at.
  const cover = game
    ? game.is_closed && game.reveal_image
      ? game.reveal_image
      : game.image
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: "DriveLife",
      images: cover ? [{ url: cover, alt: title }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: cover ? [cover] : [],
    },
    other: {
      "al:ios:url": DEEP_LINK,
      "al:ios:app_store_id": "XXXXXXXXX",
      "al:ios:app_name": "DriveLife",
      "al:android:url": DEEP_LINK,
      "al:android:package": "com.drivelife.app",
      "al:android:app_name": "DriveLife",
      "al:web:url": url,
    },
  };
}

/**
 * The page body for one day's game.
 *
 * [date] is undefined for /guess, which means today.
 */
export async function GuessPageBody({ date }: { date?: string }) {
  const game = await getGuessGame(date);

  if (!game) return <NoGame dated={date !== undefined} />;

  return (
    <>
      <SiteHeader openInAppHref={DEEP_LINK} />

      <main className="mx-auto max-w-[600px] px-4 pb-12 pt-5">
        <h1 className="sr-only">
          Guess the car — {guessDateLabel(game.date)}
        </h1>

        <GuessCard game={game} />

        <div className="mt-8">
          <OpenInAppCTA
            openInAppHref={DEEP_LINK}
            headline={game.is_closed ? "Play the next one" : "Play in the app"}
            subline={
              game.is_closed
                ? `A new car every morning, and ${game.points} points to whoever gets it.`
                : `Tap your answer in DriveLife and take the ${game.points} points.`
            }
          />
        </div>

        <footer className="mt-12 text-center">
          <p className="text-xs text-neutral-400">
            © {new Date().getFullYear()} DriveLife
          </p>
        </footer>
      </main>
    </>
  );
}

/**
 * No game for the day asked about.
 *
 * Not a 404 even for a dated URL: the date is well-formed and in the
 * past, so the visitor followed a real link to a day that simply had no
 * puzzle. A "page not found" would blame them for that.
 */
function NoGame({ dated }: { dated: boolean }) {
  return (
    <>
      <SiteHeader openInAppHref={DEEP_LINK} />

      <main className="mx-auto max-w-[600px] px-4 pb-12 pt-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Guess the car
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-500">
          {dated
            ? "No car was set for that day. There is a new one most mornings — the app has the latest."
            : "Nothing to guess just now. There is a new car most mornings — the app will tell you when the next one is up."}
        </p>

        <div className="mt-10">
          <OpenInAppCTA
            openInAppHref={DEEP_LINK}
            headline="Play in the app"
            subline="A new car to guess, and points to whoever gets it."
          />
        </div>
      </main>
    </>
  );
}
