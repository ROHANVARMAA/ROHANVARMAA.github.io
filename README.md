# Rohan Varma — Portfolio

[Live portfolio](https://rohanvarmaa.github.io/)

A responsive, static portfolio for an Information Sciences and Data Science student at UIUC. It presents professional experience, the Music Intelligence Lab project with its measured benchmarks, the documented Intelligenc local prototype, and selected UIUC coursework in data storytelling, exploratory analysis, and dataset creation.

## Structure
- `index.html`: semantic content, metadata and navigation
- `assets/style.css`: responsive layout and typography
- `assets/app.js`: mobile menu, section navigation and interactive skills globe
- `assets/fonts/`: locally hosted Inter, Syne and Space Grotesk under their respective SIL Open Font Licenses
- `profile.jpg`: original skyline photograph
- `ROHAN_RESUME.pdf`: public-facing resume
- `tests/test_portfolio.py`: local browser checks

Run `python -m http.server 8000` and visit `http://localhost:8000`. No build step or external services are required. The prior portfolio is preserved on the `archive/pre-portfolio-redesign` branch.

For browser checks install Playwright and pytest, then run `pytest -q tests` (uses a local Chromium executable when available).
