# Media optimization — run these yourself

This environment has **no ffmpeg/sharp/imagemagick**, and per the engagement rules the actual
byte-level compression and the git-history purge are left for you to run. The code changes are
already done (the homepage no longer autoplays video — it uses a static poster, `/atlskyline.jpg`,
which is only 118 KB). Nothing below is required for the app to run; it reduces repo + payload weight.

macOS ships `sips` and `afconvert` natively; `ffmpeg` you may need via `brew install ffmpeg`.

## 1. Heavy files currently committed (targets)

| File | Size | Referenced by |
|---|---|---|
| `public/videos/fun2.mp4` | 147 MB | (was Home hero — now unused) |
| `public/videos/fun4.mp4` | 53 MB | (was Home hero — now unused) |
| `public/videos/fun3.mp4` | 32 MB | (was Home hero — now unused) |
| `public/videos/fun5.mp4` | 10 MB | (was Home hero — now unused) |
| `public/videos/fun1.mp4` | 4.4 MB | (was Home hero — now unused) |
| `public/winebar.jpg` | 6.8 MB | Explore.vue heroImageMap* |
| `public/museum.jpg` | 5.6 MB | Explore.vue heroImageMap* |
| `public/romantic.jpg` | 5.5 MB | Explore.vue heroImageMap* |
| `public/foodie.jpg` | 5.4 MB | Explore.vue heroImageMap* |
| `public/atlskyline2.jpg` | 4.6 MB | **unreferenced** — safe to drop |
| `public/softsky.jpg` | 4.5 MB | **unreferenced** — safe to drop |
| `public/firstdate.jpg` | 2.9 MB | Explore.vue heroImageMap* |
| `public/friends.jpg` | 1.9 MB | Explore.vue heroImageMap* |
| `public/rooftop.jpg` | 1.5 MB | Explore.vue heroImageMap* |
| `public/datenight.jpg` | 1.0 MB | Explore.vue heroImageMap* |

\* See PARKING-LOT.md: `Explore.vue` references these as `public/xxx.jpg`, which is the wrong
Vite path (they 404 today and fall back to a gradient). That path bug is out of the frozen scope,
so these images don't actually display until it's fixed — compress them if/when you fix that path.

## 2. Compress the hero JPGs to < 300 KB (native `sips`, no install)

Run from the `wbitc-website/` directory. This resizes to max 1600px wide and re-encodes at ~70% quality:

```bash
for f in winebar museum romantic foodie firstdate friends rooftop datenight; do
  cp "public/$f.jpg" "public/_originals_$f.jpg"          # keep a local original (gitignored below)
  sips --resampleWidth 1600 -s formatOptions 70 "public/$f.jpg" --out "public/$f.jpg"
done
```

Prefer `sharp` for better compression? `npm i -D sharp` then:

```bash
node -e '
const sharp=require("sharp"),fs=require("fs");
for(const f of ["winebar","museum","romantic","foodie","firstdate","friends","rooftop","datenight"]){
  fs.copyFileSync(`public/${f}.jpg`,`public/_originals_${f}.jpg`);
  sharp(`public/_originals_${f}.jpg`).resize({width:1600}).jpeg({quality:70,mozjpeg:true}).toFile(`public/${f}.jpg.tmp`).then(()=>fs.renameSync(`public/${f}.jpg.tmp`,`public/${f}.jpg`));
}'
```

Add `public/_originals_*` to `.gitignore` so the local originals aren't re-committed.

## 3. Optional compressed hero video (if you ever want motion back)

Only if you decide to keep a hero video. Target < 5 MB, muted, `playsinline`, `preload="none"`, with the
poster. Pick one source clip (e.g. `fun1.mp4`) and:

```bash
ffmpeg -i public/videos/fun1.mp4 \
  -vf "scale=1280:-2,fps=24" -t 12 \
  -c:v libx264 -profile:v main -crf 30 -preset slower \
  -an -movflags +faststart \
  public/videos/hero.mp4
```

Check it's under 5 MB (`ls -lh public/videos/hero.mp4`); raise `-crf` toward 34 or shorten `-t` if not.
Then in `Home.vue` add a `<video muted loop playsinline preload="none" poster="/atlskyline.jpg" src="/videos/hero.mp4">`
behind the poster. (Left undone — static poster is the v1 default.)

## 4. Old files to remove from git history LATER (you do this)

The originals still bloat `.git` even after the working tree shrinks. After you've compressed and
committed, purge these blobs from history with `git filter-repo` (or BFG). **Coordinate with anyone
who has the repo cloned — this rewrites history.**

Candidates to purge:
- `public/videos/fun1.mp4` … `fun5.mp4` (all 5 — no longer referenced)
- `public/atlskyline2.jpg`, `public/softsky.jpg` (unreferenced)
- The pre-compression blobs of the 8 hero JPGs above

Example (dry-run first):
```bash
git filter-repo --analyze
git filter-repo --path public/videos/fun2.mp4 --invert-paths   # repeat per path, or use --paths-from-file
```
