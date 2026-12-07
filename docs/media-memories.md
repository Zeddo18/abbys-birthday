# Birthday media memories

## Uploaded media

The scrapbook uses seven WebP images from `public/images/memories/`:

- `sky-hug.webp`
- `sky-starry-night.webp`
- `sky-flight.webp`
- `abby-childhood.webp`
- `abby-beach.webp`
- `abby-cowboy.webp`
- `abby-selfie-cat.webp`

The video section uses three MP4 files from `public/videos/memories/`:

- `memory-aug-01-2026.mp4`
- `memory-sep-25-2026.mp4`
- `sky-moment-short.mp4`

## Playback behavior

Video elements are muted, looping, inline, and expose native controls. An IntersectionObserver requests playback when at least half of a video is visible and pauses it when it leaves the visible area. Browsers may still block autoplay; the native play control remains available as a fallback.

The birthday song uses its separate audio player and is not controlled by the video observer.
