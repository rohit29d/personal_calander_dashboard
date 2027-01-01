# Wall calendar

A Google Calendar dashboard for an old wall-mounted Android tablet. Tap a day to cross it off; hold it to add a task, deadline, reminder or note.

- `index.html`: the page, published with GitHub Pages and opened in Fully Kiosk Browser.
- `sw.js`: keeps a copy of the page so it opens without Wi-Fi.
- `apps-script/Code.gs`: the script that reads and writes Google Calendar. Paste it into a project at script.google.com; it is not deployed from here.

**Never commit the web app address or the key.** They are entered on the tablet and stay there.

## Tasks and deadlines

The title decides the kind, so they can also be added from a phone or PC:

- `Task: buy milk` gets a tick box. Without a time, tap it on the left to strike it off.
- Any title with the word `deadline`, such as `Deadline: tax return`, gets a red ring round its date.
- Anything with a time strikes itself once that time has passed.

Dots in the month: task yellow, deadline red, note blue, reminder green, any other event grey. `Note:` and `Reminder:` at the start of a title work too.

Striking by hand puts `✓` in front of the title in Google Calendar.

Fonts: [Chicle](https://fonts.google.com/specimen/Chicle) and [Grandstander](https://fonts.google.com/specimen/Grandstander), both under the SIL Open Font License, embedded in `index.html`.

## Updating

- **Page:** push to `main`. The tablet checks every 10 minutes and reloads once nobody has touched it for a minute.
- **Script:** paste the new `Code.gs` into the Apps Script editor, then Deploy > Manage deployments > Edit > New version. The address stays the same.
