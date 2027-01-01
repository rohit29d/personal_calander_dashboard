/**
 * Wall calendar: the script between your tablet and Google Calendar.
 *
 * 1. Run setup() once from the editor and copy the key it prints.
 * 2. Deploy as a web app: execute as "Me", access "Anyone".
 * 3. Type the web app address and the key into the tablet page, not into this file.
 *
 * To change the key (lost tablet, leaked key), run resetKey().
 */

var DAY_LOG_NAME = 'Day log';   // calendar that holds crossed-off days and notes
var DONE_TITLE = '✓ Done';      // title of the all-day event that marks a day as done
var MAX_DAYS = 200;             // longest range the tablet may ask for
var MAX_TEXT = 300;

/* ---------- Run these from the editor ---------- */

function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('KEY')) props.setProperty('KEY', newKey_());
  dayLog_();
  console.log('Your key: ' + props.getProperty('KEY'));
  console.log('Time zone: ' + Session.getScriptTimeZone() +
    ' (calendar: ' + CalendarApp.getDefaultCalendar().getTimeZone() + '). ' +
    'If these differ, correct the time zone in Project Settings.');
}

function resetKey() {
  PropertiesService.getScriptProperties().setProperty('KEY', newKey_());
  setup();
}

/* ---------- Called by the tablet ---------- */

function doGet() {
  return json_({ ok: true, message: 'The wall calendar script is running.' });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, code: 'bad_request', error: 'The request was not valid.' });
  }
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key || !req || req.key !== key) {
    return json_({ ok: false, code: 'bad_key', error: 'The key is wrong.' });
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    return json_({ ok: false, code: 'busy', error: 'Another update is still running.' });
  }
  try {
    var results = (req.ops || []).slice(0, 50).map(function (op) {
      try {
        apply_(op);
        return { id: op.id, ok: true };
      } catch (err) {
        return { id: op.id, ok: false, retry: !err.invalid, error: err.message };
      }
    });
    var data = read_(req.from, req.to);
    data.ok = true;
    data.version = 2;   // lets the page tell whether this script knows tasks and deadlines
    data.results = results;
    return json_(data);
  } catch (err) {
    return json_({ ok: false, code: 'error', error: err.message });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Changes ---------- */

// Every change can be repeated safely, because the tablet resends after a dropped connection.
function apply_(op) {
  if (op.type === 'done') return setDone_(parseDate_(op.date), op.value === true);
  if (op.type === 'note') return addNote_(op);
  if (op.type === 'reminder') return addReminder_(op);
  if (op.type === 'task') return addItem_(op, 'Task: ');
  if (op.type === 'deadline') return addItem_(op, 'Deadline: ');
  if (op.type === 'strike') return strike_(op);
  if (op.type === 'remove') return remove_(op);
  throw invalid_('Unknown change.');
}

function setDone_(day, value) {
  var cal = dayLog_();
  var marks = allDayOn_(cal, day).filter(isDone_);
  if (value && !marks.length) cal.createAllDayEvent(DONE_TITLE, day);
  if (!value) marks.forEach(function (ev) { ev.deleteEvent(); });
}

function addNote_(op) {
  var day = parseDate_(op.date);
  var cal = dayLog_();
  if (alreadyAdded_(cal.getEventsForDay(day), op.id)) return;
  cal.createAllDayEvent(text_(op.text), day).setTag('kiosk', String(op.id));
}

// With a time it goes in the main calendar and notifies the phone.
// Without one it lasts all day: deadlines in the main calendar, tasks in the day log.
function addItem_(op, prefix) {
  var text = prefix + text_(op.text);
  if (op.at) return addReminder_({ id: op.id, at: op.at, text: text });
  var day = parseDate_(op.date);
  var cal = op.type === 'task' ? dayLog_() : CalendarApp.getDefaultCalendar();
  if (alreadyAdded_(cal.getEventsForDay(day), op.id)) return;
  cal.createAllDayEvent(text, day).setTag('kiosk', String(op.id));
}

// Striking puts a tick in front of the title, so it shows on the phone too.
function strike_(op) {
  var ev = find_(op);
  if (!ev) throw invalid_('That item is no longer in the calendar.');
  if (!canStrike_(ev)) throw invalid_('That item can only be changed in Google Calendar.');
  var title = ev.getTitle().replace(/^✓\s*/, '');
  ev.setTitle(op.value === true ? '✓ ' + title : title);
}

// Only tasks and deadlines, and never events shared with guests, who would see the change.
function canStrike_(ev) {
  return /\bdeadline\b|^(✓\s*)?(task|to-?do)\s*:/i.test(ev.getTitle()) && !ev.getGuestList().length;
}

// Repeating events share one id, so the start must match as well.
function find_(op) {
  var cal = op.cal === 'log' ? dayLog_() : CalendarApp.getDefaultCalendar();
  if (!op.date) return cal.getEventById(String(op.event));
  var from = parseDate_(op.date), to = parseDate_(op.date);
  from.setDate(from.getDate() - 1);
  to.setDate(to.getDate() + 2);
  return cal.getEvents(from, to).filter(function (ev) {
    if (ev.getId() !== op.event) return false;
    return op.at ? ev.getStartTime().getTime() === Number(op.at)
      : ev.isAllDayEvent() && day_(ev.getAllDayStartDate()) === op.date;
  })[0] || null;
}

function addReminder_(op) {
  var start = new Date(Number(op.at));
  if (isNaN(start.getTime())) throw invalid_('The reminder has no valid time.');
  var end = new Date(start.getTime() + 15 * 60000);
  var cal = CalendarApp.getDefaultCalendar();
  if (alreadyAdded_(cal.getEvents(start, end), op.id)) return;
  var ev = cal.createEvent(text_(op.text), start, end);
  ev.setTag('kiosk', String(op.id));
  ev.removeAllReminders();
  try {
    ev.addPopupReminder(0);
  } catch (err) {
    ev.addPopupReminder(5);
  }
}

// Only removes what the tablet itself added. Everything else is off limits.
function remove_(op) {
  var ev = find_(op);
  if (!ev) return;
  if (!ev.getTag('kiosk')) throw invalid_('Only items added on the tablet can be removed there.');
  ev.deleteEvent();
}

/* ---------- Reading ---------- */

function read_(fromText, toText) {
  var from = parseDate_(fromText);
  var to = parseDate_(toText);
  to.setDate(to.getDate() + 1);
  if (to <= from || to - from > MAX_DAYS * 86400000) throw invalid_('The date range is not valid.');

  var log = dayLog_();
  var logId = log.getId();
  var mainId = CalendarApp.getDefaultCalendar().getId();
  var done = {};
  var events = [];

  var skipped = [];

  CalendarApp.getAllCalendars().forEach(function (cal) {
    try {
      readCalendar(cal);
    } catch (err) {
      // One broken subscription should not blank the whole wall.
      skipped.push(cal.getName());
    }
  });
  return { from: fromText, to: toText, done: Object.keys(done), events: events, skipped: skipped };

  function readCalendar(cal) {
    var isLog = cal.getId() === logId;
    // Show what is ticked in Google Calendar's own sidebar, plus the day log.
    if (!isLog && (cal.isHidden() || !cal.isSelected())) return;
    var own = isLog || cal.getId() === mainId;
    var color = cal.getColor();
    cal.getEvents(from, to).forEach(function (ev) {
      var allDay = ev.isAllDayEvent();
      var item = { title: ev.getTitle() || '(no title)', color: color, allDay: allDay };
      if (allDay) {
        item.from = day_(ev.getAllDayStartDate());
        // Google gives the day after the last one.
        var last = ev.getAllDayEndDate();
        last.setDate(last.getDate() - 1);
        item.to = day_(last);
        if (item.to < item.from) item.to = item.from;
      } else {
        item.start = ev.getStartTime().getTime();
        item.end = ev.getEndTime().getTime();
      }
      if (isLog && isDone_(ev)) {
        done[item.from] = true;
        return;
      }
      if (own && ev.getTag('kiosk')) {
        item.removable = { event: ev.getId(), cal: isLog ? 'log' : 'main' };
      }
      if (own && canStrike_(ev)) item.strike = { event: ev.getId(), cal: isLog ? 'log' : 'main' };
      events.push(item);
    });
  }
}

/* ---------- Helpers ---------- */

function dayLog_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('DAY_LOG_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.getOwnedCalendarsByName(DAY_LOG_NAME)[0] ||
      CalendarApp.createCalendar(DAY_LOG_NAME, { timeZone: Session.getScriptTimeZone() });
    props.setProperty('DAY_LOG_ID', cal.getId());
  }
  return cal;
}

function allDayOn_(cal, day) {
  var wanted = day_(day);
  return cal.getEventsForDay(day).filter(function (ev) {
    return ev.isAllDayEvent() && day_(ev.getAllDayStartDate()) === wanted;
  });
}

// Typing "Done" into the Day log calendar on a phone counts too.
function isDone_(ev) {
  return ev.isAllDayEvent() && !ev.getTag('kiosk') &&
    /^(✓\s*)?done$/i.test(ev.getTitle().trim());
}

function alreadyAdded_(events, id) {
  return events.some(function (ev) { return ev.getTag('kiosk') === String(id); });
}

function parseDate_(text) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) throw invalid_('The date is not valid.');
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function day_(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function text_(value) {
  var text = String(value || '').trim().slice(0, MAX_TEXT);
  if (!text) throw invalid_('The text is empty.');
  return text;
}

function newKey_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function invalid_(message) {
  var err = new Error(message);
  err.invalid = true;
  return err;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
