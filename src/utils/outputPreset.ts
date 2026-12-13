/**
 * Series X "Output Preset": the named presets (`native`, `1080to1440`, `1440`, `4k`) or a custom
 * output size stored as `WxH` in the same `resolution` field, which is passed to MiniXS as-is
 * (`--res 2560x1440`). Older launchers already pass an unknown value through unchanged, so a
 * config holding a custom size stays usable with them.
 */

/** The dropdown value standing for a custom `WxH` size. */
export const CUSTOM_OUTPUT = "custom";

/** Output sizes the title lists (MiniXS `larp_game::settings`, `resolution`); `--res` accepts these. */
export const KNOWN_OUTPUT_SIZES: readonly string[] = [
  "1280x720",
  "1664x936",
  "1920x1080",
  "1920x1200",
  "2560x1080",
  "2560x1440",
  "2560x1600",
  "2880x1800",
  "3440x1440",
  "3840x1600",
  "3840x2160",
  "3840x2400",
  "5120x1440",
  "5120x2160",
  "7680x2160",
];

/** The listed outputs by shape, for the custom resolution dropdown. */
export const OUTPUT_SIZE_GROUPS: readonly { label: string; sizes: readonly string[] }[] = [
  { label: "16:9", sizes: ["1280x720", "1664x936", "1920x1080", "2560x1440", "3840x2160"] },
  { label: "16:10", sizes: ["1920x1200", "2560x1600", "2880x1800", "3840x2400"] },
  { label: "Ultrawide", sizes: ["2560x1080", "3440x1440", "3840x1600", "5120x1440", "5120x2160", "7680x2160"] },
];

/** Marketing aspect ratios of the ultrawide outputs, as monitors are sold (`3440x1440` is "21:9"). */
const ULTRAWIDE_ASPECT: Readonly<Record<string, string>> = {
  "2560x1080": "21:9",
  "3440x1440": "21:9",
  "3840x1600": "21:9",
  "5120x2160": "21:9",
  "5120x1440": "32:9",
  "7680x2160": "32:9",
};

/** A size as the custom resolution dropdown shows it: ultrawide ones with their aspect ratio. */
export function outputSizeOptionLabel(size: string): string {
  const aspect = ULTRAWIDE_ASPECT[size];
  return aspect ? `${size} (${aspect})` : size;
}

/** Parses a `WxH` size (case-insensitive, spaces allowed around the parts). */
export function parseOutputSize(raw: string | null | undefined): { width: number; height: number } | null {
  const m = /^\s*(\d{3,5})\s*[xX×]\s*(\d{3,5})\s*$/.exec(raw ?? "");
  if (!m) return null;
  const width = Number(m[1]);
  const height = Number(m[2]);
  return width > 0 && height > 0 ? { width, height } : null;
}

/** The normalized `WxH` text of a size, or `null` when `raw` is not one. */
export function normalizeOutputSize(raw: string | null | undefined): string | null {
  const size = parseOutputSize(raw);
  return size ? `${size.width}x${size.height}` : null;
}

/** Whether `resolution` holds a custom `WxH` size rather than a named preset. */
export function isCustomOutput(resolution: string | null | undefined): boolean {
  return parseOutputSize(resolution) != null;
}

/** Whether MiniXS accepts `size` for `--res` (one of the title's own outputs). */
export function isKnownOutputSize(size: string | null | undefined): boolean {
  const normalized = normalizeOutputSize(size);
  return normalized != null && KNOWN_OUTPUT_SIZES.includes(normalized);
}

/** Short label for a Series X `resolution` value, as summaries show it. */
export function outputPresetLabel(resolution: string | null | undefined): string {
  const custom = normalizeOutputSize(resolution);
  if (custom) return custom;
  switch ((resolution ?? "").trim().toLowerCase()) {
    case "":
    case "native":
      return "Native";
    case "4k":
      return "4K";
    case "1080to1440":
      return "1080p->1440p";
    case "1080":
      return "1080p";
    case "720":
      return "720p";
    default:
      return "1440p";
  }
}

/** The size a custom output starts at: the display's own when it is a listed size, else 2560x1440. */
export function defaultCustomOutput(display?: { width: number; height: number } | null): string {
  const own = display ? `${Math.round(display.width)}x${Math.round(display.height)}` : null;
  return own && KNOWN_OUTPUT_SIZES.includes(own) ? own : "2560x1440";
}

/**
 * The Native / Desktop option's label: the resolution MiniXS will pick, which is the primary
 * display's own when the game supports it, and otherwise the game's default.
 */
export function nativeOptionLabel(display?: { width: number; height: number } | null): string {
  if (!display || display.width <= 0 || display.height <= 0) return "Native / Desktop";
  const size = `${Math.round(display.width)}x${Math.round(display.height)}`;
  if (!KNOWN_OUTPUT_SIZES.includes(size)) return `Native / Desktop (${size} unsupported, game default)`;
  const aspect = ULTRAWIDE_ASPECT[size];
  return `Native / Desktop (${aspect ? `${size}, ${aspect}` : size})`;
}

/**
 * The height in pixels of the picture MiniXS will show for these settings, or `null` when it is
 * the game's own default (Native on a display the game has no output for, or an unknown display).
 */
export function outputHeight(
  settings: { console_profile: string; resolution: string; series_s_res: string },
  display?: { width: number; height: number } | null
): number | null {
  const native = () => {
    if (!display) return null;
    const size = `${Math.round(display.width)}x${Math.round(display.height)}`;
    return KNOWN_OUTPUT_SIZES.includes(size) ? Math.round(display.height) : null;
  };
  if (settings.console_profile === "series-s") {
    switch ((settings.series_s_res ?? "").trim().toLowerCase()) {
      case "":
      case "native":
        return native();
      case "900":
        return 936;
      case "720":
      case "626":
      case "540":
        return 720;
      default:
        return 1080;
    }
  }
  const custom = parseOutputSize(settings.resolution);
  if (custom) return custom.height;
  switch ((settings.resolution ?? "").trim().toLowerCase()) {
    case "":
    case "native":
      return native();
    case "4k":
      return 2160;
    case "1080":
      return 1080;
    case "720":
      return 720;
    default:
      return 1440;
  }
}

/**
 * Whether a framed window of this output does not fit the display's height: Windows then runs it
 * past the screen's edge, and sizing it down by hand scales the picture.
 */
export function windowedOutgrowsDisplay(
  height: number | null,
  display?: { width: number; height: number } | null
): boolean {
  return height != null && display != null && display.height > 0 && height >= display.height;
}
