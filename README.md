# Home Calendar Card

[![Validate](https://github.com/mimikm/Home-Calendar-Card/actions/workflows/validate.yml/badge.svg)](https://github.com/mimikm/Home-Calendar-Card/actions/workflows/validate.yml) [![HACS Default](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://hacs.xyz) [![GitHub release](https://img.shields.io/github/v/release/mimikm/Home-Calendar-Card)](https://github.com/mimikm/Home-Calendar-Card/releases) [![Downloads](https://img.shields.io/github/downloads/mimikm/Home-Calendar-Card/total?label=downloads&color=2ea44f)](https://github.com/mimikm/Home-Calendar-Card/releases) [![Latest release downloads](https://img.shields.io/github/downloads/mimikm/Home-Calendar-Card/latest/total?label=latest%20release)](https://github.com/mimikm/Home-Calendar-Card/releases/latest) [![Stars](https://img.shields.io/github/stars/mimikm/Home-Calendar-Card?style=flat&color=f5c518)](https://github.com/mimikm/Home-Calendar-Card/stargazers)

A clean, modern calendar card for Home Assistant. Shows your **Google**, **Apple iCloud** (via CalDAV) or any other Home Assistant calendar in **Agenda**, **Week**, **Month** and **Planner** views, with the **daily weather forecast** on every day — and lets you **add events** straight from the dashboard, choosing which calendar they go into.

![Home Calendar Card](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/preview.png)

## Screenshots

| Wall display – Month (Midnight) | Wall display – Week (Sunset) |
|---|---|
| ![Month view on a wall display](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/wall-month.png) | ![Week view on a wall display](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/wall-week.png) |
| **Wall display – Agenda (Forest)** | **Adding an event** |
| ![Agenda view on a wall display](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/wall-agenda.png) | ![Add event dialog](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/add-event.png) |

**Planner view – a column for each person (Midnight)**

![Planner view with a column per person](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/planner.png)

**Five colour themes**

![Nordic, Sunset, Forest, Midnight and Graphite themes](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/themes.png)

**On a phone (Graphite)**

<img src="https://github.com/mimikm/Home-Calendar-Card/raw/main/images/mobile.png" alt="Phone view" width="320">

<sub>Screenshots use a fictional family – all names, places and events are made up.</sub>

## Features

- 🧩 **Layout designer** – design the card on your own grid: drag, resize and hide blocks (date, clock, weather, countdowns, buttons, calendar, to-do), auto-hide blocks until tapped, separate phone layout and presets
- ⚙️ **Layout options** – reorder or hide the parts above the calendar, and put event times next to the title for a compact Agenda
- 📱 **Phone-friendly Month view** – tap a day to list its events under the month, or show short titles in the day boxes
- 🔢 **Week numbers** – ISO week numbers in Month, Week and Planner views
- 📏 **Multi-day events as one bar** – trips, holidays and conferences stretch across their days in Month, Week and Planner views
- 🔁 **Rolling views** – Month view as the next few weeks and Week view from today, so what's coming up is always on screen
- 🔍 **Calendar filters** – hide events by words in the title (e.g. colleagues' holidays in a work calendar), show only matching events, or hide all-day events
- 🚗 **Travel time** – live drive time and "leave by" for upcoming events with a location, from Home Assistant's Waze Travel Time integration
- 📅 **Five views** – Agenda (grouped by day), Week (7 columns, or an Outlook-style hour timeline), Month (grid, dots on phones), Planner (a column per person, like a printed family planner) and Year (a whole-year holiday planner)
- 🌦️ **Weather built in** – current conditions in the header, daily icon, high/low and rain chance on each day, forecast shown when you add an event
- ➕ **Add events** – title, **event type** dropdown, **repeat** dropdown, calendar picker (colour-coded chips), all-day toggle, start/end, location, description
- 🏷️ **Event types** – Standard, Holiday, Birthday, Anniversary, Work event and DHS out of the box (fully customisable), each with its own icon and behaviour
- ✏️ **Edit events** – tap an event → **Edit** to change the title, time, type, repeat, location or notes, or move it to another person's calendar
- 🗑️ **Delete events** – tap an event → **Delete**, with a confirmation; repeating events let you delete *this event*, *this and following* or *all events*
- 👨‍👩‍👧 **One calendar per person** – link a calendar to a `person` entity to show their profile photo (or initials) on chips and events, plus a shared family calendar
- 🎂 **Birthdays** – birthday calendars get a cake icon and "turns 36" when the birth year is in the event
- 🎉 **Holidays** – bank/school holiday calendars appear as a banner on the day instead of cluttering the event list
- ⏳ **Countdowns** – a strip of cards counting down to holidays, birthdays, trips or any date (one-off or yearly)
- 🎨 **Per-calendar colours** with toggle chips to show/hide calendars (remembered per browser)
- 🔴 **"Now" highlight** for events in progress, past events faded, multi-day events labelled *Day 2/3*
- 📱 **Responsive** – adapts to the card's width, works in Sections and Masonry dashboards
- 🌍 Dates and times follow your HA language and 12/24-hour profile setting
- ✅ **To-do lists** – a shared family list and/or each person's own list (e.g. from their phone), extra lists like shopping as tabs, grouped by person, optional due date, anyone can add, tick to complete (with Undo); updates live on every device
- 🖥️ **Wall display mode** – fills the whole screen, stretches Month/Week to the full height, to-do list as a sidebar, auto-scales text for distance viewing and keeps the screen awake
- 🎨 **5 colour themes** – Nordic, Sunset, Forest, Midnight and Graphite, or follow your HA theme (light and dark)
- 🛠️ **Visual editor** – theme picker, and a calendar list where you can rename each calendar, set its colour, link a person and choose its type
- 🌙 **Night mode & screensaver** for always-on screens – a dim night clock on a schedule (wake by touch or motion sensor) and a family-photo slideshow with clock, weather and next event when idle
- 🌍 **12 languages** – English, Polish, Spanish, German, French, Italian, Dutch, Hungarian, Portuguese (Brazil), Serbian (Cyrillic and Latin) and Estonian; card and visual editor follow your Home Assistant language
- 🔒 **Private events** – tick *Private* and the wall screen shows only "Private" and the time
- 🕐 **Clock** – a big clock with seconds in the header for wall displays, 24h or 12h
- 🔍 **Appearance controls** – hide or shrink countdowns (compact one-line style, size slider) and enlarge day boxes and events with a slider
- Zero dependencies, one file

## Requirements

- Home Assistant **2024.x or newer**
- At least one calendar integration:
  - **Google Calendar** → [Google Calendar integration](https://www.home-assistant.io/integrations/google/)
  - **Apple iCloud** → [CalDAV integration](https://www.home-assistant.io/integrations/caldav/) with server `https://caldav.icloud.com` and an [app-specific password](https://support.apple.com/en-gb/102654)
  - Or Local Calendar, Microsoft 365, etc.
- Optional: a `weather.*` entity that provides a **daily** forecast (e.g. Met.no, the default "Forecast Home")

> **Adding events** only appears for calendars whose integration supports creating events. Google Calendar and Local Calendar do. Read-only calendars (holidays, shared feeds) are still displayed but are not offered in the calendar picker.

## Installation

### HACS (recommended)

Home Calendar Card is in the **HACS default store** – no custom repository needed.

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mimikm&repository=Home-Calendar-Card&category=plugin)

1. Click the button above, or open **HACS** and search for **Home Calendar Card**
2. Click **Download**
3. Reload your browser

HACS will tell you when a new version is out.

> Added it as a custom repository before it was in the store? It keeps working. To tidy up, remove it under HACS → ⋮ → **Custom repositories** – the card stays installed.

### Manual

1. Download `home-calendar-card.js` from the [latest release](https://github.com/mimikm/Home-Calendar-Card/releases)
2. Copy it to `/config/www/home-calendar-card.js`
3. Settings → Dashboards → ⋮ → **Resources** → Add `/local/home-calendar-card.js` as a **JavaScript module**
4. Reload your browser

## Configuration

Add the card from the dashboard card picker (search for *Home Calendar*) and use the visual editor, or use YAML:

### Minimal

```yaml
type: custom:home-calendar-card
calendars:
  - calendar.family
  - calendar.work
weather_entity: weather.forecast_home
```

### Full family example

```yaml
type: custom:home-calendar-card
title: Family
calendars:
  # shared family calendar
  - entity: calendar.family
    name: Family
    color: "#4285F4"
  # one calendar per person – photo comes from the person entity
  - entity: calendar.oliver
    person: person.oliver
    color: "#EA4335"
  - entity: calendar.emma_icloud
    person: person.emma
    color: "#34A853"
  - entity: calendar.kids
    name: Kids
    icon: mdi:human-child
    color: "#F9AB00"
  # birthdays (e.g. Google "Birthdays" calendar)
  - entity: calendar.birthdays
    type: birthday
    color: "#F06292"
  # bank / school holidays (e.g. the Holiday integration)
  - entity: calendar.united_kingdom
    type: holiday
    color: "#A142F4"
countdowns:
  - name: Tenerife ✈️
    date: "2026-12-20"
    icon: mdi:airplane
  - calendar: calendar.family       # next family event matching "holiday"
    match: holiday|vacation
    icon: mdi:beach
  - calendar: calendar.birthdays    # next birthday
    icon: mdi:cake-variant
  - calendar: calendar.united_kingdom
    match: christmas
    icon: mdi:pine-tree
  - name: Anniversary
    date: "2019-06-14"
    repeat: yearly
    icon: mdi:heart
weather_entity: weather.forecast_home
default_view: agenda
days_to_show: 7
first_day_of_week: monday
time_format: 24h
show_empty_days: false
max_events_per_day: 3
max_height: 640px
```

### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `calendars` | list | **required** | Calendar entity IDs, or objects – see *Calendar options* |
| `countdowns` | list | – | Countdown cards shown under the header – see *Countdowns* |
| `countdown_days` | number | `365` | How far ahead countdowns look in birthday/holiday-type calendars and the ones listed under `countdowns` |
| `countdown_scan_days` | number | `365` | How far ahead ordinary event calendars are checked for countdown events (e.g. a holiday tagged in your family calendar). Checked at most once an hour; on a slow server (e.g. CalDAV on a Raspberry Pi) you can lower it, e.g. `60` |
| `max_countdowns` | number | `8` | Maximum countdown cards shown |
| `show_countdowns` | boolean | `true` | Show the countdown strip – see *Appearance* |
| `countdown_style` | `cards` \| `compact` | `cards` | `compact` = one slim row of pills |
| `countdown_size` | number (%) | `100` | Countdown size, 50–150 |
| `event_size` | number (%) | `100` | Day & event size, 80–160 – bigger, taller day boxes |
| `popup_size` | number (%) | `100` | Pop-up size, 80–160 – bigger text and fields in the add / edit / event pop-ups (always stays on screen) |
| `toolbar_size` | number (%) | `100` | Top bar & calendar chips size, 80–160 – the view tabs, ‹ Today › navigation, date range, **+ Event** button and calendar chips |
| `countdown_colors` | map \| `calendar` | theme colours | Override countdown colours (see *Countdown colours*), or `calendar` to use each calendar's colour |
| `event_types` | list | built-in five | Types offered in the add-event dropdown – see *Event types* |
| `default_event_type` | string | `standard` | Type pre-selected when adding an event |
| `weather_entity` | string | – | Weather entity for current conditions and daily forecast |
| `todo_entity` | string | – | A `todo.*` entity to show the shared to-do list – see *To-do list* |
| `todo_title` | string | `To-do` | Heading above the to-do list |
| `todo_lists` | list | – | More to-do lists, each in its own tab (e.g. a shopping list) – see *More lists as tabs* |
| `todo_on_done` | `complete` \| `remove` | `complete` | What ticking a task does: mark it completed (kept in HA's history) or delete it |
| `todo_group_by` | `person` \| `due` | `person` | Group tasks by person, or by due date (Overdue / Today / Tomorrow / each day / Anytime) |
| `todo_show_empty` | boolean | `true` | When grouped by person, keep the box of anyone with their own to-do list even when it's empty – see *One list per person* |
| `todo_days_ahead` | number | – (all) | Only show tasks due within this many days. Tasks without a date always show |
| `todo_calendar` | string | – | Calendar with future repeats of recurring chores (e.g. Chore Calendar) – shown read-only |
| `todo_show_completed` | boolean | `false` | Show a collapsible **Done** section with recently completed tasks |
| `todo_completed_days` | number | `7` | How many days back the Done section goes |
| `todo_record_done_by` | boolean | `true` | When a task is ticked in the card, note who did it ("Done by: Emma") in the task's notes |
| `travel_time` | `true` \| object | – | Live drive time to upcoming events – see *Travel time to events* |
| `night_mode` | `true` \| object | – | Night screen for always-on displays – see *Night mode & screensaver* |
| `screensaver` | `true` \| object | – | Photo slideshow / clock when nobody uses the screen – see *Night mode & screensaver* |
| `layout` | `card` \| `fill` \| `fullscreen` | `card` | `fill` fills a Panel view below HA's top bar; `fullscreen` covers the whole window – see *Wall display* |
| `scale` | `auto` \| number | `auto` | Text/UI size in `fill`/`fullscreen` (`auto` grows with the screen, e.g. `1.5` = 150%) |
| `keep_awake` | boolean | `true` in fill/fullscreen | Stop the screen from sleeping while the card is shown |
| `browser_fullscreen` | boolean | `false` | In `fullscreen`, the first tap also switches the browser to true full screen (hides the address bar) |
| `todo_position` | `auto` \| `top` \| `bottom` \| `left` \| `right` | `auto` | Where the to-do list sits. `auto` = bottom for a normal card, right in fill/fullscreen |
| `todo_autohide` | `false` \| `true` \| seconds | `false` | Fold the to-do list away into a slim bar/tab; tap to open; it folds again after this many seconds without use (`true` = 30) |
| `theme` | `auto` \| `nordic` \| `sunset` \| `forest` \| `midnight` \| `graphite` | `auto` | Colour scheme – see *Themes* |
| `language` | `auto` \| `en` \| `pl` \| `es` | `auto` | Card language – `auto` follows your Home Assistant profile |
| `title` | string | – | Shown above the date in the header |
| `default_view` | `agenda` \| `week` \| `month` \| `planner` \| `year` | `agenda` | View shown when the dashboard loads |
| `days_to_show` | number | `7` | Number of days in Agenda view |
| `first_day_of_week` | `monday` \| `sunday` \| `saturday` | `monday` | Start of week in Week and Month views |
| `show_week_numbers` | boolean | `false` | ISO week numbers – a slim column in Month view and *Week 43* in Week and Planner – see *Week numbers* |
| `multiday_bars` | boolean | `true` | All-day events lasting 2+ days show as one continuous bar – see *Multi-day events* |
| `time_format` | `auto` \| `24h` \| `12h` | `auto` | `auto` follows your HA user profile |
| `show_empty_days` | boolean | `false` | Show days with no events in Agenda view (today is always shown) |
| `hide_past_events` | boolean | `false` | Hide today's events once they're over – ongoing, upcoming and all-day events stay. Handy on wall displays. Requested by [@kornelremete](https://github.com/kornelremete) in [#36](https://github.com/mimikm/Home-Calendar-Card/issues/36) |
| `combine_duplicates` | boolean | `false` | Show events with the same name and start time only once – handy when one event is in several people's calendars. The first calendar's copy (color, chip) is shown. In the Planner view each person still keeps their own copy in their column. |
| `show_header` | boolean | `true` | Show the big date and current weather |
| `show_calendar_chips` | boolean | `true` | Show the calendar show/hide chips |
| `grid` | object | – | Your own grid layout from the Layout designer – see *Layout designer* |
| `agenda_date` | `both` \| `left` \| `above` | `both` | Where the date sits in Agenda view |
| `agenda_multiday` | `every` \| `first` | `every` | Multi-day events in Agenda view: on every day, or once on their first day – see *Multi-day events* |
| `agenda_max_events` | number | `0` | Show at most this many events in Agenda view, counted across all calendars (soonest first, within `days_to_show`). `0` = no limit. Holiday banners don't count. |
| `sections` | list | `[header, countdowns, toolbar, chips]` | Which parts appear above the calendar, in this order – see *Layout* |
| `show_view_selector` | boolean | `true` | Show the Agenda / Week / Month / Planner buttons |
| `show_date_navigation` | boolean | `true` | Show ‹ Today › and the date range |
| `swipe_navigation` | boolean | `true` | Touch screens: swipe left / right on the calendar to go to the next / previous period. Only one-finger, mostly sideways swipes count; it's off when date navigation is hidden |
| `show_refresh_button` | boolean | `true` | ⟳ button next to *Today* that asks Home Assistant to sync your calendars now – see *Calendar updates* |
| `calendar_sync_minutes` | number | `0` | Ask Home Assistant to sync your calendars every N minutes (min 5, `0` = off) – see *Calendar updates* |
| `event_time_position` | `above` \| `left` \| `right` | `above` | Where an event's time sits in Agenda view – `left`/`right` put it on the title's line |
| `show_event_location` | boolean | `true` | Show the location line on events in Agenda view |
| `show_event_calendar` | boolean | `true` | Show the calendar name/photo on events in Agenda view |
| `month_mobile` | `list` \| `text` \| `both` \| `dots` | `list` | Month view on phones – see *Month view on phones* |
| `month_show_time` | boolean | `false` | Show the start time before timed events in Month view, e.g. *7:00 PM Boy Scouts* (follows `time_format`; all-day events unchanged). Requested by [@kruschman](https://github.com/kruschman) in [#22](https://github.com/mimikm/Home-Calendar-Card/issues/22) |
| `month_time_end` | boolean | `false` | With `month_show_time`: show the end time too, e.g. *13:00–17:00 Aral* |
| `month_time_position` | `left` \| `right` | `left` | With `month_show_time`: time before the title (*13:00 Aral*) or after it (*Aral 13:00–17:00*) |
| `priority_keywords` | text | – | Month view: events whose title contains one of these words (comma-separated, e.g. `Aral, Dentist`) always stay visible when a day is full – other events go into **+N** first |
| `planner_days` | number | `7` | Days shown in Planner view (1–31) |
| `planner_start` | `week` \| `today` | `week` | Planner starts at the start of the week, or today (no past days) |
| `allow_edit_tasks` | boolean | `true` | Tap a task to edit or delete it – see *To-do list* |
| `allow_delete_tasks` | boolean | `true` | Show **Delete** when editing a task |
| `edit_by_replace` | boolean | `true` | Allow editing events in calendars that can't update events (e.g. Google) by replacing them – see *Editing events* |
| `show_clock` | boolean | `false` | Big clock in the header – see *Clock* |
| `clock_seconds` | boolean | `true` | Show seconds on the clock |
| `clock_format` | `auto` \| `24h` \| `12h` | `auto` | Clock style. `auto` follows `time_format` / your HA profile |
| `allow_add` | boolean | `true` | Show the **+ Event** button |
| `allow_edit` | boolean | `true` | Show the **Edit** button on events |
| `allow_delete` | boolean | `true` | Show the **Delete** button on events (turn off for a shared wall screen) |
| `max_events_per_day` | number | `3` | Events listed per day in Month view before "+N" |
| `week_start` | `week` \| `today` | `week` | Week view starts at the start of the week, or today (7 days from today) |
| `week_style` | `list` \| `timeline` | `list` | Week view as day columns, or an hour timeline with events sized by duration – see *Timeline week* |
| `week_hour_start` / `week_hour_end` | number | `7` / `22` | Hours shown in the Timeline week (it widens automatically for earlier or later events) |
| `show_year_view` | boolean | `true` | Show the **Year** view button – see *Year view* |
| `year_timed_dots` | boolean | `true` | Year view: a small dot on days with timed (not all-day) events – tap the day to see them |
| `year_start` | `january` \| `half` \| `month` | `january` | Year view shows the calendar year, this half-year and the next (Jul–Jun in the second half of the year, Jan–Dec in the first), or 12 months from the current month |
| `month_weeks` | number | – | Month view shows a rolling grid of this many weeks (1–6) instead of the calendar month; ‹ › move by that many weeks |
| `month_start` | `week` \| `today` | `week` | With `month_weeks`: the grid starts at the start of the week, or today (no past days) |
| `max_height` | CSS size | – | Makes the event area scroll, e.g. `600px` |
| `refresh_interval` | minutes | `5` (`15` with CalDAV/iCloud) | How often events are re-fetched. Paused while the screen or tab is hidden. Countdowns are refreshed hourly, or straight away with ⟳ or after you add or change an event |
| `allow_add_tasks` | boolean | `true` | Show the *Add a task…* box under the to-do list. `false` hides it; the tasks stay visible and can still be ticked off. Also in the visual editor. Thanks [@360coolp](https://github.com/360coolp) ([#31](https://github.com/mimikm/Home-Calendar-Card/pull/31)) |

### Calendar options

| Option | Description |
|---|---|
| `entity` | Calendar entity ID (required) |
| `name` | Display name (defaults to the person's or calendar's name) |
| `color` | Colour for this calendar's events and chip |
| `person` | A `person.*` entity – shows their profile picture (or initials) on chips and events |
| `picture` | Image URL to use instead of a person's picture, e.g. `/local/kids.png` |
| `icon` | MDI icon shown as the badge when there's no picture, e.g. `mdi:human-child` |
| `type` | `events` (default), `birthday`, `anniversary`, `nameday`, `holiday` – or any event type `id`, including your own – see *Calendar types* |
| `private` | `true` – every event in this calendar shows as "Private" with only its time – see *Private events* |
| `group` | Group name, e.g. `Kids`. Calendars with the same group share one button – see *Calendar groups* |
| `icon_rules` | List of `match` / `icon` (and optional `type`) rules that give events an icon – or a type – from words in their title – see *Icons by title* |
| `exclude` | text | – | Hide this calendar's events whose title contains any of these words, separated by `\|` – see *Calendar filters* |
| `include` | text | – | Only show this calendar's events whose title contains one of these words |
| `exclude_all_day` | boolean | `false` | Hide this calendar's all-day events |
| `year_view` | boolean | `false` | Show this calendar's all-day events in the Year view. If no calendar has it, all are shown – see *Year view* |
| `priority` | `high` \| `normal` \| `low` | `normal` | Month view: which events stay visible when a day is full. **High** always stays, **Low** goes into **+N** first (e.g. holiday calendars). Visible events are still shown in time order |
| `todo` | to-do entity | – | This person's own to-do list – see *One list per person* |
| `match_in` | list | `[title]` | Where `exclude`/`include` look: `title`, `description`, `location` |
| `planner_column` | Planner view: `true` (default) – its own column; `group` – shares one column with the other calendars of its `group` (e.g. *Kids*); `false` – its events show next to the date instead, handy for a shared Family calendar |

#### Calendar groups

Lots of calendars? Give some of them the same `group` and they collapse into **one button** in the calendar bar:

```yaml
calendars:
  - entity: calendar.family
  - entity: calendar.emma
    person: person.emma
    group: Parents
  - entity: calendar.oliver
    person: person.oliver
    group: Parents
  - entity: calendar.birthdays
    type: birthday
    group: Extras
  - entity: calendar.school_holidays
    type: holiday
    group: Extras
```

- The group button shows the members' photos/colours, the group name and how many calendars it holds.
- **Tap it** to hide or show the whole group at once. If only some are visible it shows e.g. *1/2* with a dashed outline, and the next tap hides them all.
- **Tap the arrow** next to it to open the group and switch members on or off one by one.
- Your choice is remembered on each device, like the single calendar buttons.
- In the visual editor, each calendar has a **Group** field – type the same name for every calendar you want together.

Groups only tidy up the calendar bar – adding events still lists every calendar you can write to.

#### Icons by title (`icon_rules`)

Some calendars are filled by an integration – bin collections, school menus, sports fixtures – so you can't add `#tags` to their events. Give them icons from words in the title instead:

```yaml
calendars:
  - entity: calendar.waste_collection_schedule
    name: Bins
    icon_rules:
      - match: "glass"
        icon: mdi:bottle-wine
      - match: "plastic|cans"     # | = or
        icon: mdi:recycle
      - match: "garden|organic"
        icon: mdi:leaf
      - match: "general"
        icon: mdi:trash-can
```

A rule can also set the **event type** – handy when birthdays sit in a normal family calendar. The event then counts as a birthday everywhere (cake icon, age, countdown, Year view), and with *Only the icon on events* (`hide_name: true`) "Geburtstag Test" shows as **🎂 Test**:

```yaml
calendars:
  - entity: calendar.family
    icon_rules:
      - match: "geburtstag|birthday"
        type: birthday           # any built-in or custom type id; icon is optional
```

- Matching ignores upper/lower case and finds the word anywhere in the title (`glass` matches *Glass collection*).
- Rules are checked from top to bottom – the **first match wins**.
- A `#tag` on the event still takes priority, and private events always keep the 🔒 icon.
- The icon shows in every view, in countdowns and on holiday banners.

<sub>Contributed by [@wit3](https://github.com/wit3) in [#5](https://github.com/mimikm/Home-Calendar-Card/pull/5) – thank you!</sub>

**`type: birthday`** – events show a 🎂 icon and "Birthday". If the event title or description contains a birth year (e.g. *Anna (1990)*), the card shows *turns 36* and hides the year from the title.

**`type: anniversary`** – events show a ❤️ icon and "Anniversary". With a year in the title (e.g. *Wedding (2014)*) the card shows *12th anniversary*.

**`type: nameday`** – name days (*imieniny*, *névnap*, *onomastico*, *Namenstag*…): a 🌷 icon and "Name day" in your language, with countdowns for the next two.

**`type: holiday`** – events appear as a coloured banner next to the day (and tint the day in Month view) rather than as an event row.

### Countdowns

Each countdown is either a fixed date or the **next matching event** from a calendar:

| Option | Description |
|---|---|
| `name` | Label (defaults to the event title for calendar countdowns) |
| `date` | Fixed date (`"2026-12-20"`) or date-time (`"2026-12-20 07:30"`). Dates count down in your own time zone; a date saved by the dashboard editor as `2026-12-20T00:00:00.000Z` is read as that day too |
| `repeat` | `yearly` – for anniversaries and birthdays entered as a fixed date |
| `calendar` | Use the next upcoming event from this calendar instead of a fixed date |
| `match` | Only count down to events whose title matches (case-insensitive, `\|` for "or") |
| `icon` | MDI icon, e.g. `mdi:airplane` |
| `color` | Card colour (defaults to the calendar's colour) |

Countdowns are sorted soonest first and disappear once the date has passed (yearly ones roll over automatically). Tap a calendar countdown to open the event.

**Countdown colours** – every theme has its own countdown colours, separate from the calendar colours, so each kind of countdown is easy to spot:

| Countdown | Colour |
|---|---|
| 🎂 Birthday | pink-purple |
| ❤️ Anniversary | rose-red |
| 🏖 Holiday | blue |
| ✈️ Your own dates (`date:`) | rotating – orange, teal, indigo, green… so neighbouring cards differ |
| Other events | grey, or the event type's `color` |

The exact shades are tuned for each theme. A `color:` on a single countdown always wins. Override per kind, or go back to calendar colours:

```yaml
countdown_colors:
  birthday: "#FF4FA3"
  holiday: "#00A3E0"
  custom: ["#F59E0B", "#10B981"]
# or
countdown_colors: calendar
```

You can also give a fixed-date countdown a kind, e.g. `type: anniversary`, to use that colour.

**Automatic countdowns – no config needed:**

| Type | Automatic countdown |
|---|---|
| Birthday | The **next 2** upcoming birthdays, with the age (*turns 10*) – from birthday calendars and from events added with the Birthday type |
| Anniversary | Every upcoming anniversary, with the count (*12th*) |
| Holiday | Every upcoming event added with the Holiday type (bank-holiday calendars are not counted down) |

Change this per type with `event_types` – for example show the next 3 birthdays, only within the next 30 days, or turn birthday countdowns off:

```yaml
event_types:
  - standard
  - holiday
  - id: birthday
    countdown_limit: 3     # next 3 birthdays
    countdown_days: 30     # only within the next 30 days
  - anniversary
  - work
  - dhs
```

### Event types

When adding an event you pick a **Type** from a dropdown. The built-in types are:

| Type | Icon | What it does |
|---|---|---|
| Standard | – | A normal event |
| Holiday | 🏖 `mdi:beach` | All-day by default, shown as a banner on each day of the trip, gets an automatic countdown |
| Birthday | 🎂 `mdi:cake-variant` | All-day, repeats every year, shows *turns X* if you add the birth year to the title, e.g. `Mum (1962)` |
| Anniversary | ❤️ `mdi:heart` | All-day, repeats every year, gets an automatic countdown, shows *12th anniversary* if you add the year to the title, e.g. `Wedding (2014)` |
| Name day | 🌷 `mdi:flower-tulip` | All-day, repeats every year, countdowns for the next 2 name days (*imieniny*, *névnap*, *onomastico*…) |
| Work event | 💼 `mdi:briefcase-outline` | Briefcase icon on the event |
| DHS | 🏷 `mdi:tag-outline` | Tag icon on the event |

**How it's stored:** calendars in Home Assistant don't have a "type" field, so the card adds a tag such as `#work` to the end of the event's description. The card hides the tag and shows the icon instead. This also works the other way round – type `#holiday`, `#birthday`, `#work` or `#dhs` into the description (or title) of an event in Google or Apple Calendar and the card will pick it up.

**Customise the list in the visual editor** – open **Event types** to rename a type, give it another icon, change its style, switch on a countdown, reorder the list, remove the ones you don't use (e.g. *DHS*) or **Add type**. A type you add takes its tag from its name, e.g. *School holidays* → `#school_holidays`.

Need a new type for one calendar? Open the calendar, pick **＋ New type…** in its **Type** dropdown, give it a name, icon and style, and **Create type** – it's added to the list and set on that calendar in one go.

The same in YAML with `event_types` – built-in types keep their defaults, so you only need to set what you want to change, and you can add your own:

```yaml
event_types:
  - standard
  - holiday
  - birthday
  - id: work
    name: Work
  - id: dhs
    name: DHS
    icon: mdi:home-heart        # pick any MDI icon
  - id: school
    name: School
    icon: mdi:school
  - id: appointment
    name: Appointment
    icon: mdi:stethoscope
    countdown: true
default_event_type: standard
```

| Type option | Description |
|---|---|
| `id` | Short name used for the tag, e.g. `school` → `#school` |
| `name` | Name shown in the dropdown |
| `icon` | MDI icon shown on events of this type |
| `style` | `banner` (shown like a holiday) or `birthday` (cake style, *turns X*) |
| `all_day` | `true` to switch on All day when this type is picked |
| `repeat` | Default repeat when picked: `daily`, `weekly`, `fortnightly`, `monthly`, `yearly` |
| `countdown` | `true` to show a countdown card for upcoming events of this type |
| `countdown_limit` | Only the next N events of this type get a card (birthdays default to `2`) |
| `countdown_days` | Only events within this many days get a card (default: the card's `countdown_days`, 365) |
| `countdown_calendars` | `true` to also count down events from calendars of this type, not just tagged events (on by default for birthdays and anniversaries) |
| `hide_name` | `true` to show only the icon on events of this type, e.g. *🎂 Heino* instead of *Birthday · Heino* (the age stays, e.g. *turns 70*). It also removes the type's word from titles – *Geburtstag Heino*, *Heino's birthday* or *Urodziny Heino* all show as *🎂 Heino* (editing keeps the full title). Also *Only the icon on events* in the visual editor. Requested by [@oliverlinsenmaier](https://github.com/oliverlinsenmaier) in [#33](https://github.com/mimikm/Home-Calendar-Card/issues/33) |

**Tip:** to get a birthday icon on events without making a calendar a "birthday calendar" (no countdowns, keeps its Planner column), create your own type in **Event types** – e.g. *Birthday (icon)* with the cake icon and *Normal* style – and set the calendar's **Type** to it, or turn off **Countdown** on the Birthday type.

### Calendar types (your own)

Every calendar has a **Type** – *Events*, *Birthdays*, *Anniversaries*, *Name days* or *Holidays*. You can also set a calendar to **any event type, including your own**, so a whole calendar gets that type's icon and style – no `#tags` needed:

```yaml
event_types:
  - standard
  - holiday
  - birthday
  - work
  - id: school
    name: School holidays
    icon: mdi:school
    style: banner          # shown like a holiday
    all_day: true
calendars:
  - entity: calendar.family
  - entity: calendar.school_holidays
    type: school           # every event becomes a "School holidays" banner with the school icon
  - entity: calendar.dad_work
    type: work             # Dad's events get the briefcase icon
```

- Your types appear in the calendar's **Type** dropdown in the visual editor.
- A type with `style: banner`, `birthday`, `anniversary` or `nameday` works like the matching built-in calendar type: it's **not a person**, so it gets no Planner column and isn't offered in the to-do person buttons.
- Any other type (like `work`) keeps the calendar as a person, and only adds the icon to its events.
- A `#tag` on a single event still wins over the calendar's type.

**Several holiday calendars** (school holidays, public holidays, vacations…) no longer hide each other: in **Month view** every holiday gets its own label in its calendar's colour, and the day is tinted with all of their colours.

### Week numbers

Plan by week number? Turn on **Show week numbers** in the visual editor, or:

```yaml
show_week_numbers: true
```

![Month view with week numbers](images/week-numbers.png)

- **Month view** gets a slim column on the left with the week number of each row.
- **Week** and **Planner** views show it next to the dates, e.g. *Week 43 · 19 Oct – 25 Oct* (*KW 43* in German, *43. hét* in Hungarian…).
- Numbers follow the **ISO 8601** standard used across Europe (weeks start on Monday, week 1 contains the first Thursday of January), even if your week starts on Sunday – so they match your work and school calendars.

<sub>Requested by [@ydiazvaldivia](https://github.com/ydiazvaldivia) in [#4](https://github.com/mimikm/Home-Calendar-Card/issues/4).</sub>

### Rolling Month and Week views

On a phone or a hallway screen you usually want what's coming up – not a calendar month where today sits in the last row. Set it in the visual editor, or:

```yaml
month_weeks: 3        # Month view shows 3 weeks (1–6) instead of the calendar month
month_start: today    # …starting today (or "week" for the start of the week)
week_start: today     # Week view shows today and the next 6 days
```

- ‹ › move by the number of weeks shown; **Today** jumps back.
- Weekday headings follow the start day, and with week numbers on the label shows the range, e.g. *Week 44–46*.
- On phones, `month_mobile: both` shows short titles in the day boxes **and** the tapped day's list under the month.

<sub>Contributed by [@D3LZ-D3LZ-D3LZ](https://github.com/D3LZ-D3LZ-D3LZ) in [#15](https://github.com/mimikm/Home-Calendar-Card/pull/15) – thank you!</sub>

### Multi-day events

All-day events that last two days or more – a holiday, a school trip, a conference – show as **one continuous bar** across their days instead of a copy in every day box.

![Month view with multi-day bars](images/multiday-bars.png)

- **Month view** – the bar spans the days in each week row (continuing on the next row with a square edge); a few lanes are shown, extra ones fold into *+N*.
- **Week view** – bars sit in a strip under the day headings, above the timed events. On phones, where days stack, each day lists the event as before.
- **Planner view** – a bar runs down the person's column for each day of the event.
- Tap a bar to open the event, same as any other event.

Prefer the old look? Turn off **Multi-day events as one bar** in the visual editor, or:

```yaml
multiday_bars: false
```

**Agenda view** lists a multi-day event on every day by default (*All day · 2/5*). To list it **once**, set **Multi-day events in Agenda** to **First day only**:

```yaml
agenda_multiday: first
```

It then shows on its first day as *All day · until 13 Nov · 7 days*. An event that's already under way shows once at the top of today as *Until 13 Nov · day 3 of 7*, so it doesn't drop out of the list. Timed events that run past midnight (e.g. a weekend away, Fri 18:00 – Sun 14:00) also show once, as *18:00 – Sun 14 Dec 14:00*.

<sub>Requested by [@NorthPacific45](https://github.com/NorthPacific45) and [@renaybbbb](https://github.com/renaybbbb) in [#16](https://github.com/mimikm/Home-Calendar-Card/issues/16).</sub>

### Calendar filters

Some calendars are full of things you don't want on the family screen – for example a work calendar that also lists every colleague's holiday. Filter them per calendar (in the visual editor, open the calendar's settings):

```yaml
calendars:
  - entity: calendar.work
    exclude: "vacation|holiday|out of office"   # hide events containing any of these words
    exclude_all_day: true                       # and hide all-day events
  - entity: calendar.school
    include: "match|training"                   # only show events containing one of these words
    match_in: [title, description]              # look in the title and the notes (default: title only)
```

- Words are separated by `|`, upper/lower case doesn't matter, and a word matches anywhere (`out of office` matches *Anna – Out of Office*).
- Filtered events disappear from every view and from countdowns. They're only hidden in the card – they stay in Home Assistant, so automations still see them.
- Calendars with a filter show **filtered** in the editor's calendar list.

### Travel time to events

How long will it take to get there – right now, with traffic? For upcoming events with a location, the card shows the live drive time and when to leave, using Home Assistant's **Waze Travel Time** integration.

![Travel time on an event](images/travel-time.png)

1. Add the integration: **Settings → Devices & services → Add integration → Waze Travel Time** (any origin/destination – the card only needs the integration installed).
2. Turn on **Travel time (Waze)** in the visual editor, or:

```yaml
travel_time: true
# or with options:
travel_time:
  origin: zone.home        # where you drive from – a zone, person or device tracker (default zone.home)
  region: eu               # eu, us, na, il, au – default: from your Home Assistant country
  vehicle_type: car        # car, taxi, motorcycle
  hours_ahead: 12          # only events starting in the next 12 hours
  avoid_toll_roads: false
  avoid_ferries: false
  geocode: true            # look up addresses with OpenStreetMap – see below
```

- Events show e.g. **🚗 25 min**. An hour before you need to go it says **25 min · Leave by 18:35**, and when it's time it turns red: **Leave now**.
- Tap the event for the drive time, distance and leave-by time.
- Shown in Agenda view, the phone Month list and the event pop-up. Only timed events with a location get it – not all-day or private events.
- Each place is looked up again every 10 minutes (`refresh`), so the times follow the traffic. Places Waze can't find (e.g. *Grandma's*) are skipped – use a real address in the event's location.

**Addresses not working any more?** Home Assistant's Waze integration [stopped turning addresses into coordinates](https://github.com/home-assistant/core/issues/191329), so only coordinates (e.g. `51.5007,-0.1246`) work there now. Turn on **Look up addresses with OpenStreetMap** (`geocode: true`) and the card finds each address's coordinates first, using the free OpenStreetMap geocoder – no account or API key needed.

- Each address is looked up once and remembered in the browser for 30 days, so it's only a handful of lookups.
- It's off by default because it sends your events' locations to [OpenStreetMap](https://nominatim.org/) (only the location text – nothing else).
- Locations that are already coordinates are used as they are.
- Calendar apps often save a place as *"Starbucks, 123 Main St, Suite 200, Springfield, IL 62701, USA"*. If the full text isn't found, the card tries again without the business name, then without the suite/unit and country.
- **Not working?** Remember the chip only shows for events in the next `hours_ahead` hours (12 by default). Open your browser's console (F12) – the card writes lines starting with `home-calendar-card: travel` saying which addresses were found, which weren't, and any error from Waze.

<sub>Address lookup requested by [@dannybean](https://github.com/dannybean) in [#28](https://github.com/mimikm/Home-Calendar-Card/issues/28).</sub>

<sub>Requested by [@dannybean](https://github.com/dannybean) in [#10](https://github.com/mimikm/Home-Calendar-Card/issues/10).</sub>

### Private events

Some things shouldn't be on the kitchen wall – a surprise party, a doctor's appointment, a present to buy. Mark them **private** and the card shows only **🔒 Private** and the time, so everyone can see you're busy but not what for.

- In **Add / Edit event**, switch on **🔒 Private**. The card adds a `#private` tag to the description (like event types).
- From Google, Apple or Outlook, just add `#private` to the event's description. Translations work too: `#prywatne`, `#privado`, `#privato`, `#prive`, `#privat`.
- Make a whole calendar private with `private: true` in its calendar options.

Private events show **"Private"** in every view (Agenda, Week, Month, Planner): no title, place, notes or event type, and they never get an automatic countdown. Tap one to see its time and calendar. **Edit** still opens the real details, so you can change them or switch Private off.

> This hides details on the screen – it isn't a security feature. Anyone with access to your calendar in Google or in Home Assistant can still read the event. To stop people opening the real details from the card, turn off `allow_edit`.

### Repeating events

The **Repeat** dropdown offers every day / week / 2 weeks / month / year. Repeating events are created through Home Assistant's calendar API with a recurrence rule. Local Calendar and Google Calendar support this; if a calendar's integration doesn't, the card shows the error and you can save it as a one-off instead.

### To-do list

A shared family to-do list below the calendar, grouped by person.

1. Create a list: **Settings → Devices & services → Add integration → Local To-do**, e.g. *Family*. (Any to-do integration works – Google Tasks, Todoist, etc.)
2. Set it on the card:

```yaml
todo_entity: todo.family
```

- **People come from your calendars** – every calendar of type *Events* is a person you can assign tasks to, using the display name you gave it (e.g. *Oliver*, *Emma*, *Family*). There's also an **Everyone** option.
- **Add a task** – type it, optionally pick a due date, tap the person and press **+** (or Enter). Anyone using the dashboard can add.
- **Tick to finish** – the task is marked done and disappears from the list. An **Undo** button appears for a few seconds.
- **Edit or delete** – tap a task's name to change it, move the due date, assign it to someone else or delete it (with Undo). This needs a to-do list that supports editing – Local To-do, Google Tasks and most others do. Turn off with `allow_edit_tasks: false`, or keep editing but hide Delete with `allow_delete_tasks: false`.
- **Due dates** – shown as *Today*, *Tomorrow* or the date; overdue tasks turn red.
- **Live** – changes made on another phone or in HA's own To-do page show up instantly.

**Position** – `todo_position: top | bottom | left | right`. Left and right become a sidebar when the card is at least 900px wide (on narrower screens they fall back to the bottom). In full-screen layouts, top and bottom show the groups in one scrolling row so the calendar keeps most of the height.

**Auto-hide** – `todo_autohide: 30` folds the list into a slim bar (top/bottom) or a vertical tab (left/right) showing the task count. Tap it to open; it folds away again after 30 seconds without use (it waits while someone is typing a task). `todo_autohide: true` uses 30 seconds. Both options are also in the visual editor.

#### Recurring chores, upcoming and done tasks

Great with recurring-chore integrations such as **Chore Calendar**, which keep only the *next* occurrence of each chore as a to-do and the future ones in a calendar:

```yaml
todo_entity: todo.household_chores
todo_group_by: due                       # Overdue / Today / Tomorrow / each day / Anytime
todo_days_ahead: 7                       # only the coming week
todo_calendar: calendar.household_chores # future repeats, shown read-only
todo_show_completed: true                # "Done" section
todo_completed_days: 7
```

- **Grouped by due date** – Overdue (red), Today, Tomorrow, then one group per day, and *Anytime* for tasks without a date. Each task shows who it's for.
- **Upcoming repeats** – occurrences from `todo_calendar` appear in their day with a dashed calendar icon. They can't be ticked yet – the real task appears when it's due. Repeats that match an existing task on the same day (same name) are not shown twice.
- **Done section** – tap **Done** to open it: tasks completed in the last `todo_completed_days` days, newest first, with when and who. **Tap the tick to un-tick** a task (it goes back to the list).
- **Who did it** – Home Assistant doesn't record who completes a task, so when someone ticks a task *in this card* it adds `Done by: <HA user> (date time)` to the task's notes (lists that support notes, e.g. Local To-do). On a shared wall tablet that's the tablet's HA user. Turn off with `todo_record_done_by: false`.
- Tasks without a completion time (some integrations don't store one) still appear in Done – the most recent 10.
- With `todo_on_done: remove`, ticked tasks are deleted, so the Done section stays empty.

All of these are also in the visual editor under the to-do settings.

How it's stored: the person is saved in the task's description as `For: Emma`, so it's readable in HA's To-do page too. Lists that don't support descriptions get a `[Emma]` prefix in the task name instead. If you rename a calendar later, existing tasks stay under the old name until you edit them.

#### One list per person

If everyone already has their own to-do list in Home Assistant (for example the list on each person's phone, or their own Google Tasks list), link it to their calendar. Every task in that list then belongs to that person automatically, with no `For:` needed, so tasks added from a phone show up in the right place.

In the visual editor, open a calendar's settings and pick its **Own to-do list**. In YAML:

```yaml
todo_entity: todo.family      # optional shared list – keep it for Everyone / people without a list
calendars:
  - entity: calendar.emma
    person: person.emma
    todo: todo.emma_phone
  - entity: calendar.oliver
    person: person.oliver
    todo: todo.oliver_phone
```

- Tasks from all lists are shown together, grouped by person as usual (or by due date).
- **Adding** a task for Emma puts it in her own list. People without their own list (and *Everyone*) use the shared `todo_entity` with `For: <name>`, as before.
- **Ticking, editing and deleting** always go to the list the task came from.
- `todo_entity` is optional: with only personal lists, the person buttons show just the people who have a list.
- **Empty lists still show** – a person with their own list keeps their box even when it's empty (*Nothing to do*), so it's clear their list is connected. Turn off with `todo_show_empty: false` (or **Show people with an empty own list** in the editor).

<sub>Requested by [@xzyriel](https://github.com/xzyriel) in [#20](https://github.com/mimikm/Home-Calendar-Card/issues/20).</sub>

#### More lists as tabs (shopping list etc.)

Add more to-do lists – a shopping list, a DIY list – and each gets its **own tab** at the top of the to-do block. Pick them under **More lists as tabs** in the visual editor, or in YAML:

```yaml
todo_entity: todo.family          # the main "To-do" tab (shared + personal lists, grouped by person)
todo_lists:
  - entity: todo.shopping_list
    title: Shopping               # optional – defaults to the list's name
    icon: mdi:cart                # optional
  - todo.diy                      # just the entity is fine too
```

- Each tab shows how many open items it has; the pop-up button counts all lists.
- An extra list is a **plain checklist** – no person grouping or *For:*. Adding, ticking, editing and Undo go to that list.
- The card remembers the last tab you opened.
- `todo_entity` is optional here too: with only `todo_lists`, the first list opens straight away (no tabs if there's just one).

<sub>Requested by [@koderthomas](https://github.com/koderthomas) in [#21](https://github.com/mimikm/Home-Calendar-Card/issues/21).</sub>

### Adding an event to several calendars

Swimming for both kids? In **Add event**, tap **Several** next to *Calendar*, then tap each calendar (or person) it's for – a ✓ marks the chosen ones. **Save** creates the event in each of them.

- Each calendar gets its **own copy**, as Google and Apple don't share one event between calendars – editing or deleting later changes one copy at a time.
- If one calendar can't take it (e.g. read-only), the others are still added and the card tells you which failed; **Save** again retries only those.

<sub>Requested by [@tjorgekaiser](https://github.com/tjorgekaiser) in [#29](https://github.com/mimikm/Home-Calendar-Card/issues/29).</sub>

### Editing events

Tap any event and press **Edit**. The same form as adding opens, filled in with the event's details – change anything and press **Save**.

- **Move to another calendar** – tap a different calendar chip (e.g. from *Family* to *Emma*). The event is created in the new calendar and removed from the old one.
- **Change the type** – pick another type, e.g. back to **Standard**. Switching from an all-day type to a timed one fills in sensible times; on a calendar with its own type (e.g. a Birthday calendar) the event keeps the type you picked.
- **Repeating events** – when you save, choose **This event** (only this date) or **This and following** (this date onwards). Changing the **Repeat** setting itself always applies to *this and following*. A repeating event can also move to another calendar – this date only, or this and the following dates (earlier dates stay where they were).
- **Event types and years are kept** – a birthday stays *Leo (2016)* and keeps its *Birthday* type when you edit it.

The Edit button appears for calendars whose Home Assistant integration supports updating events, such as Local Calendar.

**Google Calendar** – Home Assistant can add and delete Google events but not change them. So the card edits them by **replacing** the event: it creates the new version and then deletes the old one. The form shows a note when this happens. Guests, reminders, Meet links and colours set in Google aren't copied to the new event, and repeating Google events can't be edited this way (delete and re-add them instead). To switch this off, set `edit_by_replace: false`.

For calendars that can't do either, the pop-up says the calendar can't edit events. Turn editing off completely with `allow_edit: false` (also in the visual editor).

### Deleting events

Tap any event and press **Delete** in its pop-up. You'll be asked to confirm:

- **One-off events** – *Delete* or *Cancel*.
- **Repeating events** – choose **This event**, **This and following** (this date onwards) or **All events** (the whole series).

The Delete button only appears for calendars whose Home Assistant integration supports deleting (Local Calendar and Google Calendar do). For other calendars the pop-up says so. To stop events being deleted from a shared screen, set `allow_delete: false` (also in the visual editor).

### Planner view (a column per person)

#### Recommended: split a shared family calendar by leading names

For precise assignment rather than substring matching, optionally configure
`title_persons` on the card and `title_person` on each calendar entry:

```yaml
type: custom:home-calendar-card
default_view: planner
planner_start: today
planner_days: 5
show_calendar_chips: false
title_persons: [Alex, Ben, Mia]
calendars:
  - entity: calendar.family
    name: Alex
    title_person: Alex
    planner_hide_person_prefix: true
  - entity: calendar.family
    name: Ben
    title_person: Ben
    planner_hide_person_prefix: true
  - entity: calendar.family
    name: Mia
    title_person: Mia
    planner_hide_person_prefix: true
  - entity: calendar.family
    name: Family
    title_person: unmatched
```

Only complete configured names at the start are recognized, ignoring case and
leading whitespace. A leading list may join names using `und`, `and`, `i`,
`y`, `e`, `en`, `és`, `и`, `et`, `&`, `+` or commas.
`Alex und Ben at the park` appears in both columns; with
`planner_hide_person_prefix` both display `at the park`. `Alex macadamia workshop`
belongs only to Alex, not Mia (even though “macadamia” contains “mia”).
`Miriam` and `Visit Mia` match nobody.
`unmatched` is reserved for entries showing events with no recognized name.
The list stops when activity text starts: `Alex drives Ben` belongs only to
Alex. Unknown names are not inferred.

Assignment applies in every view and combines with existing include/exclude
filters. Display cleanup applies only in Planner (including multi-day bars);
source events, tooltips, editing and other views keep the original title.
Empty cleaned titles retain the original. Private events are not rewritten.
The settings are available in the visual editor in all ten supported languages.
Enter recognized names above the calendar list, then select a name or
“Everything else” in each calendar entry. Select “No name assignment” to
disable name-based filtering for an entry.
Existing `include`, `exclude` and `planner_title_prefix` behavior is unchanged;
the name-list cleanup takes precedence when enabled. New events still need the
leading names entered manually. Visibility toggles remain entity-based.

#### Simple alternative: substring filters and a display prefix

For basic setups, list the shared entity once per person with a different
`include` filter. These filters match anywhere in the title and can therefore
produce unintended substring matches. Prefer leading-name assignment for
reliable person matching and events involving multiple people.

```yaml
type: custom:home-calendar-card
default_view: planner
planner_start: today
planner_days: 3
show_calendar_chips: false
calendars:
  - entity: calendar.family
    name: Philipp
    include: Philipp
    planner_title_prefix: Philipp
  - entity: calendar.family
    name: Noah
    include: Noah
    planner_title_prefix: Noah
  - entity: calendar.family
    name: Lea
    include: Lea
    planner_title_prefix: Lea
```

The existing filters match text anywhere in the title, case-insensitively, not
just a name prefix. Entries with overlapping filters show the event in each
matching column. Calendar visibility remains entity-based, so toggling the
source calendar affects all its columns. Writes still target the original
calendar; include the person's name when creating a new event.

Optional `planner_title_prefix`, also available in each calendar's visual-editor
settings, removes a literal leading name from displayed Planner titles, including
multi-day bars. Matching ignores case and leading
whitespace and requires a word boundary. Spaces, colons and dashes after the name
are removed too: `Lea: Piano` becomes `Piano`, but `Leander` is unchanged.
An empty result keeps the original title. Other views, tooltips and event editing
retain the original title; the source calendar is never changed.

Like a printed family planner on the fridge: **days down the side, one column per person**, so you can see who's doing what all week at a glance. Pick **Planner** in the view buttons, or make it the default:

```yaml
default_view: planner
calendars:
  - entity: calendar.family
    name: Family
    planner_column: false   # optional: show family events next to the date instead of in their own column
  - entity: calendar.emma
    person: person.emma
  - entity: calendar.oliver
    person: person.oliver
  - entity: calendar.birthdays
    type: birthday
```

- Every normal calendar (`type: events`) gets a column with the person's photo and name at the top, in the order of your `calendars` list.
- **Tap an empty box** to add an event straight into that person's calendar on that day. Tap an event to open it.
- Birthday, anniversary and name day calendars, bank and school holidays, and calendars with `planner_column: false` show in the date box on the left.
- Today is highlighted and weekends are shaded. The weather for each day sits under the date.
- Hiding a calendar with its button in the calendar bar also hides its column.
- In `fill`/`fullscreen` the days stretch to fill the screen. On a phone the columns scroll sideways while the dates stay in place.

**Group columns** – lots of calendars? Give several the same `group` and `planner_column: group`, and they share one column, e.g. *Mum*, *Dad*, *Kids*, *Activities*. The column shows the members' photos; events keep their own calendar colour, and tapping an empty box adds to the first calendar of the group (you can pick another in the form).

```yaml
calendars:
  - entity: calendar.oliver
    person: person.oliver
    group: Kids
    planner_column: group
  - entity: calendar.mia
    person: person.mia
    group: Kids
    planner_column: group
  - entity: calendar.football_club
    group: Activities
    planner_column: group
```

**How many days** – `planner_days: 10` shows 10 days instead of 7. `planner_start: today` starts with today at the top (no past days) instead of the start of the week, and ‹ › move by the number of days shown. Both are in the visual editor. Thanks to @ManicGTI for the idea ([#13](https://github.com/mimikm/Home-Calendar-Card/issues/13)).
- **Event size** (see *Appearance*) makes the boxes taller and the text bigger.

### Timeline week (hours, like Outlook)

Set **Week view style** to **Timeline** (`week_style: timeline`) to see the week as an hour grid: each event is a block as tall as it lasts, and events that overlap sit side by side – so you can spot clashes and free time at a glance.

![Timeline week](images/timeline-week.png)

```yaml
week_style: timeline
week_hour_start: 7     # first hour shown
week_hour_end: 22      # last hour shown
```

- **All-day events** (trips, birthdays, holidays) sit in a strip at the top, spanning their days.
- The hours **widen automatically** if an event starts earlier or ends later. The part of an overnight event that falls outside the hours is pinned to the top or bottom edge.
- A red line marks **now**; today's column is outlined.
- **Tap an empty slot** to add an event at that time (rounded to the half hour).
- On phones the week switches back to the list layout, as there's no room for 7 hour columns.

<sub>Requested by [@oliverlinsenmaier](https://github.com/oliverlinsenmaier) in [#24](https://github.com/mimikm/Home-Calendar-Card/issues/24).</sub>

### Year view (holiday planner)

The **Year** view shows the whole year like a printed holiday planner: months side by side, days 1–31 down the page, and all-day events – vacations, camps, birthdays – as thin coloured bars running down the days, with the name written along the bar. One-day events show as a small coloured label in the day itself. Birthdays and other typed events keep their icon (🎂) here too. Holiday-type calendars (e.g. school holidays) tint the days instead and show their name on the first day. Weekends are shaded and today is outlined. Up to three bars sit side by side in a month; if more overlap, the day shows **+N**.

![Year view](images/year-view.png)

Choose which calendars appear with **Show in Year view** in each calendar's settings, e.g. only *School holidays*, *Vacation* and *Birthdays*. If no calendar is ticked, all-day events from every calendar are shown. Timed appointments never appear here.

```yaml
year_start: january      # "half" = this half-year and the next, "month" = the next 12 months
calendars:
  - entity: calendar.school_holidays
    year_view: true
  - entity: calendar.vacation
    year_view: true
  - entity: calendar.family        # not in the Year view
```

- **Multi-day events are one continuous bar** down the month, staying in the same place for their whole length (up to 3 side by side, then *+N*). Each bar is labelled on its first day and again at the top of each month.
- **Holiday-banner calendars tint the days** in their colour instead of drawing a bar (several holidays share the tint), labelled on their first day – like a printed school-holiday plan.
- `year_start: half` shows this half-year and the next: July–June from July to December, and January–December from January to June.
- Tap a day to see everything on it, or a block to open the event. ‹ › move a year at a time.
- On phones the year scrolls sideways.
- Hide the button with `show_year_view: false`.

<sub>Requested by [@oliverlinsenmaier](https://github.com/oliverlinsenmaier) in [#25](https://github.com/mimikm/Home-Calendar-Card/issues/25), with continuous bars and the half-year option in [#35](https://github.com/mimikm/Home-Calendar-Card/issues/35) and [#34](https://github.com/mimikm/Home-Calendar-Card/issues/34).</sub>

### Wall display (permanent desktop / tablet)

```yaml
type: custom:home-calendar-card
layout: fullscreen
theme: midnight
browser_fullscreen: true
# ...calendars, weather, todo_entity as usual
```

- **`layout: fullscreen`** – the card covers the entire browser window (HA's header and sidebar are hidden behind it). Month and Week stretch to fill the screen, Agenda flows into columns, and the to-do list becomes a sidebar on screens 1100px and wider.
- **`layout: fill`** – fills the page but keeps HA's top bar. Put the card in a **Panel** view (dashboard view settings → View type → Panel).
- **Auto scaling** – on big screens everything is enlarged so it's readable from across the room. Override with `scale: 1.4`.
- **Keeps the screen awake** using the browser's Wake Lock (needs HTTPS, e.g. Nabu Casa or your own certificate).
- **Editing is safe** – while the dashboard is in edit mode or the card editor is open, the card shows as a normal card so you can still reach everything.
- **Hidden controls** – move the mouse or touch the screen and two buttons appear top-right for 3 seconds: *browser full screen* and *show Home Assistant* (temporarily switches to `fill` until the page is reloaded; a full-screen button in the toolbar switches back).

**Tips for a dedicated screen**
- Set this dashboard as the default on that device (Profile → Dashboard).
- On a PC, run the browser in kiosk mode, e.g. `chrome --kiosk https://your-ha/dashboard-wall/0`.
- On an Android tablet, a kiosk browser such as Fully Kiosk Browser works well.
- On an iPad, add the dashboard to the Home Screen and use Guided Access.

### Night mode & screensaver

Made for wall tablets and screens that are always on. Both cover the whole screen in `layout: fullscreen` (or just the card in a normal dashboard), and both switch themselves off while you edit the dashboard.

| Night mode (clock) | Screensaver |
|---|---|
| ![Night mode](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/night-mode.png) | ![Screensaver](https://github.com/mimikm/Home-Calendar-Card/raw/main/images/screensaver.png) |

**🌙 Night mode** – between the times you choose, the screen goes dark:

```yaml
night_mode:
  start: "22:00"
  end: "06:30"
  style: clock          # clock = black screen with a dim clock, dim = darkened calendar
  brightness: 30        # %
  wake_entity: binary_sensor.hallway_motion   # optional – wake when someone walks past
  wake_seconds: 60
```

- **Clock style** shows the time, date, tomorrow's first events and tomorrow's weather. It moves a little every minute so nothing burns into the screen.
- **Tap** (or the motion sensor) wakes the calendar for `wake_seconds`; it stays awake while someone is using it.
- **Controlled by an automation instead?** Use `when_entity: input_boolean.night` – night mode is on whenever that entity is on (works with `input_boolean`, `binary_sensor`, `switch` or `schedule`). Then `start`/`end` are ignored.
- `night_mode: true` uses the defaults above.

**🖼️ Screensaver** – after a few minutes without anyone touching the screen:

```yaml
screensaver:
  after: 5              # minutes without use
  media: media-source://media_source/local/photos
  interval: 20          # seconds per photo
  shuffle: true
  show_info: true       # clock, weather, next events and countdown on top
```

- **Photos** come from Home Assistant's **Media** library: put them in `/media/photos` (e.g. with the Samba or File editor add-on) and use `media-source://media_source/local/photos`. Sub-folders are included (two levels). You can also list plain URLs with `images: [/local/photos/beach.jpg, ...]`.
- Photos fade into each other with a slow zoom; portrait photos aren't cropped – they sit on a blurred copy of themselves.
- **No photos?** Leave `media` empty for a clean clock screen on a softly moving background.
- **One tap** (or moving the mouse) closes it – the tap never presses anything underneath.
- When it starts, the calendar jumps back to **today** in your default view, so the next person always sees the current week.
- It never starts while someone is adding an event or typing a task. During night hours, night mode takes over.
- `screensaver: true` uses the defaults (5 minutes, clock only).

Both are also in the visual editor under **Night mode** and **Screensaver**.

Both always fit the **screen**, not the card: if the card is taller than the screen (e.g. a long Agenda), the night clock and the screensaver sit on the part of the card you can see and follow when you scroll – no need for `layout: fill`.

### Appearance – bigger, clearer day boxes

Give the calendar more room by shrinking or hiding the countdowns and making the days bigger:

```yaml
show_countdowns: true        # false hides the countdown strip completely
countdown_style: compact     # cards (default) or compact one-line pills
countdown_size: 80           # countdown size in %, 50–150
event_size: 130              # day & event text size in %, 80–160 (also makes Month/Week boxes taller)
toolbar_size: 120            # top bar (tabs, navigation, date range, + Event) and calendar chips in %, 80–160
popup_size: 130              # add / edit / event pop-ups in %, 80–160
show_calendar_chips: false   # hide the calendar buttons row
```

![Default vs compact countdowns with 130% day size](images/appearance.png)

- **Compact** countdowns turn the strip into one slim row of pills (`1 day Leo`, `6 days Lake District`) – about 60% less height. Tap or hover a pill to see the date.
- **Event size** enlarges the day numbers, weather and event titles in every view, and makes Month and Week boxes taller to fit.
- In `fill`/`fullscreen` the space you free up goes straight to the day boxes.

All of these are in the visual editor under **Appearance**, with sliders for the two sizes.

### Layout designer

Design the whole card on a grid, like a dashboard of its own. Open **Layout designer** in the visual editor and press **Design my own layout** – it starts from exactly what you have now, so nothing changes until you move something. Or start from a preset: *Wall display*, *TV – no buttons*, *Compact phone* or *Classic*.

![Layout designer](images/layout-designer.png)

**Blocks** – the card is split into blocks you can place anywhere: *Date*, *Clock*, *Weather*, *Countdowns*, *View buttons*, *Date navigation*, *+ Event*, *Calendar buttons*, *Calendar* and *To-do list*.

- **Move** – drag a block. The others move out of the way while you drag, and it snaps to the grid when you let go.
- **Resize** – drag a block's right edge, bottom edge or corner. Its size shows while you drag (e.g. *6×2*).
- **Hide** – drag a block onto **Hidden** (or pick *Hide* in its settings). Tap it in *Hidden* to bring it back.
- **Settings** – tap a block for its visibility, exact size and position (± buttons) and its own options, e.g. the **Calendar** block sets where the date sits in Agenda view (*left*, *above* or *both* – [#14](https://github.com/mimikm/Home-Calendar-Card/issues/14)) and the event time position; the **Clock** block sets 24h/12h and seconds.

**The grid is yours to define**

- **Columns** – 1 to 24 (default 12). Changing the number scales every block so nothing is lost.
- **Rows** – *Auto* (rows fit their content – best for a normal card) or a fixed number, e.g. 8 (the screen is split into 8 rows – best for wall displays, what you see in the designer is what the screen shows).
- **Row and column sizes** – drag the small handles on the grid lines (above the columns, left of the rows) to make columns or rows wider or narrower. Or type relative sizes like `1 2 1`, or px values, under *More grid options*.
- **Gap** and **padding** around the blocks, and the row height for a normal card.

**Auto-hide** – set any block to *Auto-hide* and it stays hidden until someone taps the screen, then slides in and hides again after a few seconds (`autohide_seconds`, default 10). The first tap only shows the blocks, so it never presses a button by accident. Auto-hide blocks may sit **on top of** other blocks – put the view buttons over the top of the calendar and they float over it when shown, so the calendar keeps the whole space the rest of the time.

![Wall display layout with auto-hide buttons](images/layout-wall.png)

**To-do list as a pop-up** – set the *To-do list* block to **Auto-hide** and it turns into a pop-up: a small round button with the number of tasks sits in the corner, and tapping it opens the list **in the place and size you gave the block in the designer**, on top of the calendar. The calendar takes over the to-do list's space the rest of the time. The pop-up closes with its **×**, when you tap outside it, or after 30 seconds without use (change it in the block's settings – it's `todo_autohide`). While the Layout designer is on, the classic *To-do position* and *To-do auto-hide* settings are replaced by the designer, so they're hidden from the editor.

**Phone layout** – switch to **📱 Phone**. Without a phone layout, phones simply stack the blocks one under another. Press **Create phone layout** (or *Copy desktop layout*) to arrange them yourself, e.g. 4 columns. It's used when the card is narrower than 600 px (`phone_breakpoint`).

**Back to normal** – *Back to the classic layout* removes the grid; your other settings are untouched. Without a `grid:` the card works exactly as before.

In YAML it's one `grid:` section, for example:

```yaml
grid:
  columns: 12
  rows: 8
  row_sizes: [auto, auto, 1, 1, 1, 1, 1, 1]   # optional: rows 1–2 fit their content, the rest share the space
  gap: 12
  autohide_seconds: 10
  blocks:
    date:       { col: 1,  row: 1, w: 4 }
    clock:      { col: 5,  row: 1, w: 4 }
    weather:    { col: 9,  row: 1, w: 4 }
    countdowns: { col: 1,  row: 2, w: 9 }
    calendar:   { col: 1,  row: 3, w: 9, h: 6 }
    views:      { col: 1,  row: 3, w: 4, show: autohide }
    nav:        { col: 5,  row: 3, w: 4, show: autohide }
    todo:       { col: 10, row: 2, w: 3, h: 7 }
    add:        { show: hide }
    chips:      { show: hide }
  phone:                                  # optional
    columns: 4
    blocks: { ... }
```

### Layout

Arrange the card to suit your screen – handy for a TV that nobody touches, or a compact phone dashboard. In the visual editor open **Layout**, or:

```yaml
sections: [header, chips, countdowns]   # order of the parts above the calendar; leave one out to hide it
show_view_selector: false               # hide Agenda / Week / Month / Planner
show_date_navigation: false             # hide ‹ Today › and the date range
event_time_position: right              # above (default), left or right of the title
show_event_location: false
show_event_calendar: false
```

![Event time above the title vs on the same line](images/event-layout.png)

- **Sections** – `header` (date, clock & weather), `countdowns`, `toolbar` (view buttons, date navigation and **+ Event**) and `chips` (calendar buttons). List them in the order you want; any you leave out are hidden. In the editor, drag them to reorder and untick to hide.
- **Non-touch screens** – with the view buttons and date navigation hidden and `allow_add: false`, the whole toolbar row disappears, giving the days more room ([#14](https://github.com/mimikm/Home-Calendar-Card/issues/14)).
- **Compact Agenda** – `event_time_position: left` or `right` puts the time on the same line as the title, so each event takes about half the height ([#11](https://github.com/mimikm/Home-Calendar-Card/issues/11)).
- The older `show_header`, `show_countdowns` and `show_calendar_chips` switches still work.

### Month view on phones

On a phone the day boxes are only about 45px wide, so Month view needs a different approach. Choose it in the visual editor under **Appearance** or with `month_mobile` ([#7](https://github.com/mimikm/Home-Calendar-Card/issues/7)):

| `month_mobile` | On a phone |
|---|---|
| `list` (default) | Dots in the grid; **tap a day** and its events are listed under the month, like the phone calendar apps. Today is selected to start with |
| `text` | Taller day boxes with short event titles (up to 3, then *+N*) |
| `both` | Short event titles in the day boxes, **and** the tapped day's events listed under the month |
| `dots` | Coloured dots only (the previous behaviour) |

![Phone Month view: list (left) and text (right)](images/phone-month.png)

On wider screens Month view is unchanged and tapping a day opens its pop-up.

### Clock

A big clock in the header, between the date and the weather – handy on wall displays:

```yaml
show_clock: true
clock_seconds: true    # default – set false for hours and minutes only
clock_format: 24h      # auto (default, follows time_format / your HA profile), 24h or 12h
```

![Clock in the header and a private event](images/clock-private.png)

It ticks every second without redrawing the calendar, so it's light even on older tablets. It scales with the screen in `fullscreen`, and switches off with the rest of the header if you set `show_header: false`. Find it in the visual editor under **Appearance**.

### Themes

| Theme | Look |
|---|---|
| `auto` | Follows your Home Assistant theme (default) |
| `nordic` | Light, cool slate with a blue accent |
| `sunset` | Warm cream with a coral accent |
| `forest` | Soft sage with a deep green accent |
| `midnight` | Dark navy with a sky-blue accent |
| `graphite` | Dark charcoal with an amber accent |

Each theme also has a matching calendar colour palette, used for any calendar without its own `color`.

```yaml
theme: midnight
```

### Visual editor

Everything except countdowns can be set in the visual editor:

- **Theme** – shows the current theme; tap it to open the preview tiles and pick another
- **Calendars** – each calendar is a compact row showing its colour, name (with the person's photo), entity and type. **Tap a row** to open its settings: pick the entity, give it a **display name**, link a **person** for their photo and set the **calendar type** (Events, Birthdays, Anniversaries, Imieniny, Holidays). Tap the colour dot to change its **colour** without opening the row. Reorder with the arrows, remove with the bin, add more with **Add calendar** (new calendars open straight away). **Expand all / Collapse all** when you have many
- A calendar whose entity no longer exists is shown with its entity in red
- **Display** – title, weather, default view, week start, time format and more

Countdowns are kept when you use the visual editor – edit them in the code editor.

### Backup & restore

At the bottom of the visual editor, **Backup & restore** keeps a copy of the card's settings:

- **Download backup** saves everything – calendars, colours, types, layout, to-do lists, countdowns – as a dated file, e.g. `home-calendar-card-2026-11-16.json`.
- **Copy** puts the same backup on the clipboard (handy on phones and tablets, where downloads can be awkward).
- **Restore from file** loads a backup back. The card shows when it was made and how many calendars it has, and asks before replacing anything; then press **Save** in Home Assistant to keep it.

Use it before big changes, or to copy your setup to another dashboard or another Home Assistant. A plain card config saved as JSON works as a backup file too.


## Using it

- **Tap a day number** (any view) to see that day's events and add one on that date
- **Tap an event** for details: time, location (opens in Maps), calendar, description (web links in it are clickable and open in a new tab) and that day's forecast
- **Tap the weather pill** to open the weather entity's more-info dialog
- **Tap a calendar chip** to hide/show it

## Getting birthday and holiday calendars

- **Birthdays** – in Google Calendar, add the *Birthdays* calendar (it's built from your Google Contacts); it then appears in the Google Calendar integration. On iCloud, the *Birthdays* calendar can be added via CalDAV.
- **Bank holidays** – add the [Holiday integration](https://www.home-assistant.io/integrations/holiday/) (choose your country), or subscribe to a holidays calendar in Google.
- **School holidays** – most councils publish an iCal feed; subscribe to it in Google Calendar or use the [Remote Calendar integration](https://www.home-assistant.io/integrations/remote_calendar/).

## Languages

The card and its visual editor are available in:

| Language | Code |
|---|---|
| English | `en` |
| Polski | `pl` |
| Español | `es` |
| Deutsch | `de` |
| Italiano | `it` |
| Nederlands | `nl` |
| Magyar | `hu` |
| Português (Brasil) | `pt` – thanks to [@DiogoAbu](https://github.com/DiogoAbu) ([#17](https://github.com/mimikm/Home-Calendar-Card/pull/17)) |
| Français | `fr` – thanks to [@James31830](https://github.com/James31830) ([#30](https://github.com/mimikm/Home-Calendar-Card/pull/30)) |
| Српски | `sr` – thanks to [@cpmarexel2f](https://github.com/cpmarexel2f) ([#18](https://github.com/mimikm/Home-Calendar-Card/pull/18)) |
| Srpski (latinica) | `sr-Latn` – thanks to [@cpmarexel2f](https://github.com/cpmarexel2f) ([#18](https://github.com/mimikm/Home-Calendar-Card/pull/18)) |
| Eesti | `et` |

The language follows your Home Assistant profile automatically. Set `language: pl`, `language: sr`, or `language: sr-Latn` (or pick it in the visual editor) to force one. Dates, weekdays and month names always use your language's normal format.

**Name days 🌷** – the **Name day** type is available in every language (*imieniny*, *névnap*, *onomastico*, *Namenstag*, *naamdag*, *onomástica*, *dia do santo*, *fête*, *имендан / imendan*). Name days repeat every year, get their own gold countdown colour, and the next two appear as countdown cards. Add one from the card, or tag an event in Google/Apple Calendar with `#nameday` (or a translation below). A whole calendar of name days can be set to *Calendar type: Name days* in the editor.

You can also type these tags in Google or Apple Calendar instead of the English ones (no accents needed):

| Language | Birthday | Anniversary | Holiday | Work | Name day | Private |
|---|---|---|---|---|---|---|
| Polski | `#urodziny` | `#rocznica` | `#wakacje`, `#urlop` | `#praca` | `#imieniny` | `#prywatne` |
| Español | `#cumpleanos` | `#aniversario` | `#vacaciones` | `#trabajo` | `#onomastica`, `#santo` | `#privado` |
| Deutsch | `#geburtstag` | `#jahrestag` | `#urlaub`, `#ferien` | `#arbeit` | `#namenstag` | `#privat` |
| Italiano | `#compleanno` | `#anniversario` | `#vacanza`, `#ferie` | `#lavoro` | `#onomastico` | `#privato` |
| Nederlands | `#verjaardag` | `#jubileum` | `#vakantie` | `#werk` | `#naamdag` | `#prive` |
| Magyar | `#szuletesnap`, `#szulinap` | `#evfordulo` | `#szabadsag` | `#munka` | `#nevnap` | `#privat` |
| Português | `#niver` | `#bodas` | `#ferias`, `#feriado` | `#trabalho` | `#onomastico`, `#santo` | `#privado` |
| Français | `#anniversaire` | – | `#vacances`, `#conges` | `#travail` | `#fete` | `#prive`, `#privé` |
| Српски | `#рођендан`, `#рођ` | `#годишњица` | `#одмор`, `#боловање` | `#посао` | `#имендан` | `#приватно` |
| Srpski (latinica) | `#rođendan`, `#rođ` | `#godišnjica` | `#odmor`, `#bolovanje` | `#posao` | `#imendan` | `#privatno` |
| Eesti | `#sünnipäev`, `#sunnipaev` | `#aastapäev`, `#aastapaev` | `#püha`, `#puhkus` | `#töö` | `#nimepäev`, `#nimepaev` | `#privaatne` |


In Portuguese `#aniversario` would mean a birthday, but the tag already means *Anniversary* in Spanish and Italian, so use `#niver` for birthdays.

**🙏 Help us improve the translations.** German, French, Italian, Dutch, Hungarian, Portuguese and Serbian are new, and some wording may sound odd to a native speaker. If you spot something, please [open an issue](https://github.com/mimikm/Home-Calendar-Card/issues) or a pull request with the better wording – every fix is welcome. The texts are in the `I18N` section at the top of `home-calendar-card.js`.

Your own `event_types` names, calendar names and `todo_title` are shown exactly as you write them.

## Calendar updates

The card re-reads Home Assistant every 5 minutes (`refresh_interval`), but Home Assistant itself only checks **Google Calendar** and **iCloud/CalDAV** for changes about every **15 minutes**. So an event you add, move or delete on your phone can take a while to show up – even after refreshing the page.

- **⟳ button** – tap it next to *Today* to make Home Assistant sync your calendars and to-do lists **now**; the card reloads a couple of seconds later. Hide it with `show_refresh_button: false`.
- **Sync automatically** – `calendar_sync_minutes: 5` makes the card ask Home Assistant to sync every 5 minutes (minimum 5). It's off by default because **every open screen** does this – with several wall tablets, consider the automation below instead, which runs once for the whole house:

```yaml
automation:
  - alias: Sync calendars every 5 minutes
    triggers:
      - trigger: time_pattern
        minutes: "/5"
    actions:
      - action: homeassistant.update_entity
        target:
          entity_id:
            - calendar.family
            - calendar.emma
```

Both use Home Assistant's `homeassistant.update_entity` action, which tells the calendar's integration to check for changes straight away.

<sub>Requested by [@xzyriel](https://github.com/xzyriel) in [#23](https://github.com/mimikm/Home-Calendar-Card/issues/23).</sub>

## Troubleshooting

- **Home Assistant slow or restarting with big calendars** – fixed in v1.20.3. The card now asks Home Assistant for much less: calendars are read two at a time, a calendar listed several times is read once, countdowns are cached for an hour (other calendars are checked for countdown events a year ahead – lower it with `countdown_scan_days` if needed), and the visual editor waits until you stop typing. Since v1.20.3 it also reuses events it has already loaded when you switch views, the Year view only reads calendars ticked *Show in Year view*, hidden countdowns aren't fetched, refreshing pauses while the screen is off, and CalDAV/iCloud calendars refresh every 15 minutes. On a small machine (e.g. a Raspberry Pi / Home Assistant Yellow) with CalDAV, you can go further with `refresh_interval: 15`, `countdown_scan_days: 14`, `countdown_days: 60`, `month_weeks: 3` or `show_year_view: false`.

- **No weather on days** – your weather entity must support a *daily* forecast. Hourly-only providers will show the current conditions in the header only.
- **"Event" button missing** – none of the configured calendars support creating events. Check the calendar's integration.
- **"+ Event" button disappeared after using the visual editor** – fixed in v1.15.1. Older versions could save a calendar written as a plain `- calendar.xyz` line as a long list of single letters (`'0': c`, `'1': a`, …). v1.15.1 reads those correctly and tidies them up the next time you save in the visual editor; you can also replace the list with `- calendar.xyz` by hand.
- **"This calendar can't edit/delete events"** – the card offers Edit and Delete only when the calendar's integration supports it in Home Assistant. Google Calendar events are edited by replacing them (see *Editing events*); repeating Google events can only be deleted. Read-only feeds can't change anything.
- **New, changed or deleted events take a while to appear** – Home Assistant only checks Google and iCloud about every 15 minutes. Tap ⟳ to sync now, or see *Calendar updates*.

## Roadmap

Planned features – ideas and votes are welcome in [Issues](https://github.com/mimikm/Home-Calendar-Card/issues).

- 🎤 **Add events by voice** – a microphone button in the *Add event* window: say *"Dentist for Mia next Tuesday at 3pm"* and the title, date, time, calendar and event type are filled in for you to check and save. Uses Home Assistant's own voice pipeline (HA Cloud or local Whisper), so it works in the Companion app and on wall tablets, in all the card's languages. The microphone needs HTTPS.
- 🌐 **Web panel for wall displays** – show a web page (radar map, bus times, school menu, your own dashboard) or a camera next to the calendar. Choose the position, set its size with a slider or by dragging its edge, zoom the page to fit, auto-refresh, rotate several pages, and lock it so taps can't navigate away. Only works with sites that allow being embedded, and over HTTPS only with `https://` pages.
- 🗣️ **Voice assistant tip** – a ready-made script and guide for adding events by talking to Assist or a voice speaker with an AI conversation agent.

## Support

If you like this card, you can [buy me a coffee ☕](https://buymeacoffee.com/mimikm).

Switching energy supplier in the UK? Joining **Octopus Energy** with my referral code gets us both account credit – find it at [octopusreferralcode.com](https://octopusreferralcode.com) 🐙⚡

## License

MIT
