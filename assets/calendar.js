/* Renders calendar.html from the overlay data, the pinned engine and calendar-core.js. */
(function () {
  "use strict";
  const core = window.LibraryCalendar, data = window.LibraryCalendarData, resolve = window.RESOLVE_DAY_1962;
  const resolveModern = window.RESOLVE_DAY_MODERN;
  const card = document.getElementById("day-card"), strip = document.getElementById("week-strip");
  const list = document.getElementById("year-list"), heading = document.getElementById("year-heading");
  const grid = document.getElementById("month-grid"), monthHeading = document.getElementById("month-heading");
  if (!core || !data || !resolve || !card) return;
  const CLASS_NAMES = {1: "Class I", 2: "Class II", 3: "Class III", 4: "Class IV"};
  const years = new Map();
  const now = new Date();
  const today = core.iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  let selected = today;
  // "1962" or "modern"; the URL wins over the reader's last choice.
  const stored = () => { try { return localStorage.getItem("calendar-version"); } catch (e) { return null; } };
  const remember = value => { try { localStorage.setItem("calendar-version", value); } catch (e) { /* storage blocked */ } };
  const requestedCal = new URLSearchParams(location.search).get("cal");
  let version = resolveModern && (requestedCal || stored()) === "modern" ? "modern" : "1962";
  const modern = () => version === "modern";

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

  function sermonList(sermons) {
    return el("ul", {class: "calendar-sermons"}, ...sermons.map(sermon => el("li", null,
      el("a", {href: sermon.url, text: sermon.title}), el("span", {class: "muted", text: " · " + sermon.author}))));
  }

  function renderCard() {
    const day = info(selected), item = day.observance;
    const body = [el("p", {class: "eyebrow", text: (selected === today ? "Today · " : "") + longDate(selected)}),
      el("h2", {text: item.title})];
    const facts = [item && CLASS_NAMES[item.class], day.season].filter(Boolean).join(" · ");
    if (facts) body.push(el("p", {class: "muted", text: facts}));
    if (item && item.resumed) body.push(el("p", {text: `The ${item.title} takes the Mass of the ${item.resumed}. When Easter comes early, ` +
      "Septuagesima cuts the Sundays after Epiphany short, and the ones left over are said here, before the Last Sunday " +
      "after Pentecost. The sermons below were written for that Mass."}));
    if (item && item.transferred_from) body.push(el("p", {text: "Transferred from " + format(item.transferred_from, {month: "long", day: "numeric"}) + "."}));
    if (item && item.also && item.also.length) body.push(el("p", {text: "Also today: " + item.also.map(other => other.title).join("; ") + "."}));
    if (day.exact.length) body.push(el("h3", {text: "Sermons for this day"}), sermonList(day.exact));
    else body.push(el("p", {text: day.seasonal.length ? "The library has no sermon specific to this day." : "The library has no sermon for this day."}));
    if (day.seasonal.length) body.push(el("h3", {text: "Sermons for " + day.season}), sermonList(day.seasonal));
    body.push(el("p", {class: "calendar-chant"}, el("a", {href: day.chant, text: "Chant for this day"})));
    card.dataset.colour = item ? item.colour : "none";
    card.replaceChildren(...body);
  }

  function renderWeek() {
    strip.replaceChildren(...core.weekOf(selected).map(date => {
      const item = info(date).observance;
      const button = el("button", {type: "button", "data-date": date, "data-colour": item ? item.colour : "none",
        "aria-pressed": String(date === selected), "aria-current": date === today ? "date" : null,
        "aria-label": longDate(date) + (item ? ": " + item.title + (item.resumed ? ", Mass of the " + item.resumed : "") : "")},
      el("span", {class: "week-name", text: format(date, {weekday: "short"})}), el("span", {class: "week-day", text: format(date, {day: "numeric"})}));
      button.addEventListener("click", () => select(date));
      return button;
    }));
  }

  function renderYear() {
    const year = yearOf(selected);
    heading.textContent = (modern() ? "Sundays and shared feasts, " : "Sundays and principal feasts, ") + year;
    const groups = [];
    const days = modern()
      ? yearDates(year).map(date => info(date))
        .filter(day => day.observance.sunday || day.observance.shared || day.exact.length).map(day => ({...day.observance, date: day.date}))
      : listing(year).observances.filter(day => day.class <= 2);
    for (const item of days) {
      const season = info(item.date).season || "The year";
      if (!groups.length || groups[groups.length - 1].season !== season) groups.push({season, items: []});
      groups[groups.length - 1].items.push(item);
    }
    list.replaceChildren(...groups.map(group => el("section", {class: "index-group"}, el("h3", {text: group.season}),
      el("ul", {class: "calendar-year"}, ...group.items.map(item => {
        const count = info(item.date).exact.length;
        const button = el("button", {type: "button", "data-colour": item.colour, "aria-current": item.date === selected ? "true" : null},
          el("span", {class: "year-date", text: format(item.date, {month: "short", day: "numeric"})}),
          el("span", {class: "year-title", text: item.title}),
          el("span", {class: "muted", text: [item.resumed && "Mass of the " + item.resumed, CLASS_NAMES[item.class], count ? `${count} sermon${count === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ")}));
        button.addEventListener("click", () => { select(item.date); card.focus(); card.scrollIntoView({block: "start"}); });
        return el("li", null, button);
      })))));
  }

  function renderMonth() {
    const year = yearOf(selected), month = Number(selected.slice(5, 7));
    monthHeading.textContent = format(selected, {month: "long", year: "numeric"});
    const dates = core.monthGrid(year, month), rows = [];
    for (let i = 0; i < dates.length; i += 7) rows.push(dates.slice(i, i + 7));
    const names = core.weekOf(dates[0]).map(date => el("th", {scope: "col", abbr: format(date, {weekday: "long"}),
      text: format(date, {weekday: "short"})}));
    grid.replaceChildren(el("caption", {class: "visually-hidden", text: "Days of " + monthHeading.textContent}),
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
        button.addEventListener("click", () => select(date));
        return el("td", null, button);
      })))));
  }

  const title = document.getElementById("calendar-title"), switcher = document.querySelector(".calendar-switch");
  function renderVersion() {
    title.textContent = modern() ? "The modern calendar" : "The 1962 calendar";
    document.title = document.title.replace(/^The (1962|modern) calendar/, title.textContent);
    for (const note of document.querySelectorAll(".intro p[data-cal]")) note.hidden = note.dataset.cal !== version;
    for (const button of switcher.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.cal === version));
  }
  function render() { renderVersion(); renderCard(); renderWeek(); renderMonth(); renderYear(); }
  function select(date) {
    selected = date;
    const params = new URLSearchParams(location.search);
    if (date === today) params.delete("date"); else params.set("date", date);
    if (modern()) params.set("cal", "modern"); else params.delete("cal");
    const query = params.toString();
    history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
    render();
  }
  const shiftYear = delta => {
    const year = yearOf(selected) + delta;
    if (year >= 1900 && year <= 2199) select(`${year}-01-01`);
  };
  document.getElementById("previous-year").addEventListener("click", () => shiftYear(-1));
  document.getElementById("next-year").addEventListener("click", () => shiftYear(1));
  document.getElementById("go-today").addEventListener("click", () => select(today));
  const shiftMonth = delta => {
    const date = new Date(core.parse(selected.slice(0, 8) + "01"));
    date.setUTCMonth(date.getUTCMonth() + delta);
    const target = core.iso(date.getTime());
    if (validDate(target)) select(target);
  };
  document.getElementById("previous-month").addEventListener("click", () => shiftMonth(-1));
  document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));
  const requested = new URLSearchParams(location.search).get("date");
  if (validDate(requested)) selected = requested;
  if (resolveModern) {
    switcher.hidden = false;
    for (const button of switcher.querySelectorAll("button")) button.addEventListener("click", () => {
      if (button.dataset.cal === version) return;
      version = button.dataset.cal;
      remember(version);
      select(selected);
    });
  }
  document.getElementById("calendar-app").hidden = false;
  render();
})();
