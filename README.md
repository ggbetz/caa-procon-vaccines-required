<div align="center">

<img src="docs/assets/logo.png" alt="Argunauts logo" width="120"/>

# Argunauts: Shots Required?

[![ci](https://github.com/debatelab/argunauts-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/debatelab/argunauts-starter/actions/workflows/ci.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Open in GitHub Codespaces](https://img.shields.io/badge/open%20in-Codespaces-24292f?logo=github)](https://codespaces.new/debatelab/argunauts-starter)

</div>

## About this repository

A comprehensive argumentation analysis of the ProCon.org debate **"Should Vaccines Be Required for Children?"**, the sample debate that ships with the argunauts-starter template.

**Source.** [`corpus/vaccines.md`](corpus/vaccines.md): the debate's background section and 14 of its 19 pro and con arguments, verbatim (ProCon.org, last updated 15 Dec. 2021; [archived copy](https://web.archive.org/web/20220308134119/https://vaccines.procon.org/)). The arguments are reordered and lack their Pro/Con labels, so the agents have to work out each argument's stance and dialectical role from the text alone.

**What's in the debate.** Eight arguments for mandatory childhood vaccination (lives saved, herd immunity, the persistence of vaccine-preventable diseases, protection of future generations, expert consensus on safety, cost savings for families and for society, the eradication record) and six against (religious freedom, parental medical autonomy, side effects, distrust of pharmaceutical companies and regulators, the near-disappearance of the target diseases, the claimed superiority of natural immunity). Several pairs clash directly, for example "diseases have essentially disappeared" against "vaccine-preventable diseases have not disappeared".

**Setup.** Template defaults: the *systematic* profile in [`work/spec.md`](work/spec.md), with model configuration in `models.local.yaml` (gitignored). Results go to [`work/`](work/) as described under [Check the results](#7-check-the-results) below.

**Results.** Complete: `just all-validate` passes (13 checks, 0 errors) and all milestones in [`work/plan.md`](work/plan.md) are closed. The [argument map](work/reconstructions/map.argdown) organizes all 14 arguments (8 pro, 6 con) around a coined central claim, `[Mandates Justified]`, in one connected component. Besides the direct supports and attacks on the thesis, it captures two local controversies: whether the target diseases have disappeared, and whether official safety assurances can be trusted. All 14 arguments are [reconstructed](work/reconstructions/arguments/) as premise–conclusion structures grounding every map edge; four of them (Religious Freedom, Herd Immunity, Medical Consensus on Safety, No Trust in Regulators) are formalized and checked for validity with Z3. The framing of the debate around mandates, rather than vaccination in general, is recorded in [RFC 0001](work/rfcs/0001-framing-decision-mandate-thesis-coined-central-claim-and-side-assignment.md). The run took one unattended session (27 agent sessions, 37 minutes); logs are in [`runs/`](runs/). Known weaknesses: the reconstruction of Eradication Track Record is loose, and the corpus claim spans are not yet cross-linked to the map.

<link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/@argdown/web-components@latest/dist/argdown-map.css"><script src="https://cdn.jsdelivr.net/npm/@webcomponents/webcomponentsjs/webcomponents-bundle.js" type="module"></script><script type="text/javascript" src="https://cdn.jsdelivr.net/npm/@argdown/web-components@latest/dist/argdown-map.js"></script><figure  role="group" class="argdown-figure"><argdown-map      initial-view="map"><div slot="source" class=""><pre class="language-argdown"><code class="language-argdown"><span class="hljs-comment">/*
  Argument map: claims, argument gists, dialectical structure.
  Owned by: mapper. Included from main.argdown.
  SKETCH (first pass), aligned with work/annotations/vaccines.yml
  (each argument node carries annotation_ids at its first occurrence).
  Central claim [Mandates Justified] has no corpus span: the Background
  section only describes mandates; the label is coined.
  Framing choice: central thesis is about *requiring* vaccination (synopsis
  open question). Pro arguments mostly argue for vaccination broadly; their
  support of the mandate thesis is flagged where the link is implicit in the
  text (esp. &lt;Herd Immunity&gt;). Central-claim label is coined
  ([Mandates Justified]); the synopsis&#x27;s [Vaccine Mandates] is the question,
  [Pro Required]/[Anti Required] the positions — neither is truth-apt.
  Structural notes:
  - &lt;Still Necessary&gt;: direct rebuttal to &lt;Diseases Disappeared&gt;; supports
    the thesis via the bridging premise that still-necessary vaccination
    should be required.
  - &lt;Eradication Track Record&gt;: direct rebuttal to &lt;Diseases Disappeared&gt;
    (credits the disappearance to vaccination itself); also supports thesis.
  - &lt;Medical Consensus on Safety&gt;: attacks &lt;Serious Side Effects&gt;
    (annotation A-medical-consensus attacks C-serious-side-effects).
  - &lt;No Trust in Regulators&gt;: undercuts the evidential authority behind
    &lt;Medical Consensus on Safety&gt; (and the CDC statistics the pro side relies
    on throughout); sketch stage renders undercutting as a plain attack.
  - &lt;Herd Immunity&gt;: synopsis open question — the text argues for vaccination
    broadly; the link to *requiring* vaccination (refusal undermines third
    parties) is implicit rather than argued.
  - &lt;Natural Immunity&gt;: synopsis open question — whether this is primarily an
    effectiveness claim or an &quot;unnaturalness&quot; claim is underdetermined; gist
    covers both.
*/</span>

<span class="hljs-comment">/*******************************/</span>
<span class="hljs-comment">/***      Central Claims     ***/</span>
<span class="hljs-comment">/*******************************/</span>

<span class="hljs-statement-title">[Mandates Justified]:</span> Vaccines should be required for children, in particular for entry into public school.

<span class="hljs-comment">/*******************************/</span>
<span class="hljs-comment">/***     Argument Gists      ***/</span>
<span class="hljs-comment">/*******************************/</span>

<span class="hljs-argument-title">&lt;Still Necessary&gt;:</span> Because vaccine-preventable diseases are only a plane ride away, still endemic elsewhere, and still claim many children&#x27;s lives worldwide, vaccination is still necessary.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-still-necessary&quot;
}</span>

<span class="hljs-argument-title">&lt;Protect Future Generations&gt;:</span> Because vaccinated mothers protect unborn children from birth defects and vaccinated communities can help eradicate diseases, requiring vaccination protects future generations.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-protect-future&quot;
}</span>

<span class="hljs-argument-title">&lt;Save Lives&gt;:</span> Because vaccines are 90-99% effective and vaccination prevented millions of illnesses, hospitalizations and early deaths, requiring vaccination saves children&#x27;s lives.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-save-lives&quot;
}</span>

<span class="hljs-argument-title">&lt;Medical Consensus on Safety&gt;:</span> Because major medical organizations (CDC, FDA, WHO, AAP and others) state that vaccines are safe, requiring vaccination does not expose children to serious harm.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-medical-consensus&quot;
}</span>

<span class="hljs-argument-title">&lt;Herd Immunity&gt;:</span> Because the unvaccinatable (too young, immune-compromised) rely on community immunity and individual refusal can let outbreaks grow, requiring vaccination protects third parties.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-herd-immunity&quot;
}</span>

<span class="hljs-argument-title">&lt;Time and Money&gt;:</span> Because vaccine-preventable illness costs families far more time and money than vaccination, requiring vaccination saves families time and money.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-time-money&quot;
}</span>

<span class="hljs-argument-title">&lt;Economic Benefits&gt;:</span> Because vaccination yields large direct and societal savings with high returns on investment, requiring vaccination benefits society economically.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-economic-benefits&quot;
}</span>

<span class="hljs-argument-title">&lt;Eradication Track Record&gt;:</span> Because vaccines eradicated smallpox and nearly eradicated polio, the diseases&#x27; disappearance is due to vaccination and vaccination remains necessary.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-eradication&quot;
}</span>

<span class="hljs-argument-title">&lt;Religious Freedom&gt;:</span> Because mandatory vaccines infringe constitutionally protected religious freedoms, vaccines should not be required for children.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-religious-freedom&quot;
}</span>

<span class="hljs-argument-title">&lt;No Government Intervention&gt;:</span> Because medical decisions for children belong to parents and state coercion over bodily and medical choices opens a slide against individual freedoms, the government should not intervene in personal medical choices.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-no-government&quot;
}</span>

<span class="hljs-argument-title">&lt;Serious Side Effects&gt;:</span> Because vaccines can cause serious and sometimes fatal side effects, requiring vaccination exposes children to serious harm.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-serious-side-effects&quot;
}</span>

<span class="hljs-argument-title">&lt;No Trust in Regulators&gt;:</span> Because pharmaceutical companies, the FDA and the CDC cannot be trusted to make and regulate safe vaccines (profit motive, regulatory revolving door, past withdrawals), the safety assurances the pro side relies on are unreliable.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-no-trust&quot;
}</span>

<span class="hljs-argument-title">&lt;Diseases Disappeared&gt;:</span> Because the diseases that vaccines target have essentially disappeared in the United States, there is no reason to vaccinate against them.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-diseases-disappeared&quot;
}</span>

<span class="hljs-argument-title">&lt;Natural Immunity&gt;:</span> Because natural infection almost always causes better immunity than vaccination and vaccines are artificial, natural immunity is preferable to vaccination.
<span class="hljs-meta">{
  annotation_ids:
    work/annotations/vaccines.yml:
      - &quot;A-natural-immunity&quot;
}</span>

<span class="hljs-comment">/*******************************/</span>
<span class="hljs-comment">/***      Argument Map      ***/</span>
<span class="hljs-comment">/*******************************/</span>

<span class="hljs-statement-title">[Mandates Justified]</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Still Necessary&gt;</span>
<span class="hljs-attack">    &lt;-</span> <span class="hljs-argument-title">&lt;Diseases Disappeared&gt;</span>
<span class="hljs-attack">    &lt;-</span> <span class="hljs-argument-title">&lt;Eradication Track Record&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Medical Consensus on Safety&gt;</span>
<span class="hljs-attack">    -&gt;</span> <span class="hljs-argument-title">&lt;Serious Side Effects&gt;</span>
<span class="hljs-attack">    &lt;-</span> <span class="hljs-argument-title">&lt;No Trust in Regulators&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Save Lives&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Protect Future Generations&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Herd Immunity&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Time and Money&gt;</span>
<span class="hljs-support">  &lt;+</span> <span class="hljs-argument-title">&lt;Economic Benefits&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;Religious Freedom&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;No Government Intervention&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;Serious Side Effects&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;Natural Immunity&gt;</span>

<span class="hljs-argument-title">&lt;Diseases Disappeared&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;Still Necessary&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;Eradication Track Record&gt;</span>

<span class="hljs-argument-title">&lt;Medical Consensus on Safety&gt;</span>
<span class="hljs-attack">  -&gt;</span> <span class="hljs-argument-title">&lt;Serious Side Effects&gt;</span>
<span class="hljs-attack">  &lt;-</span> <span class="hljs-argument-title">&lt;No Trust in Regulators&gt;</span>
</code></pre></div><div slot="map">
<!-- Generated by graphviz version 2.47.0 (20210316.0004)
 -->
<!-- Title: Argument Map Pages: 1 -->
<svg width="720pt" height="157pt"
 viewBox="0.00 0.00 720.00 157.27" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<g id="graph0" class="graph" transform="scale(0.32 0.32) rotate(0) translate(4 488)">
<title>Argument Map</title>
<!-- n0 -->
<g id="node1" class="node">
<title>n0</title>
<g id="a_node1"><a xlink:title="Vaccines should be required for children, in particular for entry into public school.">
<path fill="white" stroke="#1b9e77" stroke-width="2" d="M1155,-478C1155,-478 983,-478 983,-478 977,-478 971,-472 971,-466 971,-466 971,-426 971,-426 971,-420 977,-414 983,-414 983,-414 1155,-414 1155,-414 1161,-414 1167,-420 1167,-426 1167,-426 1167,-466 1167,-466 1167,-472 1161,-478 1155,-478"/>
<text text-anchor="start" x="1027.32" y="-464" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Mandates Justified</text>
<text text-anchor="start" x="998.7" y="-447" font-family="arial" font-size="10.00" fill="#000000">Vaccines should be required for</text>
<text text-anchor="start" x="992.32" y="-435" font-family="arial" font-size="10.00" fill="#000000"> children, in particular for entry into</text>
<text text-anchor="start" x="1037.33" y="-423" font-family="arial" font-size="10.00" fill="#000000"> public school.</text>
</a>
</g>
</g>
<!-- n1 -->
<g id="node2" class="node">
<title>n1</title>
<g id="a_node2"><a xlink:title="Because vaccine&#45;preventable diseases are only a plane ride away, still endemic elsewhere, and still claim many children&#39;s lives worldwide, vaccination is still necessary.">
<path fill="#1b9e77" stroke="black" d="M247,-366C247,-366 75,-366 75,-366 69,-366 63,-360 63,-354 63,-354 63,-290 63,-290 63,-284 69,-278 75,-278 75,-278 247,-278 247,-278 253,-278 259,-284 259,-290 259,-290 259,-354 259,-354 259,-360 253,-366 247,-366"/>
<text text-anchor="start" x="127.95" y="-352" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Still Necessary</text>
<text text-anchor="start" x="74.31" y="-335" font-family="arial" font-size="10.00" fill="#000000">Because vaccine&#45;preventable diseases</text>
<text text-anchor="start" x="91.27" y="-323" font-family="arial" font-size="10.00" fill="#000000"> are only a plane ride away, still</text>
<text text-anchor="start" x="83.77" y="-311" font-family="arial" font-size="10.00" fill="#000000"> endemic elsewhere, and still claim</text>
<text text-anchor="start" x="88.5" y="-299" font-family="arial" font-size="10.00" fill="#000000"> many children&#39;s lives worldwide,</text>
<text text-anchor="start" x="95.44" y="-287" font-family="arial" font-size="10.00" fill="#000000"> vaccination is still necessary.</text>
</a>
</g>
</g>
<!-- n1&#45;&gt;n0 -->
<g id="edge3" class="edge">
<title>n1&#45;&gt;n0</title>
<g id="a_edge3"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M248.89,-366.03C255.27,-368.29 261.68,-370.32 268,-372 395.78,-406.01 772.89,-429.65 960.49,-439.65"/>
<polygon fill="#00ff00" stroke="#00ff00" points="960.48,-443.16 970.65,-440.19 960.85,-436.17 960.48,-443.16"/>
</a>
</g>
</g>
<!-- n13 -->
<g id="node14" class="node">
<title>n13</title>
<g id="a_node14"><a xlink:title="Because the diseases that vaccines target have essentially disappeared in the United States, there is no reason to vaccinate against them.">
<path fill="#1b9e77" stroke="black" d="M247,-484C247,-484 75,-484 75,-484 69,-484 63,-478 63,-472 63,-472 63,-420 63,-420 63,-414 69,-408 75,-408 75,-408 247,-408 247,-408 253,-408 259,-414 259,-420 259,-420 259,-472 259,-472 259,-478 253,-484 247,-484"/>
<text text-anchor="start" x="110.71" y="-470" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Diseases Disappeared</text>
<text text-anchor="start" x="81.53" y="-453" font-family="arial" font-size="10.00" fill="#000000">Because the diseases that vaccines</text>
<text text-anchor="start" x="75.7" y="-441" font-family="arial" font-size="10.00" fill="#000000"> target have essentially disappeared in</text>
<text text-anchor="start" x="78.47" y="-429" font-family="arial" font-size="10.00" fill="#000000"> the United States, there is no reason</text>
<text text-anchor="start" x="101.54" y="-417" font-family="arial" font-size="10.00" fill="#000000"> to vaccinate against them.</text>
</a>
</g>
</g>
<!-- n1&#45;&gt;n13 -->
<g id="edge16" class="edge">
<title>n1&#45;&gt;n13</title>
<g id="a_edge16"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M154.52,-366.01C154.21,-376.2 154.17,-387.12 154.4,-397.5"/>
<polygon fill="#ff0000" stroke="#ff0000" points="150.91,-397.76 154.72,-407.64 157.9,-397.53 150.91,-397.76"/>
</a>
</g>
</g>
<!-- n2 -->
<g id="node3" class="node">
<title>n2</title>
<g id="a_node3"><a xlink:title="Because vaccinated mothers protect unborn children from birth defects and vaccinated communities can help eradicate diseases, requiring vaccination protects future generations.">
<path fill="#1b9e77" stroke="black" d="M461,-372C461,-372 289,-372 289,-372 283,-372 277,-366 277,-360 277,-360 277,-284 277,-284 277,-278 283,-272 289,-272 289,-272 461,-272 461,-272 467,-272 473,-278 473,-284 473,-284 473,-360 473,-360 473,-366 467,-372 461,-372"/>
<text text-anchor="start" x="314.71" y="-358" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Protect Future Generations</text>
<text text-anchor="start" x="294.14" y="-341" font-family="arial" font-size="10.00" fill="#000000">Because vaccinated mothers protect</text>
<text text-anchor="start" x="289.42" y="-329" font-family="arial" font-size="10.00" fill="#000000"> unborn children from birth defects and</text>
<text text-anchor="start" x="299.98" y="-317" font-family="arial" font-size="10.00" fill="#000000"> vaccinated communities can help</text>
<text text-anchor="start" x="309.71" y="-305" font-family="arial" font-size="10.00" fill="#000000"> eradicate diseases, requiring</text>
<text text-anchor="start" x="315.26" y="-293" font-family="arial" font-size="10.00" fill="#000000"> vaccination protects future</text>
<text text-anchor="start" x="346.1" y="-281" font-family="arial" font-size="10.00" fill="#000000"> generations.</text>
</a>
</g>
</g>
<!-- n2&#45;&gt;n0 -->
<g id="edge8" class="edge">
<title>n2&#45;&gt;n0</title>
<g id="a_edge8"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M473.1,-369.29C476.08,-370.26 479.05,-371.16 482,-372 644.83,-418.22 841.31,-435.18 960.62,-441.41"/>
<polygon fill="#00ff00" stroke="#00ff00" points="960.69,-444.91 970.85,-441.92 961.04,-437.92 960.69,-444.91"/>
</a>
</g>
</g>
<!-- n3 -->
<g id="node4" class="node">
<title>n3</title>
<g id="a_node4"><a xlink:title="Because vaccines are 90&#45;99% effective and vaccination prevented millions of illnesses, hospitalizations and early deaths, requiring vaccination saves children&#39;s lives.">
<path fill="#1b9e77" stroke="black" d="M675,-366C675,-366 503,-366 503,-366 497,-366 491,-360 491,-354 491,-354 491,-290 491,-290 491,-284 497,-278 503,-278 503,-278 675,-278 675,-278 681,-278 687,-284 687,-290 687,-290 687,-354 687,-354 687,-360 681,-366 675,-366"/>
<text text-anchor="start" x="564.55" y="-352" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Save Lives</text>
<text text-anchor="start" x="501.47" y="-335" font-family="arial" font-size="10.00" fill="#000000">Because vaccines are 90&#45;99% effective</text>
<text text-anchor="start" x="505.65" y="-323" font-family="arial" font-size="10.00" fill="#000000"> and vaccination prevented millions of</text>
<text text-anchor="start" x="509.54" y="-311" font-family="arial" font-size="10.00" fill="#000000"> illnesses, hospitalizations and early</text>
<text text-anchor="start" x="509.53" y="-299" font-family="arial" font-size="10.00" fill="#000000"> deaths, requiring vaccination saves</text>
<text text-anchor="start" x="553.73" y="-287" font-family="arial" font-size="10.00" fill="#000000"> children&#39;s lives.</text>
</a>
</g>
</g>
<!-- n3&#45;&gt;n0 -->
<g id="edge7" class="edge">
<title>n3&#45;&gt;n0</title>
<g id="a_edge7"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M683.47,-366.02C689.35,-368.17 695.23,-370.19 701,-372 786.47,-398.82 886.32,-417.9 960.42,-429.8"/>
<polygon fill="#00ff00" stroke="#00ff00" points="960.28,-433.32 970.71,-431.44 961.38,-426.41 960.28,-433.32"/>
</a>
</g>
</g>
<!-- n4 -->
<g id="node5" class="node">
<title>n4</title>
<g id="a_node5"><a xlink:title="Because major medical organizations (CDC, FDA, WHO, AAP and others) state that vaccines are safe, requiring vaccination does not expose children to serious harm.">
<path fill="#1b9e77" stroke="black" d="M871,-236C871,-236 689,-236 689,-236 683,-236 677,-230 677,-224 677,-224 677,-160 677,-160 677,-154 683,-148 689,-148 689,-148 871,-148 871,-148 877,-148 883,-154 883,-160 883,-160 883,-224 883,-224 883,-230 877,-236 871,-236"/>
<text text-anchor="start" x="713.87" y="-222" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Medical Consensus on Safety</text>
<text text-anchor="start" x="696.93" y="-205" font-family="arial" font-size="10.00" fill="#000000">Because major medical organizations</text>
<text text-anchor="start" x="686.66" y="-193" font-family="arial" font-size="10.00" fill="#000000"> (CDC, FDA, WHO, AAP and others) state</text>
<text text-anchor="start" x="707.76" y="-181" font-family="arial" font-size="10.00" fill="#000000"> that vaccines are safe, requiring</text>
<text text-anchor="start" x="696.64" y="-169" font-family="arial" font-size="10.00" fill="#000000"> vaccination does not expose children</text>
<text text-anchor="start" x="742.77" y="-157" font-family="arial" font-size="10.00" fill="#000000"> to serious harm.</text>
</a>
</g>
</g>
<!-- n4&#45;&gt;n0 -->
<g id="edge6" class="edge">
<title>n4&#45;&gt;n0</title>
<g id="a_edge6"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M749.83,-236.14C726.4,-275.45 702.7,-333.14 734,-372 762.2,-407 873.71,-426.11 960.42,-435.9"/>
<polygon fill="#00ff00" stroke="#00ff00" points="960.28,-439.4 970.6,-437.02 961.04,-432.45 960.28,-439.4"/>
</a>
</g>
</g>
<!-- n11 -->
<g id="node12" class="node">
<title>n11</title>
<g id="a_node12"><a xlink:title="Because vaccines can cause serious and sometimes fatal side effects, requiring vaccination exposes children to serious harm.">
<path fill="#1b9e77" stroke="black" d="M934.5,-360C934.5,-360 755.5,-360 755.5,-360 749.5,-360 743.5,-354 743.5,-348 743.5,-348 743.5,-296 743.5,-296 743.5,-290 749.5,-284 755.5,-284 755.5,-284 934.5,-284 934.5,-284 940.5,-284 946.5,-290 946.5,-296 946.5,-296 946.5,-348 946.5,-348 946.5,-354 940.5,-360 934.5,-360"/>
<text text-anchor="start" x="800.49" y="-346" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Serious Side Effects</text>
<text text-anchor="start" x="753.8" y="-329" font-family="arial" font-size="10.00" fill="#000000">Because vaccines can cause serious and</text>
<text text-anchor="start" x="781.04" y="-317" font-family="arial" font-size="10.00" fill="#000000"> sometimes fatal side effects,</text>
<text text-anchor="start" x="759.37" y="-305" font-family="arial" font-size="10.00" fill="#000000"> requiring vaccination exposes children</text>
<text text-anchor="start" x="808.27" y="-293" font-family="arial" font-size="10.00" fill="#000000"> to serious harm.</text>
</a>
</g>
</g>
<!-- n4&#45;&gt;n11 -->
<g id="edge4" class="edge">
<title>n4&#45;&gt;n11</title>
<g id="a_edge4"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M802.01,-236.33C808.29,-248.71 815.16,-262.23 821.53,-274.77"/>
<polygon fill="#ff0000" stroke="#ff0000" points="818.41,-276.37 826.06,-283.7 824.65,-273.2 818.41,-276.37"/>
</a>
</g>
</g>
<!-- n5 -->
<g id="node6" class="node">
<title>n5</title>
<g id="a_node6"><a xlink:title="Because the unvaccinatable (too young, immune&#45;compromised) rely on community immunity and individual refusal can let outbreaks grow, requiring vaccination protects third parties.">
<path fill="#1b9e77" stroke="black" d="M1161,-366C1161,-366 977,-366 977,-366 971,-366 965,-360 965,-354 965,-354 965,-290 965,-290 965,-284 971,-278 977,-278 977,-278 1161,-278 1161,-278 1167,-278 1173,-284 1173,-290 1173,-290 1173,-354 1173,-354 1173,-360 1167,-366 1161,-366"/>
<text text-anchor="start" x="1036.5" y="-352" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Herd Immunity</text>
<text text-anchor="start" x="980.08" y="-335" font-family="arial" font-size="10.00" fill="#000000">Because the unvaccinatable (too young,</text>
<text text-anchor="start" x="974.56" y="-323" font-family="arial" font-size="10.00" fill="#000000"> immune&#45;compromised) rely on community</text>
<text text-anchor="start" x="989.82" y="-311" font-family="arial" font-size="10.00" fill="#000000"> immunity and individual refusal can</text>
<text text-anchor="start" x="1004.54" y="-299" font-family="arial" font-size="10.00" fill="#000000"> let outbreaks grow, requiring</text>
<text text-anchor="start" x="994.54" y="-287" font-family="arial" font-size="10.00" fill="#000000"> vaccination protects third parties.</text>
</a>
</g>
</g>
<!-- n5&#45;&gt;n0 -->
<g id="edge9" class="edge">
<title>n5&#45;&gt;n0</title>
<g id="a_edge9"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M1069,-366.01C1069,-378.22 1069,-391.48 1069,-403.58"/>
<polygon fill="#00ff00" stroke="#00ff00" points="1065.5,-403.87 1069,-413.87 1072.5,-403.87 1065.5,-403.87"/>
</a>
</g>
</g>
<!-- n6 -->
<g id="node7" class="node">
<title>n6</title>
<g id="a_node7"><a xlink:title="Because vaccine&#45;preventable illness costs families far more time and money than vaccination, requiring vaccination saves families time and money.">
<path fill="#1b9e77" stroke="black" d="M1375,-366C1375,-366 1203,-366 1203,-366 1197,-366 1191,-360 1191,-354 1191,-354 1191,-290 1191,-290 1191,-284 1197,-278 1203,-278 1203,-278 1375,-278 1375,-278 1381,-278 1387,-284 1387,-290 1387,-290 1387,-354 1387,-354 1387,-360 1381,-366 1375,-366"/>
<text text-anchor="start" x="1251.77" y="-352" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Time and Money</text>
<text text-anchor="start" x="1208.15" y="-335" font-family="arial" font-size="10.00" fill="#000000">Because vaccine&#45;preventable illness</text>
<text text-anchor="start" x="1200.66" y="-323" font-family="arial" font-size="10.00" fill="#000000"> costs families far more time and money</text>
<text text-anchor="start" x="1229.26" y="-311" font-family="arial" font-size="10.00" fill="#000000"> than vaccination, requiring</text>
<text text-anchor="start" x="1209.26" y="-299" font-family="arial" font-size="10.00" fill="#000000"> vaccination saves families time and</text>
<text text-anchor="start" x="1271.22" y="-287" font-family="arial" font-size="10.00" fill="#000000"> money.</text>
</a>
</g>
</g>
<!-- n6&#45;&gt;n0 -->
<g id="edge10" class="edge">
<title>n6&#45;&gt;n0</title>
<g id="a_edge10"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M1211.44,-366.01C1186.1,-380.07 1158.23,-395.52 1133.92,-409"/>
<polygon fill="#00ff00" stroke="#00ff00" points="1132.18,-405.96 1125.14,-413.87 1135.58,-412.08 1132.18,-405.96"/>
</a>
</g>
</g>
<!-- n7 -->
<g id="node8" class="node">
<title>n7</title>
<g id="a_node8"><a xlink:title="Because vaccination yields large direct and societal savings with high returns on investment, requiring vaccination benefits society economically.">
<path fill="#1b9e77" stroke="black" d="M1589,-360C1589,-360 1417,-360 1417,-360 1411,-360 1405,-354 1405,-348 1405,-348 1405,-296 1405,-296 1405,-290 1411,-284 1417,-284 1417,-284 1589,-284 1589,-284 1595,-284 1601,-290 1601,-296 1601,-296 1601,-348 1601,-348 1601,-354 1595,-360 1589,-360"/>
<text text-anchor="start" x="1461.6" y="-346" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Economic Benefits</text>
<text text-anchor="start" x="1416.87" y="-329" font-family="arial" font-size="10.00" fill="#000000">Because vaccination yields large direct</text>
<text text-anchor="start" x="1418.54" y="-317" font-family="arial" font-size="10.00" fill="#000000"> and societal savings with high returns</text>
<text text-anchor="start" x="1421.87" y="-305" font-family="arial" font-size="10.00" fill="#000000"> on investment, requiring vaccination</text>
<text text-anchor="start" x="1435.49" y="-293" font-family="arial" font-size="10.00" fill="#000000"> benefits society economically.</text>
</a>
</g>
</g>
<!-- n7&#45;&gt;n0 -->
<g id="edge11" class="edge">
<title>n7&#45;&gt;n0</title>
<g id="a_edge11"><a xlink:title="support">
<path fill="none" stroke="#00ff00" d="M1427.22,-360.06C1416.86,-364.42 1406.26,-368.55 1396,-372 1324.57,-396.03 1241.68,-414.44 1177.23,-426.76"/>
<polygon fill="#00ff00" stroke="#00ff00" points="1176.22,-423.38 1167.04,-428.68 1177.52,-430.26 1176.22,-423.38"/>
</a>
</g>
</g>
<!-- n8 -->
<g id="node9" class="node">
<title>n8</title>
<g id="a_node9"><a xlink:title="Because vaccines eradicated smallpox and nearly eradicated polio, the diseases&#39; disappearance is due to vaccination and vaccination remains necessary.">
<path fill="#1b9e77" stroke="black" d="M184,-236C184,-236 12,-236 12,-236 6,-236 0,-230 0,-224 0,-224 0,-160 0,-160 0,-154 6,-148 12,-148 12,-148 184,-148 184,-148 190,-148 196,-154 196,-160 196,-160 196,-224 196,-224 196,-230 190,-236 184,-236"/>
<text text-anchor="start" x="41.61" y="-222" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Eradication Track Record</text>
<text text-anchor="start" x="11.87" y="-205" font-family="arial" font-size="10.00" fill="#000000">Because vaccines eradicated smallpox</text>
<text text-anchor="start" x="26.87" y="-193" font-family="arial" font-size="10.00" fill="#000000"> and nearly eradicated polio, the</text>
<text text-anchor="start" x="21.31" y="-181" font-family="arial" font-size="10.00" fill="#000000"> diseases&#39; disappearance is due to</text>
<text text-anchor="start" x="16.31" y="-169" font-family="arial" font-size="10.00" fill="#000000"> vaccination and vaccination remains</text>
<text text-anchor="start" x="72.44" y="-157" font-family="arial" font-size="10.00" fill="#000000"> necessary.</text>
</a>
</g>
</g>
<!-- n8&#45;&gt;n1 -->
<g id="edge2" class="edge">
<title>n8&#45;&gt;n1</title>
<g id="a_edge2"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M119.33,-236.33C124.41,-246.66 129.88,-257.78 135.14,-268.47"/>
<polygon fill="#ff0000" stroke="#ff0000" points="132.14,-270.28 139.69,-277.71 138.42,-267.19 132.14,-270.28"/>
</a>
</g>
</g>
<!-- n8&#45;&gt;n13 -->
<g id="edge17" class="edge">
<title>n8&#45;&gt;n13</title>
<g id="a_edge17"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M68.91,-236.02C62.78,-247.26 57.2,-259.69 54,-272 42.83,-315.02 33.24,-332.7 54,-372 59.89,-383.14 68.32,-392.9 77.9,-401.35"/>
<polygon fill="#ff0000" stroke="#ff0000" points="75.86,-404.2 85.81,-407.85 80.31,-398.8 75.86,-404.2"/>
</a>
</g>
</g>
<!-- n9 -->
<g id="node10" class="node">
<title>n9</title>
<g id="a_node10"><a xlink:title="Because mandatory vaccines infringe constitutionally protected religious freedoms, vaccines should not be required for children.">
<path fill="#1b9e77" stroke="black" d="M1803,-360C1803,-360 1631,-360 1631,-360 1625,-360 1619,-354 1619,-348 1619,-348 1619,-296 1619,-296 1619,-290 1625,-284 1631,-284 1631,-284 1803,-284 1803,-284 1809,-284 1815,-290 1815,-296 1815,-296 1815,-348 1815,-348 1815,-354 1809,-360 1803,-360"/>
<text text-anchor="start" x="1675.05" y="-346" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Religious Freedom</text>
<text text-anchor="start" x="1633.92" y="-329" font-family="arial" font-size="10.00" fill="#000000">Because mandatory vaccines infringe</text>
<text text-anchor="start" x="1640.6" y="-317" font-family="arial" font-size="10.00" fill="#000000"> constitutionally protected religious</text>
<text text-anchor="start" x="1641.14" y="-305" font-family="arial" font-size="10.00" fill="#000000"> freedoms, vaccines should not be</text>
<text text-anchor="start" x="1669.77" y="-293" font-family="arial" font-size="10.00" fill="#000000"> required for children.</text>
</a>
</g>
</g>
<!-- n9&#45;&gt;n0 -->
<g id="edge12" class="edge">
<title>n9&#45;&gt;n0</title>
<g id="a_edge12"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M1643.54,-360.04C1632.49,-364.61 1621.09,-368.79 1610,-372 1463.67,-414.36 1287.83,-432.3 1177.21,-439.79"/>
<polygon fill="#ff0000" stroke="#ff0000" points="1176.79,-436.31 1167.04,-440.47 1177.25,-443.3 1176.79,-436.31"/>
</a>
</g>
</g>
<!-- n10 -->
<g id="node11" class="node">
<title>n10</title>
<g id="a_node11"><a xlink:title="Because medical decisions for children belong to parents and state coercion over bodily and medical choices opens a slide against individual freedoms, the government should not intervene in personal medical choices.">
<path fill="#1b9e77" stroke="black" d="M2017,-372C2017,-372 1845,-372 1845,-372 1839,-372 1833,-366 1833,-360 1833,-360 1833,-284 1833,-284 1833,-278 1839,-272 1845,-272 1845,-272 2017,-272 2017,-272 2023,-272 2029,-278 2029,-284 2029,-284 2029,-360 2029,-360 2029,-366 2023,-372 2017,-372"/>
<text text-anchor="start" x="1868.21" y="-358" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">No Government Intervention</text>
<text text-anchor="start" x="1844.6" y="-341" font-family="arial" font-size="10.00" fill="#000000">Because medical decisions for children</text>
<text text-anchor="start" x="1848.75" y="-329" font-family="arial" font-size="10.00" fill="#000000"> belong to parents and state coercion</text>
<text text-anchor="start" x="1843.76" y="-317" font-family="arial" font-size="10.00" fill="#000000"> over bodily and medical choices opens</text>
<text text-anchor="start" x="1851.82" y="-305" font-family="arial" font-size="10.00" fill="#000000"> a slide against individual freedoms,</text>
<text text-anchor="start" x="1843.19" y="-293" font-family="arial" font-size="10.00" fill="#000000"> the government should not intervene in</text>
<text text-anchor="start" x="1872.1" y="-281" font-family="arial" font-size="10.00" fill="#000000"> personal medical choices.</text>
</a>
</g>
</g>
<!-- n10&#45;&gt;n0 -->
<g id="edge13" class="edge">
<title>n10&#45;&gt;n0</title>
<g id="a_edge13"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M1832.93,-369.4C1829.94,-370.33 1826.96,-371.2 1824,-372 1599.47,-432.43 1325.5,-444.23 1177.11,-445.73"/>
<polygon fill="#ff0000" stroke="#ff0000" points="1177.05,-442.23 1167.08,-445.82 1177.11,-449.23 1177.05,-442.23"/>
</a>
</g>
</g>
<!-- n11&#45;&gt;n0 -->
<g id="edge14" class="edge">
<title>n11&#45;&gt;n0</title>
<g id="a_edge14"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M913.12,-360.1C941.58,-375.6 974.52,-393.54 1002.77,-408.93"/>
<polygon fill="#ff0000" stroke="#ff0000" points="1001.31,-412.12 1011.77,-413.83 1004.66,-405.97 1001.31,-412.12"/>
</a>
</g>
</g>
<!-- n12 -->
<g id="node13" class="node">
<title>n12</title>
<g id="a_node13"><a xlink:title="Because pharmaceutical companies, the FDA and the CDC cannot be trusted to make and regulate safe vaccines (profit motive, regulatory revolving door, past withdrawals), the safety assurances the pro side relies on are unreliable.">
<path fill="#1b9e77" stroke="black" d="M868,-112C868,-112 692,-112 692,-112 686,-112 680,-106 680,-100 680,-100 680,-12 680,-12 680,-6 686,0 692,0 692,0 868,0 868,0 874,0 880,-6 880,-12 880,-12 880,-100 880,-100 880,-106 874,-112 868,-112"/>
<text text-anchor="start" x="730" y="-98" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">No Trust in Regulators</text>
<text text-anchor="start" x="689.98" y="-81" font-family="arial" font-size="10.00" fill="#000000">Because pharmaceutical companies, the</text>
<text text-anchor="start" x="692.75" y="-69" font-family="arial" font-size="10.00" fill="#000000"> FDA and the CDC cannot be trusted to</text>
<text text-anchor="start" x="705.53" y="-57" font-family="arial" font-size="10.00" fill="#000000"> make and regulate safe vaccines</text>
<text text-anchor="start" x="703.33" y="-45" font-family="arial" font-size="10.00" fill="#000000"> (profit motive, regulatory revolving</text>
<text text-anchor="start" x="702.76" y="-33" font-family="arial" font-size="10.00" fill="#000000"> door, past withdrawals), the safety</text>
<text text-anchor="start" x="696.65" y="-21" font-family="arial" font-size="10.00" fill="#000000"> assurances the pro side relies on are</text>
<text text-anchor="start" x="755.55" y="-9" font-family="arial" font-size="10.00" fill="#000000"> unreliable.</text>
</a>
</g>
</g>
<!-- n12&#45;&gt;n4 -->
<g id="edge5" class="edge">
<title>n12&#45;&gt;n4</title>
<g id="a_edge5"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M780,-112.28C780,-120.68 780,-129.34 780,-137.7"/>
<polygon fill="#ff0000" stroke="#ff0000" points="776.5,-137.72 780,-147.72 783.5,-137.72 776.5,-137.72"/>
</a>
</g>
</g>
<!-- n13&#45;&gt;n1 -->
<g id="edge1" class="edge">
<title>n13&#45;&gt;n1</title>
<g id="a_edge1"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M167.28,-407.64C167.7,-397.67 167.84,-386.71 167.7,-376.07"/>
<polygon fill="#ff0000" stroke="#ff0000" points="171.2,-375.93 167.48,-366.01 164.2,-376.09 171.2,-375.93"/>
</a>
</g>
</g>
<!-- n14 -->
<g id="node15" class="node">
<title>n14</title>
<g id="a_node15"><a xlink:title="Because natural infection almost always causes better immunity than vaccination and vaccines are artificial, natural immunity is preferable to vaccination.">
<path fill="#1b9e77" stroke="black" d="M2232.5,-366C2232.5,-366 2059.5,-366 2059.5,-366 2053.5,-366 2047.5,-360 2047.5,-354 2047.5,-354 2047.5,-290 2047.5,-290 2047.5,-284 2053.5,-278 2059.5,-278 2059.5,-278 2232.5,-278 2232.5,-278 2238.5,-278 2244.5,-284 2244.5,-290 2244.5,-290 2244.5,-354 2244.5,-354 2244.5,-360 2238.5,-366 2232.5,-366"/>
<text text-anchor="start" x="2108.72" y="-352" font-family="arial" font-weight="bold" font-size="10.00" fill="#000000">Natural Immunity</text>
<text text-anchor="start" x="2057.59" y="-335" font-family="arial" font-size="10.00" fill="#000000">Because natural infection almost always</text>
<text text-anchor="start" x="2082.6" y="-323" font-family="arial" font-size="10.00" fill="#000000"> causes better immunity than</text>
<text text-anchor="start" x="2080.93" y="-311" font-family="arial" font-size="10.00" fill="#000000"> vaccination and vaccines are</text>
<text text-anchor="start" x="2083.72" y="-299" font-family="arial" font-size="10.00" fill="#000000"> artificial, natural immunity is</text>
<text text-anchor="start" x="2089.26" y="-287" font-family="arial" font-size="10.00" fill="#000000"> preferable to vaccination.</text>
</a>
</g>
</g>
<!-- n14&#45;&gt;n0 -->
<g id="edge15" class="edge">
<title>n14&#45;&gt;n0</title>
<g id="a_edge15"><a xlink:title="attack">
<path fill="none" stroke="#ff0000" d="M2057.6,-366.04C2051.06,-368.31 2044.48,-370.34 2038,-372 1877.82,-413 1394.84,-434.01 1177.29,-441.61"/>
<polygon fill="#ff0000" stroke="#ff0000" points="1177.01,-438.11 1167.14,-441.96 1177.25,-445.11 1177.01,-438.11"/>
</a>
</g>
</g>
</g>
</svg>
</div></argdown-map></figure>

**Licence note.** The corpus text is reprinted in line with ProCon.org reuse policy and is not covered by this repository's AGPL-3.0 licence.

---

> [!WARNING]
> Early development.

A team of AI agents that analyses the argumentation in your texts. You put source texts in `corpus/`; the agents produce, in `work/`:

1. **Annotations**: the texts divided into sections, arguments and claims, with the supports and attacks between them.
2. **An argument map** in [Argdown](https://argdown.org): which arguments there are and how they support or attack each other.
3. **Reconstructions**: each argument as premises and conclusion, formalized and checked for validity with Z3.

All three are cross-linked with each other and with the text. The method is *comprehensive argumentation analysis* (CAA). The [system overview](docs/overview.md) shows the parts in figures.


## Quickstart

> [!TIP]
> **Setting up with an AI coding agent?** Point it to [docs/setup.md](https://raw.githubusercontent.com/debatelab/argunauts-starter/main/docs/setup.md).

### 1. Create your repository

*Use this template → Create a new repository* on GitHub, or:

```sh
gh repo create <name> --template debatelab/argunauts-starter --private --clone
cd <name>
```

### 2. Add your API key

```sh
cp .env.example .env
```

Write your key into `OPENROUTER_API_KEY` in `.env` ([OpenRouter](https://openrouter.ai), the default provider). Never commit `.env`.

Another provider: declare it in `models.yaml`, or in `models.local.yaml` (gitignored) to leave the committed file unchanged, and put its key in `.env` ([environment.md](docs/environment.md#models)).

### 3. Open the environment

Choose one. All three install the same tools ([environment.md](docs/environment.md)).

| Environment | You need | Open |
|---|---|---|
| GitHub Codespaces | a GitHub account | *Code → Codespaces → Create codespace*; do step 2 in its terminal |
| Devcontainer | Docker, VS Code | *Reopen in Container* |
| Devbox | [Devbox](https://www.jetify.com/devbox) | nothing extra |

Then, in a terminal at the repository root:

```sh
devbox shell
just env-doctor
```

The first `devbox shell` installs everything and takes a few minutes. `env-doctor` must report no errors; if it says `node_modules missing`, run `just env-setup` and check again.

`devbox shell` reads `.env` only when it starts. After changing `.env`, leave the shell (`exit`) and start it again.

### 4. Add your texts

1. Delete the sample text: `rm corpus/vaccines.md`. Every `*.md` file in `corpus/` is analysed.
2. Add one Markdown file per document, `corpus/<name>.md`: the exact source text, one paragraph per line, a blank line between paragraphs, `#` headings for title and sections.
3. Normalize and check:

   ```sh
   just corpus-fix
   just corpus-lint
   just corpus-stats
   ```

Don't change the corpus after the analysis has started: annotations point into it.

### 5. Optional: tailor the spec

The shipped spec runs the *systematic* profile. To change it, see [Tailoring the spec](#tailoring-the-spec). Check with `just spec-validate`.

### 6. Run the analysis

In the devbox shell:

```sh
opencode run --agent project-manager "Run the comprehensive argumentation analysis of the corpus without asking the user."
```

A session can end before the analysis is complete. Run the same command again: the project-manager picks up from `work/plan.md`.

To keep going until the analysis is complete (at most 20 sessions in a [ralph loop](https://ghuntley.com/loop/)):

```sh
for i in $(seq 20); do
  opencode run --agent project-manager "Run the comprehensive argumentation analysis of the corpus without asking the user."
  just all-validate && ! grep -qE '^- \[[ ~]\] \*\*[MR][0-9]' work/plan.md && break
done
opencode service stop
```

The loop stops when `all-validate` passes and `work/plan.md` has no open milestone. `opencode service stop` ends opencode's background service.

### 7. Check the results

```sh
just all-validate
just all-stats
```

The analysis is complete when `all-validate` passes and `work/plan.md` has no open milestone (`- [ ]` or `- [~]`).

| Path | Contents |
|---|---|
| `work/plan.md` | Plan and milestones |
| `work/annotations/` | Annotated texts |
| `work/reconstructions/map.argdown` | Argument map |
| `work/reconstructions/arguments/` | Reconstructions and formalizations |
| `work/LESSONS_LEARNED.md` | Problems the agents ran into |

## The agents

| Agent | Does |
|---|---|
| project-manager | Plans the run and delegates; never edits artifacts |
| annotator | Synopsis and annotations |
| mapper | Argument map |
| reconstructor | Reconstructions and formalizations |
| review-lead | Runs the checks and reviews quality |
| governance-steward | Spec, project constraints, RFCs |
| research-assistant | Looks things up in the method, docs and on the web |
| onboarding | Tailors the spec with you (optional) |

Each agent may read and write only its own files and run only its own [recipes](docs/recipes.md). The rules all agents follow are in [invariants.md](method/guidelines/invariants.md).

## Tailoring the spec

`work/spec.md` describes the analysis to produce: scope, depth, rationality standard. It ships complete (the *systematic* profile), so you can skip this step. To change it, switch to the **onboarding** agent in opencode (Shift+Tab) before the analysis starts. It interviews you, writes the spec and records your answers in `work/rfcs/0000-project-charter.md`. Later changes go through the governance-steward as RFCs.

By default the governance-steward records breaking spec changes as RFCs in `work/rfcs/` and goes on without asking you. To approve them before they apply, set `approve_breaking_changes: true` in the front matter of `work/spec.md`; an unattended run then waits for you at each one.

## Repository

| Path | Contents |
|---|---|
| `corpus/` | Your source texts |
| `work/` | The analysis: spec, plan, annotations, reconstructions |
| `models.yaml` | LLM providers and models ([environment.md](docs/environment.md#models)) |
| `method/` | Guidelines, schemas, templates and a worked example ([index](method/index.md)) |
| `harness/` | The machinery: agent definitions (`agents/`) and skills (`skills/`), independent of the agent framework; the checks behind the recipes (`toolkit/`, [README](harness/toolkit/README.md)); the generator of the opencode config (`adapters/`, [adapters.md](docs/adapters.md)) |
| `justfile` | The [recipes](docs/recipes.md) |
| `docs/` | [System overview](docs/overview.md), environment, recipes, adapters, [contributing](docs/contributing.md), design RFCs |

## License

[GNU Affero General Public License v3.0](LICENSE)
