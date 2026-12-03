import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteHeader } from "@/components/SiteHeader";
import { RichDescription } from "@/components/RichDescription";
import { OpenInAppCTA } from "@/components/OpenInAppCTA";
import {
  getVideoById,
  htmlToPlainText,
  parseChapters,
  formatTimestamp,
  isoDuration,
} from "@/lib/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// The query form, deliberately: the app reads these parameters before it
// looks at the path, so this works on builds whose path handling is older
// or broken. See dl-* in deeplinks_helper.dart.
const buildDeepLink = (id: string | number) => `drivelife://app/?dl-video=${id}`;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
};

// ── WHY THIS PAGE EXISTS ─────────────────────────────────────────────
//
// Sharing a video used to send a youtu.be link. That was a reasonable
// decision - the YouTube link works everywhere and unfurls nicely - but
// it hands every share away: the view, the referral and the search
// ranking all accrue to the channel rather than to DriveLife.
//
// This page keeps them. It is NOT a wrapper around somebody else's
// embed and nothing else: an embed on its own is thin content and
// Google treats it as such. What makes it worth indexing is the text
// underneath - the full description and the chapter list, neither of
// which is on the YouTube page as crawlable prose - plus VideoObject
// structured data, which is what earns a video rich result.

// ---------- SEO ----------

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const video = await getVideoById(id);
  if (!video) return { title: "Video not found" };

  const title = video.title || "Video";
  const url = `${SITE_URL}/video/${video.post_id}`;
  const thumb = video.thumbnail_url || undefined;

  const description = video.description
    ? htmlToPlainText(video.description, 160)
    : `${title}${video.author_name ? ` by ${video.author_name}` : ""} on DriveLife`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      // "video.other" rather than "website": it is what tells a share
      // card to offer a play button instead of a flat picture.
      type: "video.other",
      url,
      title,
      description,
      siteName: "DriveLife",
      images: thumb ? [{ url: thumb, alt: title }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: thumb ? [thumb] : [],
    },
    other: {
      // ── THE REAL IDENTIFIERS ──────────────────────────────────
      //
      // The other pages on this site carry "XXXXXXXXX" and
      // "com.drivelife.app", which were placeholders that got copied
      // along with the pattern. Neither resolves: the store id is a
      // literal X string, and the app's actual package is
      // com.app.carcalendar - see applicationId in the Flutter
      // build.gradle.kts, and the store URLs in OpenInAppCTA.
      //
      // App Links resolution fails silently on a wrong package, which
      // is why nobody noticed. The same two values want fixing on
      // vehicle, post, event and the rest.
      "al:ios:url": buildDeepLink(video.post_id),
      "al:ios:app_store_id": "1500589187",
      "al:ios:app_name": "DriveLife",
      "al:android:url": buildDeepLink(video.post_id),
      "al:android:package": "com.app.carcalendar",
      "al:android:app_name": "DriveLife",
      "al:web:url": url,
    },
  };
}

// ---------- Page ----------

export default async function VideoPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { t } = await searchParams;

  const video = await getVideoById(id);
  if (!video) notFound();

  const title = video.title || "Video";
  const deepLink = buildDeepLink(video.post_id);
  const url = `${SITE_URL}/video/${video.post_id}`;

  const description = video.description ?? "";
  const chapters = parseChapters(description, video.duration ?? 0);

  // Where the player starts. Clicking a chapter reloads this page with
  // ?t= rather than driving the iframe from JavaScript: it is one
  // server-rendered link, it works with the keyboard and without
  // scripting, and it keeps the reader HERE instead of sending them to
  // youtube.com with a timestamp on the end.
  const start = Number(t);
  const startSeconds = Number.isFinite(start) && start > 0 ? Math.floor(start) : 0;

  // nocookie: the privacy-preserving host. It sets nothing until the
  // viewer presses play, which keeps an embedded third-party player
  // off the consent banner.
  const embedSrc = video.youtube_id
    ? `https://www.youtube-nocookie.com/embed/${video.youtube_id}` +
      `?rel=0&modestbranding=1${startSeconds > 0 ? `&start=${startSeconds}` : ""}`
    : null;

  // ── THE BIT GOOGLE ACTUALLY READS ──────────────────────────────────
  //
  // A VideoObject is what turns a result into a video result - the
  // thumbnail, the duration and the upload date in the listing. Without
  // it this is a page that happens to contain an iframe.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description: htmlToPlainText(description, 500) || title,
    thumbnailUrl: video.thumbnail_url ? [video.thumbnail_url] : undefined,
    uploadDate: video.published_at ?? undefined,
    duration: isoDuration(video.duration ?? 0),
    embedUrl: video.youtube_id
      ? `https://www.youtube.com/embed/${video.youtube_id}`
      : undefined,
    url,
    publisher: {
      "@type": "Organization",
      name: "DriveLife",
    },
    ...(video.author_name
      ? { creator: { "@type": "Person", name: video.author_name } }
      : {}),
    ...(chapters.length > 0
      ? {
          hasPart: chapters.map((chapter, i) => ({
            "@type": "Clip",
            name: chapter.title,
            startOffset: chapter.startSeconds,
            endOffset:
              i + 1 < chapters.length
                ? chapters[i + 1].startSeconds
                : (video.duration ?? undefined),
            url: `${url}?t=${chapter.startSeconds}`,
          })),
        }
      : {}),
  };

  const published = video.published_at
    ? new Date(video.published_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        // The object is ours and every string in it came from our own
        // API, so there is nothing here a user could have injected.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SiteHeader openInAppHref={deepLink} />

      <main className="mx-auto max-w-[600px] pb-12">
        {/* Player */}
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          {embedSrc ? (
            <iframe
              src={embedSrc}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              className="absolute inset-0 h-full w-full"
            />
          ) : video.thumbnail_url ? (
            <Image
              src={video.thumbnail_url}
              alt={title}
              fill
              priority
              sizes="(min-width: 640px) 600px, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-neutral-800 to-black" />
          )}
        </div>

        {/* Title + who made it */}
        <section className="px-4 pt-5">
          <h1 className="text-xl font-bold leading-snug tracking-tight text-neutral-900">
            {title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            {published && <span>{published}</span>}
            {video.duration ? (
              <>
                {published && <span aria-hidden>·</span>}
                <span>{formatTimestamp(video.duration)}</span>
              </>
            ) : null}
          </div>

          {video.author_name && (
            <div className="mt-4 flex items-center gap-2.5 rounded-full bg-neutral-100 px-3.5 py-2">
              <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-neutral-200">
                {video.author_avatar ? (
                  <Image
                    src={video.author_avatar}
                    alt=""
                    fill
                    sizes="28px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-xs font-bold text-neutral-500">
                    {video.author_name.charAt(0).toUpperCase()}
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold text-neutral-900">
                {video.author_name}
              </span>
            </div>
          )}
        </section>

        {/* Chapters */}
        {chapters.length > 0 && (
          <section className="mt-9 px-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Chapters
            </h2>
            <div className="mt-2 h-px bg-neutral-200" />
            <ol className="mt-3">
              {chapters.map((chapter) => {
                const active = chapter.startSeconds === startSeconds;

                return (
                  <li key={chapter.startSeconds}>
                    <Link
                      href={`/video/${video.post_id}?t=${chapter.startSeconds}`}
                      scroll={false}
                      className={`flex items-baseline gap-3 rounded-lg px-2 py-2 transition hover:bg-neutral-100 ${
                        active ? "bg-neutral-100" : ""
                      }`}
                    >
                      <span className="w-14 shrink-0 font-mono text-xs font-semibold text-gold-500">
                        {formatTimestamp(chapter.startSeconds)}
                      </span>
                      <span className="text-sm leading-snug text-neutral-800">
                        {chapter.title}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Description */}
        {description.trim().length > 0 && (
          <section className="mt-9 px-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              About this video
            </h2>
            <div className="mt-2 h-px bg-neutral-200" />
            {/* The whole thing, not a 160-character trim. This is the
                page's indexable text and the reason it is worth
                ranking at all - a summary would make it thin again. */}
            <RichDescription text={description} />
          </section>
        )}

        {/* Open-in-app CTA */}
        <div className="mt-12 px-4">
          <OpenInAppCTA
            openInAppHref={deepLink}
            headline="Watch in the app"
            subline="Chapters, comments and every video from the creators worth following."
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
