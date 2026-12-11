# 010: Data-driven comparison figures

Status: open

The Heather comparisons page (`sites/heather/content/compare.md`, a draft) draws its charts from hand-written HTML: every bar width, ratio, and timing is typed into the markdown. That is fine for the layout prototype and wrong for real results, where a number typed by hand is a number that can drift from what was measured.

The figures should be rendered from a data file that a benchmark run writes, so that nothing on the page is transcribed.

## Notes

- Source of truth: a small file per comparison (TOML or JSON) written by a benchmark script in the Heather repository. It should record the machine, the corpus, the tool versions, and the date alongside the measurements, since the figure's header line shows them.
- The Press needs a way to turn that file into a figure. Options: a shortcode in markdown (`{{ bench "grep.toml" }}`), a fenced block (```` ```bench ````, like ```` ```math ````), or a data directory exposed to templates. A fenced block fits how the Press already special-cases `math`.
- The Press should compute bar widths and the "1.35× faster / slower" text from the raw timings. Neither should appear in the data file.
- The markup and classes to emit already exist in the prototype: `.bench`, `.bench-row`, `.bar-heather`, `.bar-ref` for speed; `.cover-row`, `.seg-proved`, `.seg-tested`, `.seg-trusted` for the proved/tested/trusted bands; `.claims` for the property table.
- A build should fail, not render an empty chart, when a referenced data file is missing or malformed.
- Before the proved/tested/trusted bands carry real numbers, the counting rule has to be written down on the page: whether a reference's own test suite counts as evidence, and whether supporting lemmas count as proved code.
- Remove the "specimen: not measured" stamps and `draft = true` only once every figure on the page comes from a data file.
