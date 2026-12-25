# Travel log data guide

This guide defines the format for generating trip data for the travel log. The
site reads `trips.json` at the repository root. It contains one `trips` array
with one object per trip, whether upcoming or past. The home page lists the
trips by start date, newest first. If only an end date is supplied, the site
sorts by that date. Undated trips follow dated trips. Link directly to one trip
with `./?trip=<id>`.

## Trip

| Field | Type | Meaning |
|---|---|---|
| `id` | string, required | Unique, stable URL identifier, for example `morocco-2026`. Use lowercase ASCII letters, numbers, and hyphens. Keep it when the title changes. |
| `title` | string, required | Display title. Use the language requested for the trip. |
| `days` | array of day objects, required | At least one day, in trip order. |
| `status` | string | `planned` for an upcoming trip or `completed` for a past one. When the end date is absent, `completed` hides the trip preparation section. |
| `dates` | object | `start` and `end` dates, inclusive. Supply both when known, including for a single-day trip. Trip preparation is hidden after the end date. |
| `places` | array of strings | Main destinations in travel order. |
| `summary` | string | Short introduction for the overview. |
| `postcardArtwork` | string | Optional site-relative image path for the home-page postcard and trip header. Takes precedence over the featured photo in both placements. See the [postcard artwork guide](TRIP_POSTCARDS.md). |
| `photos` | array of photo objects | One record per image used anywhere in the trip. |
| `featuredPhotoIds` | array of strings | Photo IDs in trip-carousel order. The first can serve as the trip-list cover. |
| `stays` | array of stay objects | One object per stay, even when it spans several days. |
| `transport` | array of ticket objects or items | Use `mode` for flight, train, and ferry tickets. Leave it out for general notes such as transfers or car hire. |
| `checklist` | array of items | Packing, bookings still to make, or other things to check. |
| `notes` | array of items | Trip-wide advice or memories. |
| `history` | object | Optional historical timeline, displayed below the daily itinerary. |

## Historical timeline

Set `history.periods` in chronological display order. Each period has a
`range` and `title`, and can include a `name` (alternate-language name),
`summary` (historical context), `architecture` (architectural features),
`wikipedia` (an English Wikipedia article URL), and `visits`.
Each visit has a `title` and can include `details`
and `date` (`YYYY-MM-DD` matching a day of the trip for a link to that day).
The timeline can also have a closing `note` and a `sources`
array of objects with `title` and public HTTPS `url`.

## Days and activities

- Each day needs a `title`. Optional fields are `date` (`YYYY-MM-DD`),
  `mainCity` (one city or town to show on the collapsed day card),
  `places` (array of strings), `activities` (array of items), `notes` (one
  string), `swapGroup` (a short identifier shared by interchangeable days),
  and `photoIds` (an ordered array of photo IDs for the day).
- For a day with several stops, choose its main activity or overnight base as
  `mainCity` and keep the full route in `places`. The card uses the first place
  when `mainCity` is omitted.
- Keep days and activities in display order. Day numbers come from the array
  position. If the date is unknown, omit it and let the page show “Day 1”,
  “Day 2”, and so on. A dated trip can include a day with only a title.
- Each item needs a `title`. Optional fields are `details` (one string),
  `status` (see below), and `url` (public HTTPS link). A day activity may also
  have a local `time` (`HH:MM`) and a `transportId` or `stayId` pointing to an
  entry in the same trip. Give check-in and checkout distinct activity titles
  when both reference the same stay.
- A day activity may use `period` for a broad time such as `"傍晚"`. A linked
  ticket supplies the departure time by default. Use `transportEvent: "arrival"`
  for arrivals. The activity inherits the ticket's status unless it has its
  own. An explicit `time` takes priority.
- Give interchangeable days the same `swapGroup`. Keep one provisional plan on
  each day and explain the condition in `notes`. When the dates are settled,
  move the plans to their actual days and remove the marker.

## Transport tickets and stays

| Record | Required fields | Optional fields |
|---|---|---|
| Flight | `mode: "flight"`, `id`, `departure`, `arrival`. Each endpoint needs an `airport` (IATA code). | `airline`, `flightNumber`, `status`, `notes`. Each endpoint can carry its own `date` and `time`. |
| Train | `mode: "train"`, `id`, `departure`, `arrival`. Each endpoint needs a `station` (its official name). | `operator`, `trainNumber`, `direction` (short ticket heading label, e.g. `"去程"`), `status`, `notes`. Each endpoint can carry a translated `stationLabel` and its own `date` and `time`. |
| Ferry | `mode: "ferry"`, `id`, `departure`, `arrival`. Each endpoint needs a `port`. | `operator`, `vessel`, `direction`, `status`, `notes`. Each endpoint can carry its own `date` and `time`. For an overnight crossing, use the next day's date for the arrival. |
| Stay | `id`, `name`. | `city` (shown on the room key), `address`, `checkIn`, `checkOut`, `status`, `url` (hotel or public listing), `notes`. |

Use distinct IDs across all tickets in a trip. The site displays them in one
column, sorted by local departure date and time. Undated tickets appear at the
end. Dates and times are local to the respective
airports, stations, and ports. Record both dates when known, especially
for overnight journeys. Hotel checkout is the departure date, so the number of
nights is the difference between `checkIn` and `checkOut`. Activities that reference
a flight, train, ferry, or stay should describe the action and link to that record.

Use `status: "confirmed"` on bookings or plans that are explicitly confirmed
and `status: "tentative"` on open decisions. Leave the field out when the
source gives no status or when it does not apply to a past event.

## Photos

Put cover artwork in the same `assets/trips/<trip-id>/` folder as photos. Each
cover artwork field is optional. Keep the title, dates, and places in their
regular text fields so the template can lay them out on any screen.

Store web-sized image files in `assets/trips/<trip-id>/`, using descriptive
filenames such as `casablanca-seafront.webp`. Set `src` relative to the site's
root, with no leading slash. For GitHub Pages this keeps the repository name
in the URL, so `assets/trips/morocco-2026/casablanca-seafront.webp` resolves
under `/travel_log/` when viewed on the trip page.

| Photo field | Type | Meaning |
|---|---|---|
| `id` | string, required | Stable ID unique within the trip. |
| `src` | string, required | Site-relative path to the image file. |
| `alt` | string, required | Short description of what the image shows, in the trip's display language. |
| `caption` | string | Optional visible text, such as a place name or memory. |

Define each image once in `photos`. Use `featuredPhotoIds` for the whole-trip
carousel and `days[].photoIds` for the photos shown with a specific day. Both
lists preserve the order given and can reference the same image. The day list
can support a gallery, carousel, or single lead image as the design evolves.
Omit any photo fields that have no data. Before publishing personal photos,
remove embedded location metadata.

## Trip overview

The overview uses the same data as the full itinerary. Show the title, summary,
dates, and destinations, then one linked line per day. Show key transport legs and
local times, stays and their check-in and checkout dates, open decisions, and
any transport or practical notes. Use `featuredPhotoIds` for an optional
header carousel. Calculate stay lengths only when both dates
are known. Surface each `swapGroup` as one flexible plan across the linked days.
Skip sections with no data. Write only the optional `summary` as a separate
introduction.

## Copyable JSON example

These are sample excerpts from the Morocco trip. The photo path illustrates
the format. Supply the actual image file and complete the day list before
using this example as the full itinerary.

```json
{
  "trips": [
    {
      "id": "morocco-2026",
      "title": "摩洛哥",
      "status": "planned",
      "dates": { "start": "2026-12-26", "end": "2027-01-01" },
      "places": ["卡萨布兰卡", "拉巴特", "马拉喀什"],
      "summary": "从大西洋海岸走进老城，再挑一个晴天去高阿特拉斯山脉。",
      "photos": [
        {
          "id": "casablanca-seafront",
          "src": "assets/trips/morocco-2026/casablanca-seafront.webp",
          "alt": "大西洋海边的哈桑二世清真寺",
          "caption": "卡萨布兰卡海滨"
        }
      ],
      "featuredPhotoIds": ["casablanca-seafront"],
      "days": [
        {
          "date": "2026-12-26",
          "mainCity": "卡萨布兰卡",
          "title": "初到大西洋海岸",
          "places": ["卡萨布兰卡", "拉巴特"],
          "photoIds": ["casablanca-seafront"],
          "activities": [
            { "title": "飞抵卡萨布兰卡", "transportId": "outbound", "transportEvent": "arrival" },
            { "title": "参观哈桑二世清真寺", "status": "tentative" },
            { "title": "抵达拉巴特并入住", "stayId": "rabat-riad" }
          ],
          "notes": "如果来不及参加室内导览，就沿海散步。"
        },
        {
          "date": "2026-12-29",
          "title": "老城建筑与市集",
          "swapGroup": "imlil-weather",
          "notes": "若今天山里天气更好，就和 30 日互换。"
        },
        {
          "date": "2026-12-30",
          "title": "伊姆利尔山谷一日游",
          "swapGroup": "imlil-weather",
          "activities": [
            { "title": "向导带队走山谷", "status": "tentative" }
          ],
          "notes": "请当地向导根据天气和路况确认路线。"
        }
      ],
      "stays": [
        {
          "id": "rabat-riad",
          "name": "Riad el Wazania",
          "address": "Rue Sidi Fateh, Rabat Medina, 10030 Rabat, Morocco",
          "checkIn": "2026-12-26",
          "checkOut": "2026-12-28",
          "status": "confirmed",
          "url": "https://www.booking.com/hotel/ma/riad-el-wazania.en-gb.html"
        }
      ],
      "transport": [
        {
          "mode": "flight",
          "id": "outbound",
          "airline": "Transavia",
          "departure": { "airport": "AMS", "date": "2026-12-26" },
          "arrival": { "airport": "CMN", "date": "2026-12-26", "time": "11:50" }
        },
        { "title": "拉巴特至马拉喀什火车", "status": "tentative" }
      ],
      "checklist": [
        { "title": "确认元旦清晨送机", "status": "tentative" }
      ],
      "notes": [
        { "title": "老城上车点", "details": "向旅馆确认车辆可达的集合地点。" }
      ]
    }
  ]
}
```

## Generation checklist

1. Use source material for dates, times, bookings, and places. Omit unknown
   optional fields and empty lists. Keep tentative details marked as tentative.
2. Use full calendar dates and 24-hour local times. Check date order across
   month and year boundaries. Keep day and activity order explicit in their arrays.
3. Use a unique trip ID and check every `transportId` and `stayId` against its list.
   Keep full booking details in their trip-level records. Check every
   `featuredPhotoIds` and `photoIds` entry against `photos`, and verify each
   image path matches a file in the repo.
4. Include only details intended for public GitHub Pages. Exclude booking
   references, ticket or passport numbers, boarding passes, and private links.
5. Append the trip to the root `trips` array and validate the file as UTF-8 JSON.
   When generating one trip for review, return its single object for insertion.
