# OTHERLINE · film notes

## [前六个字 · The First Six Words](../web/film.mp4)

He has a job offer in Shanghai. She wants to stay. Two calls come in from the same day next year. This 55-second trailer shows a fictional game with Mandarin dialogue, an original score, AI-generated voices and imagery, and an illustrative call interface.

Choose the [mobile cut](../web/film.mp4) (720 × 1280) or the [HD cut](the-first-six-words.mp4?raw=true) (1080 × 1920). Both run at 30 fps with the same audio. To see optional [English subtitles](../web/film.en.vtt) or [Chinese captions](../web/film.zh.vtt), serve the repository over HTTP, open `web/index.html` and choose **My calls → Watch The First Six Words**. The offline HTML game omits the film.

The red ticket at 00:49.2 carries the full Chinese script. Save the [original ticket](../media/return-ticket.jpg?raw=true) and send it to a chat that can read images. If the image is compressed or the call doesn’t start, scan the QR code and paste the entire [Chinese script](../classic/PLAY.zh.md) into your chat. For English, send the [full English script](../classic/PLAY.en.md). After you’ve talked, resend the ticket in the same chat or say “Redial in three days” to advance the active caller’s story by three days.

## [三天后 · Three Days Later](../media/three-days.mp4)

The 49-second theater story is a bonus short. [English subtitles](../media/three-days.en.vtt) · [Chinese captions](../media/three-days.zh.vtt) · [Call your past self](../classic/call/past.md)

## Original episode teaser · 月球上的纱门

The build scripts below render the earlier 45-second episode teaser. The current trailer is distributed as a finished video.

| Time | Shot | Source |
| --- | --- | --- |
| 00–03 | Two living profiles and a ringing phone | web/signal.js |
| 03–12 | The train departs | station/scene.cpp |
| 12–18 | A second caller interrupts. The station splits. | film.cjs |
| 18–26.5 | The screen door opens on the Moon | moon.cpp |
| 26.5–32 | A waveform pulls the clock back one year | film.cjs |
| 32–45 | The caller becomes the recipient | web/signal.js, film.cjs |

The station and lunar shots are procedurally rendered. The C++ programs synthesize perspective, depth, materials and lighting. The profile renderer is shared with the game. The score and foley use synthetic oscillators, filtered noise, impulse responses and physical models.

### Rebuild the original episode teaser

Use Linux with Bash, a C++20 compiler, Python 3 with NumPy and SciPy, FFmpeg with libx264 and AAC, Node 20+, and system fonts Noto Sans CJK SC, Space Grotesk and DejaVu Sans Mono. Install the compositor locally, then run the build from the project root.

```sh
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
bash movie/build.sh
```

The build writes 1,080 frames and a 48 kHz stereo master. Set aside at least 4 GB of scratch space. It runs four frame jobs at once. Output is `movie/OTHERLINE-Trailer.mp4`. Different toolchains, hardware and font versions may affect the render.
