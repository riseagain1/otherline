# OTHERLINE · film notes

The 45-second vertical trailer is a separate cinematic edit of the first episode. See [the finished cut](../web/film.mp4). The phone effects and the score are original. No stock footage, sampled music, generative runtime, voice cloning or remote assets are required.

| Time | Shot | Source |
| --- | --- | --- |
| 00–03 | Two living profiles and a ringing phone | web/signal.js |
| 03–12 | The train departs | station/scene.cpp |
| 12–18 | A second caller interrupts. The station splits. | film.cjs |
| 18–26.5 | The screen door opens on the Moon | moon.cpp |
| 26.5–32 | A waveform pulls the clock back one year | film.cjs |
| 32–45 | The caller becomes the recipient | web/signal.js, film.cjs |

The station and lunar shots are procedurally rendered. The C++ programs synthesize perspective, depth, materials and lighting. The profile renderer is shared with the game. The score and foley use synthetic oscillators, filtered noise, impulse responses and physical models.

## Rebuild a full-size cut

Use Linux with Bash, a C++20 compiler, Python 3 with NumPy and SciPy, FFmpeg with libx264 and AAC, Node 20+, and system fonts Noto Sans CJK SC, Space Grotesk and DejaVu Sans Mono. Install the compositor locally, then run the build from the project root.

```sh
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
bash movie/build.sh
```

The build writes 1,080 frames and a 48 kHz stereo master. Set aside at least 4 GB of scratch space. It runs four frame jobs at once. Output is `movie/OTHERLINE-Trailer.mp4`. Different toolchains, hardware and font versions may affect the render. The included web video is a smaller 720 × 1280 encode. The subtitle files in `web` provide optional English dialogue and Chinese sound descriptions.
