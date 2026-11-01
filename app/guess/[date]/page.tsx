import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getGuessGame, isGuessDate } from "@/lib/api";
import { GuessPageBody, guessMetadata } from "@/lib/guess-page";

type Props = {
  params: Promise<{ date: string }>;
};

// One particular day, so a link keeps meaning what it meant when it was
// shared. The server refuses a future date by answering with today
// instead, and getGuessGame turns that mismatch into a null rather than
// rendering tomorrow's puzzle under tomorrow's heading.

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;

  // A 404's metadata, for a URL that was never a date.
  if (!isGuessDate(date)) return { title: "Guess the car" };

  return guessMetadata(await getGuessGame(date), `/guess/${date}`);
}

export default async function GuessDatePage({ params }: Props) {
  const { date } = await params;

  // Anything that is not YYYY-MM-DD is a mistyped or invented URL, and
  // the right answer to one of those is a 404. A date that IS well
  // formed but had no game gets a real page saying so — the visitor
  // followed a link somebody actually shared.
  if (!isGuessDate(date)) notFound();

  return <GuessPageBody date={date} />;
}
