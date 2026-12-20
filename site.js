const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const labels = { planned: "计划中", completed: "已完成", confirmed: "已确认", tentative: "待确认" };
const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });

function node(tag, value = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = className;
  return element;
}

function link(title, href) {
  const anchor = node("a", title);
  anchor.href = href;
  return anchor;
}

function text(parent, tag, value, className) {
  if (value) parent.append(node(tag, value, className));
}

function date(value) {
  return value ? dateFormat.format(new Date(value + "T00:00:00Z")) : "";
}

function dateRange(start, end) {
  return [...new Set([date(start), date(end)].filter(Boolean))].join(" – ");
}

function tripUrl(id) {
  return "./?trip=" + encodeURIComponent(id);
}

function photo(trip, id) {
  const image = trip.photos?.find(photo => photo.id === id);
  if (!image) return;
  const url = new URL(image.src, document.baseURI);
  if (url.origin !== location.origin ||
      !url.pathname.startsWith(new URL("./assets/", document.baseURI).pathname)) return;
  const figure = node("figure");
  const img = node("img");
  img.src = url.href;
  img.alt = image.alt;
  img.loading = "lazy";
  figure.append(img);
  text(figure, "figcaption", image.caption);
  return figure;
}

function gallery(parent, trip, ids = [], featured = false) {
  const figures = ids.map(id => photo(trip, id)).filter(Boolean);
  if (!figures.length) return;
  const strip = node("div", "", featured ? "carousel" : "gallery");
  strip.append(...figures);
  if (featured && figures.length > 1) {
    strip.tabIndex = 0;
    strip.setAttribute("role", "region");
    strip.setAttribute("aria-label", "旅行照片");
    function move(step) {
      strip.scrollBy({ left: step * strip.clientWidth });
    }
    const controls = node("div", "", "gallery-controls");
    for (const [label, step] of [["上一张", -1], ["下一张", 1]]) {
      const button = node("button", label);
      button.type = "button";
      button.addEventListener("click", () => move(step));
      controls.append(button);
    }
    parent.append(strip, controls);
  } else {
    parent.append(strip);
  }
}

function list(container, trips) {
  const main = node("main", "", "wrap");
  main.append(node("h1", "旅行日志"));
  const grid = node("div", "", "grid");
  for (const trip of trips) {
    const card = node("article", "", "card");
    const cover = photo(trip, trip.featuredPhotoIds?.[0]);
    if (cover) card.append(cover);
    const title = node("h2");
    title.append(link(trip.title, tripUrl(trip.id)));
    card.append(title);
    text(card, "p", dateRange(trip.dates?.start, trip.dates?.end), "meta");
    text(card, "p", trip.summary);
    grid.append(card);
  }
  if (!trips.length) grid.append(node("p", "暂无旅行记录。"));
  main.append(grid);
  container.replaceChildren(main);
}

function section(main, id, label) {
  const area = node("section");
  area.id = id;
  area.append(node("h2", label));
  main.append(area);
  return area;
}

function itemList(parent, items = [], trip) {
  if (!items.length) return;
  const list = node("ul", "", "items");
  for (const item of items) {
    const row = node("li");
    const title = [item.time, item.title].filter(Boolean).join(" ");
    const target = item.flightId ? "#flight-" + item.flightId :
      item.stayId ? "#stay-" + item.stayId : "";
    if (target && trip) row.append(link(title, target));
    else row.append(node("strong", title));
    if (labels[item.status]) row.append(node("span", labels[item.status], "badge " + item.status));
    if (item.url && /^https:\/\//i.test(item.url)) row.append(" ", link("详情", item.url));
    text(row, "p", item.details);
    list.append(row);
  }
  parent.append(list);
}

function endpoint(point) {
  return [point.airport, date(point.date), point.time].filter(Boolean).join(" · ");
}

function route(flight) {
  return flight.departure.airport + " → " + flight.arrival.airport;
}

function nights(stay) {
  if (!stay.checkIn || !stay.checkOut) return "";
  const count = (Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 86400000;
  return count > 0 ? count + " 晚" : "";
}

function overview(main, trip) {
  const area = section(main, "overview", "行程概览");
  const columns = node("div", "", "grid");
  const dayCard = node("article", "", "card");
  const dayList = node("ol", "", "items");
  trip.days.forEach((day, index) => {
    const row = node("li");
    row.append(link([date(day.date), day.title].filter(Boolean).join(" · "), "#day-" + (index + 1)));
    dayList.append(row);
  });
  dayCard.append(node("h3", trip.days.length + " 天"), dayList);
  columns.append(dayCard);

  const details = node("article", "", "card");
  if (trip.flights?.length) {
    details.append(node("h3", "航班"));
    for (const flight of trip.flights) {
      const times = [flight.departure.time, flight.arrival.time].filter(Boolean);
      details.append(link(route(flight) + (times.length ? " · " + times.join(" → ") : ""), "#flight-" + flight.id));
    }
  }
  if (trip.stays?.length) {
    details.append(node("h3", "住宿"));
    for (const stay of trip.stays) {
      details.append(link([stay.name, nights(stay)].filter(Boolean).join(" · "), "#stay-" + stay.id));
    }
  }
  const groups = new Map();
  trip.days.forEach((day, index) => {
    if (!day.swapGroup) return;
    if (!groups.has(day.swapGroup)) groups.set(day.swapGroup, []);
    groups.get(day.swapGroup).push({ day, index });
  });
  if (groups.size) {
    details.append(node("h3", "可互换的行程"));
    for (const group of groups.values()) {
      const row = node("p");
      for (const { day, index } of group) {
        if (row.childNodes.length) row.append(" / ");
        row.append(link(date(day.date) || "第 " + (index + 1) + " 天", "#day-" + (index + 1)));
      }
      details.append(row);
    }
  }
  const pending = [
    ...(trip.checklist ?? []),
    ...(trip.transport ?? []),
    ...(trip.notes ?? []),
    ...trip.days.flatMap(day => day.activities ?? []),
    ...(trip.flights ?? []).map(flight => ({ title: route(flight), status: flight.status })),
    ...(trip.stays ?? []).map(stay => ({ title: stay.name, status: stay.status }))
  ].filter(item => item.status === "tentative");
  if (pending.length) {
    details.append(node("h3", "待确认"));
    text(details, "p", [...new Set(pending.map(item => item.title))].join(" · "));
  }
  if (details.childNodes.length) columns.append(details);
  area.append(columns);
}

function renderTrip(container, trip) {
  document.title = trip.title + " · 旅行日志";
  const header = node("header");
  const hero = node("div", "", "wrap hero");
  hero.append(link("旅行日志", "./"), node("h1", trip.title));
  text(hero, "p", [dateRange(trip.dates?.start, trip.dates?.end), labels[trip.status]].filter(Boolean).join(" · "));
  text(hero, "p", trip.places?.join(" · "));
  text(hero, "p", trip.summary);
  header.append(hero);
  const main = node("main", "", "wrap");
  gallery(main, trip, trip.featuredPhotoIds, true);

  const nav = node("nav");
  nav.setAttribute("aria-label", "行程导航");
  const practical = [trip.transport, trip.checklist, trip.notes].some(items => items?.length);
  for (const [id, label, show] of [
    ["overview", "概览", true], ["flights", "航班", trip.flights?.length],
    ["plan", "逐日行程", true], ["stays", "住宿", trip.stays?.length],
    ["practical", "出行准备", practical]
  ]) {
    if (show) nav.append(link(label, "#" + id));
  }
  main.append(nav);
  overview(main, trip);

  if (trip.flights?.length) {
    const grid = node("div", "", "grid");
    for (const flight of trip.flights) {
      const card = node("article", "", "card");
      card.id = "flight-" + flight.id;
      card.append(node("h3", route(flight)));
      text(card, "p", [flight.airline, flight.flightNumber, labels[flight.status]].filter(Boolean).join(" · "), "meta");
      card.append(node("p", "起飞 · " + endpoint(flight.departure)), node("p", "抵达 · " + endpoint(flight.arrival)));
      text(card, "p", flight.notes);
      grid.append(card);
    }
    section(main, "flights", "航班").append(grid);
  }

  const plan = section(main, "plan", "逐日行程");
  trip.days.forEach((day, index) => {
    const card = node("article", "", day.swapGroup ? "card day flexible" : "card day");
    card.id = "day-" + (index + 1);
    text(card, "p", date(day.date) || "第 " + (index + 1) + " 天", "meta");
    card.append(node("h3", day.title));
    text(card, "p", day.places?.join(" · "), "meta");
    if (day.swapGroup) card.append(node("span", "日期可互换", "badge"));
    text(card, "p", day.notes);
    itemList(card, day.activities, trip);
    gallery(card, trip, day.photoIds);
    plan.append(card);
  });

  if (trip.stays?.length) {
    const grid = node("div", "", "grid");
    for (const stay of trip.stays) {
      const card = node("article", "", "card");
      card.id = "stay-" + stay.id;
      card.append(node("h3", stay.name));
      if (labels[stay.status]) card.append(node("span", labels[stay.status], "badge " + stay.status));
      text(card, "p", [dateRange(stay.checkIn, stay.checkOut), nights(stay)].filter(Boolean).join(" · "), "meta");
      text(card, "address", stay.address);
      text(card, "p", stay.notes);
      if (stay.url && /^https:\/\//i.test(stay.url)) card.append(link("住宿详情", stay.url));
      if (stay.address) {
        card.append(" ", link("打开地图", "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(stay.name + " " + stay.address)));
      }
      grid.append(card);
    }
    section(main, "stays", "住宿").append(grid);
  }

  if (practical) {
    const grid = node("div", "", "grid");
    for (const [title, items] of [["交通", trip.transport], ["清单", trip.checklist], ["备注", trip.notes]]) {
      if (!items?.length) continue;
      const card = node("article", "", "card");
      card.append(node("h3", title));
      itemList(card, items);
      grid.append(card);
    }
    section(main, "practical", "出行准备").append(grid);
  }
  container.replaceChildren(header, main);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

try {
  const response = await fetch("./trips.json");
  if (!response.ok) throw new Error("Trip data request failed");
  const { trips } = await response.json();
  if (!Array.isArray(trips)) throw new Error("Missing trips array");
  const id = params.get("trip");
  if (id === null) list(app, trips);
  else {
    const trip = trips.find(trip => trip.id === id);
    if (trip) renderTrip(app, trip);
    else {
      const main = node("main", "", "wrap");
      main.append(node("h1", "未找到这趟旅行"), link("返回旅行日志", "./"));
      app.replaceChildren(main);
    }
  }
} catch (error) {
  console.error(error);
  const main = node("main", "", "wrap");
  main.append(node("h1", "旅行日志"), node("p", "行程数据加载失败，请刷新页面重试。"));
  app.replaceChildren(main);
}
