import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Heart } from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { OpenInAppCTA } from "@/components/OpenInAppCTA";
import {
  getVehicleById,
  getVehicleMods,
  isDreamVehicle,
  vehicleTitle,
  htmlToPlainText,
  mediaThumb,
  formatCount,
  asNumber,
  type ApiVehicle,
  type ApiVehicleMod,
} from "@/lib/api";
import {
  modBhp,
  modIcon,
  modSubtitle,
  modTitle,
  orderedMods,
} from "@/lib/upgrade-areas";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** The app's black. Everything above the seam is this. */
const PAGE_BLACK = "#0B0B0B";

// The query form, deliberately: the app reads these parameters before it
// looks at the path, so this works on builds whose path handling is older
// or broken. See dl-* in deeplinks_helper.dart.
const buildDeepLink = (id: string | number) =>
  `drivelife://app/?dl-vehicle=${id}`;

type Props = {
  params: Promise<{ id: string }>;
};

// Nothing on this page shows the vehicle's registration, and that is on
// purpose. /get-garage is unauthenticated and returns the plate in its
// response, but a plate on a public page is a lookup anybody can run against
// a car they photographed in a car park. In the app a registration is shown
// only to the person who owns it; a logged-out web page is not the place to
// undo that.

/** The description the API actually sends, whichever field it is in. */
const vehicleBlurb = (vehicle: ApiVehicle) =>
  (vehicle.description ?? vehicle.short_description ?? "").trim();

// ---------- SEO ----------

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await getVehicleById(id);
  if (!vehicle) return { title: "Vehicle not found" };

  const title = vehicleTitle(vehicle);
  const owner = vehicle.owner?.username;
  const url = `${SITE_URL}/vehicle/${vehicle.id}`;
  const cover = mediaThumb(vehicle.cover_photo) ?? undefined;

  const blurb = vehicleBlurb(vehicle);
  const plainDesc = blurb ? htmlToPlainText(blurb) : "";
  const description =
    plainDesc ||
    (owner ? `${title} — @${owner}'s vehicle on DriveLife` : `${title} on DriveLife`);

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
      "al:ios:url": buildDeepLink(vehicle.id),
      "al:ios:app_store_id": "XXXXXXXXX",
      "al:ios:app_name": "DriveLife",
      "al:android:url": buildDeepLink(vehicle.id),
      "al:android:package": "com.drivelife.app",
      "al:android:app_name": "DriveLife",
      "al:web:url": url,
    },
  };
}

// ---------- Pieces ----------

/**
 * One figure under the hero's rule.
 *
 * The unit sits on the number's baseline rather than beside its
 * middle, which is what the app's own hero does.
 */
function HeroStat({
  label,
  value,
  unit,
  centred = false,
}: {
  label: string;
  value: string;
  unit: string;
  centred?: boolean;
}) {
  return (
    <div className={centred ? "px-3 text-center" : "px-3"}>
      <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.11em] text-gold-400">
        {label}
      </dt>
      <dd
        className={`mt-1.5 flex items-baseline gap-1 ${centred ? "justify-center" : ""}`}
      >
        <span className="text-[25px] font-black leading-none tracking-tight text-white">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-semibold text-white/55">{unit}</span>
        )}
      </dd>
    </div>
  );
}

/** A section heading with what is in it on the right. */
function SectionHead({ title, count }: { title: string; count: string }) {
  return (
    <div className="flex items-end justify-between px-5 pb-3 pt-7">
      <h2 className="text-[22px] font-black uppercase tracking-tight text-neutral-900">
        {title}
      </h2>
      {count && (
        <span className="text-sm font-semibold text-neutral-500">{count}</span>
      )}
    </div>
  );
}

// ---------- Page ----------

export default async function VehiclePage({ params }: Props) {
  const { id } = await params;

  // Both at once. Neither needs the other's answer, and the upgrades
  // call is unauthenticated like the vehicle one.
  const [vehicle, allMods] = await Promise.all([
    getVehicleById(id),
    getVehicleMods(id),
  ]);

  if (!vehicle) notFound();

  const title = vehicleTitle(vehicle);
  const deepLink = buildDeepLink(vehicle.id);
  const owner = vehicle.owner;
  const dream = isDreamVehicle(vehicle);

  // A dream car has no upgrades on it, the same as in the app: nobody
  // has fitted anything to a car they do not own.
  const mods: ApiVehicleMod[] = dream ? [] : orderedMods(allMods);

  // Through mediaThumb because a cover the API passes through untouched can
  // be a video URL, and a manifest is not an image.
  const cover = mediaThumb(vehicle.cover_photo);

  // Cover first and already flagged by the server, so this does not
  // prepend it - doing both would show it twice.
  const photos = (vehicle.gallery ?? [])
    .map((photo) => mediaThumb(photo.url))
    .filter((url): url is string => Boolean(url));

  const hero = photos[0] ?? cover;
  const likes = asNumber(vehicle.likes, 0);

  const subline = [vehicle.variant, vehicle.colour]
    .map((part) => (part ?? "").toString().trim())
    .filter(Boolean)
    .join(" · ");

  const blurb = vehicleBlurb(vehicle);

  // A dash rather than a zero: nobody typing a number is not the same
  // as the car having none.
  const figure = (raw: number | undefined) =>
    raw && Number(raw) !== 0 ? String(raw) : "—";

  return (
    <>
      <SiteHeader openInAppHref={deepLink} />

      <main className="mx-auto max-w-[600px] pb-12">
        {/* ── The hero, which is black ─────────────────────────────── */}
        {dream ? (
          <header
            className="px-5 pb-6 pt-6 text-center"
            style={{ backgroundColor: PAGE_BLACK }}
          >
            {/* The photograph in the middle of the page rather than in
                a corner of it: on a car nobody owns, it is the point. */}
            <div className="relative mx-auto aspect-[4/3] w-[68%] overflow-hidden rounded-[26px] border-2 border-gold-400 bg-neutral-900">
              {hero && (
                <Image
                  src={hero}
                  alt={title}
                  fill
                  priority
                  sizes="(min-width: 640px) 400px, 68vw"
                  className="object-cover"
                />
              )}
            </div>

            <p className="mt-5 inline-block rounded-full bg-gold-400/20 px-4 py-2 text-[12.5px] font-extrabold uppercase tracking-[0.13em] text-gold-400">
              Dream vehicle
            </p>

            <h1 className="mt-3.5 text-[32px] font-black uppercase leading-[1.05] tracking-tight text-white">
              {title}
            </h1>

            {subline && <p className="mt-2 text-sm text-white/65">{subline}</p>}

            <div className="mt-5 h-px bg-white/15" />

            {/* 0-62 where an owned car counts upgrades. */}
            <dl className="mt-4 grid grid-cols-3 divide-x divide-white/15">
              <HeroStat
                label="Power"
                value={figure(vehicle.vehicle_bhp)}
                unit="bhp"
                centred
              />
              <HeroStat
                label="Top speed"
                value={figure(vehicle.vehicle_top_speed)}
                unit="mph"
                centred
              />
              <HeroStat
                label="0-62 mph"
                value={figure(vehicle.vehicle_062)}
                unit="sec"
                centred
              />
            </dl>
          </header>
        ) : (
          <header
            className="px-5 pb-6 pt-6"
            style={{ backgroundColor: PAGE_BLACK }}
          >
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-[31px] font-black uppercase leading-[1.05] tracking-tight text-white">
                  {title}
                </h1>
                {subline && (
                  <p className="mt-2.5 text-sm text-white/65">{subline}</p>
                )}
              </div>

              <div className="relative h-[118px] w-[118px] shrink-0 overflow-hidden rounded-[22px] border-2 border-gold-400 bg-neutral-900">
                {hero && (
                  <Image
                    src={hero}
                    alt={title}
                    fill
                    priority
                    sizes="118px"
                    className="object-cover"
                  />
                )}
              </div>
            </div>

            <div className="mt-5 h-px bg-white/15" />

            <dl className="mt-4 grid grid-cols-3 divide-x divide-white/15">
              <HeroStat
                label="Power"
                value={figure(vehicle.vehicle_bhp)}
                unit="bhp"
              />
              <HeroStat
                label="Top speed"
                value={figure(vehicle.vehicle_top_speed)}
                unit="mph"
              />
              <HeroStat
                label="Upgrades"
                value={String(mods.length || vehicle.mods_count || 0)}
                unit="fitted"
              />
            </dl>
          </header>
        )}

        {/* ── Whose car it is, across the seam ─────────────────────── */}
        {/* The card hangs a third of itself over the black and the rest
            over the white, which is where the app puts the join. */}
        <section className="relative px-4">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-[30%]"
            style={{ backgroundColor: PAGE_BLACK }}
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 top-[30%] rounded-t-[26px] bg-white"
          />

          <div className="relative rounded-3xl bg-white p-3.5 shadow-[0_10px_22px_rgba(0,0,0,0.12)]">
            {owner?.username ? (
              <Link
                href={`/profile/${owner.username}`}
                className="flex items-center gap-3"
              >
                <span className="relative h-[46px] w-[46px] shrink-0 overflow-hidden rounded-full bg-neutral-200">
                  {owner.profile_image ? (
                    <Image
                      src={owner.profile_image}
                      alt=""
                      fill
                      sizes="46px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-sm font-bold text-neutral-500">
                      {(owner.name ?? owner.username).charAt(0).toUpperCase()}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-extrabold text-neutral-900">
                    @{owner.username}
                  </span>
                  <span className="block text-[13.5px] font-semibold text-neutral-500">
                    {dream ? "Dream garage" : "Owner"}
                  </span>
                </span>

                <ChevronRight className="h-6 w-6 shrink-0 text-neutral-300" />
              </Link>
            ) : (
              <p className="text-[17px] font-extrabold text-neutral-900">Owner</p>
            )}

            {/* The count, not a button: nobody is signed in here to
                like anything with. Liking and following are what the
                app is for, and the CTA below says so. */}
            {likes > 0 && (
              <p className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-4 py-3 text-[15.5px] font-bold text-neutral-900">
                <Heart className="h-[19px] w-[19px] text-gold-400" />
                {formatCount(likes)} {likes === 1 ? "like" : "likes"}
              </p>
            )}
          </div>
        </section>

        {/* ── Photos ───────────────────────────────────────────────── */}
        {photos.length > 0 && (
          <section>
            <SectionHead
              title="Photos"
              count={photos.length === 1 ? "1 photo" : `${photos.length} photos`}
            />
            <div className="grid grid-cols-3 gap-0.5">
              {photos.map((url, i) => (
                <div key={url} className="relative aspect-square bg-neutral-100">
                  <Image
                    src={url}
                    alt={`${title} — photo ${i + 1}`}
                    fill
                    sizes="(min-width: 640px) 200px, 33vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Upgrades ─────────────────────────────────────────────── */}
        {mods.length > 0 && (
          <section>
            <SectionHead
              title="Upgrades"
              count={mods.length === 1 ? "1 fitted" : `${mods.length} fitted`}
            />
            <ul className="px-5">
              {mods.map((mod) => {
                const Icon = modIcon(mod);
                const bhp = modBhp(mod);

                return (
                  <li
                    key={mod.id}
                    className="flex items-center gap-3.5 border-b border-neutral-200 py-3 last:border-b-0"
                  >
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: PAGE_BLACK }}
                    >
                      <Icon className="h-6 w-6 text-gold-400" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16.5px] font-bold text-neutral-900">
                        {modTitle(mod)}
                      </span>
                      <span className="block truncate text-[13.5px] text-neutral-500">
                        {modSubtitle(mod)}
                      </span>
                    </span>

                    {bhp && (
                      <span className="shrink-0 rounded-full bg-gold-400/15 px-2.5 py-1 text-xs font-bold text-gold-500">
                        {bhp}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ── About ────────────────────────────────────────────────── */}
        {blurb && (
          <section>
            <SectionHead title="About" count="" />
            <p className="px-5 whitespace-pre-line text-sm leading-relaxed text-neutral-700">
              {htmlToPlainText(blurb, 2000)}
            </p>
          </section>
        )}

        {/* ── Open in app ──────────────────────────────────────────── */}
        <div className="mt-12 px-4">
          <OpenInAppCTA
            openInAppHref={deepLink}
            headline="Open in the app"
            subline={`See every photo of this ${vehicle.make ?? "car"}, its upgrades and where it has been.`}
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
