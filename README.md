# Rohan Varma — Portfolio

[Live portfolio](https://rohanvarmaa.github.io/)

A responsive, static portfolio for an Information Sciences and Data Science student at UIUC. It presents professional experience, the Music Intelligence Lab project with its measured benchmarks, the documented Intelligenc local prototype, and selected UIUC coursework in data storytelling, exploratory analysis, and dataset creation.

## Structure
- `index.html`: semantic content, metadata and navigation
- `assets/style.css`: responsive layout and typography
- `assets/app.js`: mobile menu, section navigation and interactive skills globe
- `assets/fonts/`: locally hosted Inter, Syne and Space Grotesk under their respective SIL Open Font Licenses
- `ROHAN_RESUME.pdf`: public-facing resume
- `tests/test_portfolio.py`: local browser checks

Run `python -m http.server 8000` and visit `http://localhost:8000`. No build step or external services are required. The prior portfolio is preserved on the `archive/pre-portfolio-redesign` branch.

For browser checks install Playwright and pytest, then run `pytest -q tests` (uses a local Chromium executable when available).

## Interactive controls

- Drag the graphic or use its slider. Select Helix to switch to Orbit.
- Use Ctrl/⌘ + K to search sections and projects. Try “Spotify” or “camera”.
- Select Hands free and Start camera on HTTPS or localhost. Show one hand for 650 ms. One finger goes home, two show projects, three open experience, four open contact and five advance through projects. Lower your hand between commands.
- Press Escape, stop the camera or switch tabs to end tracking. Use the slider in the hands-free project card to preview the mappings without camera access.

The interaction code lives in [studio.js](assets/studio.js) and [studio.css](assets/studio.css). The [gesture module](assets/hands/README.md) runs MediaPipe locally. The model and runtime load only after camera access is granted. To include the camera integration test, set VICTORY_Y4M to the absolute path of a YUV4MPEG2 video showing a steady two-finger pose. Chromium uses the file as a simulated webcam.

## Project explorer

Each project has a working browser interaction and a build explanation. Atlas opens the full [code explorer](atlas/) with its dependency map, guided tour, imports and on-device search. The separate quick example uses a five-file graph, AirCue times a sample slide deck, and Intelligenc extracts sentences from a pasted transcript. These demos do not require access to private applications or API keys. The Music Intelligence Lab compares measured results, with a separate link to the full dashboard.

- [lab.js](assets/lab.js) handles the interactive examples and canvas artwork. [folio.css](assets/folio.css) contains the final visual theme. Bricolage Grotesque is locally hosted under its [OFL](assets/fonts/bricolage-OFL.txt).
- [pointer.js](assets/pointer.js) maps a mirrored index fingertip to the screen. Select **Point & select** before starting the camera. Hold over a control for one second, move away to rearm it and close your hand to pause. Point at the upper or lower edge to scroll.
- [records.json](assets/records.json) contains selected columns from [2024–25 NBA stats](https://github.com/Data-Dunkers/data/blob/main/NBA/player/nba_player_stats_2024-2025.csv), [Top 500 Novels](https://github.com/melaniewalsh/responsible-datasets-in-context/tree/main/datasets/top-500-novels) and [my music dataset](https://github.com/ROHANVARMAA/is310-coding-assignments/tree/main/music_dataset). Book rating counts have thousands separators removed for numeric sorting. The original music CSV has 74 data rows plus the header.
