# Trip emblem guide

Each trip can have one emblem. The site uses the same SVG in the
trip header and inside the postage stamp on the home-page postcard.

## Asset specification

| Property | Recommended setting |
|---|---|
| Format | Standalone SVG with a transparent canvas and an `xmlns` attribute |
| Aspect ratio | Square, 1:1 |
| SVG coordinates | `viewBox="0 0 120 120"`, matching the existing emblems |
| Artwork area | Center the motif. Start with about 6–10 units of clear space per edge, including strokes, then adjust by eye. |
| File path | `assets/trips/<trip-id>/emblem.svg` |
| Self-contained | Use vector paths and shapes, local SVG definitions, and a short `<title>`. Avoid external fonts and images. |

The viewBox defines the drawing coordinates. The page scales the SVG to fit
each placement. The table below describes the current layout at the default
browser font size.

| Placement | Approximate emblem width | What to check |
|---|---:|---|
| Home-page postage stamp | 43–74 CSS px inside the paper edge | The motif is recognizable at the smallest size and has room around it. |
| Trip header on mobile | 56–80 CSS px | The motif reads clearly next to the title. |
| Trip header above the mobile breakpoint | 55–90 CSS px | The silhouette looks balanced on the page background or cover artwork. |

## Design and export

1. Pick a recognizable local subject. Use one main silhouette and add one or
   two supporting details where they help identify the place.
2. Start with a small palette and strong contrast against cream paper. Preview
   the sketch at about **44 × 44 px** before adding fine details. On a
   120-unit viewBox, strokes around 2.5–3 units are a useful starting point for
   details that need to survive at that size.
3. Keep the surrounding canvas transparent. Circles, arches, or other framing
   shapes can be part of the emblem itself. The site supplies the postage-stamp
   paper, perforations, tilt, and shadow.
4. Save the finished file as `emblem.svg`. If starting with an illustration,
   simplify it into vector shapes before export. Keep the site wordmark and
   trip title separate from the emblem.

Examples include the [Morocco geometric emblem](assets/trips/morocco-2026/emblem.svg),
the [Paris Eiffel Tower and Seine emblem](assets/trips/paris-2027/emblem.svg),
and the [Gansu Dunhuang lotus emblem](assets/trips/gansu-2027/emblem.svg).

## Connect it to a trip

Set `emblem` on the trip object in the site's root `trips.json`:

```json
{
  "id": "paris-2027",
  "emblem": "assets/trips/paris-2027/emblem.svg"
}
```

Use the site's relative path without a leading slash so it works when hosted
under the repository name on GitHub Pages. Cover backgrounds and photos use
their own fields. See the [trip data guide](TRIP_DATA.md) for the rest of the
trip object.

Open the home page and the trip page at desktop and phone widths. Check that
the SVG loads in both places, the edge of the artwork stays inside the stamp,
and the motif remains legible over the trip's cover background if it has one.
