/* The 1962 listing: the vendored engine supplies Easter; the project's overlay supplies titles and classes. */
(function (root) {
  "use strict";
  const DAY = 86400000;
  const ORDINALS = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth",
    "Eleventh", "Twelfth", "Thirteenth", "Fourteenth", "Fifteenth", "Sixteenth", "Seventeenth", "Eighteenth",
    "Nineteenth", "Twentieth", "Twenty-first", "Twenty-second", "Twenty-third", "Twenty-fourth", "Twenty-fifth",
    "Twenty-sixth", "Twenty-seventh", "Twenty-eighth"];
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const PRE_LENT = ["", "Septuagesima Sunday", "Sexagesima Sunday", "Quinquagesima Sunday"];
  const EMBER = {3: "Ember Wednesday", 5: "Ember Friday", 6: "Ember Saturday"};
  const utc = (y, m, d) => Date.UTC(y, m - 1, d);
  const iso = time => new Date(time).toISOString().slice(0, 10);
  const parse = date => { const [y, m, d] = date.split("-").map(Number); return utc(y, m, d); };
  const weekday = time => new Date(time).getUTCDay();
  const nextSunday = time => time + (7 - weekday(time)) * DAY;
  const lastSundayOn = time => time - weekday(time) * DAY;
  const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const pad = n => String(n).padStart(2, "0");

  function engineEaster(resolve, year) {
    for (let time = utc(year, 3, 22); time <= utc(year, 4, 25); time += DAY) {
      if (weekday(time) === 0 && resolve(iso(time)).dayKey === "resurrexi") return time;
    }
    throw new Error("The calendar engine gave no Easter for " + year);
  }

  function ruledDate(rule, year) {
    if (rule === "holy-name") {
      for (let day = 2; day <= 5; day++) if (weekday(utc(year, 1, day)) === 0) return utc(year, 1, day);
      return utc(year, 1, 2);
    }
    if (rule === "holy-family") return nextSunday(utc(year, 1, 6));
    if (rule === "christ-king") return lastSundayOn(utc(year, 10, 31));
    if (rule === "sunday-octave-nativity") {
      return weekday(utc(year, 12, 25)) === 0 ? utc(year, 12, 30) : lastSundayOn(utc(year, 12, 31));
    }
    throw new Error("Unknown calendar rule: " + rule);
  }

  function temporalCycle(data, year, easter, advent) {
    const days = new Map();
    const anchors = {easter, advent};
    for (const entry of data.movable) days.set(anchors[entry.anchor] + entry.offset * DAY, {...entry, kind: "temporal"});
    const holyFamily = ruledDate("holy-family", year), septuagesima = easter - 63 * DAY;
    for (let time = holyFamily + 7 * DAY, n = 2; time < septuagesima; time += 7 * DAY, n++) {
      days.set(time, {key: "epiph-" + n, title: ORDINALS[n] + " Sunday after Epiphany",
        class: 2, colour: "green", ref: `Tempora/Epi${n}-0`, kind: "temporal"});
    }
    // Sundays after Pentecost past the 23rd take the Masses of the Sundays after Epiphany that
    // Septuagesima cut short, counting back so that the Sixth comes just before the Last Sunday.
    const lastSunday = advent - 7 * DAY, lastN = Math.round((lastSunday - easter) / DAY / 7) - 7;
    for (let time = easter + 63 * DAY, n = 2; time < advent; time += 7 * DAY, n++) {
      const last = time === lastSunday, resumed = !last && n > 23 ? Math.max(2, 6 - (lastN - 1 - n)) : 0;
      days.set(time, {key: last ? "pent-23" : resumed ? "epiph-" + resumed : "pent-" + n,
        title: last ? "Last Sunday after Pentecost" : ORDINALS[n] + " Sunday after Pentecost", class: 2, colour: "green",
        ref: last ? "Tempora/Pent24-0" : resumed ? `Tempora/Epi${resumed}-0` : `Tempora/Pent${pad(n)}-0`, kind: "temporal",
        ...(resumed ? {resumed: ORDINALS[resumed] + " Sunday after Epiphany"} : {})});
    }
    for (const entry of data.ruled) days.set(ruledDate(entry.rule, year), {...entry, kind: "temporal"});
    return days;
  }

  // A weekday with no Sunday or movable feast of its own, named and ranked by its season (1960 rubrics).
  function feria(time, year, easter, advent) {
    const dow = weekday(time), day = WEEKDAYS[dow], month = new Date(time).getUTCMonth() + 1;
    const date = new Date(time).getUTCDate(), fromEaster = Math.round((time - easter) / DAY);
    const make = (title, cls, colour, ref) => ({key: slug(title), title, class: cls, colour, ref, kind: "feria"});
    if (time >= advent && (month === 11 || date <= 23)) {
      const week = Math.floor((time - advent) / (7 * DAY)) + 1, ref = `Tempora/Adv${week}-${dow}`;
      if (week === 3 && EMBER[dow]) return make(EMBER[dow] + " of Advent", 2, "violet", ref);
      return make(`${day} of the ${ORDINALS[week]} Week of Advent`, month === 12 && date >= 17 ? 2 : 3, "violet", ref);
    }
    if (month === 12 && date >= 29) {
      return make(`${ORDINALS[date - 24]} Day within the Octave of the Nativity`, 2, "white", `Tempora/Nat${date}`);
    }
    if (month === 1 && date <= 5) return make("Weekday of Christmastide", 4, "white", `Tempora/Nat${pad(date)}`);
    if (month === 1 && date <= 12) return make("Weekday after the Epiphany", 4, "white", `Sancti/01-${pad(date)}`);
    if (fromEaster < -63) {
      const week = Math.floor((time - ruledDate("holy-family", year)) / (7 * DAY)) + 1;
      return make(`${day} after the ${ORDINALS[week]} Sunday after Epiphany`, 4, "green", `Tempora/Epi${week}-${dow}`);
    }
    if (fromEaster < -46) {
      const week = Math.floor((fromEaster + 63) / 7) + 1;
      return make(`${day} after ${PRE_LENT[week]}`, 4, "violet", `Tempora/Quadp${week}-${dow}`);
    }
    if (fromEaster < -42) return make(`${day} after Ash Wednesday`, 3, "violet", `Tempora/Quadp3-${dow}`);
    if (fromEaster < -14) {
      const week = Math.floor((fromEaster + 42) / 7) + 1, ref = `Tempora/Quad${week}-${dow}`;
      if (week === 1 && EMBER[dow]) return make(EMBER[dow] + " of Lent", 2, "violet", ref);
      return make(`${day} in the ${ORDINALS[week]} Week of Lent`, 3, "violet", ref);
    }
    if (fromEaster < -7) return make(`${day} in Passion Week`, 3, "violet", `Tempora/Quad5-${dow}`);
    if (fromEaster < 56) {
      const week = Math.floor(fromEaster / 7), ref = `Tempora/Pasc${week}-${dow}`;
      if (fromEaster === 36) return make("Rogation Monday", 4, "violet", ref);
      if (fromEaster === 38) return make("Vigil of the Ascension", 2, "white", ref);
      if (fromEaster > 39 && fromEaster < 42) return make(`${day} after the Ascension`, 4, "white", ref);
      if (week === 6) return make(`${day} after the Sunday after the Ascension`, 4, "white", ref);
      return make(`${day} after ${week === 1 ? "Low Sunday" : `the ${ORDINALS[week]} Sunday after Easter`}`, 4, "white", ref);
    }
    const week = Math.floor((fromEaster - 56) / 7) + 1;
    const last = time >= advent - 7 * DAY;
    const ref = last ? `Tempora/Pent24-${dow}` : week <= 23 ? `Tempora/Pent${pad(week)}-${dow}` : null;
    const thirdSeptember = nextSunday(utc(year, 9, 0)) + 14 * DAY;
    if (EMBER[dow] && time - thirdSeptember === dow * DAY) return make(EMBER[dow] + " in September", 2, "violet", ref);
    const after = week === 1 ? "Trinity Sunday" : last ? "the Last Sunday after Pentecost" : `the ${ORDINALS[week]} Sunday after Pentecost`;
    return make(`${day} after ${after}`, 4, "green", ref);
  }

  function fixedDate(entry, year) {
    const leap = new Date(utc(year, 2, 29)).getUTCMonth() === 1;
    const [month, day] = (leap && entry.leap_date || entry.date).split("-").map(Number);
    const time = utc(year, month, day);
    return entry.if_sunday_add_days && weekday(time) === 0 ? time + entry.if_sunday_add_days * DAY : time;
  }

  // The order of precedence within a class (1960 Code of Rubrics, n. 91), lower first.
  function order(entry, sunday) {
    const temporal = entry.kind !== "sanctoral";
    if (entry.class === 1) {
      if (entry.privileged) return 0;
      if (temporal && !sunday) return 2;
      if (entry.lord) return 3;
      if (entry.outranks_class_one_sunday) return 4;
      return temporal ? 5 : 10;
    }
    if (entry.class === 2) {
      if (entry.lord) return 1;
      if (temporal && sunday) return 2;
      if (!temporal && !entry.vigil) return 3;
      if (entry.kind === "feria" && entry.ref && entry.ref.startsWith("Tempora/Nat")) return 4;
      return temporal ? 5 : 6;
    }
    if (entry.class === 3) {
      if (entry.kind === "feria" && entry.colour === "violet" && !/Advent/.test(entry.title)) return 1;
      if (!temporal && !entry.vigil) return 2;
      return temporal ? 3 : 4;
    }
    return temporal ? 1 : 2;
  }

  const observance = (entry, time) => ({date: iso(time), key: entry.key, title: entry.title, class: entry.class,
    colour: entry.colour, ref: entry.ref || null, kind: entry.kind, sunday: weekday(time) === 0, also: [],
    ...(entry.resumed ? {resumed: entry.resumed} : {})});
  const mention = entry => ({key: entry.key, title: entry.title, class: entry.class, ref: entry.ref || null});
  const SATURDAY_OF_OUR_LADY = {key: "saturday-our-lady", title: "Saturday of Our Lady", class: 4, colour: "white",
    ref: "Commune/C10", kind: "feria"};

  function sanctoralByDate(data, year) {
    const byTime = new Map();
    const fixed = data.fixed.map(entry => ({...entry, kind: "sanctoral"}));
    const rest = (data.sanctoral || []).map(entry => ({...entry, kind: "sanctoral"}));
    for (const entry of [...fixed, ...rest]) {
      const time = fixedDate(entry, year);
      if (!byTime.has(time)) byTime.set(time, []);
      byTime.get(time).push(entry);
    }
    return byTime;
  }

  function decide(time, candidates) {
    const sunday = weekday(time) === 0;
    const present = candidates.filter(entry => !(entry.vigil && sunday && !entry.privileged));
    present.sort((a, b) => a.class - b.class || order(a, sunday) - order(b, sunday));
    return present;
  }

  function buildYear(resolve, data, year) {
    const easter = engineEaster(resolve, year);
    const advent = lastSundayOn(utc(year, 12, 3));
    const temporal = temporalCycle(data, year, easter, advent);
    const sanctoral = sanctoralByDate(data, year);
    const winners = new Map(), displaced = [];
    for (let time = utc(year, 1, 1); time <= utc(year, 12, 31); time += DAY) {
      const base = temporal.get(time) || feria(time, year, easter, advent);
      const ranked = decide(time, [base, ...(sanctoral.get(time) || [])]);
      let won = ranked[0];
      if (won.kind === "feria" && won.class === 4 && weekday(time) === 6) won = SATURDAY_OF_OUR_LADY;
      const item = observance(won, time);
      for (const other of ranked.slice(1)) {
        if (other.class === 1 && other.kind === "sanctoral" && !other.vigil) displaced.push({feast: other, time});
        else if (!(other.kind === "feria" && other.class === 4)) item.also.push(mention(other));
      }
      winners.set(time, item);
    }
    // An impeded class I feast moves to the next day that is not of class I or II.
    displaced.sort((a, b) => (b.feast.transfer_priority || 0) - (a.feast.transfer_priority || 0) || a.time - b.time);
    for (const {feast, time} of displaced) {
      let target = time + DAY;
      while (winners.has(target) && winners.get(target).class <= 2) target += DAY;
      const moved = observance(feast, target);
      moved.transferred_from = iso(time);
      const previous = winners.get(target);
      if (previous && !(previous.kind === "feria" && previous.class === 4)) moved.also.push(mention(previous), ...previous.also);
      else if (previous) moved.also.push(...previous.also);
      winners.set(target, moved);
    }
    const observances = [...winners.keys()].sort((a, b) => a - b).filter(time => new Date(time).getUTCFullYear() === year)
      .map(time => winners.get(time));
    return {year, easter: iso(easter), advent: iso(advent), observances,
      byDate: new Map(observances.map(item => [item.date, item]))};
  }

  // The engine labels fixed feasts inconsistently, so the season name comes from the year's anchors.
  function seasonLabel(listing, date) {
    const time = parse(date), year = listing.year, easter = parse(listing.easter), advent = parse(listing.advent);
    const fromEaster = Math.round((time - easter) / DAY);
    if (time >= utc(year, 12, 25) || time <= utc(year, 1, 13)) return "Christmastide";
    if (time >= advent) return "Advent";
    if (fromEaster < -63) return "Time after Epiphany";
    if (fromEaster < -46) return "Septuagesima";
    if (fromEaster < -14) return "Lent";
    if (fromEaster < 0) return "Passiontide";
    return fromEaster <= 55 ? "Eastertide" : "Time after Pentecost";
  }

  // The season list follows the label shown, so a heading never names one season over another's sermons.
  const SEASON_KEYS = {Advent: "season-advent", Christmastide: "season-christmas", Lent: "season-lent", Passiontide: "season-lent"};

  function dayInfo(resolve, data, listing, date) {
    const item = listing.byDate.get(date) || null;
    const keys = item ? [item.key, ...item.also.map(other => other.key)] : [];
    const seen = new Set(), exact = [];
    for (const key of keys) for (const sermon of data.sermons["dayKey:" + key] || []) {
      if (!seen.has(sermon.id)) { seen.add(sermon.id); exact.push(sermon); }
    }
    const season = seasonLabel(listing, date);
    const seasonal = (data.sermons["seasonKey:" + SEASON_KEYS[season]] || []).filter(sermon => !seen.has(sermon.id));
    return {date, observance: item, season, exact, seasonal,
      chant: `${data.chant_url}?date=${date}&cal=1962`};
  }

  const MODERN_SEASONS = {advent: "Advent", christmas: "Christmas Time", lent: "Lent", triduum: "The Paschal Triduum",
    "triduum-aliturgical": "The Paschal Triduum", easter: "Easter Time", ordinary: "Ordinary Time"};

  // The modern calendar's day: only sermons for feasts on the shared allowlist, joined by the modern dayKey.
  function modernDayInfo(resolveModern, data, date) {
    const day = resolveModern(date), allow = (data.modern && data.modern.allow) || {};
    const excluded = new Set(data.modern?.exclude_sermons);
    const seen = new Set(), exact = [], shared = Boolean(day.dayKey) && Object.values(allow).includes(day.dayKey);
    for (const [key, modernKey] of Object.entries(allow)) {
      if (!day.dayKey || modernKey !== day.dayKey) continue;
      for (const sermon of data.sermons["dayKey:" + key] || []) {
        if (!excluded.has(sermon.id) && !seen.has(sermon.id)) { seen.add(sermon.id); exact.push(sermon); }
      }
    }
    const season = MODERN_SEASONS[day.season] || "";
    const seasonal = (data.sermons["seasonKey:" + day.seasonKey] || []).filter(sermon =>
      !excluded.has(sermon.id) && !seen.has(sermon.id));
    return {date, observance: {key: day.dayKey, title: day.title, colour: day.color || "none", sunday: day.isSunday,
      shared}, season, exact, seasonal, chant: `${data.chant_url}?date=${date}`};
  }

  const weekOf = date => { const start = lastSundayOn(parse(date));
    return Array.from({length: 7}, (_, i) => iso(start + i * DAY)); };

  // The dates of a month's grid: whole weeks from the Sunday on or before the 1st to the Saturday after the last day.
  function monthGrid(year, month) {
    const first = utc(year, month, 1), last = utc(year, month + 1, 0);
    const start = lastSundayOn(first), end = last + (6 - weekday(last)) * DAY;
    const dates = [];
    for (let time = start; time <= end; time += DAY) dates.push(iso(time));
    return dates;
  }

  // The first date on or after fromDate whose listing carries the key, as the day's observance or under "also".
  function nextOccurrence(resolve, data, key, fromDate) {
    const start = Number(fromDate.slice(0, 4));
    for (let year = start; year < start + 12; year++) {
      for (const item of buildYear(resolve, data, year).observances) {
        if (item.date < fromDate) continue;
        const entry = item.key === key ? item : item.also.find(other => other.key === key);
        if (entry) return {date: item.date, title: entry.title, observance: item};
      }
    }
    return null;
  }

  const api = {buildYear, dayInfo, modernDayInfo, nextOccurrence, weekOf, monthGrid, iso, parse};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LibraryCalendar = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
