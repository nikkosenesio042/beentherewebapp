import { thumbPath } from "./images";

export interface SmallCopyDeps {
  /** Does this small copy already exist in storage? */
  exists: (thumb: string) => Promise<boolean>;
  /** The full photo, as stored. */
  download: (path: string) => Promise<Blob>;
  /** The small version (400px WebP) of that photo. */
  shrink: (full: Blob) => Promise<Blob>;
  upload: (thumb: string, blob: Blob) => Promise<void>;
}
export interface SmallCopyResult { total: number; created: number; skipped: number; failed: string[] }

/**
 * Makes the small copy of each cover photo that does not have one yet. Safe to run again (finished ones are skipped);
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
      if (await deps.exists(thumb)) result.skipped++;
      else {
        await deps.upload(thumb, await deps.shrink(await deps.download(path)));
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
