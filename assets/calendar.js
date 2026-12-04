/* Renders calendar.html from the overlay data, the pinned engine and calendar-core.js. */
(function () {
  "use strict";
  const core = window.LibraryCalendar, data = window.LibraryCalendarData, resolve = window.RESOLVE_DAY_1962;
  const resolveModern = window.RESOLVE_DAY_MODERN;
  const card = document.getElementById("day-card"), heading = document.getElementById("view-heading");
  const grid = document.getElementById("month-grid"), viewSwitch = document.getElementById("view-switch");
  const panels = {week: document.getElementById("week-view"), month: document.getElementById("month-view"),
    year: document.getElementById("year-view")};
  if (!core || !data || !resolve || !card) return;
  const CLASS_NAMES = {1: "Class I", 2: "Class II", 3: "Class III", 4: "Class IV"};
  const years = new Map();
  const now = new Date();
  const today = core.iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  let selected = today;
  // "1962" or "modern"; the URL wins over the reader's last choice.
  const stored = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const remember = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ } };
  const requestedCal = new URLSearchParams(location.search).get("cal");
  let version = resolveModern && (requestedCal || stored("calendar-version")) === "modern" ? "modern" : "1962";
  const modern = () => version === "modern";
  let view = Object.hasOwn(panels, stored("calendar-view") || "") ? stored("calendar-view") : "month";

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
      if (name === "text") node.textContent = value;
      else if (value !== null && value !== undefined) node.setAttribute(name, value);
    }
    node.append(...children.filter(Boolean));
    return node;
  }
  const listing = year => {
    if (!years.has(year)) years.set(year, core.buildYear(resolve, data, year));
    return years.get(year);
  };
  const format = (date, options) => new Date(core.parse(date)).toLocaleDateString("en-US", {timeZone: "UTC", ...options});
  const longDate = date => format(date, {weekday: "long", month: "long", day: "numeric", year: "numeric"});
  const yearOf = date => Number(date.slice(0, 4));
  const yearDates = year => Array.from({length: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000},
    (_, i) => core.iso(Date.UTC(year, 0, 1) + i * 86400000));
  const validDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const year = yearOf(value);
    return year >= 1900 && year <= 2199 && core.iso(core.parse(value)) === value;
  };
  const info = date => modern() ? core.modernDayInfo(resolveModern, data, date)
    : core.dayInfo(resolve, data, listing(yearOf(date)), date);

  function sermonList(sermons, showAuthor = true) {
    return el("ul", {class: "calendar-sermons"}, ...sermons.map(sermon => el("li", null,
      el("a", {href: sermon.url, text: sermon.title}),
      showAuthor ? el("span", {class: "muted", text: " · " + sermon.author}) : null)));
  }

  function sermonGroups(sermons) {
    if (sermons.length < Number(card.dataset.groupMin)) return sermonList(sermons);
    const visible = Number(card.dataset.groupVisible);
    const authors = new Map();
    for (const sermon of sermons) {
      if (!authors.has(sermon.author)) authors.set(sermon.author, []);
      authors.get(sermon.author).push(sermon);
    }
    const names = [...authors.keys()].sort((a, b) => a.localeCompare(b, "en", {sensitivity: "base"}) || a.localeCompare(b, "en"));
    return el("div", {class: "calendar-sermon-groups"}, ...names.map(author => {
      const works = authors.get(author);
      const extra = works.length - visible;
      return el("section", {class: "browse-group"},
        el("h4", {text: author + " "}, el("span", {class: "muted", text: "· " + sermonCount(works.length)})),
        sermonList(works.slice(0, visible), false),
        extra > 0 ? el("details", {class: "more-sermons"},
          el("summary", {text: "Show " + extra + (extra === 1 ? " more sermon" : " more sermons")}),
          sermonList(works.slice(visible), false)) : null);
    }));
  }

  const sermonCount = count => count + (count === 1 ? " sermon" : " sermons");

  function renderCard() {
    const day = info(selected), item = day.observance;
    const body = [el("p", {class: "eyebrow", text: (selected === today ? "Today · " : "") + longDate(selected)}),
      el("h2", {text: item.title})];
    const colour = item && item.colour && item.colour !== "none" ? item.colour[0].toUpperCase() + item.colour.slice(1) : "";
    const facts = [item && CLASS_NAMES[item.class], day.season, colour].filter(Boolean).join(" · ");
    if (facts) body.push(el("p", {class: "muted", text: facts}));
    if (item && item.resumed) body.push(el("p", {text: `The ${item.title} takes the Mass of the ${item.resumed}. When Easter comes early, ` +
      "Septuagesima cuts the Sundays after Epiphany short, and the ones left over are said here, before the Last Sunday " +
      "after Pentecost. The sermons below were written for that Mass."}));
    if (item && item.transferred_from) body.push(el("p", {text: "Transferred from " + format(item.transferred_from, {month: "long", day: "numeric"}) + "."}));
    if (item && item.also && item.also.length) body.push(el("p", {text: "Also today: " + item.also.map(other => other.title).join("; ") + "."}));
    if (day.exact.length) body.push(el("h3", {text: "Sermons for this day"}), sermonGroups(day.exact));
    else body.push(el("p", {text: day.seasonal.length ? "The library has no sermon specific to this day." : "The library has no sermon for this day."}));
    // The season's sermons are the same for weeks on end, so they stay folded when the day has its own.
    if (day.seasonal.length) body.push(el("details", {class: "season-sermons", open: day.exact.length ? null : ""},
      el("summary", null, el("h3", {text: "Sermons for " + day.season}), el("span", {class: "muted", text: " · " + sermonCount(day.seasonal.length)})),
      sermonGroups(day.seasonal)));
    body.push(el("p", {class: "calendar-chant"}, el("a", {href: day.chant, text: "Chant for this day"})));
    card.dataset.colour = item ? item.colour : "none";
    card.replaceChildren(...body);
  }

  function dayRows(items) {
    return el("ul", {class: "calendar-rows"}, ...items.map(item => {
      const count = info(item.date).exact.length;
      const button = el("button", {type: "button", "data-colour": item.colour,
        "aria-pressed": String(item.date === selected), "aria-current": item.date === today ? "date" : null},
        el("span", {class: "row-date", text: format(item.date, view === "week" ? {weekday: "short", month: "short", day: "numeric"} : {month: "short", day: "numeric"})}),
        el("span", {class: "row-title", text: item.title}),
        el("span", {class: "muted", text: [item.date === today && "Today", item.resumed && "Mass of the " + item.resumed, CLASS_NAMES[item.class], count ? sermonCount(count) : ""].filter(Boolean).join(" · ")}));
      button.addEventListener("click", () => { select(item.date); card.focus(); card.scrollIntoView({block: "start"}); });
      return el("li", null, button);
    }));
  }

  function renderWeek() {
    const dates = core.weekOf(selected);
    heading.textContent = "Week of " + format(dates[0], {month: "long", day: "numeric", year: "numeric"});
    panels.week.replaceChildren(dayRows(dates.map(date => ({...info(date).observance, date}))));
  }

  function renderYear() {
    const year = yearOf(selected);
    heading.textContent = (modern() ? "Sundays and shared feasts, " : "Sundays and principal feasts, ") + year;
    const listed = new Map();
    if (!modern()) for (const item of listing(year).observances) {
      if (item.class <= 2) listed.set(item.date, [...(listed.get(item.date) || []), item]);
    }
    const groups = [];
    for (const date of yearDates(year)) {
      const day = info(date), season = day.season || "The year";
      if (!groups.length || groups[groups.length - 1].season !== season) groups.push({season, start: date, items: [], sermons: new Set()});
      const group = groups[groups.length - 1];
      group.end = date;
      const items = !modern() ? listed.get(date) || []
        : day.observance.sunday || day.observance.shared || day.exact.length ? [{...day.observance, date}] : [];
      group.items.push(...items);
      if (items.length) for (const sermon of day.exact) group.sermons.add(sermon.id);
    }
    const short = date => format(date, {month: "short", day: "numeric"});
    panels.year.replaceChildren(...groups.filter(group => group.items.length).map(group =>
      el("details", {class: "year-season", open: group.start <= selected && selected <= group.end ? "" : null},
        el("summary", null, el("h3", {text: group.season}),
          el("span", {class: "season-dates", text: group.start === group.end ? short(group.start) : short(group.start) + " – " + short(group.end)}),
          el("span", {class: "season-count", text: group.items.length + (group.items.length === 1 ? " day listed" : " days listed") +
            (group.sermons.size ? " · " + sermonCount(group.sermons.size) : "")})),
        dayRows(group.items))));
  }

  function renderMonth() {
    const year = yearOf(selected), month = Number(selected.slice(5, 7));
    heading.textContent = format(selected, {month: "long", year: "numeric"});
    const dates = core.monthGrid(year, month), rows = [];
    for (let i = 0; i < dates.length; i += 7) rows.push(dates.slice(i, i + 7));
    const names = core.weekOf(dates[0]).map(date => el("th", {scope: "col", abbr: format(date, {weekday: "long"}),
      text: format(date, {weekday: "short"})}));
    grid.replaceChildren(el("caption", {class: "visually-hidden", text: "Days of " + heading.textContent}),
      el("thead", null, el("tr", null, ...names)),
      el("tbody", null, ...rows.map(week => el("tr", null, ...week.map(date => {
        const day = info(date), item = day.observance, count = day.exact.length;
        const button = el("button", {type: "button", "data-colour": item.colour,
          class: Number(date.slice(5, 7)) === month ? null : "outside",
          "aria-pressed": String(date === selected), "aria-current": date === today ? "date" : null,
          "aria-label": `${longDate(date)}: ${item.title}` + (item.resumed ? `, Mass of the ${item.resumed}` : "") + (CLASS_NAMES[item.class] ? `, ${CLASS_NAMES[item.class]}` : "") +
            (count ? `, ${count} sermon${count === 1 ? "" : "s"}` : "")},
        el("span", {class: "month-day", text: format(date, {day: "numeric"})},
          count ? el("span", {class: "month-mark", "aria-hidden": "true", text: " •"}) : null),
        el("span", {class: "month-title", text: item.title}),
        count ? el("span", {class: "month-count", text: `${count} sermon${count === 1 ? "" : "s"}`}) : null);
        button.addEventListener("click", () => {
          select(date);
          // Once the day card has scrolled away, a tap would seem to do nothing.
          if (card.getBoundingClientRect().top < 0) { card.focus(); card.scrollIntoView({block: "start"}); }
          else grid.querySelector("[aria-pressed=true]").focus({preventScroll: true});
        });
        return el("td", null, button);
      })))));
  }

  const title = document.getElementById("calendar-title"), switcher = document.querySelector(".intro .calendar-switch");
  function renderVersion() {
    title.textContent = modern() ? "The modern calendar" : "The 1962 calendar";
    document.title = document.title.replace(/^The (1962|modern) calendar/, title.textContent);
    for (const note of document.querySelectorAll(".calendar-note")) note.hidden = note.dataset.cal !== version;
    for (const button of switcher.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.cal === version));
  }
  function renderView() {
    for (const [name, panel] of Object.entries(panels)) panel.hidden = name !== view;
    for (const button of viewSwitch.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.view === view));
    ({week: renderWeek, month: renderMonth, year: renderYear})[view]();
  }
  function render() {
    // The day card changes height with the day; keep what the reader is clicking where it was.
    const before = viewSwitch.getBoundingClientRect().top;
    renderVersion(); renderCard(); renderView();
    if (window.scrollY > 0) window.scrollBy(0, viewSwitch.getBoundingClientRect().top - before);
  }
  function select(date) {
    selected = date;
    const params = new URLSearchParams(location.search);
    if (date === today) params.delete("date"); else params.set("date", date);
    if (modern()) params.set("cal", "modern"); else params.delete("cal");
    const query = params.toString();
    history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
    render();
  }
  function step(delta) {
    const date = new Date(core.parse(view === "week" ? selected : view === "month" ? selected.slice(0, 8) + "01" : yearOf(selected) + "-01-01"));
    if (view === "week") date.setUTCDate(date.getUTCDate() + 7 * delta);
    else if (view === "month") date.setUTCMonth(date.getUTCMonth() + delta);
    else date.setUTCFullYear(date.getUTCFullYear() + delta);
    const target = core.iso(date.getTime());
    if (validDate(target)) select(target);
  }
  document.getElementById("go-previous").addEventListener("click", () => step(-1));
  document.getElementById("go-next").addEventListener("click", () => step(1));
  document.getElementById("go-today").addEventListener("click", () => select(today));
  for (const button of viewSwitch.querySelectorAll("button")) button.addEventListener("click", () => {
    view = button.dataset.view;
    remember("calendar-view", view);
    renderView();
  });
  const requested = new URLSearchParams(location.search).get("date");
  if (validDate(requested)) selected = requested;
  if (resolveModern) {
    switcher.hidden = false;
    for (const button of switcher.querySelectorAll("button")) button.addEventListener("click", () => {
      if (button.dataset.cal === version) return;
      version = button.dataset.cal;
      remember("calendar-version", version);
      select(selected);
    });
  }
  document.getElementById("calendar-app").hidden = false;
  render();
})();
