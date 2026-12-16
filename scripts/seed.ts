// Seeds three fake "[DEMO]" cafes into a LOCAL Supabase for development.
// Run: npm run seed   (needs NEXT_PUBLIC_SUPABASE_URL=http://localhost:..., SUPABASE_SERVICE_ROLE_KEY)
// It refuses to run against anything but localhost. Never run it against the live project.
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { assertSafeSeedTarget, buildDemoCafes, demoPhotoSvg } from "../lib/seedDemo.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
assertSafeSeedTarget(url, process.env);
if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required.");

const supabase = createClient(url!, key, { auth: { persistSession: false } });

for (const cafe of buildDemoCafes()) {
  await supabase.from("cafes").delete().eq("slug", cafe.slug);
  const { data, error } = await supabase
    .from("cafes")
    .insert({
      slug: cafe.slug, name: cafe.name, address: cafe.address, city: cafe.city, lat: cafe.lat, lng: cafe.lng,
      opening_hours: cafe.openingHours, instagram_handle: cafe.instagramHandle, description_html: cafe.descriptionHtml,
      status: "published",
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Could not insert ${cafe.slug}: ${error?.message}`);
  const rows = [];
  for (let i = 0; i < cafe.photoCount; i++) {
    const png = await sharp(Buffer.from(demoPhotoSvg(cafe.name, i))).resize(900, 1600).png().toBuffer();
    const path = `${cafe.slug}/${i + 1}.png`;
    const up = await supabase.storage.from("cafe-images").upload(path, png, { contentType: "image/png", upsert: true });
    if (up.error) throw new Error(`Upload failed for ${path}: ${up.error.message}`);
    rows.push({ cafe_id: data.id, path, position: i, width: 900, height: 1600, is_cover: i === 0 });
  }
  const { error: imgErr } = await supabase.from("cafe_images").insert(rows);
  if (imgErr) throw new Error(`Could not insert photos for ${cafe.slug}: ${imgErr.message}`);
  console.log(`seeded ${cafe.slug} (${rows.length} photos)`);
}
