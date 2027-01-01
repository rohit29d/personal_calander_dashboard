# Setup guide

You need a Google account, a GitHub account, a computer and an Android tablet. The page was built for a 10-inch tablet running Android 8.1.

## 1. Publish your own copy of the page

1. Fork this repository.
2. In your fork, open **Settings > Pages**.
3. Set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then press **Save**.
4. After a minute or two, open `https://<your-username>.github.io/<repository-name>/`. You should see "Connect your calendar".

## 2. Create the script

1. Open [script.google.com](https://script.google.com) with the account that has your calendar, and create a new project.
2. Replace everything in the editor with [`apps-script/Code.gs`](../apps-script/Code.gs), then save.
3. Choose `setup` in the function menu, press **Run** and allow access. Google warns that the app isn't verified because it's your own script. Choose **Advanced** to continue.
4. Copy the key from the execution log. If the log shows two different time zones, correct the script's one in **Project Settings**.
5. Press **Deploy > New deployment > Web app**. Set "Execute as" to **Me** and "Who has access" to **Anyone**.
6. Copy the address that ends in `/exec`.

"Anyone" lets the tablet reach the script without signing in. The script refuses calendar requests that don't include your key.

## 3. Connect

1. Open your page on a computer first, paste in the address and the key, and press **Connect**. Your events should appear.
2. Tap today to cross it off. "✓ Done" should appear today in the "Day log" calendar in Google Calendar.

The address and key are saved separately in each browser, so you'll enter them again on the tablet.

## 4. Set up the tablet

1. Install [Fully Kiosk Browser](https://www.fully-kiosk.com/). Try the free version before you buy a licence.
2. Set its Start URL to your GitHub Pages address, then enter the address and key.
3. In Fully's settings, turn on the options to keep the screen on and to start on boot.
4. Lower the brightness. Around 30–40% is a good starting point.

**Battery safety:** a tablet that is always charging can swell its battery. Use a timer plug to keep the charge at roughly 30–80%, leave an air gap behind the tablet, and check the back for bulging every month. Stop using the tablet if it bulges.

## Updating

- **Page:** sync your fork. The tablet checks for a new version every 10 minutes, and reloads once nobody has touched it for a minute.
- **Script:** paste the new `Code.gs` into the editor and save. Then go to **Deploy > Manage deployments**, press the pencil, set Version to **New version** and press **Deploy**. This keeps the address the same.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| "No answer" | Set the web app's access to **Anyone** |
| "The key is wrong" | Run `setup` again and copy the whole key, without spaces |
| "Update the script in Google" | Deploy the new `Code.gs` as described under Updating |
| A calendar is missing | Tick it in the sidebar of Google Calendar on a computer |
| Events show at the wrong time | Correct the time zone in the script's **Project Settings** |
