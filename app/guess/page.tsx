import type { Metadata } from "next";
import Image from "next/image";

import { SiteHeader } from "@/components/SiteHeader";
import { OpenInAppCTA } from "@/components/OpenInAppCTA";
import {
  getGuessToday,
  guessCloseLabel,
  guessDateLabel,
} from "@/lib/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// The query form, deliberately: the app reads these parameters before it
// looks at the path, so this works on builds whose path handling is older
// or broken. See dl-* in deeplinks_helper.dart.
const DEEP_LINK = "drivelife://app/?dl-guess=1";

// Today's game, not a dated permalink. A link shared this morning and
// opened this evening should show the result, which is exactly what
// /guess/today does on its own. Opened NEXT week it shows next week's
// puzzle, which is the right failure for a daily game — the alternative
// is a page that tells a stranger about a car nobody can guess any more.
// A dated permalink would need /guess/today to accept a ?date, which it
// does not.

// ---------- SEO ----------

export async function generateMetadata(): Promise<Metadata> {
  const game = await getGuessToday();
  const url = `${SITE_URL}/guess`;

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

// ---------- Page ----------

export default async function GuessPage() {
  const game = await getGuessToday();

  if (!game) return <NoGame />;

  const revealed = game.is_closed;
  const hero = revealed && game.reveal_image ? game.reveal_image : game.image;
  const closesAt = guessCloseLabel(game.closes_at);

  return (
    <>
      <SiteHeader openInAppHref={DEEP_LINK} />

      <main className="mx-auto max-w-[600px] pb-12">
        <header className="relative">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-900">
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
                sizes="(min-width: 640px) 600px, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-neutral-700 to-neutral-900" />
            )}
          </div>
        </header>

        <section className="px-4 pt-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-500">
            {guessDateLabel(game.date)}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
            {revealed ? "The results are in" : "Guess the car"}
          </h1>

          {revealed ? (
            game.answer ? (
              <p className="mt-3 text-lg font-semibold text-neutral-900">
                It was the {game.answer}.
              </p>
            ) : null
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Four options, one right answer, {game.points} points if you get
              it{closesAt ? ` — and you have until ${closesAt}` : ""}.
            </p>
          )}
        </section>

        {/* The options, shown but not playable.
            Deliberately not buttons: a guess has to be recorded against an
            account to be worth points, and a web page cannot do that. Making
            them look tappable would promise a game it cannot finish. */}
        <section className="mt-7 px-4">
          <ul className="grid grid-cols-2 gap-3">
            {game.options.map((option, index) => {
              const isAnswer = revealed && index === game.answer_index;

              return (
                <li
                  key={`${index}-${option}`}
                  className={[
                    "rounded-xl border px-3 py-3 text-center text-sm font-semibold",
                    isAnswer
                      ? "border-gold-400 bg-gold-200/20 text-neutral-900"
                      : "border-neutral-200 bg-white text-neutral-600",
                  ].join(" ")}
                >
                  {option}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-10 px-4">
          <OpenInAppCTA
            openInAppHref={DEEP_LINK}
            headline={revealed ? "Play tomorrow's" : "Play in the app"}
            subline={
              revealed
                ? `A new car every morning, and ${game.points} points to whoever gets it.`
                : `Tap your answer in DriveLife and take the ${game.points} points.`
            }
          />
        </div>

        <footer className="mt-12 px-4 text-center">
          <p className="text-xs text-neutral-400">
            © {new Date().getFullYear()} DriveLife
          </p>
        </footer>
      </main>
    </>
  );
}

/**
 * No game scheduled.
 *
 * A 404 would be wrong: /guess is a real, permanent page and somebody
 * arriving on a quiet day has not followed a broken link. It says so and
 * points at the app, which is the only useful thing left to offer.
 */
function NoGame() {
  return (
    <>
      <SiteHeader openInAppHref={DEEP_LINK} />

      <main className="mx-auto max-w-[600px] px-4 pb-12 pt-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Guess the car
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-500">
          Nothing to guess just now. There is a new car most mornings — the
          app will tell you when the next one is up.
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
