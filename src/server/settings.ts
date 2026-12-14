import { getEnvValue, type Database } from "@/server/db";
import { storeSettings } from "@/server/db/schema";
import { defaultStorefrontSettings } from "@/data/settings";
import type { GalleryImage, StorefrontSettings } from "@/types";
import { fromPiastres, toPiastres } from "@/lib/utils";
import { normalizeWhatsAppPhone, WHATSAPP_STORE_PHONE_ENV } from "@/lib/whatsapp";

export type SettingRecordMap = Record<string, string>;

export async function getSettingsMap(
  db: Database,
): Promise<SettingRecordMap> {
  const rows = await db.select().from(storeSettings);
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

function readString(
  map: SettingRecordMap,
  key: string,
  fallback: string,
) {
  const value = map[key];
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function readNumber(
  map: SettingRecordMap,
  key: string,
  fallback: number,
) {
  const value = Number(map[key]);
  return Number.isFinite(value) ? value : fallback;
}

function readJsonArray<T>(map: SettingRecordMap, key: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(map[key] ?? "");
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function mapSettings(map: SettingRecordMap): StorefrontSettings {
  const defaults = defaultStorefrontSettings;

  return {
    storeName: readString(map, "store_name", defaults.storeName),
    announcement: readString(map, "announcement", defaults.announcement),
    announcementNote: readString(
      map,
      "announcement_note",
      defaults.announcementNote,
    ),
    currency: readString(map, "currency", defaults.currency),
    shippingEstimate: readString(
      map,
      "shipping_estimate",
      defaults.shippingEstimate,
    ),
    freeShippingThreshold: fromPiastres(
      readNumber(
        map,
        "free_shipping_threshold",
        toPiastres(defaults.freeShippingThreshold),
      ),
    ),
    flatShippingFee: fromPiastres(
      readNumber(
        map,
        "flat_shipping_fee",
        toPiastres(defaults.flatShippingFee),
      ),
    ),
    returnsDays: readNumber(map, "returns_days", defaults.returnsDays),
    codLabel: readString(map, "cod_label", defaults.codLabel),
    codDescription: readString(
      map,
      "cod_description",
      defaults.codDescription,
    ),
    supportResponseTime: readString(
      map,
      "support_response_time",
      defaults.supportResponseTime,
    ),
    contactEmail: readString(map, "contact_email", defaults.contactEmail),
    contactPhone: readString(map, "contact_phone", defaults.contactPhone),
    contactLocation: readString(
      map,
      "contact_location",
      defaults.contactLocation,
    ),
    contactHours: readString(map, "contact_hours", defaults.contactHours),
    whatsapp: readString(map, "whatsapp", defaults.whatsapp),
    heroEyebrow: readString(map, "hero_eyebrow", defaults.heroEyebrow),
    heroTitle: readString(map, "hero_title", defaults.heroTitle),
    heroHighlight: readString(
      map,
      "hero_highlight",
      defaults.heroHighlight,
    ),
    heroDescription: readString(
      map,
      "hero_description",
      defaults.heroDescription,
    ),
    heroImage: readString(map, "hero_image", defaults.heroImage),
    heroPrimaryLabel: readString(
      map,
      "hero_primary_label",
      defaults.heroPrimaryLabel,
    ),
    heroPrimaryHref: readString(
      map,
      "hero_primary_href",
      defaults.heroPrimaryHref,
    ),
    heroSecondaryLabel: readString(
      map,
      "hero_secondary_label",
      defaults.heroSecondaryLabel,
    ),
    heroSecondaryHref: readString(
      map,
      "hero_secondary_href",
      defaults.heroSecondaryHref,
    ),
    promoEyebrow: readString(map, "promo_eyebrow", defaults.promoEyebrow),
    promoTitle: readString(map, "promo_title", defaults.promoTitle),
    promoHighlight: readString(
      map,
      "promo_highlight",
      defaults.promoHighlight,
    ),
    promoDescription: readString(
      map,
      "promo_description",
      defaults.promoDescription,
    ),
    promoImage: readString(map, "promo_image", defaults.promoImage),
    promoPrimaryLabel: readString(
      map,
      "promo_primary_label",
      defaults.promoPrimaryLabel,
    ),
    promoPrimaryHref: readString(
      map,
      "promo_primary_href",
      defaults.promoPrimaryHref,
    ),
    promoNote: readString(map, "promo_note", defaults.promoNote),
    galleryImages: readJsonArray<GalleryImage>(
      map,
      "gallery_images",
      defaults.galleryImages,
    ),
    featuredCategorySlugs: readJsonArray<string>(
      map,
      "featured_category_slugs",
      defaults.featuredCategorySlugs,
    ),
  };
}

export async function getStorefrontSettings(
  db: Database,
): Promise<StorefrontSettings> {
  return mapSettings(await getSettingsMap(db));
}

/**
 * Resolves the store WhatsApp number from the dashboard settings first, then
 * from the WHATSAPP_STORE_PHONE environment variable. An invalid value is not
 * silently repaired; the caller receives `null` so it can show a clear message.
 */
export async function resolveStoreWhatsAppPhone(
  db: Database,
): Promise<string | null> {
  const settings = await getStorefrontSettings(db);
  const fromSettings = normalizeWhatsAppPhone(settings.whatsapp);
  if (fromSettings) return fromSettings;

  try {
    const fromEnv = await getEnvValue(WHATSAPP_STORE_PHONE_ENV);
    return normalizeWhatsAppPhone(fromEnv);
  } catch {
    // The Cloudflare context is unavailable in plain unit tests.
    return null;
  }
}

export async function saveSettings(
  db: Database,
  entries: Record<string, string | number | null | undefined>,
) {
  const rows = Object.entries(entries)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      key,
      value:
        value === null
          ? ""
          : typeof value === "number"
            ? String(value)
            : value,
      updatedAt: new Date(),
    }));

  if (!rows.length) return;

  for (const row of rows) {
    await db
      .insert(storeSettings)
      .values(row)
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: { value: row.value, updatedAt: new Date() },
      });
  }
}
