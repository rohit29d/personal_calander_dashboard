# Contributing

Open an issue for a bug or an idea, or send a pull request.

**Keep private data out.** Never post a web app address, a key or a screenshot of a real calendar. Use the sample data.

## Running the page

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` and press **Try with sample data**.

## Before you change something

- Write plain ES5 JavaScript, because the browser on an old tablet may be years out of date.
- Keep everything in `index.html`, with no outside requests except to your script.
- Keep `index.html` and `sw.js` at the top level. Moving them breaks tablets that are already set up.
- Saved settings use `localStorage` names that start with `wall.`. Renaming them disconnects existing tablets.
- If `Code.gs` changes, say so in the pull request, because every user has to deploy it again by hand.

## Updating the pictures

```sh
npm install --no-save playwright
npx playwright install chromium
node scripts/screenshots.js
```
