import type { Metadata } from "next";

import { getGuessGame } from "@/lib/api";
import { GuessPageBody, guessMetadata } from "@/lib/guess-page";

// Today's game, always. A link shared this morning and opened this
// evening shows the result, which is what somebody following it wants.
// /guess/[date] is the one that keeps pointing at a particular day.

export async function generateMetadata(): Promise<Metadata> {
  return guessMetadata(await getGuessGame(), "/guess");
}

export default async function GuessPage() {
  return <GuessPageBody />;
}
