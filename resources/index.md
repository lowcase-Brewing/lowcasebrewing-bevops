---
layout: page
title: Brewing resources
description: A small collection of brewing calculators, reading, and practical references from the lowcase Brewing workbench.
---

Tools, references, and lessons for the next brew day. Some borrowed from people smarter than us. Some learned the sticky way.

This is a small, growing collection. We explain what each resource can help with and distinguish things we're exploring from our own brewing documentation.

External resources open in a new tab so you can keep your place here.

## From the BevOps workbench

### [Brew-day notebook prototype]({{ '/brew-day/' | relative_url }})

A beer-agnostic checklist and batch record for your own recipe, ingredients, and targets. Record actual measurements, keep notes, export or import a batch file, and print the record. Your draft stays in this browser; export it to keep your own copy.

### [DME addition calculator prototype]({{ '/dme/' | relative_url }})

Estimate an unhopped dry malt extract addition from measured wort volume and gravity and a planned final kettle volume. Choose a product yield, see the math, then copy a note into the Brew-day notebook or print the result. Use cooled-equivalent volumes and a cooled or corrected gravity reading; this prototype does not perform temperature corrections or plan water volumes. Inputs stay in the current tab and clear on reload.

### [Target IBU hop planner prototype]({{ '/ibu/' | relative_url }})

Work backward from a target bitterness to a boiled hop dose. Plan one addition or keep other boil additions fixed and calculate the remaining bittering addition. Enter your chosen hops’ package AA%, compare the dose with a package-rounded shopping list, and copy or print the plan.

Uses Tinseth with an explicit midpoint-volume boil-gravity approximation and hop-form factors. Full-volume boils with all extract present from the start only; no top-up water, late extract, whirlpool, flameout, or dry-hop model. Results are estimates, not measured bitterness. Inputs stay in the current tab and clear on reload.

## Calculators we're exploring

### [Brewer's Friend: all-grain OG, FG & ABV](https://www.brewersfriend.com/allgrain-ogfg/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"}

Estimate original gravity, final gravity, and alcohol from a grain bill. We've started comparing it with our own recipes; we're still learning how its assumptions line up with our brewing setup.

When comparing results, check batch volume, efficiency, fermentable specifications, and yeast attenuation. Keep a note of the inputs so the comparison is useful next time.

### [Brewer's Friend: brewing calculators](https://www.brewersfriend.com/stats/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"}

A collection covering gravity, dilution, efficiency, carbonation, and more. A useful starting point when you have a specific brew-day calculation in mind.

Two tools worth exploring alongside it:

- [Hydrometer temperature correction](https://www.brewersfriend.com/hydrometer-temp/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"} — account for sample temperature and your hydrometer's calibration temperature when checking gravity.
- [Refractometer calculator](https://www.brewersfriend.com/refractometer-calculator/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"} — includes alcohol correction for readings taken after fermentation begins.

**Access note:** Brewer's Friend lists its standalone calculators as free. The site carries advertising and also offers recipe-management memberships with different limits and features. Check its [current membership details](https://www.brewersfriend.com/pricing/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"} if you want to save and manage recipes.

## A place to start reading

### [How to Brew — John Palmer](https://howtobrew.com/){:target="_blank" rel="noopener noreferrer" title="Opens in a new tab"}

An introduction to ingredients, brewing processes, and troubleshooting, with paths into extract and all-grain brewing. Start with the ingredients and process for your brewing method, then follow the questions that come up along the way.

The author identifies the online text as an updated version of the third edition; the published book has a later edition. The website explains the differences.

## From our brewing bench

The [BevOps Handbook]({{ '/handbook/' | relative_url }}) documents the principles behind our process. Start with whichever question you're asking:

- **How do I keep track of a beer as it evolves?** Explore the [Beer Development Life Cycle]({{ '/docs/bdlc.html' | relative_url }}) and [recipe versioning]({{ '/docs/semfer.html' | relative_url }}).
- **What should I record during fermentation?** Read [Observability & Metrics]({{ '/docs/observability.html' | relative_url }}) for an introduction to measurements, events, and brewing notes.
- **What can I learn when a batch goes sideways?** Our [Incident Reports]({{ '/docs/incident-reports.html' | relative_url }}) guide explains how we document problems without assigning blame.
- **What's that brewing or DevOps term?** Try the [Glossary]({{ '/docs/glossary.html' | relative_url }}).

---

Have a look around, use what helps, and keep notes on what works for your own setup. That's the spirit of BevOps.
