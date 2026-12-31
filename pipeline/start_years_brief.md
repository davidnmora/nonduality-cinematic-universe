# Brief: when did this person begin teaching or publishing?

For each person in your input file, find the earliest year in which they were teaching, or publishing on awakening, meditation,
nonduality or their tradition. A rough year beats none, but it must rest on a page you opened, never on memory alone.

**Clues (`kind`), best first**
- `stated`: their own or a host's or biographer's words: "teaching since 2009", "began giving satsang in 1996", "became abbot in 1976".
- `video`: their oldest upload, given in the input as `oldest_uploads` (dates already checked; judge from the title whether it is teaching).
- `book`, `talk`, `interview`: first book, retreat, talk or interview, with its date.
- `site`: first Wayback Machine capture that shows them teaching (`https://web.archive.org/cdx/search/cdx?url=DOMAIN&limit=5&fl=timestamp,original`),
  or the domain's registration.
- `mention`: the earliest dated mention online.

Take the earliest clue that shows teaching or publishing, preferring a stated year where one exists. Traps:
- Another career first: medicine, music, science, business. Those years do not count. A scientist or writer listed for their science or
  writing counts from the first work that bears on mind, self or meditation.
- Shared names. Check it is the same person.
- Not the year of awakening, ordination or birth, unless they began teaching then.
- For anyone who died before the web, use only things from their lifetime, never a reprint or translation. Their taking charge of a temple
  or centre, first students or first book all count.
- An old recording uploaded later dates from the recording, if the page says so.

Input rows hold id, name, born, died, bio, links, known works and oldest uploads. Work from these and the web; do not open `data/people.json`,
because some people are included as a blind check of the method. Do not edit anything but your output file. If a page refuses you, go on with
another source and name the page in your report. Never send personal details in requests. Spend at most about six lookups per person.

**Output:** a JSON array, one row per person:
`{"id", "year": 2014 or null, "kind", "source": "https://...", "evidence": "exact words or title and date that show it, up to 200 characters", "confidence": "high|medium|low", "note": null or one line}`

Save after every few people. Report in under 150 words: anyone left null, doubtful rows, pages that refused you.
