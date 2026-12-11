# NYIKARA supplier media

This folder holds the media manifest, the build script and the originals that cannot be fetched again. It sits outside `nyikara-website/`, so nothing here is deployed.

## Rule
Only media with **documented written permission** is built into the site. The permission status is kept in `manifest.json`:
- `permissions.<supplier>.status`: the default for that supplier.
- An item-level `status`: overrides the default, for example when one property approves.

Statuses:
- `approved`: built into the site.
- `pending`: never built into the site.

## Permission register (as of 11.12.2026)

| Supplier | What we have | Permission | Evidence | On the site |
|---|---|---|---|---|
| Serengeti Balloon Safaris | 77 Serengeti photos downloaded (86 in their folder, 9 Wayo/Manyara excluded), 2 of 9 videos | **Approved, credit required** ("please just credit Serengeti Balloon Safaris") | Gmail thread `1a23b2fcecec2cfc`, message `1a260f825acf68ee`, 10.12.2026 | 17 photos + 1 video |
| Wildlux Expeditions (pack of third-party lodge and wildlife photos) | 71 photos (69 unique), no video | **Pending.** Wildlux: "while we confirm permissions for public use of third-party images" | Gmail thread `1a25eca6ebdc0b91`, message `1a264ce2ac30aaa6`, 11.12.2026 | None |
| TOA Hotel & Spa, Zanzibar | Dropbox photo folder (not downloaded) | Approved in writing, 11.12.2026. They wrote "Google Drive link", but the only link they sent is Dropbox: confirm | Gmail thread `1a240af1295f7f35` | None. TOA is not offered on the site |
| Amani Collection | Pixieset gallery (not downloaded) | Approved for marketing of Amani properties, 11.12.2026 | Gmail thread `1a25b148a8c1432d` | None. No Amani property is offered on the site |

## Wildlux pack: what is in it and where it would go once approved
- **Lodges on the site:**
  - Four Seasons Safari Lodge Serengeti: 6 photos.
  - Lemala Mpingo Ridge: 7 photos.
  - All 13 are already selected with Hebrew and English alt text (`role: lodge:*`). When approved, they become the lodge page hero, a gallery and the lodge card.
- **Lemala Kuria Hills:** 6 photos. In the catalog, but there is no lodge page yet.
- **Properties not on the site:** Gran Meliá Arusha (5), Ngorongoro Lodge Meliá (6), The Residence Zanzibar (8). Not used.
- **Wildlife and destinations:** 26 photos (Tarangire, Ngorongoro, Serengeti, Mara River, Zanzibar, unspecified).
  - Several file names point to other companies' camps, e.g. "Dunia" and "Sayari". Each needs its owner's consent.
- **Wildlux logos and vehicle:** 7. People appear in the vehicle photo, so model consent is needed.
- **Exact duplicates:**
  - `Cover Photo.webp` = `mara-river-crossing.webp`
  - `Great_wildebeest…jpg` = `Wildebeest River Crossing.jpg`

## Build
```
SBS_DIR=<folder with photos/ and videos/ from Serengeti Balloon Safaris> \
WILDLUX_DIR=<unzipped Wildlux pack> \
python3 nyikara-media/build_media.py
```
- **Output:** AVIF + WebP at 640/1280/1920 (heroes at 960/1600/2400). Metadata is stripped.
- **Video:** muted MP4 + WebM, 12 s, 960 px. It plays only while on screen, and not at all under reduced motion.
- **Idempotent:** placements are wrapped in `<!--m:…-->` markers, so a rebuild replaces them.
- **To approve a supplier:** set its status to `approved` and rebuild.

## Originals
- `originals/wildlux/…zip` (sha256 `d21914ee…3af9`). The iCloud link expires 10.01.2027.
- `originals/serengeti-balloon-safaris/videos/…mp4`
- The balloon photos are not copied here (about 237 MB). They can be fetched again from the operator's SharePoint folder named in `manifest.json`. The path and sha256 prefix of each file are recorded there.
