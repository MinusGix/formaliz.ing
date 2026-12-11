+++
title = "Comparisons"
description = "Heather implementations set beside the tools they reimplement: how fast, and how much of each is proved."
draft = true
toc = false
dropcap = false
+++

Nothing on this page has been measured. It is a layout specimen: every bar, ratio and percentage below is a placeholder, here to settle how the page reads before any real number goes on it.

## Speed

Each workload gets a pair of bars, Heather above and the reference below, drawn to the same scale so the shorter one is the faster one.

<figure class="bench">
<span class="specimen-stamp">specimen: not measured</span>
<figcaption class="bench-head"><span class="bench-title">grep, in Heather, against ripgrep</span><span class="bench-env">placeholder machine · placeholder corpus · warm cache</span></figcaption>
<div class="bench-legend"><span><i class="swatch swatch-heather"></i>Heather</span><span><i class="swatch swatch-ref"></i>ripgrep</span></div>
<div class="bench-row"><div class="bench-what">literal <code>'fn '</code></div><div class="bench-bars"><i class="bar bar-heather" style="--w:74%"></i><i class="bar bar-ref" style="--w:100%"></i></div><div class="bench-ratio">1.35× faster</div><div class="bench-nums">00.0 ms<small>00.0 ms</small></div></div>
<div class="bench-row"><div class="bench-what">count <code>-c</code></div><div class="bench-bars"><i class="bar bar-heather" style="--w:58%"></i><i class="bar bar-ref" style="--w:100%"></i></div><div class="bench-ratio">1.72× faster</div><div class="bench-nums">00.0 ms<small>00.0 ms</small></div></div>
<div class="bench-row"><div class="bench-what">regex <code>fn [a-z_]+\(</code></div><div class="bench-bars"><i class="bar bar-heather" style="--w:100%"></i><i class="bar bar-ref" style="--w:81%"></i></div><div class="bench-ratio slower">1.23× slower</div><div class="bench-nums">00.0 ms<small>00.0 ms</small></div></div>
<div class="bench-row"><div class="bench-what">file listing <code>--files</code></div><div class="bench-bars"><i class="bar bar-heather" style="--w:49%"></i><i class="bar bar-ref" style="--w:100%"></i></div><div class="bench-ratio">2.04× faster</div><div class="bench-nums">0.00 ms<small>0.00 ms</small></div></div>
<div class="bench-row"><div class="bench-what">binary size, stripped</div><div class="bench-bars"><i class="bar bar-heather" style="--w:63%"></i><i class="bar bar-ref" style="--w:100%"></i></div><div class="bench-ratio">1.59× smaller</div><div class="bench-nums">0.00 MB<small>0.00 MB</small></div></div>
</figure>

## How much is proved

A benchmark says how fast a program runs. This says how much of it you have to take on trust.

<figure class="bench">
<span class="specimen-stamp">specimen: not measured</span>
<figcaption class="bench-head"><span class="bench-title">What stands behind each line of code</span><span class="bench-env">share of source lines · placeholder</span></figcaption>
<div class="bench-legend"><span><i class="swatch swatch-proved"></i>proved, kernel-checked</span><span><i class="swatch swatch-tested"></i>tested</span><span><i class="swatch swatch-trusted"></i>trusted as written</span></div>
<div class="cover-row"><div class="bench-what">grep, in Heather</div><div class="cover-band"><i class="seg seg-proved" style="--w:62%"></i><i class="seg seg-tested" style="--w:27%"></i><i class="seg seg-trusted" style="--w:9%"></i></div><div class="bench-nums">00%<small>proved</small></div></div>
<div class="cover-row"><div class="bench-what">reference</div><div class="cover-band"><i class="seg seg-proved" style="--w:0%"></i><i class="seg seg-tested" style="--w:71%"></i><i class="seg seg-trusted" style="--w:27%"></i></div><div class="bench-nums">00%<small>proved</small></div></div>
<div class="claims">
<div class="claim claim-head"><span>Property</span><span>Heather</span><span>Reference</span></div>
<div class="claim"><span>Never reads outside its buffers</span><span><svg class="mark mark-open" aria-hidden="true"><use href="#m-bell"/></svg>proved</span><span class="unproved"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>tested</span></div>
<div class="claim"><span>Matcher agrees with the regex semantics</span><span><svg class="mark mark-open" aria-hidden="true"><use href="#m-bell"/></svg>proved</span><span class="unproved"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>tested</span></div>
<div class="claim"><span>Output is byte-identical to the reference</span><span class="unproved"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>tested</span><span class="unproved">by definition</span></div>
<div class="claim"><span>System-call layer behaves as modelled</span><span class="unproved">trusted</span><span class="unproved">trusted</span></div>
</div>
</figure>

<div class="refusal-box"><strong>Counting is the hard part.</strong> Does the reference's own test suite count as evidence? Do lemmas that only support other proofs count as proved code? The counting method will be written down here before any figure is.</div>

## On the bench next

<ul class="toc-list">
<li><span class="toc-row planned"><span class="toc-name"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>A ripgrep-compatible grep</span><span class="toc-dots" aria-hidden="true"></span><span class="toc-kind">planned</span></span><p class="toc-desc">Set directly against ripgrep and Blood's bgrep, with proofs.</p></li>
<li><span class="toc-row planned"><span class="toc-name"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>Scientific computing</span><span class="toc-dots" aria-hidden="true"></span><span class="toc-kind">planned</span></span><p class="toc-desc">Numerical work where the result, not only the memory safety, is proved.</p></li>
<li><span class="toc-row planned"><span class="toc-name"><svg class="mark mark-bud" aria-hidden="true"><use href="#m-bell"/></svg>Parsing and compilation</span><span class="toc-dots" aria-hidden="true"></span><span class="toc-kind">planned</span></span><p class="toc-desc">Language front ends and compilers for common kinds of program.</p></li>
</ul>
