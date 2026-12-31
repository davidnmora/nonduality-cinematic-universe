# Hand corrections

Applied on top of `data/*.json` at every build, so re-running the pipeline never erases them.
One file per table (`people.json`, `relations.json`, ...), holding an object keyed by row id:

```json
{
  "some-person": { "bio": "A better bio." },
  "someone-to-remove": null,
  "someone-new": { "id": "someone-new", "...": "all fields" }
}
```

- An object changes only the fields it names. A key that does not exist yet adds a row, which then needs every field.
- `null` removes the row. Removing a person also removes their relations, scores, quotes and media credits.
- Row keys: `id` for people, relations, media, themes, quotes and paths; `person/axis` for scores; `playlist/position` for playlists.
- Relation ids look like `student--studied_with--teacher`.
