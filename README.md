# <span lang="la">Sermones per annum</span>

**Read the library: <https://financeprofessormckee.github.io/Liturgical-Sermons/>**

<span lang="la">Sermones per annum</span> is a small library of historical Catholic sermons for
the feasts and seasons of the liturgical year. Each sermon is given in English
and, for translated sermons, beside its original text, with notes,
Scripture references and a citation of the printed edition from which it was taken.

The collection is meant for devotional readers who want to read these sermons in
English, and for students and researchers who want to see what the source actually
says. It is a personal project, begun as a pilot and intended to grow.

## Scope

The library collects sermons by Catholic preachers, chiefly from about AD 1000
to 1920. Preference is given to Saints, Blesseds, Venerables and Servants of God,
and to clergy in good standing with the Church, and modest preference to sermons
that have no accessible English translation. Selection is described in the
[editorial policy](EDITORIAL_POLICY.md#scope-and-selection).

## The collection at present

273 sermons by 8 authors. 240 are translated from French, Italian, Latin. 33 are English originals.

| Author | Sermons | Original language | Period |
| --- | --- | --- | --- |
| Aelred of Rievaulx | 25 | Latin | 12th century |
| Bernard of Clairvaux | 27 | Latin | 12th century |
| Guerric of Igny | 55 | Latin | 12th century |
| Isaac of Stella | 42 | Latin | 12th century |
| Louis Bourdaloue | 28 | French | 17th–18th century |
| Alphonsus de Liguori | 52 | Italian | 18th century |
| Jean-Baptiste Massillon | 11 | French | 18th century |
| John Henry Newman | 33 | English | 19th century |

The machine-readable [catalog.json](catalog.json) lists every sermon with its
author, date, language, occasion, topics, Scripture references, source edition and
the review status of its English text. It is generated with the site and is the
place to look for current figures.

## Reading the sermons

- **Reading (English).** The English text alone, with the notes closed. For an
  English original such as Newman, the sermon as printed.
- **Scholar.** The original and the English in aligned paragraphs, with the page
  or column of the printed edition in the margin and the notes open. Translated
  sermons can also be shown in the original only.
- **Notes.** Numbered notes explain Scripture references, difficult readings and
  printed anomalies, and link back to the passage they annotate. References the
  edition leaves uncited are marked as added by the editors.
- **Listening.** Some sermons have a [LibriVox](https://librivox.org/) recording read
  by a volunteer. The player names the reader and the English version being read, and
  links to the MP3. The audio streams from the Internet Archive when you press play,
  so it needs an internet connection.
- **Edition and translation.** Each sermon gives its full citation, a link to the
  digitized edition, the date of the book and the approximate date of the sermon.
- **Browsing.** The library can be filtered by author, century, original language,
  historical occasion, topic and the traditional (1962) calendar. The collections
  pages gather the sermons for each day and season.
- **Calendar.** The calendar page gives each day of the 1962 calendar and the sermons
  for it, by week, month or year, with a switch to the modern calendar for the feasts
  the two share.
- **Search.** Search covers the original and English texts, the introductions,
  notes and Scripture references. Accents and capitals are ignored.
- **Permanent links.** Every paragraph and note has its own link.

Light and dark themes are available. The site has no accounts, no tracking and no
analytics.

![Guerric of Igny, Nativity Sermon I, in Scholar mode: the Latin and English in aligned paragraphs, with the column numbers of the 1879 edition in the margin](docs/scholar-mode.jpg)

## Sources and method

The texts are transcribed from printed editions in the public domain in the United
States, checked against page images of those editions, and cited by volume and
page or column. Historical spelling is kept, and printed errors are noted rather
than silently corrected.

Each AI translation has a separate AI review against the original. Some sermons
also offer a historical translation checked with AI assistance. That version
opens by default, and readers can switch to the modern English. Translation
notes explain omissions and differences between editions. **No human language
review has occurred.** [Editorial policy](EDITORIAL_POLICY.md)

## Using the site locally

The site is static HTML, CSS and JavaScript with no build step in this repository.
Open `index.html` in a browser, keeping the `assets/` and `sermons/` folders beside
it; search and filters work from the file system. Alternatively:

```
python -m http.server 8000
```

and visit <http://localhost:8000/>.

The pages, `catalog.json` and the search index are generated from structured
records in a separate authoring project and copied here. Edits made directly to
the generated files are overwritten at the next update; see
[CONTRIBUTING.md](CONTRIBUTING.md).

## Plans

More sermons and more authors will be added, including complete cycles where
the editions allow. The calendar links to the day's chant on
[Chant of the Day](https://github.com/financeprofessormckee/Chant-Of-The-Day).
Help with vocabulary in the original languages while reading is under
consideration.

## Corrections

Reports of transcription errors, mistranslations, wrong references, broken links
and bibliographic mistakes are welcome. Use the
[Feedback page](https://financeprofessormckee.github.io/Liturgical-Sermons/feedback.html)
on the site, which opens a prefilled GitHub issue for the sermon in question, or
open an issue here directly. [CONTRIBUTING.md](CONTRIBUTING.md) explains what to
include.

## Rights and reuse

- The historical editions are in the public domain in the United States.
- The digitized copies of those editions belong to the libraries and archives
  named with each sermon. This library reproduces its own transcriptions, not
  their page images.
- The LibriVox recordings are in the public domain in the United States and are hosted
  by the Internet Archive. Check the law of your own country before reusing them
  elsewhere.
- The English translations, introductions and notes prepared for this library are
  licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Text
  generated wholly by AI may not be protected by copyright in the United States;
  the licence applies to whatever rights exist in this material.
- The code of the website is released under the MIT License.

See [LICENSE](LICENSE) for the full terms and the
[Texts & Licences page](https://financeprofessormckee.github.io/Liturgical-Sermons/texts-and-licences.html)
for the source of each sermon.
