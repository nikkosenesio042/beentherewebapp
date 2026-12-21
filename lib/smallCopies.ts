import { thumbPath } from "./images";

export interface SmallCopyDeps {
  /** Does this small copy already exist in storage? */
  exists: (thumb: string) => Promise<boolean>;
  /** The full photo, as stored. */
  download: (path: string) => Promise<Blob>;
  /** The small version (400px WebP) of that photo. */
  shrink: (full: Blob) => Promise<Blob>;
  /** Is this stored small copy far bigger than it should be (made as a PNG)? */
  isHeavy: (thumb: string) => Promise<boolean>;
  /** `replace` writes over an existing small copy. */
  upload: (thumb: string, blob: Blob, replace?: boolean) => Promise<void>;
}
export interface SmallCopyResult { total: number; created: number; skipped: number; failed: string[] }

/**
 * Makes the small copy of each cover photo that has none (or a too-heavy one). Safe to run again (finished ones are skipped);
 * a photo that fails is listed and the rest carry on. `onProgress(done, total)` runs after each photo.
 */
export async function makeMissingSmallCopies(
  covers: string[],
  deps: SmallCopyDeps,
  onProgress?: (done: number, total: number) => void,
  shouldStop?: () => boolean,
): Promise<SmallCopyResult> {
  const paths = [...new Set(covers)].filter((p) => !p.endsWith(".thumb.webp"));
  const result: SmallCopyResult = { total: paths.length, created: 0, skipped: 0, failed: [] };
  let done = 0;
  for (const path of paths) {
    if (shouldStop?.()) break;
    const thumb = thumbPath(path);
    try {
      const there = await deps.exists(thumb);
      if (there && !(await deps.isHeavy(thumb))) result.skipped++;
      else {
        await deps.upload(thumb, await deps.shrink(await deps.download(path)), there);
        result.created++;
      }
    } catch {
      result.failed.push(path);
    }
    done++;
    onProgress?.(done, paths.length);
  }
  return result;
}

export interface LighterDeps {
  isHeavy: (path: string) => Promise<boolean>;
  download: (path: string) => Promise<Blob>;
  shrink: (full: Blob) => Promise<Blob>;
  /** Writes over the photo at the same name, so every page keeps working with no data change. */
  replace: (path: string, blob: Blob) => Promise<void>;
}

/** Re-saves photos that are too heavy (Safari's 3 MB PNGs) as light ones, under the same name. Safe to run again. */
export async function makeHeavyPhotosLighter(
  photos: string[],
  deps: LighterDeps,
  onProgress?: (done: number, total: number) => void,
  shouldStop?: () => boolean,
): Promise<SmallCopyResult> {
  const paths = [...new Set(photos)].filter((p) => !p.endsWith(".thumb.webp"));
  const result: SmallCopyResult = { total: paths.length, created: 0, skipped: 0, failed: [] };
  let done = 0;
  for (const path of paths) {
    if (shouldStop?.()) break;
    try {
      if (!(await deps.isHeavy(path))) result.skipped++;
      else {
        await deps.replace(path, await deps.shrink(await deps.download(path)));
        result.created++;
      }
    } catch {
      result.failed.push(path);
    }
    done++;
    onProgress?.(done, paths.length);
  }
  return result;
}
