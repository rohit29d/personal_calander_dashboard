# Wall calendar

Turn an old Android tablet into an always-on wall calendar that stays in sync with Google Calendar.

![The calendar on a wall-mounted tablet](docs/images/wall-render.jpg)

<sub>A rendered picture using the page's sample data.</sub>

Tap a day to cross it off, as you would on paper. Hold a day to add a task, deadline, reminder or note. Changes sync both ways, so you can also add things from your phone or computer.

## Features

- **Readable across a room.** The text is sized to be read from about 2 metres on a 10-inch tablet.
- **Two-way sync.** Google Calendar holds all the data, and the page syncs every 5 minutes.
- **Works without Wi-Fi.** The page still opens, shows the last calendar it loaded, and sends your changes once it's back online.
- **Runs on old tablets.** It's one HTML file in plain ES5 JavaScript, with no framework and no build step.
- **Made to stay on.** The screen goes black at night, and the layout shifts by a few pixels to limit image retention.
- **Updates itself.** Push to `main`, and the tablet loads the new version when nobody is using it.

## Screenshots

| Dark | Light |
| --- | --- |
| ![Dark colours](docs/images/dashboard-dark.png) | ![Light colours](docs/images/dashboard-light.png) |
| **Hold a day to add or remove items** | **Connect your calendar** |
| ![The panel for one day](docs/images/day-panel.png) | ![The setup panel](docs/images/setup.png) |
| **Night** | **Portrait** |
| ![Black screen with a dim clock](docs/images/night.png) | <img src="docs/images/portrait.png" alt="Portrait layout" width="300"> |

## Try it

Download [`index.html`](index.html), open it in a browser and press **Try with sample data**. You don't need a Google account.

To use it with your own calendar, follow the [setup guide](docs/setup.md).

## How it works

```mermaid
flowchart LR
  T["Tablet<br>index.html in a kiosk browser"] -- "changes + key" --> S["Your Google Apps Script<br>Code.gs"]
  S -- "events" --> T
  S <--> C["Google Calendar"]
  P["Phone or computer"] <--> C
  G["GitHub Pages"] -- "page updates" --> T
```

Crossed-off days, notes and tasks without a time go in a separate calendar named "Day log". Everything else goes in your main calendar.

### Titles decide the kind

| Title in Google Calendar | On the wall | Dot |
| --- | --- | --- |
| `Task: buy milk` | A tick box you tap to strike off | Yellow |
| Contains the word `deadline`, such as `Deadline: tax return` | A red ring round the date | Red |
| `Note: bring umbrella` | A note | Blue |
| `Reminder: call the bank` | A reminder | Green |
| Anything else | An ordinary event | Grey |

Anything with a time strikes itself off once that time has passed. Striking by hand puts `✓` in front of the title in Google Calendar.

## Privacy and security

- **The published page holds no personal data.** You type the script's address and key on the tablet, and they stay in that browser's storage.
- **Treat the key like a password.** Anyone with both the address and the key can read the calendars you show and add events. Never commit either one.
- **If the key leaks or you lose the tablet,** run `resetKey` in the Apps Script editor. The old key stops working at once.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: layout, code and fonts |
| `sw.js` | Keeps a copy of the page for when Wi-Fi is down |
| `apps-script/Code.gs` | The script you paste into Google Apps Script |
| `docs/` | The setup guide and pictures |
| `scripts/screenshots.js` | Redraws the pictures from sample data |
| `licenses/` | The font licences |

`index.html` and `sw.js` must stay at the top level, because GitHub Pages serves them from there.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

The code is under the [MIT licence](LICENSE).

The fonts embedded in `index.html` are under the SIL Open Font License 1.1: [Grandstander](licenses/Grandstander-OFL.txt), and a cut-down copy of [Chicle](licenses/Chicle-OFL.txt) renamed "Wall Display".

This project isn't affiliated with Google or Fully Kiosk Browser.
