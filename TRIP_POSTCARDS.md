# Trip postcard artwork guide

Postcard artwork is the illustration behind the title, dates, and postage
stamp on a trip’s home-page card. The site draws those elements separately.
See the [trip emblem guide](TRIP_EMBLEMS.md) for the stamp artwork and the
[trip data guide](TRIP_DATA.md) for photos and other trip fields.

## Generate the artwork

1. Pick one photo from the trip and identify its main subject. Keep one or two
   secondary shapes when they help identify the place. For example, the
   Engadin postcard keeps the snow ridge and two wooden huts, and the Louvre
   postcard keeps the illuminated glass pyramid and the palace behind it.
2. Paint the subject as a small handmade acrylic study with broad, imperfect
   strokes and light paper grain. Limit the palette to **four color families
   sampled from the photo**, including the warm ivory of the paper. Keep
   architectural details legible as shapes at postcard size.
3. Use a landscape **3:2** canvas. Put the subject near the center, aiming for
   about half the canvas width and two-fifths of its height. Leave warm-white
   paper around the subject, with room for the stamp at the top right and
   the title and dates at the bottom. The card crops the canvas slightly.
4. Leave lettering and decoration to the site. Keep the image free of names,
   dates, borders, a painted stamp, and a full-bleed sky or background.

### Prompt template

> Turn the supplied travel photo into a small, minimalist acrylic illustration
> on warm ivory paper. Keep [main subject] and [one or two supporting shapes]
> in their recognizable arrangement. Use a few broad matte brush marks,
> imperfect edges, light paper texture, and at most four color families from
> the photo including the warm paper. Center a compact vignette on a landscape
> 3:2 sheet with generous untouched paper on all sides. Omit fine detail,
> lettering, borders, stamps, and any full-bleed background. Use the existing
> postcard reference for brushwork, paper tone, and scale.

Use the trip photo as the subject reference. The
[Shenyang postcard](assets/trips/shenyang-dalian-2026/dazheng-hall-paper.webp)
can serve as the style reference while establishing the paper and brushwork.

## Export and connect

- Export as WebP, around **1100 px wide**, with a descriptive filename such as
  `louvre-night-paper.webp`. Put the export in `assets/trips/<trip-id>/`.
- Add the relative path to `postcardArtwork` on the trip in `trips.json`.
  This field supplies the home card’s artwork. With the field omitted, the
  card can use the first featured photo. The emblem and the trip’s photo
  gallery use their own fields.

```json
{
  "id": "paris-2026",
  "postcardArtwork": "assets/trips/paris-2026/louvre-night-paper.webp"
}
```

Open the home page at phone and desktop widths. Check that the entire main
subject reads at card size, that the stamp and title have breathing room,
and that the card still opens the correct trip.
