const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const labels = { planned: "计划中", completed: "已完成", confirmed: "已确认", tentative: "待确认" };
const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });
const weekdayFormat = new Intl.DateTimeFormat("zh-CN", { weekday: "short", timeZone: "UTC" });
const legacyTicketGroups = new Map([["flights", "flight"], ["trains", "train"], ["ferries", "ferry"]]);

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

function assetUrl(src) {
  if (!src) return;
  const url = new URL(src, document.baseURI);
  if (url.origin !== location.origin ||
      !url.pathname.startsWith(new URL("./assets/", document.baseURI).pathname)) return;
  return url.href;
}

function photo(trip, id, { showCaption = true } = {}) {
  const image = trip.photos?.find(photo => photo.id === id);
  const url = assetUrl(image?.src);
  if (!url) return;
  const figure = node("figure");
  const img = node("img");
  img.src = url;
  img.alt = image.alt;
  img.loading = "lazy";
  figure.append(img);
  if (showCaption) text(figure, "figcaption", image.caption);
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

function tripHasEnded(trip) {
  const endDate = trip.dates?.end;
  if (!endDate) return trip.status === "completed";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(endDate + "T00:00:00") < today;
}

function tripIsUpcoming(trip, today) {
  if (trip.status !== "planned") return false;
  const start = trip.dates?.start;
  return start ? new Date(start + "T00:00:00") > today : !tripHasEnded(trip);
}

function list(container, trips) {
  const main = node("main", "", "notebook trip-index");
  const header = node("header", "", "index-heading");
  const heading = node("h1");
  const wordmark = node("img", "", "site-wordmark");
  wordmark.src = "assets/wordmark.svg";
  wordmark.alt = "任意东西";
  wordmark.width = 116;
  wordmark.height = 119;
  heading.append(wordmark);
  header.append(heading);
  main.append(header);
  const grid = node("div", "", "trip-shelf");
  const planned = node("section", "", "trip-planning");
  planned.setAttribute("aria-label", "计划中的旅行");
  const plannedCards = node("div", "", "trip-planning-cards");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const newestFirst = [...trips].sort((a, b) => {
    const first = a.dates?.start || a.dates?.end || "";
    const second = b.dates?.start || b.dates?.end || "";
    return second.localeCompare(first);
  });
  for (const trip of newestFirst) {
    const card = link("", tripUrl(trip.id));
    card.className = "trip-entry";
    const title = node("h2", trip.title);
    title.id = "trip-title-" + trip.id;
    card.setAttribute("aria-labelledby", title.id);
    const art = node("div", "", "trip-entry-art");
    const artwork = assetUrl(trip.postcardArtwork);
    if (artwork) {
      const illustration = node("img", "", "trip-entry-illustration");
      illustration.src = artwork;
      illustration.alt = "";
      illustration.loading = "lazy";
      art.append(illustration);
    } else {
      const cover = photo(trip, trip.featuredPhotoIds?.[0], { showCaption: false });
      if (cover) art.append(cover);
    }
    const copy = node("div", "", "trip-entry-copy");
    copy.append(title);
    text(copy, "p", dateRange(trip.dates?.start, trip.dates?.end), "trip-entry-dates");
    art.append(copy);
    card.append(art);
    const shelf = tripIsUpcoming(trip, today) ? plannedCards : grid;
    shelf.append(card);
  }
  if (plannedCards.childElementCount) {
    plannedCards.id = "planned-postcards";
    const envelope = node("button", "", "trip-envelope");
    envelope.type = "button";
    envelope.setAttribute("aria-controls", plannedCards.id);
    function setCollapsed(collapsed) {
      planned.classList.toggle("is-collapsed", collapsed);
      plannedCards.toggleAttribute("inert", collapsed);
      plannedCards.setAttribute("aria-hidden", String(collapsed));
      envelope.setAttribute("aria-expanded", String(!collapsed));
      envelope.setAttribute("aria-label", collapsed ? "展开计划中的旅行" : "收起计划中的旅行");
    }
    setCollapsed(true);
    envelope.addEventListener("click", () => setCollapsed(!planned.classList.contains("is-collapsed")));
    planned.append(plannedCards, envelope);
    grid.prepend(planned);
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

function itemList(parent, items = [], { transport = [], timeline = false } = {}) {
  if (!items.length) return;
  const list = timeline ? node("ol", "", "day-timeline") : node("ul", "", "items");
  for (const item of items) {
    const row = node("li");
    const entry = timeline ? node("div", "", "timeline-entry") : row;
    const leg = transport.find(leg => leg.id === (item.transportId ?? item[leg.mode + "Id"]));
    if (timeline) {
      const event = item.transportEvent ?? (leg && item[leg.mode + "Event"]) ?? "departure";
      const time = item.time || leg?.[event]?.time;
      const marker = node(time ? "time" : "span", time || item.period || "", "timeline-when");
      if (time) marker.dateTime = time;
      row.append(marker, entry);
    }
    const title = timeline ? item.title : [item.time, item.title].filter(Boolean).join(" ");
    const target = leg ? "#" + leg.mode + "-" + leg.id : item.stayId ? "#stay-" + item.stayId : "";
    if (target) entry.append(link(title, target));
    else entry.append(node("strong", title));
    const status = item.status ?? leg?.status;
    if (labels[status]) entry.append(node("span", labels[status], "badge " + status));
    if (item.url && /^https:\/\//i.test(item.url)) entry.append(" ", link("详情", item.url));
    text(entry, "p", item.details);
    list.append(row);
  }
  parent.append(list);
}

function preparation(main, trip, transport) {
  if (tripHasEnded(trip)) return;

  const checklist = trip.checklist ?? [];
  const notes = trip.notes ?? [];
  if (!transport.length && !checklist.length && !notes.length) return;

  const heading = section(main, "practical", "出行准备");
  const sheet = node("div", "", "prep-sheet");
  const columns = node("div", "", "prep-columns");
  if (transport.length) {
    const routes = node("div", "", "prep-routes");
    routes.append(node("h3", "交通安排"));
    itemList(routes, transport, { timeline: true });
    columns.append(routes);
  }
  if (checklist.length) {
    const lists = node("div", "", "prep-lists");
    for (const [title, items] of [
      ["待确认", checklist.filter(item => item.status === "tentative")],
      ["随身清单", checklist.filter(item => item.status !== "tentative")]
    ]) {
      if (!items.length) continue;
      lists.append(node("h3", title));
      itemList(lists, items);
    }
    columns.append(lists);
  }
  if (columns.childElementCount) sheet.append(columns);
  if (notes.length) {
    const margin = node("div", "", "prep-notes");
    margin.append(node("h3", "旅途备注"));
    itemList(margin, notes);
    sheet.append(margin);
  }
  heading.append(sheet);
}

function nights(stay) {
  if (!stay.checkIn || !stay.checkOut) return "";
  const count = (Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 86400000;
  return count > 0 ? count + " 晚" : "";
}

function dateLabel(value) {
  const label = node("time", value.slice(5).replace("-", "."));
  label.dateTime = value;
  return label;
}

function ticketEndpoint(label, point) {
  const endpoint = node("div", "", "boarding-endpoint");
  endpoint.append(node("span", label, "boarding-label"));
  if (point.station || point.port) {
    endpoint.append(node("strong", point.stationLabel || point.station || point.port, "station-name"));
  } else {
    endpoint.append(node("strong", point.airport, "airport-code"));
  }
  endpoint.append(node("span", point.time || "时间未填写", "flight-time"));
  if (point.date) {
    const travelDate = node("time", date(point.date), "boarding-date");
    travelDate.dateTime = point.date;
    endpoint.append(travelDate);
  }
  return endpoint;
}

function boardingPass(leg) {
  const { mode } = leg;
  const isFlight = mode === "flight";
  const isFerry = mode === "ferry";
  const pass = node("article", "", "boarding-pass " + mode + "-ticket");
  pass.id = mode + "-" + leg.id;
  const face = node("div", "", "boarding-face");
  const band = node("div", "", "boarding-band");
  const ticketLabel = isFlight ? "登机牌" : [isFerry ? "船票" : "火车票", leg.direction].filter(Boolean).join(" · ");
  band.append(node("strong", ticketLabel));
  const service = isFlight ? [leg.airline, leg.flightNumber] : [leg.operator, isFerry ? leg.vessel : leg.trainNumber];
  text(band, "span", service.filter(Boolean).join(" · "));
  const route = node("div", "", "boarding-route");
  const icon = node("span", "→", "route-icon");
  icon.setAttribute("aria-hidden", "true");
  route.append(ticketEndpoint(isFlight ? "起飞" : "出发", leg.departure), icon, ticketEndpoint("抵达", leg.arrival));

  face.append(band, route);
  if (leg.departure.date) {
    const stubDate = dateLabel(leg.departure.date);
    stubDate.className = "boarding-stub";
    face.append(stubDate);
  }
  pass.append(face);
  return pass;
}

function stayDetails(stay) {
  const sleeve = node("div", "", "key-sleeve");
  const dates = node("div", "", "key-dates");
  for (const [label, value, position] of [["入住", stay.checkIn, "key-check-in"], ["退房", stay.checkOut, "key-check-out"]]) {
    if (!value) continue;
    const field = node("div", "", position);
    field.append(node("span", label, "card-kicker"), dateLabel(value));
    dates.append(field);
  }
  const stayMeta = node("div", "", "key-stay-meta");
  text(stayMeta, "span", stay.city);
  text(stayMeta, "strong", nights(stay), "key-nights");
  if (stayMeta.childElementCount) dates.append(stayMeta);
  if (dates.childElementCount) sleeve.append(dates);

  const location = node("div", "", "key-location");
  text(location, "address", stay.address, "key-address");
  if (stay.address) {
    const map = link("", "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(stay.name + " " + stay.address));
    map.className = "key-map-link";
    map.setAttribute("aria-label", "打开地图");
    map.title = "打开地图";
    location.append(map);
  }
  if (location.childElementCount) sleeve.append(location);
  return sleeve;
}

function roomKeys(stays) {
  const holder = node("div", "", "room-key");
  holder.id = "stays";
  holder.setAttribute("role", "region");
  holder.setAttribute("aria-label", "住宿");
  const stack = node("div", "", "key-cards");
  stack.setAttribute("role", "tablist");
  stack.setAttribute("aria-label", "选择住宿");
  stack.setAttribute("aria-orientation", "vertical");
  const panel = node("div");
  panel.id = "stay-details";
  panel.setAttribute("role", "tabpanel");
  panel.tabIndex = 0;
  const shell = node("div", "", "key-shell");
  const artwork = node("img", "", "key-art");
  artwork.src = "assets/room-key-sleeve.webp?v=6";
  artwork.alt = "";
  artwork.width = 1285;
  artwork.height = 499;
  shell.append(artwork);
  const tabs = stays.map((stay, index) => {
    const tab = node("button", "", index % 2 ? "key-face key-face-brick" : "key-face");
    tab.append(node("span", stay.name, "key-name"));
    tab.type = "button";
    tab.id = "stay-" + stay.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    return tab;
  });

  let motion = [];
  function show(tab) {
    tabs.forEach(card => card.setAttribute("aria-selected", String(card === tab)));
    panel.setAttribute("aria-labelledby", tab.id);
    shell.replaceChildren(artwork, stayDetails(stays[tabs.indexOf(tab)]));
  }

  function setTabStop(tab) {
    tabs.forEach(card => { card.tabIndex = card === tab ? 0 : -1; });
  }

  function select(tab, animate) {
    setTabStop(tab);
    if (tab === stack.lastElementChild && (animate || !motion.length)) return;

    motion.forEach(animation => animation.cancel());
    motion = [];
    stack.classList.remove("key-cards-moving");
    const shouldAnimate = animate && typeof tab.animate === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const previous = shouldAnimate
      ? Array.from(stack.children, card => [card, card.getBoundingClientRect()])
      : [];
    const focused = document.activeElement === tab;
    stack.append(tab);
    if (focused) tab.focus({ preventScroll: true });

    if (!shouldAnimate) {
      show(tab);
      return;
    }

    stack.classList.add("key-cards-moving");
    const animations = previous.map(([card, start]) => {
      const end = card.getBoundingClientRect();
      const x = start.left - end.left;
      const y = start.top - end.top;
      const frames = [{ transform: `translate(${x}px, ${y}px)` }];
      if (card === tab) {
        frames.push({ transform: `translate(${x}px, ${y - 7}px)`, offset: .24 });
      }
      frames.push({ transform: "none" });
      return card.animate(frames, { duration: 300, easing: "cubic-bezier(.22, .7, .3, 1)" });
    });
    motion = animations;
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (motion !== animations) return;
      motion = [];
      stack.classList.remove("key-cards-moving");
      show(tab);
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener("click", event => select(tab, event.isTrusted));
    tab.addEventListener("keydown", event => {
      const order = Array.from(stack.children);
      const index = order.indexOf(tab);
      let next;
      if (event.key === "ArrowDown") next = (index + 1) % order.length;
      else if (event.key === "ArrowUp") next = (index + order.length - 1) % order.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = order.length - 1;
      else return;
      event.preventDefault();
      setTabStop(order[next]);
      order[next].focus();
    });
  });
  stack.append(...tabs.slice(1), tabs[0]);
  panel.append(shell);
  holder.append(stack, panel);
  setTabStop(tabs[0]);
  show(tabs[0]);
  return holder;
}

function ticket(parent, id, label, caption, content) {
  const entry = node("details", "", "ticket");
  entry.id = id;
  entry.open = true;
  const summary = node("summary");
  const heading = node("span", "", "ticket-label");
  heading.append(node("strong", label));
  text(heading, "span", caption, "ticket-caption");
  summary.append(heading);
  entry.append(summary, content);
  parent.append(entry);
}

function openTripAnchor() {
  const id = location.hash.slice(1);
  const mode = legacyTicketGroups.get(id);
  const target = document.getElementById(id) || (mode && document.querySelector("#tickets ." + mode + "-ticket"));
  if (!target || !target.closest(".notebook")) return;
  if (target.matches(".key-face")) target.click();
  for (let ancestor = target; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
  }
  target.scrollIntoView();
}

window.addEventListener("hashchange", openTripAnchor);

function decorateCover(header, trip) {
  const artwork = assetUrl(trip.postcardArtwork);
  if (artwork) {
    const illustration = node("div", "", "cover-illustration");
    const image = node("img");
    image.src = artwork;
    image.alt = "";
    illustration.append(image);
    header.append(illustration);
    return;
  }
  const coverPhoto = photo(trip, trip.featuredPhotoIds?.[0]);
  if (coverPhoto) {
    coverPhoto.classList.add("postcard");
    header.append(coverPhoto);
  }
}

function renderHistory(main, { history, days }) {
  const timeline = section(main, "history", "摩洛哥王朝时间线");
  timeline.classList.add("history-sheet");
  const dayAnchors = new Map(days.map((day, index) => [day.date, "#day-" + (index + 1)]));
  const periods = node("ol", "", "history-periods");
  periods.setAttribute("role", "list");
  for (const period of history.periods) {
    const item = node("li", "", "history-period");
    const content = node("div", "", "history-period-content");
    const heading = node("h3", period.title);
    text(heading, "span", period.name, "history-period-name");
    content.append(heading);
    for (const [label, description] of [
      [period.architecture ? "时代简述" : "", period.summary],
      ["建筑特色", period.architecture]
    ]) {
      if (!description) continue;
      const paragraph = node("p", "", "history-context");
      text(paragraph, "strong", label, "history-context-label");
      paragraph.append(description);
      content.append(paragraph);
    }
    if (period.wikipedia) {
      const reference = link("维基百科（英文）", period.wikipedia);
      reference.className = "history-wikipedia";
      reference.setAttribute("aria-label", period.title + " · 维基百科（英文）");
      content.append(reference);
    }
    for (const visit of period.visits ?? []) {
      const stop = node("p", "", "history-stop");
      stop.append(node("strong", visit.title));
      const href = dayAnchors.get(visit.date);
      if (href) {
        const dayLink = link(Number(visit.date.slice(5, 7)) + "/" + Number(visit.date.slice(8)), href);
        dayLink.className = "history-date-link";
        dayLink.setAttribute("aria-label", "查看" + date(visit.date) + "行程");
        stop.append(dayLink);
      }
      text(stop, "span", visit.details, "history-stop-detail");
      content.append(stop);
    }
    item.append(node("span", period.range, "history-range"), content);
    periods.append(item);
  }
  timeline.append(periods);
  text(timeline, "p", history.note, "history-context history-note");

  if (history.sources?.length) {
    const sources = node("details", "", "history-sources");
    const links = node("ul");
    for (const source of history.sources) {
      const item = node("li");
      item.append(link(source.title, source.url));
      links.append(item);
    }
    sources.append(node("summary", "历史资料来源"), links);
    timeline.append(sources);
  }
}

function renderTrip(container, trip) {
  document.title = trip.title + " · 任意东西";
  const main = node("main", "", "notebook");
  const header = node("header", "", "notebook-cover");
  const title = node("div", "", "notebook-title");
  title.append(node("h1", trip.title));
  text(title, "p", dateRange(trip.dates?.start, trip.dates?.end), "date-stamp");
  text(title, "p", trip.places?.join(" · "), "cover-route");
  text(title, "p", trip.summary, "cover-summary");
  const hasHistory = Boolean(trip.history?.periods?.length);
  if (hasHistory) {
    const historyLink = link("王朝时间线 ↓", "#history");
    historyLink.className = "cover-history-link";
    title.append(historyLink);
  }
  header.append(title);
  decorateCover(header, trip);
  main.append(header);
  gallery(main, trip, trip.featuredPhotoIds, true);

  const layout = node("div", "", "trip-layout");
  const tickets = node("div", "", "trip-tickets");
  const transport = trip.transport ?? [];
  const legs = transport.filter(entry => entry.mode && entry.departure && entry.arrival);
  for (const [collection, mode] of legacyTicketGroups) {
    for (const leg of trip[collection] ?? []) {
      if (!legs.some(entry => entry.mode === mode && entry.id === leg.id)) legs.push({ ...leg, mode });
    }
  }
  legs.sort((a, b) => {
    const first = (a.departure.date || "9999-12-31") + "T" + (a.departure.time || "24:00");
    const second = (b.departure.date || "9999-12-31") + "T" + (b.departure.time || "24:00");
    return first.localeCompare(second);
  });
  const transportNotes = transport.filter(entry => !entry.mode);
  const transportInTicket = !legs.length && transportNotes.length;
  if (transportInTicket) {
    const content = node("div", "", "ticket-content");
    itemList(content, transportNotes);
    ticket(tickets, "transport", "交通", transportNotes.length + " 段", content);
  }

  if (legs.length) {
    const passes = node("div", "", "boarding-stack");
    passes.id = "tickets";
    passes.setAttribute("role", "region");
    passes.setAttribute("aria-label", "交通票券");
    passes.append(...legs.map(boardingPass));
    tickets.append(passes);
  }

  if (trip.stays?.length) tickets.append(roomKeys(trip.stays));

  if (tickets.childElementCount) layout.append(tickets);

  const plan = section(layout, "plan", "逐日行程");
  plan.firstElementChild.append(node("span", trip.days.length + " 天", "day-count"));
  trip.days.forEach((day, index) => {
    const dayNumber = index + 1;
    const entry = node("details", "", "day");
    entry.id = "day-" + dayNumber;
    const summary = node("summary");
    const heading = node("span", "", "day-label");
    const stamp = node(day.date ? "time" : "span", "", "day-stamp");
    if (day.date) {
      stamp.dateTime = day.date;
      const month = Number(day.date.slice(5, 7)) + " 月";
      const weekday = weekdayFormat.format(new Date(day.date + "T00:00:00Z"));
      stamp.append(node("span", month + " · " + weekday), node("b", day.date.slice(8)));
    } else {
      stamp.append(node("span", "旅行日"), node("b", String(dayNumber)));
    }
    heading.append(stamp, node("strong", day.title, "day-title"));
    text(heading, "span", day.mainCity || day.places?.[0], "day-city");
    summary.append(heading);
    const body = node("div", "", "day-body");
    text(body, "p", day.places?.join(" · "), "meta");
    itemList(body, day.activities, { transport: legs, timeline: true });
    if (day.notes) {
      const note = node("aside", "", "day-note");
      note.append(node("strong", "当天备注"), node("p", day.notes));
      body.append(note);
    }
    gallery(body, trip, day.photoIds);
    entry.append(summary, body);
    plan.append(entry);
  });

  main.append(layout);
  if (hasHistory) renderHistory(main, trip);
  preparation(main, trip, transportInTicket ? [] : transportNotes);
  container.replaceChildren(main);
  openTripAnchor();
}

try {
  const response = await fetch("./trips.json", { cache: "no-cache" });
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
