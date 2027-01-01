/*
 * Home Calendar Card for Home Assistant
 * Shows Google, Apple (iCloud via CalDAV) or any other HA calendar entities
 * in Agenda / Week / Month views with daily weather forecasts, and lets you
 * add (and delete) events on any calendar that supports it. Supports per-person
 * calendars with avatars, birthday and holiday calendars, and countdowns.
 *
 * https://github.com/mimikm/Home-Calendar-Card
 */

const CARD_VERSION = "1.20.5-beta.1";

// Literal, complete names at the start only; longest names take precedence.
function titlePersons(summary, configured) {
  const original = String(summary || "");
  const names = [...new Set((Array.isArray(configured) ? configured : [])
    .map(n => String(n).trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  const match = text => names.find(name =>
    text.toLowerCase().startsWith(name.toLowerCase()) &&
    !/^[\p{L}\p{N}_]/u.test(text.slice(name.length)));
  let rest = original.trimStart();
  const persons = [];
  let name = match(rest);
  while (name) {
    persons.push(name.toLowerCase());
    rest = rest.slice(name.length);
    const separator = rest.match(/^\s*(?:(?:,|&|\+)\s*(?:(?:und|and|i|y|e|en|és|и|et)\s+)?|(?:und|and|i|y|e|en|és|и|et)\s+)/iu);
    if (!separator) break;
    const next = rest.slice(separator[0].length);
    name = match(next);
    if (!name) break;
    rest = next;
  }
  return { persons: [...new Set(persons)], title: persons.length ? rest.replace(/^[\s:–—-]+/u, "") || original : original };
}

const DEFAULT_COLORS = ["#4285F4", "#EA4335", "#34A853", "#F9AB00", "#A142F4", "#24C1E0", "#F06292", "#FF7043"];

const WX_ICON = {
  "clear-night": "mdi:weather-night", cloudy: "mdi:weather-cloudy", exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog", hail: "mdi:weather-hail", lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy", partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring", rainy: "mdi:weather-rainy", snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy", sunny: "mdi:weather-sunny", windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};
const WX_COLOR = {
  sunny: "#F9A825", "clear-night": "#7E57C2", partlycloudy: "#FFB300", cloudy: "#90A4AE", fog: "#90A4AE",
  rainy: "#42A5F5", pouring: "#1E88E5", "lightning-rainy": "#7E57C2", lightning: "#FBC02D",
  snowy: "#90CAF9", "snowy-rainy": "#64B5F6", hail: "#81D4FA", windy: "#4DB6AC", "windy-variant": "#4DB6AC",
  exceptional: "#EF5350",
};

// Colour themes. "auto" follows the Home Assistant theme.
const THEMES = {
  auto: { name: "Home Assistant" },
  nordic: {
    name: "Nordic", dark: false,
    vars: { bg: "#F8FAFC", text: "#1E293B", muted: "#64748B", line: "rgba(100,116,139,.18)", soft: "rgba(100,116,139,.08)", accent: "#3B82F6", onAccent: "#FFFFFF" },
    palette: ["#3B82F6", "#EF4444", "#10B981", "#F59E0B", "#8B5CF6", "#06B6D4", "#EC4899", "#F97316"],
  },
  sunset: {
    name: "Sunset", dark: false,
    vars: { bg: "#FFF8F1", text: "#3D2C29", muted: "#8C6E63", line: "rgba(140,110,99,.2)", soft: "rgba(232,121,77,.08)", accent: "#E8794D", onAccent: "#FFFFFF" },
    palette: ["#E8794D", "#D9485F", "#E0A030", "#6F9A73", "#8E6C8A", "#4F8A8B", "#C0587E", "#B5651D"],
  },
  forest: {
    name: "Forest", dark: false,
    vars: { bg: "#F3F6F1", text: "#1F2D24", muted: "#5F7366", line: "rgba(95,115,102,.2)", soft: "rgba(61,122,79,.08)", accent: "#3D7A4F", onAccent: "#FFFFFF" },
    palette: ["#3D7A4F", "#B5523B", "#C99A2E", "#4A7FA7", "#7B5EA7", "#2E8B8B", "#B4637A", "#8A6D3B"],
  },
  midnight: {
    name: "Midnight", dark: true,
    vars: { bg: "#0F172A", text: "#E2E8F0", muted: "#94A3B8", line: "rgba(148,163,184,.18)", soft: "rgba(148,163,184,.08)", accent: "#38BDF8", onAccent: "#0F172A" },
    palette: ["#38BDF8", "#F472B6", "#34D399", "#FBBF24", "#A78BFA", "#FB7185", "#2DD4BF", "#FB923C"],
  },
  graphite: {
    name: "Graphite", dark: true,
    vars: { bg: "#1C1C1E", text: "#F2F2F7", muted: "#98989F", line: "rgba(255,255,255,.12)", soft: "rgba(255,255,255,.06)", accent: "#FF9F0A", onAccent: "#1C1C1E" },
    palette: ["#FF9F0A", "#0A84FF", "#30D158", "#FF453A", "#BF5AF2", "#64D2FF", "#FF375F", "#FFD60A"],
  },
};
const THEME_VARS = { bg: "--hcc-bg", text: "--hcc-text", muted: "--hcc-muted", line: "--hcc-line", soft: "--hcc-soft", accent: "--hcc-accent", onAccent: "--hcc-on-accent" };
const themePalette = (t) => THEMES[t]?.palette || DEFAULT_COLORS;

// Countdown colours per theme – one colour per kind of countdown, separate from the
// calendar colours so countdowns are easy to tell apart. `custom` rotates for your own dates.
const COUNTDOWN_COLORS = {
  auto:     { birthday: "#D63AF9", anniversary: "#E91E63", holiday: "#0288D1", nameday: "#F4B400", event: "#607D8B", custom: ["#FB8C00", "#00897B", "#5E35B1", "#C0CA33"] },
  nordic:   { birthday: "#C026D3", anniversary: "#E11D48", holiday: "#0284C7", nameday: "#CA8A04", event: "#64748B", custom: ["#EA580C", "#0D9488", "#4F46E5", "#65A30D"] },
  sunset:   { birthday: "#B5367A", anniversary: "#D7263D", holiday: "#2A9D8F", nameday: "#C9A227", event: "#8C6E63", custom: ["#E07A5F", "#457B9D", "#6D597A", "#7C9A3D"] },
  forest:   { birthday: "#A2557A", anniversary: "#B23A48", holiday: "#2E7DAF", nameday: "#C8961E", event: "#5F7366", custom: ["#D07A3C", "#5B8E3E", "#6F5CA8", "#3E8E8E"] },
  midnight: { birthday: "#E879F9", anniversary: "#FB7185", holiday: "#38BDF8", nameday: "#FACC15", event: "#94A3B8", custom: ["#FB923C", "#34D399", "#A78BFA", "#A3E635"] },
  graphite: { birthday: "#DA8FFF", anniversary: "#FF6482", holiday: "#64D2FF", nameday: "#FFD60A", event: "#98989F", custom: ["#FF9F0A", "#30D158", "#5E9EFF", "#AC8E68"] },
};

// Built-in event types. Override or extend with `event_types` in the card config.
// The type is stored on the event as a tag (e.g. "#work") in its description.
const DEFAULT_TYPES = [
  { id: "standard", name: "Standard", icon: "" },
  { id: "holiday", name: "Holiday", icon: "mdi:beach", style: "banner", all_day: true, countdown: true },
  { id: "birthday", name: "Birthday", icon: "mdi:cake-variant", style: "birthday", all_day: true, repeat: "yearly",
    countdown: true, countdown_limit: 2, countdown_calendars: true },
  { id: "anniversary", name: "Anniversary", icon: "mdi:heart", style: "anniversary", all_day: true, repeat: "yearly",
    countdown: true, countdown_calendars: true },
  { id: "work", name: "Work event", icon: "mdi:briefcase-outline" },
  // Name days (imieniny, névnap, onomastico, Namenstag…).
  { id: "nameday", name: "Name day", icon: "mdi:flower-tulip", style: "nameday", all_day: true, repeat: "yearly",
    countdown: true, countdown_limit: 2, countdown_calendars: true },
  { id: "dhs", name: "DHS", icon: "mdi:tag-outline" },
];
const REPEATS = [
  ["", "rep_none"], ["FREQ=DAILY", "rep_daily"], ["FREQ=WEEKLY", "rep_weekly"],
  ["FREQ=WEEKLY;INTERVAL=2", "rep_2weeks"], ["FREQ=MONTHLY", "rep_monthly"], ["FREQ=YEARLY", "rep_yearly"],
];
const toRrule = (r) => {
  if (!r) return "";
  const v = String(r).toLowerCase();
  return { daily: "FREQ=DAILY", weekly: "FREQ=WEEKLY", fortnightly: "FREQ=WEEKLY;INTERVAL=2", monthly: "FREQ=MONTHLY", yearly: "FREQ=YEARLY" }[v] || String(r);
};
const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const DONE_BY_RE = /^\s*Done by:\s*(.+?)(?:\s*\((\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?\))?\s*$/mi;
const DONE_BY_LINE_RE = /\n?^\s*Done by:.*$/gmi;
const TAG_RE = /(^|\s)#([\p{L}\p{N}_-]+)(?=\s|$)/giu;
// "#private" (or a translation) hides an event's details on the screen – it shows as "Private" with its time.
const PRIVATE_TAGS = ["private", "prywatne", "prywatny", "privado", "privada", "privato", "privata", "prive", "priv", "privat", "privatno", "приватно", "privé", "privaatne"];

// ------------------------------------------------------------------ translations
// The UI language follows Home Assistant (or `language:` in the card config).
const I18N = {
  en: {
    l_title_persons: "Names recognized at the start of event titles",
    l_title_person: "Name-based assignment",
    o_title_person_none: "No name assignment",
    o_title_person_unmatched: "Everything else",
    l_planner_hide_person_prefix: "Hide leading name list in Planner",
    l_planner_title_prefix: "Hide this title prefix in Planner",
    ed_planner_title_prefix_help: "Display only, e.g. Lea: Piano → Piano. Original titles are kept.",
    l_multiday_bars: "Multi-day events as one bar",
    l_todo: "Own to-do list (optional)", ed_todo_help: "Tasks in this list belong to this person – no “For:” needed",
    l_todo_show_empty: "Show people with an empty own list", tg_empty: "Nothing to do",
    l_todo_lists: "More lists as tabs (e.g. shopping)", ed_todo_lists_help: "Each list gets its own tab in the to-do block. Set a title or icon in YAML.",
    l_month_show_time: "Show start time in Month view", l_month_time_end: "Show end time too in Month view", l_month_time_position: "Time position in Month view", l_priority: "Priority", o_prio_high: "High (always visible)", o_prio_normal: "Normal", o_prio_low: "Low (first into +N)", l_priority_keywords: "Priority keywords (always visible), e.g. Aral, Dentist",
    o_ys_half: "Half-year (this and the next six months)", l_type_hide_name: "Only the icon on events (no type name)", l_hide_past_events: "Hide today's events once they're over", l_combine_duplicates: "Show events with the same name only once",
    l_allow_add_tasks: "Show the “Add a task” box",
    l_geocode: "Look up addresses with OpenStreetMap", ed_geocode_help: "Waze no longer finds addresses itself. This sends event locations to OpenStreetMap (free, no key) to get their coordinates.", multi_sel: "Several", added_n: "Added “{t}” to {n} calendars", err_some: "Couldn't add it to: {c}",
    ed_backup: "Backup & restore", ed_backup_sub: "Save this card's settings to a file, or load them back – before big changes, or to copy the card to another dashboard.", ed_bk_download: "Download backup", ed_bk_copy: "Copy", ed_bk_copied: "Copied", ed_bk_restore: "Restore from file", ed_bk_confirm: "Replace the current settings with this backup ({d}, {n} calendars)?", ed_bk_replace: "Replace", ed_bk_done: "Settings restored – press Save to keep them.", ed_bk_bad: "This file isn't a Home Calendar Card backup.",
    ed_types: "Event types", ed_types_sub: "Types you can pick when adding an event or for a whole calendar. Rename, re-icon or remove the built-in ones, or add your own.", ed_add_type: "Add type", ed_new_type: "New type…", ed_new_type_help: "Its events get this type's icon and style. You can change it later under Event types.", ed_create_type: "Create type", l_type_name: "Name", l_type_icon: "Icon", l_type_all_day: "All day by default", l_type_countdown: "Countdown card", o_st_normal: "Normal", o_st_banner: "Holiday banner", o_st_birthday: "Birthday (turns X)", o_st_anniversary: "Anniversary (years)", o_st_nameday: "Name day", ed_type_style_help: "A holiday banner, birthday, anniversary or name-day calendar isn't a person: no Planner column.", ed_note2: "Countdowns are set in the code editor – see the README.",
    sync: "Sync calendars now", sync_err: "Couldn't sync the calendars", l_show_refresh_button: "Show refresh button", l_calendar_sync_minutes: "Sync calendars every … minutes (0 = off)",
    year: "Year", l_week_style: "Week view style", o_ws_list: "List", o_ws_timeline: "Timeline (hours, like Outlook)", l_week_hour_start: "Timeline from (hour)", l_week_hour_end: "Timeline to (hour)", l_show_year_view: "Show Year view", l_year_timed_dots: "Dots for timed events in Year view", l_year_start: "Year view starts", o_ys_jan: "In January", o_ys_month: "This month (next 12 months)", l_year_view: "Show in Year view", ed_year_help: "Its all-day events appear in the Year view. If no calendar is ticked, all are shown.",
    l_agenda_multiday: "Multi-day events in Agenda", l_agenda_max_events: "Max events in Agenda (0 = no limit)", o_am_every: "Every day", o_am_first: "First day only", am_until: "until {d}", am_day: "day {n} of {t}",
    l_exclude: "Hide events containing", l_include: "Only show events containing", l_exclude_all_day: "Hide all-day events", ed_exclude_help: "Words in the title, separated by | – e.g. vacation|out of office", ed_include_help: "Leave empty to show everything", ed_filtered: "filtered", ed_travel: "Travel time (Waze)", l_origin: "Drive from", ed_origin_help: "Usually zone.home. Needs the Waze Travel Time integration (Settings → Devices & services).", l_region: "Waze region", o_reg_auto: "Automatic", o_reg_eu: "Europe", o_reg_us: "United States", o_reg_na: "North America", o_reg_il: "Israel", o_reg_au: "Australia", l_vehicle_type: "Vehicle", o_car: "Car", o_taxi: "Taxi", o_motorcycle: "Motorcycle", l_hours_ahead: "For events in the next (hours)", l_avoid_toll_roads: "Avoid toll roads", l_avoid_ferries: "Avoid ferries", tt_min: "{n} min", tt_hm: "{h} h {m} min", tt_drive: "{d} drive", tt_leave_by: "Leave by {t}", tt_leave_now: "Leave now",
    ld_todo_pop: "Shown as a pop-up from a small button in the corner – the calendar takes over its space.", ld_todo_close: "Close the pop-up after (seconds)",
    ld_drag_line: "Drag to make the columns or rows on each side bigger or smaller",
    ld_title: "Layout designer", ld_on: "on", ld_intro: "Arrange the card on a grid: move and resize blocks like the date, clock, weather, calendar and to-do list. Your current layout stays as it is until you start.", ld_start: "Design my own layout", ld_or_preset: "or start from", ld_pre_classic: "Classic", ld_pre_wall: "Wall display", ld_pre_tv: "TV – no buttons", ld_pre_phone: "Compact phone", ld_desktop: "Desktop", ld_phone: "Phone", ld_presets: "Presets", ld_reset: "Reset", ld_phone_auto: "Phones stack the blocks automatically. Create a phone layout to arrange them yourself.", ld_make_phone: "Create phone layout", ld_copy_desktop: "Copy desktop layout", ld_del_phone: "Remove phone layout", ld_bp: "Phone layout below (px)", ld_off: "Back to the classic layout", ld_help: "Drag a block to move it, drag its edge or corner to resize. Everything snaps to the grid. Tap a block for its settings.", ld_cols: "Columns", ld_rows: "Rows", ld_rows_auto: "Auto", ld_gap: "Gap (px)", ld_more: "More grid options", ld_col_sizes: "Column sizes", ld_row_sizes: "Row sizes", ld_sizes_help: "Relative sizes like 1 2 1, or px values – leave empty for equal sizes", ld_row_h: "Row height in a normal card (px)", ld_ah_secs: "Auto-hide after (seconds)", ld_padding: "Padding (px)", ld_hidden: "Hidden", ld_hidden_help: "Drop a block here to hide it", ld_unhide: "Show again", ld_tap_block: "Tap a block to change its visibility, size and options.", ld_vis: "Visibility", ld_show: "Show", ld_hide: "Hide", ld_autohide: "Auto-hide", ld_ah_help: "Hidden until someone taps the screen, then hides again. Auto-hide blocks may sit on top of others.", ld_size: "Size", ld_pos: "Position", ld_agenda_date: "Date in Agenda", l_agenda_date: "Date in Agenda view", o_ad_both: "Left and above", o_ad_left: "Left", o_ad_above: "Above", lb_date: "Date", lb_clock: "Clock", lb_weather: "Weather", lb_countdowns: "Countdowns", lb_views: "View buttons", lb_nav: "Date navigation", lb_add: "+ Event", lb_chips: "Calendar buttons", lb_calendar: "Calendar", lb_todo: "To-do list",
    edit_task: "Edit task", task_for: "For", replace_note: "This calendar can't change events directly, so saving replaces the event with a new one. Guests, reminders and colours set in the calendar app are not copied.", l_planner_days: "Days in Planner", l_planner_start: "Planner starts on", o_pl_week: "Start of the week", o_pl_today: "Today", l_month_weeks: "Weeks in Month view (empty = whole month)", l_month_start: "Month view starts on", l_week_start: "Week view starts on", o_pc_own: "Own column", o_pc_group: "Group column", o_pc_side: "Next to the date", l_month_mobile: "Month view on phones", o_mm_list: "List of the tapped day", o_mm_text: "Short titles", o_mm_dots: "Dots only", o_mm_both: "Short titles and list of the tapped day", ed_layout: "Layout", l_sections: "Sections above the calendar (drag to reorder, untick to hide)", o_sec_header: "Date & weather", o_sec_countdowns: "Countdowns", o_sec_toolbar: "View buttons & date navigation", o_sec_chips: "Calendar buttons", l_show_view_selector: "Show view buttons (Agenda / Week / …)", l_show_date_navigation: "Show date navigation (‹ Today ›)", l_swipe_navigation: "Swipe left / right to change period (touch screens)", l_event_time_position: "Event time", o_tp_above: "Above the title", o_tp_left: "Left of the title", o_tp_right: "Right of the title", l_show_event_location: "Show event location", l_show_event_calendar: "Show calendar name on events", l_planner_column: "Planner view", ed_planner_help: "Own column, a shared column for its group, or next to the date",
    private_ev: "Private", private_sw: "Private", private_help: "Show only \"Private\" and the time on the screen", l_show_clock: "Show clock", l_clock_seconds: "Clock seconds", l_clock_format: "Clock format",
    wk: "Week {n}", wk_short: "Wk", l_show_week_numbers: "Show week numbers",
    agenda: "Agenda", week: "Week", month: "Month", planner: "Planner", pl_add: "Add event for {n}", pl_none: "No person calendars to show – turn some on above", today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday",
    prev: "Previous", next: "Next", event_btn: "Event", back_fs: "Back to full screen",
    all_day: "All day", all_day_n: "All day · {n}/{t}", until: "Until {t}", from: "From {t}", now: "Now",
    nothing: "Nothing planned", no_events: "No events in this period", repeating: "Repeating event",
    birthday: "Birthday", anniversary: "Anniversary", nameday: "Name day",
    close: "Close", delete: "Delete", edit: "Edit", cancel: "Cancel", save: "Save", saving: "Saving…", back: "Back",
    add_event: "Add event", new_event: "New event", edit_event: "Edit event", add_title: "Add title",
    type: "Type", repeat: "Repeat", calendar: "Calendar", starts: "Starts", ends: "Ends",
    location: "Location", description: "Description", forecast: "Forecast: {f}", rain: "{p}% chance of rain",
    rep_none: "Does not repeat", rep_daily: "Every day", rep_weekly: "Every week", rep_2weeks: "Every 2 weeks",
    rep_monthly: "Every month", rep_yearly: "Every year", rep_custom: "Custom (keep as is)",
    rec_note: "Repeating event – you'll choose which events to change when you save.",
    err_title: "Please add a title.", err_start: "Please choose a start date.", err_end_date: "End date is before the start date.",
    err_times: "Please choose start and end times.", err_order: "End must be after start.",
    err_create: "Could not create the event.", err_save: "Could not save the changes.", err_delete: "Could not delete the event.",
    added: "Added “{t}”", saved: "Saved “{t}”", moved: "Moved “{t}” to {c}", deleted: "Deleted “{t}”",
    deleted_all: "Deleted all “{t}” events", deleted_from: "Deleted “{t}” from {d} on",
    del_rec_q: "Delete repeating event", del_q: "Delete “{t}”? This can't be undone.",
    this_event: "This event", this_following: "This and following", all_events: "All events",
    save_rec_q: "Save changes to a repeating event",
    ro_event: "This event can't be changed from here.", ro_cal: "This calendar is read-only in Home Assistant.",
    no_edit: "This calendar can't edit events from Home Assistant.", no_delete: "This calendar can't delete events from Home Assistant.",
    countdown: "Countdown",
    todo: "To-do", todo_toggle: "Show / hide the to-do list", add_task: "Add a task…", due: "Due date", add_task_btn: "Add task",
    everyone: "Everyone", mark_done: "Mark as done", all_done: "All done – nothing on the list",
    done: "Done: {t}", undo: "Undo", err_task_add: "Could not add the task.", err_task_upd: "Could not update the task.", err_undo: "Could not undo.",
    fs_browser: "Browser full screen", fs_exit: "Exit browser full screen", fs_off: "Show Home Assistant (until reload)",
    type_standard: "Standard", type_holiday: "Holiday", type_birthday: "Birthday", type_anniversary: "Anniversary",
    type_work: "Work event", type_dhs: "DHS", type_nameday: "Name day",
    "wx_clear-night": "clear", wx_cloudy: "cloudy", wx_exceptional: "exceptional", wx_fog: "fog", wx_hail: "hail",
    wx_lightning: "lightning", "wx_lightning-rainy": "thunderstorms", wx_partlycloudy: "partly cloudy", wx_pouring: "pouring",
    wx_rainy: "rainy", wx_snowy: "snowy", "wx_snowy-rainy": "sleet", wx_sunny: "sunny", wx_windy: "windy", "wx_windy-variant": "windy",
    // editor
    ed_theme: "Theme", ed_theme_sub: "Colour scheme for the card. “Home Assistant” follows your dashboard theme.",
    ed_cals: "Calendars", ed_cals_sub: "Pick each calendar, give it a name and colour, and optionally link it to a person.",
    ed_add_cal: "Add calendar", ed_display: "Display", ed_note: "Countdowns and custom event types are set in the code editor – see the README.",
    ed_colour: "Colour", ed_up: "Move up", ed_down: "Move down", ed_remove: "Remove", ed_leave_empty: "Leave empty to use “{n}”",
    l_title: "Title", l_weather_entity: "Weather entity", l_language: "Language", l_layout: "Layout", l_keep_awake: "Keep screen awake",
    l_todo_entity: "To-do list (optional)", l_todo_title: "To-do heading", l_todo_position: "To-do position",
    l_todo_autohide: "To-do auto-hide after (0 = off)", l_default_view: "Default view", l_days_to_show: "Days in agenda",
    l_first_day_of_week: "First day of week", l_time_format: "Time format", l_show_header: "Show date & weather header",
    l_allow_add: "Allow adding events", l_allow_edit: "Allow editing events", l_allow_delete: "Allow deleting events",
    l_show_empty_days: "Show days without events", l_max_height: "Max height (e.g. 600px)",
    l_entity: "Calendar", l_name: "Display name", l_person: "Person (shows their photo)", l_type: "Calendar type",
    o_auto: "Automatic", o_top: "Top", o_bottom: "Bottom", o_left: "Left", o_right: "Right",
    o_monday: "Monday", o_sunday: "Sunday", o_saturday: "Saturday",
    o_tf_auto: "From HA profile", o_24h: "24 hour", o_12h: "12 hour",
    o_card: "Card (normal)", o_fill: "Fill page (panel view)", o_fullscreen: "Full screen (wall display)",
    o_events: "Events", o_birthdays: "Birthdays", o_anniversaries: "Anniversaries", o_namedays: "Name days", o_holidays: "Holidays (day banner)",
    o_lang_auto: "From Home Assistant",
    up_next: "Next", nothing_today: "Nothing else today", nothing_tomorrow: "Nothing planned tomorrow", tap_wake: "Tap to wake",
    ed_night: "Night mode", ed_saver: "Screensaver", l_night_mode: "Night mode", l_screensaver: "Screensaver",
    l_enabled: "Enabled", l_start: "From", l_end: "Until", l_style: "Style", l_brightness: "Brightness",
    l_when_entity: "Or turn on with an entity (optional)", l_wake_entity: "Wake with a motion sensor (optional)", l_wake_seconds: "Stay awake for (seconds)",
    l_after: "Start after (minutes)", l_media: "Photo folder (media source)", l_interval: "Seconds per photo", l_show_info: "Show clock & next event", l_shuffle: "Shuffle photos",
    ed_new_cal: "New calendar – pick one", ed_expand: "Show settings", ed_collapse: "Hide settings", ed_expand_all: "Expand all", ed_collapse_all: "Collapse all", tg_overdue: "Overdue", tg_nodate: "Anytime", tg_upcoming: "Upcoming", done_section: "Done", upcoming_hint: "Coming up – can be ticked off when it's due", undo_done: "Mark as not done", l_todo_group_by: "Group tasks by", o_group_person: "Person", o_group_due: "Due date (Overdue / Today / …)", l_todo_days_ahead: "Show tasks due in the next … days (0 = all)", l_todo_calendar: "Calendar with upcoming repeats (optional)", l_todo_show_completed: "Show completed tasks", l_todo_completed_days: "Completed in the last … days", grp_each: "Show or hide each calendar", l_group: "Group (optional)", ed_group_help: "Calendars with the same group name share one button that shows/hides them all, e.g. Kids", ed_look: "Appearance", l_appearance: "Appearance", l_show_countdowns: "Show countdowns", l_countdown_style: "Countdown style", o_cards: "Cards", o_compact: "Compact (one line)", l_countdown_size: "Countdown size", l_event_size: "Day & event size", l_toolbar_size: "Top bar & calendar chips size", l_popup_size: "Pop-up size (add / edit event)", l_show_calendar_chips: "Show calendar buttons", o_clock: "Clock only", o_dim: "Dim the calendar", ed_media_help: "e.g. media-source://media_source/local/photos – leave empty for a clock-only screensaver",
  },
  pl: {
    l_title_persons: "Imiona rozpoznawane na początku tytułów wydarzeń",
    l_title_person: "Przypisywanie według imienia",
    o_title_person_none: "Bez przypisywania według imienia",
    o_title_person_unmatched: "Pozostałe wydarzenia",
    l_planner_hide_person_prefix: "Ukryj początkową listę imion w Planerze",
    l_planner_title_prefix: "Ukryj ten początek tytułu w Planerze",
    ed_planner_title_prefix_help: "Tylko wyświetlanie, np. Lea: Pianino → Pianino. Oryginalne tytuły pozostają.",
    l_multiday_bars: "Wydarzenia wielodniowe jako jeden pasek",
    l_todo: "Własna lista zadań (opcjonalnie)", ed_todo_help: "Zadania z tej listy należą do tej osoby – bez dopisku „For:”",
    l_todo_show_empty: "Pokaż osoby z pustą własną listą", tg_empty: "Nic do zrobienia",
    l_todo_lists: "Kolejne listy jako karty (np. zakupy)", ed_todo_lists_help: "Każda lista ma własną kartę w bloku zadań. Tytuł lub ikonę ustawisz w YAML.",
    l_month_show_time: "Pokaż godzinę rozpoczęcia w widoku miesiąca", l_month_time_end: "Pokazuj też godzinę zakończenia w widoku miesiąca", l_month_time_position: "Położenie godziny w widoku miesiąca", l_priority: "Priorytet", o_prio_high: "Wysoki (zawsze widoczne)", o_prio_normal: "Normalny", o_prio_low: "Niski (najpierw do +N)", l_priority_keywords: "Słowa priorytetowe (zawsze widoczne), np. Aral, Dentysta",
    o_ys_half: "Półrocze (bieżące i następne)", l_type_hide_name: "Tylko ikona przy wydarzeniach (bez nazwy typu)", l_hide_past_events: "Ukryj dzisiejsze wydarzenia, które już się skończyły", l_combine_duplicates: "Pokazuj wydarzenia o tej samej nazwie tylko raz",
    l_allow_add_tasks: "Pokaż pole „Dodaj zadanie”",
    l_geocode: "Wyszukuj adresy w OpenStreetMap", ed_geocode_help: "Waze nie wyszukuje już adresów samodzielnie. Lokalizacje wydarzeń są wysyłane do OpenStreetMap (bezpłatnie, bez klucza), aby ustalić ich współrzędne.", multi_sel: "Kilka", added_n: "Dodano „{t}” do {n} kalendarzy", err_some: "Nie udało się dodać do: {c}",
    ed_backup: "Kopia zapasowa", ed_backup_sub: "Zapisz ustawienia tej karty do pliku albo wczytaj je z powrotem – przed większymi zmianami albo żeby skopiować kartę na inny pulpit.", ed_bk_download: "Pobierz kopię", ed_bk_copy: "Kopiuj", ed_bk_copied: "Skopiowano", ed_bk_restore: "Przywróć z pliku", ed_bk_confirm: "Zastąpić obecne ustawienia tą kopią ({d}, kalendarze: {n})?", ed_bk_replace: "Zastąp", ed_bk_done: "Ustawienia przywrócone – naciśnij Zapisz, żeby je zachować.", ed_bk_bad: "Ten plik nie jest kopią zapasową Home Calendar Card.",
    ed_types: "Typy wydarzeń", ed_types_sub: "Typy do wyboru przy dodawaniu wydarzenia lub dla całego kalendarza. Zmień nazwę lub ikonę wbudowanych, usuń je albo dodaj własne.", ed_add_type: "Dodaj typ", ed_new_type: "Nowy typ…", ed_new_type_help: "Jego wydarzenia dostaną ikonę i styl tego typu. Zmienisz to później w sekcji Typy wydarzeń.", ed_create_type: "Utwórz typ", l_type_name: "Nazwa", l_type_icon: "Ikona", l_type_all_day: "Domyślnie całodniowe", l_type_countdown: "Karta odliczania", o_st_normal: "Zwykły", o_st_banner: "Baner urlopowy", o_st_birthday: "Urodziny (kończy X)", o_st_anniversary: "Rocznica (lata)", o_st_nameday: "Imieniny", ed_type_style_help: "Kalendarz z banerem, urodzinami, rocznicami lub imieninami nie jest osobą: nie ma kolumny w Planerze.", ed_note2: "Odliczania ustawia się w edytorze kodu – zobacz README.",
    sync: "Synchronizuj kalendarze teraz", sync_err: "Nie udało się zsynchronizować kalendarzy", l_show_refresh_button: "Pokaż przycisk odświeżania", l_calendar_sync_minutes: "Synchronizuj kalendarze co … minut (0 = wył.)",
    year: "Rok", l_week_style: "Styl widoku tygodnia", o_ws_list: "Lista", o_ws_timeline: "Oś czasu (godziny, jak w Outlooku)", l_week_hour_start: "Oś czasu od (godzina)", l_week_hour_end: "Oś czasu do (godziny)", l_show_year_view: "Pokaż widok roku", l_year_timed_dots: "Kropki dla wydarzeń z godziną w widoku roku", l_year_start: "Widok roku zaczyna się", o_ys_jan: "W styczniu", o_ys_month: "Od bieżącego miesiąca (12 miesięcy)", l_year_view: "Pokaż w widoku roku", ed_year_help: "Jego wydarzenia całodniowe pojawią się w widoku roku. Gdy żaden kalendarz nie jest zaznaczony, widać wszystkie.",
    l_agenda_multiday: "Wydarzenia wielodniowe w Agendzie", l_agenda_max_events: "Maks. wydarzeń w Agendzie (0 = bez limitu)", o_am_every: "Każdego dnia", o_am_first: "Tylko pierwszego dnia", am_until: "do {d}", am_day: "dzień {n} z {t}",
    l_exclude: "Ukryj wydarzenia zawierające", l_include: "Pokaż tylko wydarzenia zawierające", l_exclude_all_day: "Ukryj wydarzenia całodniowe", ed_exclude_help: "Słowa w tytule rozdzielone | – np. urlop|poza biurem", ed_include_help: "Zostaw puste, aby pokazać wszystko", ed_filtered: "filtr", ed_travel: "Czas dojazdu (Waze)", l_origin: "Dojazd z", ed_origin_help: "Zwykle zone.home. Wymaga integracji Waze Travel Time (Ustawienia → Urządzenia i usługi).", l_region: "Region Waze", o_reg_auto: "Automatycznie", o_reg_eu: "Europa", o_reg_us: "Stany Zjednoczone", o_reg_na: "Ameryka Północna", o_reg_il: "Izrael", o_reg_au: "Australia", l_vehicle_type: "Pojazd", o_car: "Samochód", o_taxi: "Taxi", o_motorcycle: "Motocykl", l_hours_ahead: "Dla wydarzeń w ciągu (godzin)", l_avoid_toll_roads: "Unikaj dróg płatnych", l_avoid_ferries: "Unikaj promów", tt_min: "{n} min", tt_hm: "{h} godz. {m} min", tt_drive: "{d} jazdy", tt_leave_by: "Wyjedź o {t}", tt_leave_now: "Czas wyjeżdżać",
    ld_todo_pop: "Pokazywana jako okienko otwierane małym przyciskiem w rogu – kalendarz zajmuje jej miejsce.", ld_todo_close: "Zamknij okienko po (sekundy)",
    ld_drag_line: "Przeciągnij, aby powiększyć lub zmniejszyć kolumny albo wiersze po obu stronach",
    ld_title: "Projektant układu", ld_on: "włączony", ld_intro: "Ułóż kartę na siatce: przesuwaj i zmieniaj rozmiar bloków, takich jak data, zegar, pogoda, kalendarz i lista zadań. Obecny układ się nie zmieni, dopóki nie zaczniesz.", ld_start: "Zaprojektuj własny układ", ld_or_preset: "albo zacznij od", ld_pre_classic: "Klasyczny", ld_pre_wall: "Ekran ścienny", ld_pre_tv: "TV – bez przycisków", ld_pre_phone: "Kompaktowy na telefon", ld_desktop: "Komputer", ld_phone: "Telefon", ld_presets: "Szablony", ld_reset: "Resetuj", ld_phone_auto: "Na telefonie bloki układają się automatycznie jeden pod drugim. Utwórz układ telefonu, aby ułożyć je samodzielnie.", ld_make_phone: "Utwórz układ telefonu", ld_copy_desktop: "Skopiuj układ z komputera", ld_del_phone: "Usuń układ telefonu", ld_bp: "Układ telefonu poniżej (px)", ld_off: "Wróć do klasycznego układu", ld_help: "Przeciągnij blok, aby go przesunąć; przeciągnij krawędź lub róg, aby zmienić rozmiar. Wszystko przyciąga się do siatki. Dotknij bloku, aby zobaczyć jego ustawienia.", ld_cols: "Kolumny", ld_rows: "Wiersze", ld_rows_auto: "Auto", ld_gap: "Odstęp (px)", ld_more: "Więcej opcji siatki", ld_col_sizes: "Rozmiary kolumn", ld_row_sizes: "Rozmiary wierszy", ld_sizes_help: "Względne rozmiary, np. 1 2 1, albo wartości w px – puste = równe", ld_row_h: "Wysokość wiersza w zwykłej karcie (px)", ld_ah_secs: "Ukryj po (sekundy)", ld_padding: "Margines wewnętrzny (px)", ld_hidden: "Ukryte", ld_hidden_help: "Upuść tu blok, aby go ukryć", ld_unhide: "Pokaż ponownie", ld_tap_block: "Dotknij bloku, aby zmienić widoczność, rozmiar i opcje.", ld_vis: "Widoczność", ld_show: "Pokaż", ld_hide: "Ukryj", ld_autohide: "Autoukrywanie", ld_ah_help: "Ukryty, dopóki ktoś nie dotknie ekranu, potem znowu się chowa. Bloki z autoukrywaniem mogą nachodzić na inne.", ld_size: "Rozmiar", ld_pos: "Pozycja", ld_agenda_date: "Data w Agendzie", l_agenda_date: "Data w widoku Agenda", o_ad_both: "Z lewej i nad", o_ad_left: "Z lewej", o_ad_above: "Nad", lb_date: "Data", lb_clock: "Zegar", lb_weather: "Pogoda", lb_countdowns: "Odliczania", lb_views: "Przyciski widoków", lb_nav: "Nawigacja dat", lb_add: "+ Wydarzenie", lb_chips: "Przyciski kalendarzy", lb_calendar: "Kalendarz", lb_todo: "Lista zadań",
    edit_task: "Edytuj zadanie", task_for: "Dla", replace_note: "Ten kalendarz nie pozwala zmieniać wydarzeń, więc zapis zastąpi wydarzenie nowym. Goście, przypomnienia i kolory ustawione w aplikacji kalendarza nie zostaną skopiowane.", l_planner_days: "Dni w Planerze", l_planner_start: "Planer zaczyna się od", o_pl_week: "Początku tygodnia", o_pl_today: "Dzisiaj", l_month_weeks: "Tygodnie w widoku miesiąca (puste = cały miesiąc)", l_month_start: "Widok miesiąca zaczyna się od", l_week_start: "Widok tygodnia zaczyna się od", o_pc_own: "Własna kolumna", o_pc_group: "Kolumna grupy", o_pc_side: "Obok daty", l_month_mobile: "Widok miesiąca na telefonie", o_mm_list: "Lista wybranego dnia", o_mm_text: "Krótkie tytuły", o_mm_dots: "Tylko kropki", o_mm_both: "Krótkie tytuły i lista wybranego dnia", ed_layout: "Układ", l_sections: "Sekcje nad kalendarzem (przeciągnij, by zmienić kolejność; odznacz, by ukryć)", o_sec_header: "Data i pogoda", o_sec_countdowns: "Odliczania", o_sec_toolbar: "Przyciski widoków i nawigacja dat", o_sec_chips: "Przyciski kalendarzy", l_show_view_selector: "Pokaż przyciski widoków (Agenda / Tydzień / …)", l_show_date_navigation: "Pokaż nawigację dat (‹ Dzisiaj ›)", l_swipe_navigation: "Przesuń w lewo / prawo, aby zmienić okres (ekrany dotykowe)", l_event_time_position: "Godzina wydarzenia", o_tp_above: "Nad tytułem", o_tp_left: "Na lewo od tytułu", o_tp_right: "Na prawo od tytułu", l_show_event_location: "Pokaż miejsce wydarzenia", l_show_event_calendar: "Pokaż nazwę kalendarza przy wydarzeniach", l_planner_column: "Widok Planer", ed_planner_help: "Własna kolumna, wspólna kolumna grupy albo obok daty",
    private_ev: "Prywatne", private_sw: "Prywatne", private_help: "Na ekranie pokaż tylko \"Prywatne\" i godzinę", l_show_clock: "Pokaż zegar", l_clock_seconds: "Sekundy na zegarze", l_clock_format: "Format zegara",
    wk: "Tydzień {n}", wk_short: "Tydz.", l_show_week_numbers: "Pokaż numery tygodni",
    agenda: "Agenda", week: "Tydzień", month: "Miesiąc", planner: "Planer", pl_add: "Dodaj wydarzenie dla: {n}", pl_none: "Brak kalendarzy osób do pokazania – włącz je powyżej", today: "Dzisiaj", tomorrow: "Jutro", yesterday: "Wczoraj",
    prev: "Poprzedni", next: "Następny", event_btn: "Wydarzenie", back_fs: "Wróć do pełnego ekranu",
    all_day: "Cały dzień", all_day_n: "Cały dzień · {n}/{t}", until: "Do {t}", from: "Od {t}", now: "Teraz",
    nothing: "Nic zaplanowanego", no_events: "Brak wydarzeń w tym okresie", repeating: "Wydarzenie cykliczne",
    birthday: "Urodziny", anniversary: "Rocznica", nameday: "Imieniny",
    close: "Zamknij", delete: "Usuń", edit: "Edytuj", cancel: "Anuluj", save: "Zapisz", saving: "Zapisywanie…", back: "Wstecz",
    add_event: "Dodaj wydarzenie", new_event: "Nowe wydarzenie", edit_event: "Edytuj wydarzenie", add_title: "Dodaj tytuł",
    type: "Typ", repeat: "Powtarzanie", calendar: "Kalendarz", starts: "Początek", ends: "Koniec",
    location: "Miejsce", description: "Opis", forecast: "Prognoza: {f}", rain: "{p}% szans na deszcz",
    rep_none: "Nie powtarza się", rep_daily: "Codziennie", rep_weekly: "Co tydzień", rep_2weeks: "Co 2 tygodnie",
    rep_monthly: "Co miesiąc", rep_yearly: "Co roku", rep_custom: "Niestandardowe (bez zmian)",
    rec_note: "Wydarzenie cykliczne – przy zapisie wybierzesz, które wystąpienia zmienić.",
    err_title: "Dodaj tytuł.", err_start: "Wybierz datę rozpoczęcia.", err_end_date: "Data zakończenia jest przed datą rozpoczęcia.",
    err_times: "Wybierz godzinę rozpoczęcia i zakończenia.", err_order: "Koniec musi być po początku.",
    err_create: "Nie udało się utworzyć wydarzenia.", err_save: "Nie udało się zapisać zmian.", err_delete: "Nie udało się usunąć wydarzenia.",
    added: "Dodano „{t}”", saved: "Zapisano „{t}”", moved: "Przeniesiono „{t}” do: {c}", deleted: "Usunięto „{t}”",
    deleted_all: "Usunięto wszystkie wystąpienia „{t}”", deleted_from: "Usunięto „{t}” od {d}",
    del_rec_q: "Usuń wydarzenie cykliczne", del_q: "Usunąć „{t}”? Tego nie można cofnąć.",
    this_event: "To wydarzenie", this_following: "To i następne", all_events: "Wszystkie",
    save_rec_q: "Zapisz zmiany w wydarzeniu cyklicznym",
    ro_event: "Tego wydarzenia nie można tu zmienić.", ro_cal: "Ten kalendarz jest tylko do odczytu w Home Assistant.",
    no_edit: "Ten kalendarz nie pozwala edytować wydarzeń z Home Assistant.", no_delete: "Ten kalendarz nie pozwala usuwać wydarzeń z Home Assistant.",
    countdown: "Odliczanie",
    todo: "Do zrobienia", todo_toggle: "Pokaż / ukryj listę zadań", add_task: "Dodaj zadanie…", due: "Termin", add_task_btn: "Dodaj zadanie",
    everyone: "Wszyscy", mark_done: "Oznacz jako zrobione", all_done: "Wszystko zrobione – lista jest pusta",
    done: "Zrobione: {t}", undo: "Cofnij", err_task_add: "Nie udało się dodać zadania.", err_task_upd: "Nie udało się zaktualizować zadania.", err_undo: "Nie udało się cofnąć.",
    fs_browser: "Pełny ekran przeglądarki", fs_exit: "Wyjdź z pełnego ekranu", fs_off: "Pokaż Home Assistant (do odświeżenia)",
    type_standard: "Zwykłe", type_holiday: "Wakacje", type_birthday: "Urodziny", type_anniversary: "Rocznica",
    type_work: "Praca", type_dhs: "DHS", type_nameday: "Imieniny",
    "wx_clear-night": "bezchmurnie", wx_cloudy: "pochmurno", wx_exceptional: "wyjątkowe warunki", wx_fog: "mgła", wx_hail: "grad",
    wx_lightning: "burza", "wx_lightning-rainy": "burza z deszczem", wx_partlycloudy: "częściowe zachmurzenie", wx_pouring: "ulewa",
    wx_rainy: "deszczowo", wx_snowy: "śnieg", "wx_snowy-rainy": "deszcz ze śniegiem", wx_sunny: "słonecznie", wx_windy: "wietrznie", "wx_windy-variant": "wietrznie",
    ed_theme: "Motyw", ed_theme_sub: "Kolorystyka karty. „Home Assistant” korzysta z motywu Twojego dashboardu.",
    ed_cals: "Kalendarze", ed_cals_sub: "Wybierz kalendarz, nadaj mu nazwę i kolor, a opcjonalnie przypisz osobę.",
    ed_add_cal: "Dodaj kalendarz", ed_display: "Wyświetlanie", ed_note: "Odliczania i własne typy wydarzeń ustawia się w edytorze kodu – szczegóły w README.",
    ed_colour: "Kolor", ed_up: "Przesuń w górę", ed_down: "Przesuń w dół", ed_remove: "Usuń", ed_leave_empty: "Zostaw puste, aby użyć „{n}”",
    l_title: "Tytuł", l_weather_entity: "Encja pogody", l_language: "Język", l_layout: "Układ", l_keep_awake: "Nie wygaszaj ekranu",
    l_todo_entity: "Lista zadań (opcjonalnie)", l_todo_title: "Nagłówek listy zadań", l_todo_position: "Położenie listy zadań",
    l_todo_autohide: "Autoukrywanie listy po (0 = wył.)", l_default_view: "Widok domyślny", l_days_to_show: "Dni w agendzie",
    l_first_day_of_week: "Pierwszy dzień tygodnia", l_time_format: "Format czasu", l_show_header: "Pokaż nagłówek z datą i pogodą",
    l_allow_add: "Zezwalaj na dodawanie wydarzeń", l_allow_edit: "Zezwalaj na edycję wydarzeń", l_allow_delete: "Zezwalaj na usuwanie wydarzeń",
    l_show_empty_days: "Pokaż dni bez wydarzeń", l_max_height: "Maks. wysokość (np. 600px)",
    l_entity: "Kalendarz", l_name: "Wyświetlana nazwa", l_person: "Osoba (pokazuje jej zdjęcie)", l_type: "Typ kalendarza",
    o_auto: "Automatycznie", o_top: "Góra", o_bottom: "Dół", o_left: "Lewo", o_right: "Prawo",
    o_monday: "Poniedziałek", o_sunday: "Niedziela", o_saturday: "Sobota",
    o_tf_auto: "Z profilu HA", o_24h: "24-godzinny", o_12h: "12-godzinny",
    o_card: "Karta (zwykła)", o_fill: "Wypełnij stronę (widok panelu)", o_fullscreen: "Pełny ekran (ekran ścienny)",
    o_events: "Wydarzenia", o_birthdays: "Urodziny", o_anniversaries: "Rocznice", o_namedays: "Imieniny", o_holidays: "Święta i wakacje (baner dnia)",
    o_lang_auto: "Z Home Assistant",
    up_next: "Następne", nothing_today: "Na dziś nic więcej", nothing_tomorrow: "Jutro nic zaplanowanego", tap_wake: "Dotknij, aby wybudzić",
    ed_night: "Tryb nocny", ed_saver: "Wygaszacz ekranu", l_night_mode: "Tryb nocny", l_screensaver: "Wygaszacz ekranu",
    l_enabled: "Włączony", l_start: "Od", l_end: "Do", l_style: "Styl", l_brightness: "Jasność",
    l_when_entity: "Lub włączaj encją (opcjonalnie)", l_wake_entity: "Wybudzaj czujnikiem ruchu (opcjonalnie)", l_wake_seconds: "Wybudź na (sekundy)",
    l_after: "Włącz po (minutach)", l_media: "Folder ze zdjęciami (media source)", l_interval: "Sekundy na zdjęcie", l_show_info: "Pokaż zegar i następne wydarzenie", l_shuffle: "Losowa kolejność zdjęć",
    ed_new_cal: "Nowy kalendarz – wybierz", ed_expand: "Pokaż ustawienia", ed_collapse: "Ukryj ustawienia", ed_expand_all: "Rozwiń wszystkie", ed_collapse_all: "Zwiń wszystkie", tg_overdue: "Zaległe", tg_nodate: "Bez terminu", tg_upcoming: "Nadchodzące", done_section: "Zrobione", upcoming_hint: "Nadchodzące – odhaczysz, gdy przyjdzie termin", undo_done: "Oznacz jako niezrobione", l_todo_group_by: "Grupuj zadania według", o_group_person: "Osoby", o_group_due: "Terminu (Zaległe / Dzisiaj / …)", l_todo_days_ahead: "Pokaż zadania na najbliższe … dni (0 = wszystkie)", l_todo_calendar: "Kalendarz z kolejnymi powtórzeniami (opcjonalnie)", l_todo_show_completed: "Pokaż zrobione zadania", l_todo_completed_days: "Zrobione w ostatnich … dniach", grp_each: "Pokaż lub ukryj kalendarze osobno", l_group: "Grupa (opcjonalnie)", ed_group_help: "Kalendarze z tą samą nazwą grupy mają jeden przycisk, który pokazuje/ukrywa je wszystkie, np. Dzieci", ed_look: "Wygląd", l_appearance: "Wygląd", l_show_countdowns: "Pokaż odliczania", l_countdown_style: "Styl odliczań", o_cards: "Kafelki", o_compact: "Kompaktowy (jedna linia)", l_countdown_size: "Rozmiar odliczań", l_event_size: "Rozmiar dni i wydarzeń", l_toolbar_size: "Rozmiar górnego paska i kalendarzy", l_popup_size: "Rozmiar okien (dodawanie / edycja)", l_show_calendar_chips: "Pokaż przyciski kalendarzy", o_clock: "Tylko zegar", o_dim: "Przyciemnij kalendarz", ed_media_help: "np. media-source://media_source/local/photos – zostaw puste, aby wygaszacz pokazywał tylko zegar",
  },
  es: {
    l_title_persons: "Nombres reconocidos al inicio de los títulos de eventos",
    l_title_person: "Asignación por nombre",
    o_title_person_none: "Sin asignación por nombre",
    o_title_person_unmatched: "Los demás eventos",
    l_planner_hide_person_prefix: "Ocultar la lista inicial de nombres en el planificador",
    l_planner_title_prefix: "Ocultar este prefijo del título en el Planificador",
    ed_planner_title_prefix_help: "Solo en pantalla, p. ej. Lea: Piano → Piano. Los títulos originales se mantienen.",
    l_multiday_bars: "Eventos de varios días como una barra",
    l_todo: "Lista de tareas propia (opcional)", ed_todo_help: "Las tareas de esta lista son de esta persona, sin necesidad de «For:»",
    l_todo_show_empty: "Mostrar personas con su lista vacía", tg_empty: "Nada pendiente",
    l_todo_lists: "Más listas como pestañas (p. ej. compra)", ed_todo_lists_help: "Cada lista tiene su propia pestaña en el bloque de tareas. El título o el icono se ajustan en YAML.",
    l_month_show_time: "Mostrar la hora de inicio en la vista Mes", l_month_time_end: "Mostrar también la hora de fin en la vista Mes", l_month_time_position: "Posición de la hora en la vista Mes", l_priority: "Prioridad", o_prio_high: "Alta (siempre visible)", o_prio_normal: "Normal", o_prio_low: "Baja (primero a +N)", l_priority_keywords: "Palabras prioritarias (siempre visibles), p. ej. Aral, Dentista",
    o_ys_half: "Semestre (este y el siguiente)", l_type_hide_name: "Solo el icono en los eventos (sin el nombre del tipo)", l_hide_past_events: "Ocultar los eventos de hoy que ya han terminado", l_combine_duplicates: "Mostrar solo una vez los eventos con el mismo nombre",
    l_allow_add_tasks: "Mostrar el cuadro «Añadir tarea»",
    l_geocode: "Buscar direcciones con OpenStreetMap", ed_geocode_help: "Waze ya no encuentra direcciones por sí mismo. Esto envía la ubicación de los eventos a OpenStreetMap (gratis, sin clave) para obtener sus coordenadas.", multi_sel: "Varios", added_n: "«{t}» añadido a {n} calendarios", err_some: "No se pudo añadir a: {c}",
    ed_backup: "Copia de seguridad", ed_backup_sub: "Guarda los ajustes de esta tarjeta en un archivo o vuelve a cargarlos: antes de grandes cambios o para copiar la tarjeta a otro panel.", ed_bk_download: "Descargar copia", ed_bk_copy: "Copiar", ed_bk_copied: "Copiado", ed_bk_restore: "Restaurar desde archivo", ed_bk_confirm: "¿Sustituir los ajustes actuales por esta copia ({d}, {n} calendarios)?", ed_bk_replace: "Sustituir", ed_bk_done: "Ajustes restaurados: pulsa Guardar para conservarlos.", ed_bk_bad: "Este archivo no es una copia de Home Calendar Card.",
    ed_types: "Tipos de evento", ed_types_sub: "Tipos que puedes elegir al añadir un evento o para todo un calendario. Cambia el nombre o el icono de los integrados, quítalos o añade los tuyos.", ed_add_type: "Añadir tipo", ed_new_type: "Nuevo tipo…", ed_new_type_help: "Sus eventos tendrán el icono y el estilo de este tipo. Puedes cambiarlo luego en Tipos de evento.", ed_create_type: "Crear tipo", l_type_name: "Nombre", l_type_icon: "Icono", l_type_all_day: "Todo el día por defecto", l_type_countdown: "Tarjeta de cuenta atrás", o_st_normal: "Normal", o_st_banner: "Banner de vacaciones", o_st_birthday: "Cumpleaños (cumple X)", o_st_anniversary: "Aniversario (años)", o_st_nameday: "Onomástica", ed_type_style_help: "Un calendario de vacaciones, cumpleaños, aniversarios u onomásticas no es una persona: no tiene columna en el Planificador.", ed_note2: "Las cuentas atrás se configuran en el editor de código; consulta el README.",
    sync: "Sincronizar calendarios ahora", sync_err: "No se pudieron sincronizar los calendarios", l_show_refresh_button: "Mostrar botón de actualizar", l_calendar_sync_minutes: "Sincronizar calendarios cada … minutos (0 = no)",
    year: "Año", l_week_style: "Estilo de la vista Semana", o_ws_list: "Lista", o_ws_timeline: "Línea de tiempo (horas, como Outlook)", l_week_hour_start: "Línea de tiempo desde (hora)", l_week_hour_end: "Línea de tiempo hasta (hora)", l_show_year_view: "Mostrar vista Año", l_year_timed_dots: "Puntos para eventos con hora en la vista Año", l_year_start: "La vista Año empieza", o_ys_jan: "En enero", o_ys_month: "Este mes (próximos 12 meses)", l_year_view: "Mostrar en la vista Año", ed_year_help: "Sus eventos de todo el día aparecen en la vista Año. Si no marcas ningún calendario, se muestran todos.",
    l_agenda_multiday: "Eventos de varios días en la Agenda", l_agenda_max_events: "Máx. eventos en Agenda (0 = sin límite)", o_am_every: "Cada día", o_am_first: "Solo el primer día", am_until: "hasta el {d}", am_day: "día {n} de {t}",
    l_exclude: "Ocultar eventos que contengan", l_include: "Mostrar solo eventos que contengan", l_exclude_all_day: "Ocultar eventos de todo el día", ed_exclude_help: "Palabras del título separadas por | – p. ej. vacaciones|fuera de la oficina", ed_include_help: "Déjalo vacío para mostrar todo", ed_filtered: "filtrado", ed_travel: "Tiempo de viaje (Waze)", l_origin: "Salir desde", ed_origin_help: "Normalmente zone.home. Necesita la integración Waze Travel Time (Ajustes → Dispositivos y servicios).", l_region: "Región de Waze", o_reg_auto: "Automática", o_reg_eu: "Europa", o_reg_us: "Estados Unidos", o_reg_na: "Norteamérica", o_reg_il: "Israel", o_reg_au: "Australia", l_vehicle_type: "Vehículo", o_car: "Coche", o_taxi: "Taxi", o_motorcycle: "Moto", l_hours_ahead: "Para eventos en las próximas (horas)", l_avoid_toll_roads: "Evitar peajes", l_avoid_ferries: "Evitar ferris", tt_min: "{n} min", tt_hm: "{h} h {m} min", tt_drive: "{d} en coche", tt_leave_by: "Sal a las {t}", tt_leave_now: "Sal ya",
    ld_todo_pop: "Se muestra como ventana emergente desde un pequeño botón en la esquina; el calendario ocupa su espacio.", ld_todo_close: "Cerrar la ventana tras (segundos)",
    ld_drag_line: "Arrastra para agrandar o reducir las columnas o filas a cada lado",
    ld_title: "Diseñador de diseño", ld_on: "activado", ld_intro: "Organiza la tarjeta en una cuadrícula: mueve y cambia el tamaño de bloques como la fecha, el reloj, el tiempo, el calendario y las tareas. Tu diseño actual no cambia hasta que empieces.", ld_start: "Diseñar mi propio diseño", ld_or_preset: "o empieza con", ld_pre_classic: "Clásico", ld_pre_wall: "Pantalla de pared", ld_pre_tv: "TV – sin botones", ld_pre_phone: "Móvil compacto", ld_desktop: "Escritorio", ld_phone: "Móvil", ld_presets: "Plantillas", ld_reset: "Restablecer", ld_phone_auto: "En el móvil los bloques se apilan automáticamente. Crea un diseño para móvil para colocarlos tú.", ld_make_phone: "Crear diseño para móvil", ld_copy_desktop: "Copiar diseño de escritorio", ld_del_phone: "Quitar diseño para móvil", ld_bp: "Diseño de móvil por debajo de (px)", ld_off: "Volver al diseño clásico", ld_help: "Arrastra un bloque para moverlo; arrastra su borde o esquina para cambiar el tamaño. Todo se ajusta a la cuadrícula. Toca un bloque para ver sus ajustes.", ld_cols: "Columnas", ld_rows: "Filas", ld_rows_auto: "Auto", ld_gap: "Espacio (px)", ld_more: "Más opciones de cuadrícula", ld_col_sizes: "Tamaños de columnas", ld_row_sizes: "Tamaños de filas", ld_sizes_help: "Tamaños relativos como 1 2 1, o valores en px – vacío = iguales", ld_row_h: "Altura de fila en una tarjeta normal (px)", ld_ah_secs: "Ocultar tras (segundos)", ld_padding: "Relleno (px)", ld_hidden: "Ocultos", ld_hidden_help: "Suelta aquí un bloque para ocultarlo", ld_unhide: "Mostrar de nuevo", ld_tap_block: "Toca un bloque para cambiar su visibilidad, tamaño y opciones.", ld_vis: "Visibilidad", ld_show: "Mostrar", ld_hide: "Ocultar", ld_autohide: "Autoocultar", ld_ah_help: "Oculto hasta que alguien toca la pantalla, luego se oculta de nuevo. Los bloques autoocultos pueden quedar encima de otros.", ld_size: "Tamaño", ld_pos: "Posición", ld_agenda_date: "Fecha en Agenda", l_agenda_date: "Fecha en la vista Agenda", o_ad_both: "A la izquierda y encima", o_ad_left: "A la izquierda", o_ad_above: "Encima", lb_date: "Fecha", lb_clock: "Reloj", lb_weather: "Tiempo", lb_countdowns: "Cuentas atrás", lb_views: "Botones de vista", lb_nav: "Navegación de fechas", lb_add: "+ Evento", lb_chips: "Botones de calendarios", lb_calendar: "Calendario", lb_todo: "Tareas",
    edit_task: "Editar tarea", task_for: "Para", replace_note: "Este calendario no permite cambiar eventos, así que al guardar se sustituye por uno nuevo. No se copian invitados, recordatorios ni colores de la app de calendario.", l_planner_days: "Días en el planificador", l_planner_start: "El planificador empieza", o_pl_week: "Al inicio de la semana", o_pl_today: "Hoy", l_month_weeks: "Semanas en la vista de mes (vacío = mes completo)", l_month_start: "La vista de mes empieza", l_week_start: "La vista de semana empieza", o_pc_own: "Columna propia", o_pc_group: "Columna del grupo", o_pc_side: "Junto a la fecha", l_month_mobile: "Vista de mes en el móvil", o_mm_list: "Lista del día pulsado", o_mm_text: "Títulos cortos", o_mm_dots: "Solo puntos", o_mm_both: "Títulos cortos y lista del día pulsado", ed_layout: "Diseño", l_sections: "Secciones sobre el calendario (arrastra para ordenar, desmarca para ocultar)", o_sec_header: "Fecha y tiempo", o_sec_countdowns: "Cuentas atrás", o_sec_toolbar: "Botones de vista y navegación", o_sec_chips: "Botones de calendarios", l_show_view_selector: "Mostrar botones de vista (Agenda / Semana / …)", l_show_date_navigation: "Mostrar navegación de fechas (‹ Hoy ›)", l_swipe_navigation: "Desliza a la izquierda / derecha para cambiar de periodo (pantallas táctiles)", l_event_time_position: "Hora del evento", o_tp_above: "Encima del título", o_tp_left: "A la izquierda del título", o_tp_right: "A la derecha del título", l_show_event_location: "Mostrar ubicación del evento", l_show_event_calendar: "Mostrar nombre del calendario en los eventos", l_planner_column: "Vista planificador", ed_planner_help: "Columna propia, columna compartida del grupo o junto a la fecha",
    private_ev: "Privado", private_sw: "Privado", private_help: "Mostrar solo \"Privado\" y la hora en la pantalla", l_show_clock: "Mostrar reloj", l_clock_seconds: "Segundos en el reloj", l_clock_format: "Formato del reloj",
    wk: "Semana {n}", wk_short: "Sem.", l_show_week_numbers: "Mostrar números de semana",
    agenda: "Agenda", week: "Semana", month: "Mes", planner: "Planificador", pl_add: "Añadir evento para {n}", pl_none: "No hay calendarios de personas – activa alguno arriba", today: "Hoy", tomorrow: "Mañana", yesterday: "Ayer",
    prev: "Anterior", next: "Siguiente", event_btn: "Evento", back_fs: "Volver a pantalla completa",
    all_day: "Todo el día", all_day_n: "Todo el día · {n}/{t}", until: "Hasta {t}", from: "Desde {t}", now: "Ahora",
    nothing: "Nada planeado", no_events: "No hay eventos en este periodo", repeating: "Evento recurrente",
    birthday: "Cumpleaños", anniversary: "Aniversario", nameday: "Onomástica",
    close: "Cerrar", delete: "Eliminar", edit: "Editar", cancel: "Cancelar", save: "Guardar", saving: "Guardando…", back: "Atrás",
    add_event: "Añadir evento", new_event: "Nuevo evento", edit_event: "Editar evento", add_title: "Añadir título",
    type: "Tipo", repeat: "Repetir", calendar: "Calendario", starts: "Inicio", ends: "Fin",
    location: "Ubicación", description: "Descripción", forecast: "Previsión: {f}", rain: "{p}% de probabilidad de lluvia",
    rep_none: "No se repite", rep_daily: "Cada día", rep_weekly: "Cada semana", rep_2weeks: "Cada 2 semanas",
    rep_monthly: "Cada mes", rep_yearly: "Cada año", rep_custom: "Personalizado (sin cambios)",
    rec_note: "Evento recurrente: al guardar elegirás qué eventos cambiar.",
    err_title: "Añade un título.", err_start: "Elige una fecha de inicio.", err_end_date: "La fecha de fin es anterior a la de inicio.",
    err_times: "Elige la hora de inicio y de fin.", err_order: "El fin debe ser posterior al inicio.",
    err_create: "No se pudo crear el evento.", err_save: "No se pudieron guardar los cambios.", err_delete: "No se pudo eliminar el evento.",
    added: "Añadido «{t}»", saved: "Guardado «{t}»", moved: "«{t}» movido a {c}", deleted: "Eliminado «{t}»",
    deleted_all: "Eliminados todos los eventos «{t}»", deleted_from: "Eliminado «{t}» desde el {d}",
    del_rec_q: "Eliminar evento recurrente", del_q: "¿Eliminar «{t}»? No se puede deshacer.",
    this_event: "Este evento", this_following: "Este y los siguientes", all_events: "Todos los eventos",
    save_rec_q: "Guardar cambios en un evento recurrente",
    ro_event: "Este evento no se puede cambiar desde aquí.", ro_cal: "Este calendario es de solo lectura en Home Assistant.",
    no_edit: "Este calendario no permite editar eventos desde Home Assistant.", no_delete: "Este calendario no permite eliminar eventos desde Home Assistant.",
    countdown: "Cuenta atrás",
    todo: "Tareas", todo_toggle: "Mostrar / ocultar la lista de tareas", add_task: "Añadir una tarea…", due: "Fecha límite", add_task_btn: "Añadir tarea",
    everyone: "Todos", mark_done: "Marcar como hecha", all_done: "Todo hecho: la lista está vacía",
    done: "Hecho: {t}", undo: "Deshacer", err_task_add: "No se pudo añadir la tarea.", err_task_upd: "No se pudo actualizar la tarea.", err_undo: "No se pudo deshacer.",
    fs_browser: "Pantalla completa del navegador", fs_exit: "Salir de pantalla completa", fs_off: "Mostrar Home Assistant (hasta recargar)",
    type_standard: "Estándar", type_holiday: "Vacaciones", type_birthday: "Cumpleaños", type_anniversary: "Aniversario",
    type_work: "Trabajo", type_dhs: "DHS", type_nameday: "Onomástica",
    "wx_clear-night": "despejado", wx_cloudy: "nublado", wx_exceptional: "excepcional", wx_fog: "niebla", wx_hail: "granizo",
    wx_lightning: "tormenta eléctrica", "wx_lightning-rainy": "tormenta con lluvia", wx_partlycloudy: "parcialmente nublado", wx_pouring: "lluvia intensa",
    wx_rainy: "lluvioso", wx_snowy: "nieve", "wx_snowy-rainy": "aguanieve", wx_sunny: "soleado", wx_windy: "ventoso", "wx_windy-variant": "ventoso",
    ed_theme: "Tema", ed_theme_sub: "Combinación de colores de la tarjeta. «Home Assistant» sigue el tema de tu panel.",
    ed_cals: "Calendarios", ed_cals_sub: "Elige cada calendario, dale un nombre y un color y, si quieres, vincúlalo a una persona.",
    ed_add_cal: "Añadir calendario", ed_display: "Visualización", ed_note: "Las cuentas atrás y los tipos de evento personalizados se configuran en el editor de código; consulta el README.",
    ed_colour: "Color", ed_up: "Subir", ed_down: "Bajar", ed_remove: "Quitar", ed_leave_empty: "Déjalo vacío para usar «{n}»",
    l_title: "Título", l_weather_entity: "Entidad del tiempo", l_language: "Idioma", l_layout: "Diseño", l_keep_awake: "Mantener la pantalla encendida",
    l_todo_entity: "Lista de tareas (opcional)", l_todo_title: "Título de la lista de tareas", l_todo_position: "Posición de la lista de tareas",
    l_todo_autohide: "Ocultar la lista tras (0 = no)", l_default_view: "Vista predeterminada", l_days_to_show: "Días en la agenda",
    l_first_day_of_week: "Primer día de la semana", l_time_format: "Formato de hora", l_show_header: "Mostrar encabezado con fecha y tiempo",
    l_allow_add: "Permitir añadir eventos", l_allow_edit: "Permitir editar eventos", l_allow_delete: "Permitir eliminar eventos",
    l_show_empty_days: "Mostrar días sin eventos", l_max_height: "Altura máx. (p. ej. 600px)",
    l_entity: "Calendario", l_name: "Nombre visible", l_person: "Persona (muestra su foto)", l_type: "Tipo de calendario",
    o_auto: "Automático", o_top: "Arriba", o_bottom: "Abajo", o_left: "Izquierda", o_right: "Derecha",
    o_monday: "Lunes", o_sunday: "Domingo", o_saturday: "Sábado",
    o_tf_auto: "Del perfil de HA", o_24h: "24 horas", o_12h: "12 horas",
    o_card: "Tarjeta (normal)", o_fill: "Llenar la página (vista de panel)", o_fullscreen: "Pantalla completa (pantalla de pared)",
    o_events: "Eventos", o_birthdays: "Cumpleaños", o_anniversaries: "Aniversarios", o_namedays: "Onomásticas", o_holidays: "Festivos (banner del día)",
    o_lang_auto: "De Home Assistant",
    up_next: "A continuación", nothing_today: "Nada más por hoy", nothing_tomorrow: "Mañana no hay nada planeado", tap_wake: "Toca para activar",
    ed_night: "Modo nocturno", ed_saver: "Salvapantallas", l_night_mode: "Modo nocturno", l_screensaver: "Salvapantallas",
    l_enabled: "Activado", l_start: "Desde", l_end: "Hasta", l_style: "Estilo", l_brightness: "Brillo",
    l_when_entity: "O activar con una entidad (opcional)", l_wake_entity: "Activar con un sensor de movimiento (opcional)", l_wake_seconds: "Permanecer activo (segundos)",
    l_after: "Iniciar tras (minutos)", l_media: "Carpeta de fotos (media source)", l_interval: "Segundos por foto", l_show_info: "Mostrar reloj y próximo evento", l_shuffle: "Fotos en orden aleatorio",
    ed_new_cal: "Nuevo calendario – elige uno", ed_expand: "Mostrar ajustes", ed_collapse: "Ocultar ajustes", ed_expand_all: "Expandir todo", ed_collapse_all: "Contraer todo", tg_overdue: "Atrasadas", tg_nodate: "Sin fecha", tg_upcoming: "Próximas", done_section: "Hechas", upcoming_hint: "Próxima: podrás marcarla cuando toque", undo_done: "Marcar como pendiente", l_todo_group_by: "Agrupar tareas por", o_group_person: "Persona", o_group_due: "Fecha (Atrasadas / Hoy / …)", l_todo_days_ahead: "Mostrar tareas de los próximos … días (0 = todas)", l_todo_calendar: "Calendario con próximas repeticiones (opcional)", l_todo_show_completed: "Mostrar tareas hechas", l_todo_completed_days: "Hechas en los últimos … días", grp_each: "Mostrar u ocultar cada calendario", l_group: "Grupo (opcional)", ed_group_help: "Los calendarios con el mismo nombre de grupo comparten un botón que los muestra u oculta todos, p. ej. Niños", ed_look: "Apariencia", l_appearance: "Apariencia", l_show_countdowns: "Mostrar cuentas atrás", l_countdown_style: "Estilo de cuentas atrás", o_cards: "Tarjetas", o_compact: "Compacto (una línea)", l_countdown_size: "Tamaño de cuentas atrás", l_event_size: "Tamaño de días y eventos", l_toolbar_size: "Tamaño de la barra superior y calendarios", l_popup_size: "Tamaño de ventanas (añadir / editar)", l_show_calendar_chips: "Mostrar botones de calendarios", o_clock: "Solo reloj", o_dim: "Atenuar el calendario", ed_media_help: "p. ej. media-source://media_source/local/photos – déjalo vacío para un salvapantallas solo con reloj",
  },
  it: {
    l_title_persons: "Nomi riconosciuti all'inizio dei titoli degli eventi",
    l_title_person: "Assegnazione per nome",
    o_title_person_none: "Nessuna assegnazione per nome",
    o_title_person_unmatched: "Tutti gli altri eventi",
    l_planner_hide_person_prefix: "Nascondi l'elenco iniziale dei nomi nel Planner",
    l_planner_title_prefix: "Nascondi questo prefisso del titolo nel Planner",
    ed_planner_title_prefix_help: "Solo visualizzazione, es. Lea: Piano → Piano. I titoli originali restano invariati.",
    l_multiday_bars: "Eventi di più giorni come una barra",
    l_todo: "Lista di cose da fare propria (facoltativa)", ed_todo_help: "Le attività di questa lista appartengono a questa persona, senza bisogno di “For:”",
    l_todo_show_empty: "Mostra le persone con la propria lista vuota", tg_empty: "Niente da fare",
    l_todo_lists: "Altre liste come schede (es. spesa)", ed_todo_lists_help: "Ogni lista ha la sua scheda nel blocco delle cose da fare. Titolo o icona si impostano in YAML.",
    l_month_show_time: "Mostra l'ora di inizio nella vista Mese", l_month_time_end: "Mostra anche l'ora di fine nella vista Mese", l_month_time_position: "Posizione dell'ora nella vista Mese", l_priority: "Priorità", o_prio_high: "Alta (sempre visibile)", o_prio_normal: "Normale", o_prio_low: "Bassa (prima in +N)", l_priority_keywords: "Parole prioritarie (sempre visibili), es. Aral, Dentista",
    o_ys_half: "Semestre (questo e il successivo)", l_type_hide_name: "Solo l'icona sugli eventi (senza nome del tipo)", l_hide_past_events: "Nascondi gli eventi di oggi già finiti", l_combine_duplicates: "Mostra una sola volta gli eventi con lo stesso nome",
    l_allow_add_tasks: "Mostra la casella “Aggiungi attività”",
    l_geocode: "Cerca gli indirizzi con OpenStreetMap", ed_geocode_help: "Waze non trova più gli indirizzi da solo. I luoghi degli eventi vengono inviati a OpenStreetMap (gratis, senza chiave) per ottenerne le coordinate.", multi_sel: "Più calendari", added_n: "“{t}” aggiunto a {n} calendari", err_some: "Impossibile aggiungere a: {c}",
    ed_backup: "Backup e ripristino", ed_backup_sub: "Salva le impostazioni di questa card in un file o ricaricale: prima di grandi modifiche o per copiare la card su un'altra dashboard.", ed_bk_download: "Scarica backup", ed_bk_copy: "Copia", ed_bk_copied: "Copiato", ed_bk_restore: "Ripristina da file", ed_bk_confirm: "Sostituire le impostazioni attuali con questo backup ({d}, {n} calendari)?", ed_bk_replace: "Sostituisci", ed_bk_done: "Impostazioni ripristinate: premi Salva per mantenerle.", ed_bk_bad: "Questo file non è un backup di Home Calendar Card.",
    ed_types: "Tipi di evento", ed_types_sub: "Tipi da scegliere quando aggiungi un evento o per un intero calendario. Rinomina, cambia icona o rimuovi quelli predefiniti, oppure aggiungi i tuoi.", ed_add_type: "Aggiungi tipo", ed_new_type: "Nuovo tipo…", ed_new_type_help: "I suoi eventi avranno l'icona e lo stile di questo tipo. Puoi cambiarlo poi in Tipi di evento.", ed_create_type: "Crea tipo", l_type_name: "Nome", l_type_icon: "Icona", l_type_all_day: "Tutto il giorno di default", l_type_countdown: "Scheda conto alla rovescia", o_st_normal: "Normale", o_st_banner: "Banner vacanza", o_st_birthday: "Compleanno (compie X)", o_st_anniversary: "Anniversario (anni)", o_st_nameday: "Onomastico", ed_type_style_help: "Un calendario di vacanze, compleanni, anniversari od onomastici non è una persona: niente colonna nel Planner.", ed_note2: "I conti alla rovescia si impostano nell'editor di codice – vedi il README.",
    sync: "Sincronizza ora i calendari", sync_err: "Impossibile sincronizzare i calendari", l_show_refresh_button: "Mostra il pulsante di aggiornamento", l_calendar_sync_minutes: "Sincronizza i calendari ogni … minuti (0 = mai)",
    year: "Anno", l_week_style: "Stile della vista Settimana", o_ws_list: "Elenco", o_ws_timeline: "Linea temporale (ore, come Outlook)", l_week_hour_start: "Linea temporale dalle (ora)", l_week_hour_end: "Linea temporale fino alle (ora)", l_show_year_view: "Mostra la vista Anno", l_year_timed_dots: "Puntini per eventi con orario nella vista Anno", l_year_start: "La vista Anno inizia", o_ys_jan: "A gennaio", o_ys_month: "Da questo mese (12 mesi)", l_year_view: "Mostra nella vista Anno", ed_year_help: "I suoi eventi di tutto il giorno compaiono nella vista Anno. Se nessun calendario è selezionato, compaiono tutti.",
    l_agenda_multiday: "Eventi di più giorni nell'Agenda", l_agenda_max_events: "Max eventi in Agenda (0 = nessun limite)", o_am_every: "Ogni giorno", o_am_first: "Solo il primo giorno", am_until: "fino al {d}", am_day: "giorno {n} di {t}",
    l_exclude: "Nascondi eventi che contengono", l_include: "Mostra solo eventi che contengono", l_exclude_all_day: "Nascondi eventi di tutto il giorno", ed_exclude_help: "Parole nel titolo separate da | – es. ferie|fuori ufficio", ed_include_help: "Lascia vuoto per mostrare tutto", ed_filtered: "filtrato", ed_travel: "Tempo di viaggio (Waze)", l_origin: "Partenza da", ed_origin_help: "Di solito zone.home. Richiede l'integrazione Waze Travel Time (Impostazioni → Dispositivi e servizi).", l_region: "Regione Waze", o_reg_auto: "Automatica", o_reg_eu: "Europa", o_reg_us: "Stati Uniti", o_reg_na: "Nord America", o_reg_il: "Israele", o_reg_au: "Australia", l_vehicle_type: "Veicolo", o_car: "Auto", o_taxi: "Taxi", o_motorcycle: "Moto", l_hours_ahead: "Per eventi nelle prossime (ore)", l_avoid_toll_roads: "Evita pedaggi", l_avoid_ferries: "Evita traghetti", tt_min: "{n} min", tt_hm: "{h} h {m} min", tt_drive: "{d} in auto", tt_leave_by: "Parti alle {t}", tt_leave_now: "Parti ora",
    ld_todo_pop: "Si apre come pop-up da un piccolo pulsante nell'angolo – il calendario occupa il suo spazio.", ld_todo_close: "Chiudi il pop-up dopo (secondi)",
    ld_drag_line: "Trascina per allargare o restringere le colonne o righe ai due lati",
    ld_title: "Designer del layout", ld_on: "attivo", ld_intro: "Disponi la card su una griglia: sposta e ridimensiona blocchi come data, orologio, meteo, calendario e attività. Il layout attuale resta com'è finché non inizi.", ld_start: "Crea il mio layout", ld_or_preset: "oppure parti da", ld_pre_classic: "Classico", ld_pre_wall: "Display a parete", ld_pre_tv: "TV – senza pulsanti", ld_pre_phone: "Telefono compatto", ld_desktop: "Desktop", ld_phone: "Telefono", ld_presets: "Modelli", ld_reset: "Ripristina", ld_phone_auto: "Sul telefono i blocchi si impilano automaticamente. Crea un layout per telefono per disporli tu.", ld_make_phone: "Crea layout per telefono", ld_copy_desktop: "Copia layout desktop", ld_del_phone: "Rimuovi layout per telefono", ld_bp: "Layout telefono sotto (px)", ld_off: "Torna al layout classico", ld_help: "Trascina un blocco per spostarlo; trascina bordo o angolo per ridimensionarlo. Tutto si aggancia alla griglia. Tocca un blocco per le sue impostazioni.", ld_cols: "Colonne", ld_rows: "Righe", ld_rows_auto: "Auto", ld_gap: "Spaziatura (px)", ld_more: "Altre opzioni della griglia", ld_col_sizes: "Larghezze colonne", ld_row_sizes: "Altezze righe", ld_sizes_help: "Dimensioni relative come 1 2 1, o valori in px – vuoto = uguali", ld_row_h: "Altezza riga in una card normale (px)", ld_ah_secs: "Nascondi dopo (secondi)", ld_padding: "Margine interno (px)", ld_hidden: "Nascosti", ld_hidden_help: "Trascina qui un blocco per nasconderlo", ld_unhide: "Mostra di nuovo", ld_tap_block: "Tocca un blocco per cambiarne visibilità, dimensione e opzioni.", ld_vis: "Visibilità", ld_show: "Mostra", ld_hide: "Nascondi", ld_autohide: "Nascondi automaticamente", ld_ah_help: "Nascosto finché qualcuno tocca lo schermo, poi si nasconde di nuovo. Può sovrapporsi ad altri blocchi.", ld_size: "Dimensione", ld_pos: "Posizione", ld_agenda_date: "Data nell'Agenda", l_agenda_date: "Data nella vista Agenda", o_ad_both: "A sinistra e sopra", o_ad_left: "A sinistra", o_ad_above: "Sopra", lb_date: "Data", lb_clock: "Orologio", lb_weather: "Meteo", lb_countdowns: "Conti alla rovescia", lb_views: "Pulsanti vista", lb_nav: "Navigazione date", lb_add: "+ Evento", lb_chips: "Pulsanti calendari", lb_calendar: "Calendario", lb_todo: "Attività",
    edit_task: "Modifica attività", task_for: "Per", replace_note: "Questo calendario non può modificare gli eventi, quindi salvando l'evento viene sostituito da uno nuovo. Invitati, promemoria e colori impostati nell'app del calendario non vengono copiati.", l_planner_days: "Giorni nel Planner", l_planner_start: "Il Planner inizia", o_pl_week: "Dall'inizio della settimana", o_pl_today: "Da oggi", l_month_weeks: "Settimane nella vista mese (vuoto = mese intero)", l_month_start: "La vista mese inizia", l_week_start: "La vista settimana inizia", o_pc_own: "Colonna propria", o_pc_group: "Colonna del gruppo", o_pc_side: "Accanto alla data", l_month_mobile: "Vista mese sul telefono", o_mm_list: "Elenco del giorno toccato", o_mm_text: "Titoli brevi", o_mm_dots: "Solo puntini", o_mm_both: "Titoli brevi ed elenco del giorno toccato", ed_layout: "Layout", l_sections: "Sezioni sopra il calendario (trascina per riordinare, deseleziona per nascondere)", o_sec_header: "Data e meteo", o_sec_countdowns: "Conti alla rovescia", o_sec_toolbar: "Pulsanti vista e navigazione date", o_sec_chips: "Pulsanti dei calendari", l_show_view_selector: "Mostra pulsanti vista (Agenda / Settimana / …)", l_show_date_navigation: "Mostra navigazione date (‹ Oggi ›)", l_swipe_navigation: "Scorri a sinistra / destra per cambiare periodo (schermi touch)", l_event_time_position: "Orario dell'evento", o_tp_above: "Sopra il titolo", o_tp_left: "A sinistra del titolo", o_tp_right: "A destra del titolo", l_show_event_location: "Mostra luogo dell'evento", l_show_event_calendar: "Mostra nome del calendario negli eventi", l_planner_column: "Vista Planner", ed_planner_help: "Colonna propria, colonna condivisa del gruppo o accanto alla data",
    wk: "Settimana {n}",
    wk_short: "Sett.",
    l_show_week_numbers: "Mostra numeri delle settimane",
    private_ev: "Privato",
    private_sw: "Privato",
    private_help: "Mostra sullo schermo solo \"Privato\" e l'orario",
    l_show_clock: "Mostra orologio",
    l_clock_seconds: "Secondi sull'orologio",
    l_clock_format: "Formato orologio",
    agenda: "Agenda",
    week: "Settimana",
    month: "Mese",
    planner: "Planner",
    pl_add: "Aggiungi evento per {n}",
    pl_none: "Nessun calendario personale da mostrare – attivane qualcuno sopra",
    today: "Oggi",
    tomorrow: "Domani",
    yesterday: "Ieri",
    prev: "Precedente",
    next: "Successivo",
    event_btn: "Evento",
    back_fs: "Torna a schermo intero",
    all_day: "Tutto il giorno",
    all_day_n: "Tutto il giorno · {n}/{t}",
    until: "Fino alle {t}",
    from: "Dalle {t}",
    now: "Ora",
    nothing: "Niente in programma",
    no_events: "Nessun evento in questo periodo",
    repeating: "Evento ricorrente",
    birthday: "Compleanno",
    anniversary: "Anniversario",
    nameday: "Onomastico",
    close: "Chiudi",
    delete: "Elimina",
    edit: "Modifica",
    cancel: "Annulla",
    save: "Salva",
    saving: "Salvataggio…",
    back: "Indietro",
    add_event: "Aggiungi evento",
    new_event: "Nuovo evento",
    edit_event: "Modifica evento",
    add_title: "Aggiungi titolo",
    type: "Tipo",
    repeat: "Ripeti",
    calendar: "Calendario",
    starts: "Inizio",
    ends: "Fine",
    location: "Luogo",
    description: "Descrizione",
    forecast: "Previsioni: {f}",
    rain: "{p}% di probabilità di pioggia",
    rep_none: "Non si ripete",
    rep_daily: "Ogni giorno",
    rep_weekly: "Ogni settimana",
    rep_2weeks: "Ogni 2 settimane",
    rep_monthly: "Ogni mese",
    rep_yearly: "Ogni anno",
    rep_custom: "Personalizzata (lascia così)",
    rec_note: "Evento ricorrente – al salvataggio sceglierai quali eventi modificare.",
    err_title: "Aggiungi un titolo.",
    err_start: "Scegli una data di inizio.",
    err_end_date: "La data di fine è prima di quella di inizio.",
    err_times: "Scegli l'ora di inizio e di fine.",
    err_order: "La fine deve essere dopo l'inizio.",
    err_create: "Impossibile creare l'evento.",
    err_save: "Impossibile salvare le modifiche.",
    err_delete: "Impossibile eliminare l'evento.",
    added: "Aggiunto “{t}”",
    saved: "Salvato “{t}”",
    moved: "“{t}” spostato in {c}",
    deleted: "Eliminato “{t}”",
    deleted_all: "Eliminati tutti gli eventi “{t}”",
    deleted_from: "Eliminato “{t}” dal {d} in poi",
    del_rec_q: "Elimina evento ricorrente",
    del_q: "Eliminare “{t}”? L'operazione non può essere annullata.",
    this_event: "Questo evento",
    this_following: "Questo e i successivi",
    all_events: "Tutti gli eventi",
    save_rec_q: "Salva le modifiche a un evento ricorrente",
    ro_event: "Questo evento non può essere modificato da qui.",
    ro_cal: "Questo calendario è di sola lettura in Home Assistant.",
    no_edit: "Questo calendario non può modificare eventi da Home Assistant.",
    no_delete: "Questo calendario non può eliminare eventi da Home Assistant.",
    countdown: "Conto alla rovescia",
    todo: "Da fare",
    todo_toggle: "Mostra / nascondi la lista delle cose da fare",
    add_task: "Aggiungi un'attività…",
    due: "Scadenza",
    add_task_btn: "Aggiungi attività",
    everyone: "Tutti",
    mark_done: "Segna come fatto",
    all_done: "Tutto fatto – la lista è vuota",
    done: "Fatto: {t}",
    undo: "Annulla",
    err_task_add: "Impossibile aggiungere l'attività.",
    err_task_upd: "Impossibile aggiornare l'attività.",
    err_undo: "Impossibile annullare.",
    fs_browser: "Schermo intero del browser",
    fs_exit: "Esci dallo schermo intero del browser",
    fs_off: "Mostra Home Assistant (fino al ricaricamento)",
    type_standard: "Standard",
    type_holiday: "Vacanza",
    type_birthday: "Compleanno",
    type_anniversary: "Anniversario",
    type_work: "Lavoro",
    type_dhs: "DHS",
    type_nameday: "Onomastico",
    "wx_clear-night": "sereno",
    wx_cloudy: "nuvoloso",
    wx_exceptional: "eccezionale",
    wx_fog: "nebbia",
    wx_hail: "grandine",
    wx_lightning: "fulmini",
    "wx_lightning-rainy": "temporale",
    wx_partlycloudy: "parzialmente nuvoloso",
    wx_pouring: "pioggia forte",
    wx_rainy: "pioggia",
    wx_snowy: "neve",
    "wx_snowy-rainy": "nevischio",
    wx_sunny: "soleggiato",
    wx_windy: "ventoso",
    "wx_windy-variant": "ventoso",
    ed_theme: "Tema",
    ed_theme_sub: "Combinazione di colori della card. “Home Assistant” segue il tema della tua dashboard.",
    ed_cals: "Calendari",
    ed_cals_sub: "Scegli ogni calendario, dagli un nome e un colore e, se vuoi, collegalo a una persona.",
    ed_add_cal: "Aggiungi calendario",
    ed_display: "Visualizzazione",
    ed_note: "I conti alla rovescia e i tipi di evento personalizzati si impostano nell'editor di codice – vedi il README.",
    ed_colour: "Colore",
    ed_up: "Sposta su",
    ed_down: "Sposta giù",
    ed_remove: "Rimuovi",
    ed_leave_empty: "Lascia vuoto per usare “{n}”",
    l_title: "Titolo",
    l_weather_entity: "Entità meteo",
    l_language: "Lingua",
    l_layout: "Layout",
    l_keep_awake: "Mantieni lo schermo acceso",
    l_todo_entity: "Lista delle cose da fare (facoltativa)",
    l_todo_title: "Titolo della lista",
    l_todo_position: "Posizione della lista",
    l_todo_autohide: "Nascondi la lista dopo (0 = mai)",
    l_default_view: "Vista predefinita",
    l_days_to_show: "Giorni nell'agenda",
    l_first_day_of_week: "Primo giorno della settimana",
    l_time_format: "Formato orario",
    l_show_header: "Mostra intestazione con data e meteo",
    l_allow_add: "Consenti di aggiungere eventi",
    l_allow_edit: "Consenti di modificare eventi",
    l_allow_delete: "Consenti di eliminare eventi",
    l_show_empty_days: "Mostra i giorni senza eventi",
    l_max_height: "Altezza massima (es. 600px)",
    l_entity: "Calendario",
    l_name: "Nome visualizzato",
    l_person: "Persona (mostra la sua foto)",
    l_type: "Tipo di calendario",
    o_auto: "Automatico",
    o_top: "In alto",
    o_bottom: "In basso",
    o_left: "A sinistra",
    o_right: "A destra",
    o_monday: "Lunedì",
    o_sunday: "Domenica",
    o_saturday: "Sabato",
    o_tf_auto: "Dal profilo HA",
    o_24h: "24 ore",
    o_12h: "12 ore",
    o_card: "Card (normale)",
    o_fill: "Riempi la pagina (vista pannello)",
    o_fullscreen: "Schermo intero (display a parete)",
    o_events: "Eventi",
    o_birthdays: "Compleanni",
    o_anniversaries: "Anniversari",
    o_namedays: "Onomastici",
    o_holidays: "Festività (banner del giorno)",
    o_lang_auto: "Da Home Assistant",
    up_next: "Prossimo",
    nothing_today: "Nient'altro oggi",
    nothing_tomorrow: "Niente in programma domani",
    tap_wake: "Tocca per riattivare",
    ed_night: "Modalità notte",
    ed_saver: "Salvaschermo",
    l_night_mode: "Modalità notte",
    l_screensaver: "Salvaschermo",
    l_enabled: "Attivo",
    l_start: "Dalle",
    l_end: "Alle",
    l_style: "Stile",
    l_brightness: "Luminosità",
    l_when_entity: "Oppure attiva con un'entità (facoltativo)",
    l_wake_entity: "Riattiva con un sensore di movimento (facoltativo)",
    l_wake_seconds: "Resta attivo per (secondi)",
    l_after: "Avvia dopo (minuti)",
    l_media: "Cartella foto (sorgente multimediale)",
    l_interval: "Secondi per foto",
    l_show_info: "Mostra orologio e prossimo evento",
    l_shuffle: "Foto in ordine casuale",
    ed_new_cal: "Nuovo calendario – scegline uno",
    ed_expand: "Mostra impostazioni",
    ed_collapse: "Nascondi impostazioni",
    ed_expand_all: "Espandi tutto",
    ed_collapse_all: "Comprimi tutto",
    tg_overdue: "Scadute",
    tg_nodate: "Senza data",
    tg_upcoming: "In arrivo",
    done_section: "Fatte",
    upcoming_hint: "In arrivo – si potrà spuntare quando è in scadenza",
    undo_done: "Segna come non fatto",
    l_todo_group_by: "Raggruppa attività per",
    o_group_person: "Persona",
    o_group_due: "Scadenza (Scadute / Oggi / …)",
    l_todo_days_ahead: "Mostra attività in scadenza nei prossimi … giorni (0 = tutte)",
    l_todo_calendar: "Calendario con le prossime ripetizioni (facoltativo)",
    l_todo_show_completed: "Mostra attività completate",
    l_todo_completed_days: "Completate negli ultimi … giorni",
    grp_each: "Mostra o nascondi ogni calendario",
    l_group: "Gruppo (facoltativo)",
    ed_group_help: "I calendari con lo stesso nome di gruppo condividono un pulsante che li mostra/nasconde tutti, es. Bambini",
    ed_look: "Aspetto",
    l_appearance: "Aspetto",
    l_show_countdowns: "Mostra conti alla rovescia",
    l_countdown_style: "Stile conto alla rovescia",
    o_cards: "Schede",
    o_compact: "Compatto (una riga)",
    l_countdown_size: "Dimensione conto alla rovescia",
    l_event_size: "Dimensione giorni ed eventi", l_toolbar_size: "Dimensione barra superiore e calendari", l_popup_size: "Dimensione finestre (aggiungi / modifica)",
    l_show_calendar_chips: "Mostra pulsanti dei calendari",
    o_clock: "Solo orologio",
    o_dim: "Attenua il calendario",
    ed_media_help: "es. media-source://media_source/local/photos – lascia vuoto per un salvaschermo con solo orologio",
  },
  nl: {
    l_title_persons: "Namen die aan het begin van afspraaktitels worden herkend",
    l_title_person: "Toewijzing op naam",
    o_title_person_none: "Geen toewijzing op naam",
    o_title_person_unmatched: "Overige afspraken",
    l_planner_hide_person_prefix: "Namenlijst aan het begin verbergen in de Planner",
    l_planner_title_prefix: "Dit titelvoorvoegsel verbergen in de Planner",
    ed_planner_title_prefix_help: "Alleen weergave, bijv. Lea: Piano → Piano. Oorspronkelijke titels blijven behouden.",
    l_multiday_bars: "Meerdaagse afspraken als één balk",
    l_todo: "Eigen takenlijst (optioneel)", ed_todo_help: "Taken in deze lijst horen bij deze persoon – geen “For:” nodig",
    l_todo_show_empty: "Personen met een lege eigen lijst tonen", tg_empty: "Niets te doen",
    l_todo_lists: "Meer lijsten als tabbladen (bijv. boodschappen)", ed_todo_lists_help: "Elke lijst krijgt een eigen tabblad in het takenblok. Titel of pictogram stel je in YAML in.",
    l_month_show_time: "Begintijd tonen in de maandweergave", l_month_time_end: "Ook eindtijd tonen in Maandweergave", l_month_time_position: "Positie van de tijd in Maandweergave", l_priority: "Prioriteit", o_prio_high: "Hoog (altijd zichtbaar)", o_prio_normal: "Normaal", o_prio_low: "Laag (eerst naar +N)", l_priority_keywords: "Prioriteitswoorden (altijd zichtbaar), bijv. Aral, Tandarts",
    o_ys_half: "Halfjaar (dit en het volgende)", l_type_hide_name: "Alleen het pictogram bij afspraken (zonder soortnaam)", l_hide_past_events: "Afspraken van vandaag verbergen zodra ze voorbij zijn", l_combine_duplicates: "Afspraken met dezelfde naam maar één keer tonen",
    l_allow_add_tasks: "Vak ‘Taak toevoegen’ tonen",
    l_geocode: "Adressen opzoeken met OpenStreetMap", ed_geocode_help: "Waze vindt adressen niet meer zelf. Locaties van afspraken worden naar OpenStreetMap gestuurd (gratis, geen sleutel) om de coördinaten op te halen.", multi_sel: "Meerdere", added_n: "“{t}” toegevoegd aan {n} agenda's", err_some: "Kon niet toevoegen aan: {c}",
    ed_backup: "Back-up en herstel", ed_backup_sub: "Bewaar de instellingen van deze kaart in een bestand of laad ze terug – vóór grote wijzigingen of om de kaart naar een ander dashboard te kopiëren.", ed_bk_download: "Back-up downloaden", ed_bk_copy: "Kopiëren", ed_bk_copied: "Gekopieerd", ed_bk_restore: "Herstellen uit bestand", ed_bk_confirm: "De huidige instellingen vervangen door deze back-up ({d}, {n} agenda's)?", ed_bk_replace: "Vervangen", ed_bk_done: "Instellingen hersteld – druk op Opslaan om ze te bewaren.", ed_bk_bad: "Dit bestand is geen back-up van Home Calendar Card.",
    ed_types: "Soorten afspraken", ed_types_sub: "Soorten om te kiezen bij een nieuwe afspraak of voor een hele agenda. Geef de ingebouwde een andere naam of pictogram, verwijder ze of voeg je eigen toe.", ed_add_type: "Soort toevoegen", ed_new_type: "Nieuwe soort…", ed_new_type_help: "De afspraken krijgen het pictogram en de stijl van deze soort. Je kunt dit later wijzigen onder Soorten afspraken.", ed_create_type: "Soort maken", l_type_name: "Naam", l_type_icon: "Pictogram", l_type_all_day: "Standaard hele dag", l_type_countdown: "Aftelkaart", o_st_normal: "Normaal", o_st_banner: "Vakantiebanner", o_st_birthday: "Verjaardag (wordt X)", o_st_anniversary: "Jubileum (jaren)", o_st_nameday: "Naamdag", ed_type_style_help: "Een agenda met vakanties, verjaardagen, jubilea of naamdagen is geen persoon: geen kolom in de Planner.", ed_note2: "Aftellers stel je in de code-editor in – zie de README.",
    sync: "Agenda's nu synchroniseren", sync_err: "De agenda's konden niet worden gesynchroniseerd", l_show_refresh_button: "Vernieuwknop tonen", l_calendar_sync_minutes: "Agenda's elke … minuten synchroniseren (0 = uit)",
    year: "Jaar", l_week_style: "Stijl van de weekweergave", o_ws_list: "Lijst", o_ws_timeline: "Tijdlijn (uren, zoals Outlook)", l_week_hour_start: "Tijdlijn vanaf (uur)", l_week_hour_end: "Tijdlijn tot (uur)", l_show_year_view: "Jaarweergave tonen", l_year_timed_dots: "Stippen voor afspraken met tijd in Jaarweergave", l_year_start: "Jaarweergave begint", o_ys_jan: "In januari", o_ys_month: "Deze maand (komende 12 maanden)", l_year_view: "Tonen in de jaarweergave", ed_year_help: "De hele-dag-afspraken verschijnen in de jaarweergave. Als er geen agenda is aangevinkt, worden ze allemaal getoond.",
    l_agenda_multiday: "Meerdaagse afspraken in de Agenda", l_agenda_max_events: "Max. afspraken in Agenda (0 = geen limiet)", o_am_every: "Elke dag", o_am_first: "Alleen de eerste dag", am_until: "tot {d}", am_day: "dag {n} van {t}",
    l_exclude: "Afspraken verbergen met", l_include: "Alleen afspraken tonen met", l_exclude_all_day: "Hele-dag-afspraken verbergen", ed_exclude_help: "Woorden in de titel, gescheiden door | – bijv. vakantie|afwezig", ed_include_help: "Leeg laten om alles te tonen", ed_filtered: "gefilterd", ed_travel: "Reistijd (Waze)", l_origin: "Vertrek vanaf", ed_origin_help: "Meestal zone.home. Vereist de integratie Waze Travel Time (Instellingen → Apparaten & diensten).", l_region: "Waze-regio", o_reg_auto: "Automatisch", o_reg_eu: "Europa", o_reg_us: "Verenigde Staten", o_reg_na: "Noord-Amerika", o_reg_il: "Israël", o_reg_au: "Australië", l_vehicle_type: "Voertuig", o_car: "Auto", o_taxi: "Taxi", o_motorcycle: "Motor", l_hours_ahead: "Voor afspraken in de komende (uur)", l_avoid_toll_roads: "Tolwegen vermijden", l_avoid_ferries: "Veerponten vermijden", tt_min: "{n} min", tt_hm: "{h} u {m} min", tt_drive: "{d} rijden", tt_leave_by: "Vertrek om {t}", tt_leave_now: "Nu vertrekken",
    ld_todo_pop: "Verschijnt als pop-up via een knopje in de hoek – de agenda neemt de ruimte in.", ld_todo_close: "Pop-up sluiten na (seconden)",
    ld_drag_line: "Sleep om de kolommen of rijen aan weerszijden groter of kleiner te maken",
    ld_title: "Indelingsontwerper", ld_on: "aan", ld_intro: "Zet de kaart op een raster: verplaats blokken zoals datum, klok, weer, agenda en takenlijst en pas hun grootte aan. Je huidige indeling blijft hetzelfde tot je begint.", ld_start: "Mijn eigen indeling maken", ld_or_preset: "of begin met", ld_pre_classic: "Klassiek", ld_pre_wall: "Wandscherm", ld_pre_tv: "TV – zonder knoppen", ld_pre_phone: "Compacte telefoon", ld_desktop: "Desktop", ld_phone: "Telefoon", ld_presets: "Sjablonen", ld_reset: "Herstellen", ld_phone_auto: "Op een telefoon worden de blokken automatisch onder elkaar gezet. Maak een telefoonindeling om ze zelf te plaatsen.", ld_make_phone: "Telefoonindeling maken", ld_copy_desktop: "Desktopindeling kopiëren", ld_del_phone: "Telefoonindeling verwijderen", ld_bp: "Telefoonindeling onder (px)", ld_off: "Terug naar de klassieke indeling", ld_help: "Sleep een blok om het te verplaatsen; sleep de rand of hoek om de grootte te wijzigen. Alles klikt vast op het raster. Tik op een blok voor de instellingen.", ld_cols: "Kolommen", ld_rows: "Rijen", ld_rows_auto: "Auto", ld_gap: "Tussenruimte (px)", ld_more: "Meer rasteropties", ld_col_sizes: "Kolombreedtes", ld_row_sizes: "Rijhoogtes", ld_sizes_help: "Relatieve groottes zoals 1 2 1, of px-waarden – leeg = gelijk", ld_row_h: "Rijhoogte in een gewone kaart (px)", ld_ah_secs: "Verbergen na (seconden)", ld_padding: "Binnenmarge (px)", ld_hidden: "Verborgen", ld_hidden_help: "Sleep een blok hierheen om het te verbergen", ld_unhide: "Weer tonen", ld_tap_block: "Tik op een blok om zichtbaarheid, grootte en opties te wijzigen.", ld_vis: "Zichtbaarheid", ld_show: "Tonen", ld_hide: "Verbergen", ld_autohide: "Automatisch verbergen", ld_ah_help: "Verborgen tot iemand op het scherm tikt, daarna weer weg. Deze blokken mogen over andere heen liggen.", ld_size: "Grootte", ld_pos: "Positie", ld_agenda_date: "Datum in Agenda", l_agenda_date: "Datum in de Agenda-weergave", o_ad_both: "Links en boven", o_ad_left: "Links", o_ad_above: "Boven", lb_date: "Datum", lb_clock: "Klok", lb_weather: "Weer", lb_countdowns: "Aftellers", lb_views: "Weergaveknoppen", lb_nav: "Datumnavigatie", lb_add: "+ Afspraak", lb_chips: "Agendaknoppen", lb_calendar: "Agenda", lb_todo: "Takenlijst",
    edit_task: "Taak bewerken", task_for: "Voor", replace_note: "Deze agenda kan afspraken niet direct wijzigen, dus bij opslaan wordt de afspraak vervangen door een nieuwe. Gasten, herinneringen en kleuren uit de agenda-app worden niet overgenomen.", l_planner_days: "Dagen in de Planner", l_planner_start: "Planner begint", o_pl_week: "Aan het begin van de week", o_pl_today: "Vandaag", l_month_weeks: "Weken in maandweergave (leeg = hele maand)", l_month_start: "Maandweergave begint", l_week_start: "Weekweergave begint", o_pc_own: "Eigen kolom", o_pc_group: "Groepskolom", o_pc_side: "Naast de datum", l_month_mobile: "Maandweergave op telefoon", o_mm_list: "Lijst van de aangetikte dag", o_mm_text: "Korte titels", o_mm_dots: "Alleen stippen", o_mm_both: "Korte titels en lijst van de aangetikte dag", ed_layout: "Indeling", l_sections: "Onderdelen boven de agenda (sleep om te ordenen, vink uit om te verbergen)", o_sec_header: "Datum & weer", o_sec_countdowns: "Aftellers", o_sec_toolbar: "Weergaveknoppen & datumnavigatie", o_sec_chips: "Agendaknoppen", l_show_view_selector: "Weergaveknoppen tonen (Agenda / Week / …)", l_show_date_navigation: "Datumnavigatie tonen (‹ Vandaag ›)", l_swipe_navigation: "Veeg naar links / rechts om van periode te wisselen (touchscreens)", l_event_time_position: "Tijd van de afspraak", o_tp_above: "Boven de titel", o_tp_left: "Links van de titel", o_tp_right: "Rechts van de titel", l_show_event_location: "Locatie van afspraak tonen", l_show_event_calendar: "Agendanaam bij afspraken tonen", l_planner_column: "Planner-weergave", ed_planner_help: "Eigen kolom, gedeelde groepskolom of naast de datum",
    wk: "Week {n}",
    wk_short: "Wk",
    l_show_week_numbers: "Weeknummers tonen",
    private_ev: "Privé",
    private_sw: "Privé",
    private_help: "Toon op het scherm alleen \"Privé\" en de tijd",
    l_show_clock: "Klok tonen",
    l_clock_seconds: "Seconden op de klok",
    l_clock_format: "Klokweergave",
    agenda: "Agenda",
    week: "Week",
    month: "Maand",
    planner: "Planner",
    pl_add: "Afspraak toevoegen voor {n}",
    pl_none: "Geen persoonlijke agenda's om te tonen – zet er hierboven een paar aan",
    today: "Vandaag",
    tomorrow: "Morgen",
    yesterday: "Gisteren",
    prev: "Vorige",
    next: "Volgende",
    event_btn: "Afspraak",
    back_fs: "Terug naar volledig scherm",
    all_day: "Hele dag",
    all_day_n: "Hele dag · {n}/{t}",
    until: "Tot {t}",
    from: "Vanaf {t}",
    now: "Nu",
    nothing: "Niets gepland",
    no_events: "Geen afspraken in deze periode",
    repeating: "Terugkerende afspraak",
    birthday: "Verjaardag",
    anniversary: "Jubileum",
    nameday: "Naamdag",
    close: "Sluiten",
    delete: "Verwijderen",
    edit: "Bewerken",
    cancel: "Annuleren",
    save: "Opslaan",
    saving: "Opslaan…",
    back: "Terug",
    add_event: "Afspraak toevoegen",
    new_event: "Nieuwe afspraak",
    edit_event: "Afspraak bewerken",
    add_title: "Titel toevoegen",
    type: "Soort",
    repeat: "Herhalen",
    calendar: "Agenda",
    starts: "Begint",
    ends: "Eindigt",
    location: "Locatie",
    description: "Beschrijving",
    forecast: "Verwachting: {f}",
    rain: "{p}% kans op regen",
    rep_none: "Wordt niet herhaald",
    rep_daily: "Elke dag",
    rep_weekly: "Elke week",
    rep_2weeks: "Om de 2 weken",
    rep_monthly: "Elke maand",
    rep_yearly: "Elk jaar",
    rep_custom: "Aangepast (laten zoals het is)",
    rec_note: "Terugkerende afspraak – bij het opslaan kies je welke afspraken je wijzigt.",
    err_title: "Voeg een titel toe.",
    err_start: "Kies een begindatum.",
    err_end_date: "De einddatum ligt vóór de begindatum.",
    err_times: "Kies een begin- en eindtijd.",
    err_order: "Het einde moet na het begin liggen.",
    err_create: "De afspraak kon niet worden gemaakt.",
    err_save: "De wijzigingen konden niet worden opgeslagen.",
    err_delete: "De afspraak kon niet worden verwijderd.",
    added: "“{t}” toegevoegd",
    saved: "“{t}” opgeslagen",
    moved: "“{t}” verplaatst naar {c}",
    deleted: "“{t}” verwijderd",
    deleted_all: "Alle afspraken “{t}” verwijderd",
    deleted_from: "“{t}” verwijderd vanaf {d}",
    del_rec_q: "Terugkerende afspraak verwijderen",
    del_q: "“{t}” verwijderen? Dit kan niet ongedaan worden gemaakt.",
    this_event: "Deze afspraak",
    this_following: "Deze en volgende",
    all_events: "Alle afspraken",
    save_rec_q: "Wijzigingen in een terugkerende afspraak opslaan",
    ro_event: "Deze afspraak kan hier niet worden gewijzigd.",
    ro_cal: "Deze agenda is alleen-lezen in Home Assistant.",
    no_edit: "Deze agenda kan vanuit Home Assistant geen afspraken bewerken.",
    no_delete: "Deze agenda kan vanuit Home Assistant geen afspraken verwijderen.",
    countdown: "Aftellen",
    todo: "Taken",
    todo_toggle: "Takenlijst tonen / verbergen",
    add_task: "Taak toevoegen…",
    due: "Vervaldatum",
    add_task_btn: "Taak toevoegen",
    everyone: "Iedereen",
    mark_done: "Markeren als klaar",
    all_done: "Alles klaar – niets op de lijst",
    done: "Klaar: {t}",
    undo: "Ongedaan maken",
    err_task_add: "De taak kon niet worden toegevoegd.",
    err_task_upd: "De taak kon niet worden bijgewerkt.",
    err_undo: "Ongedaan maken is mislukt.",
    fs_browser: "Volledig scherm in browser",
    fs_exit: "Volledig scherm in browser verlaten",
    fs_off: "Home Assistant tonen (tot herladen)",
    type_standard: "Standaard",
    type_holiday: "Vakantie",
    type_birthday: "Verjaardag",
    type_anniversary: "Jubileum",
    type_work: "Werk",
    type_dhs: "DHS",
    type_nameday: "Naamdag",
    "wx_clear-night": "helder",
    wx_cloudy: "bewolkt",
    wx_exceptional: "uitzonderlijk",
    wx_fog: "mist",
    wx_hail: "hagel",
    wx_lightning: "onweer",
    "wx_lightning-rainy": "onweersbuien",
    wx_partlycloudy: "half bewolkt",
    wx_pouring: "zware regen",
    wx_rainy: "regen",
    wx_snowy: "sneeuw",
    "wx_snowy-rainy": "natte sneeuw",
    wx_sunny: "zonnig",
    wx_windy: "winderig",
    "wx_windy-variant": "winderig",
    ed_theme: "Thema",
    ed_theme_sub: "Kleurenschema van de kaart. “Home Assistant” volgt het thema van je dashboard.",
    ed_cals: "Agenda's",
    ed_cals_sub: "Kies elke agenda, geef hem een naam en kleur en koppel hem eventueel aan een persoon.",
    ed_add_cal: "Agenda toevoegen",
    ed_display: "Weergave",
    ed_note: "Aftellers en eigen soorten afspraken stel je in de code-editor in – zie de README.",
    ed_colour: "Kleur",
    ed_up: "Omhoog",
    ed_down: "Omlaag",
    ed_remove: "Verwijderen",
    ed_leave_empty: "Laat leeg om “{n}” te gebruiken",
    l_title: "Titel",
    l_weather_entity: "Weer-entiteit",
    l_language: "Taal",
    l_layout: "Indeling",
    l_keep_awake: "Scherm aan houden",
    l_todo_entity: "Takenlijst (optioneel)",
    l_todo_title: "Kop van de takenlijst",
    l_todo_position: "Positie van de takenlijst",
    l_todo_autohide: "Takenlijst verbergen na (0 = uit)",
    l_default_view: "Standaardweergave",
    l_days_to_show: "Dagen in de agenda",
    l_first_day_of_week: "Eerste dag van de week",
    l_time_format: "Tijdnotatie",
    l_show_header: "Kop met datum en weer tonen",
    l_allow_add: "Afspraken toevoegen toestaan",
    l_allow_edit: "Afspraken bewerken toestaan",
    l_allow_delete: "Afspraken verwijderen toestaan",
    l_show_empty_days: "Dagen zonder afspraken tonen",
    l_max_height: "Maximale hoogte (bijv. 600px)",
    l_entity: "Agenda",
    l_name: "Weergavenaam",
    l_person: "Persoon (toont de foto)",
    l_type: "Soort agenda",
    o_auto: "Automatisch",
    o_top: "Boven",
    o_bottom: "Onder",
    o_left: "Links",
    o_right: "Rechts",
    o_monday: "Maandag",
    o_sunday: "Zondag",
    o_saturday: "Zaterdag",
    o_tf_auto: "Uit het HA-profiel",
    o_24h: "24 uur",
    o_12h: "12 uur",
    o_card: "Kaart (normaal)",
    o_fill: "Pagina vullen (paneelweergave)",
    o_fullscreen: "Volledig scherm (wandscherm)",
    o_events: "Afspraken",
    o_birthdays: "Verjaardagen",
    o_anniversaries: "Jubilea",
    o_namedays: "Naamdagen",
    o_holidays: "Feestdagen (dagbanner)",
    o_lang_auto: "Uit Home Assistant",
    up_next: "Hierna",
    nothing_today: "Vandaag niets meer",
    nothing_tomorrow: "Morgen niets gepland",
    tap_wake: "Tik om te wekken",
    ed_night: "Nachtmodus",
    ed_saver: "Schermbeveiliging",
    l_night_mode: "Nachtmodus",
    l_screensaver: "Schermbeveiliging",
    l_enabled: "Ingeschakeld",
    l_start: "Van",
    l_end: "Tot",
    l_style: "Stijl",
    l_brightness: "Helderheid",
    l_when_entity: "Of inschakelen met een entiteit (optioneel)",
    l_wake_entity: "Wekken met een bewegingssensor (optioneel)",
    l_wake_seconds: "Wakker blijven (seconden)",
    l_after: "Starten na (minuten)",
    l_media: "Fotomap (mediabron)",
    l_interval: "Seconden per foto",
    l_show_info: "Klok en volgende afspraak tonen",
    l_shuffle: "Foto's in willekeurige volgorde",
    ed_new_cal: "Nieuwe agenda – kies er een",
    ed_expand: "Instellingen tonen",
    ed_collapse: "Instellingen verbergen",
    ed_expand_all: "Alles uitklappen",
    ed_collapse_all: "Alles inklappen",
    tg_overdue: "Te laat",
    tg_nodate: "Wanneer dan ook",
    tg_upcoming: "Binnenkort",
    done_section: "Klaar",
    upcoming_hint: "Komt eraan – kan worden afgevinkt als het zover is",
    undo_done: "Markeren als niet klaar",
    l_todo_group_by: "Taken groeperen op",
    o_group_person: "Persoon",
    o_group_due: "Vervaldatum (Te laat / Vandaag / …)",
    l_todo_days_ahead: "Taken tonen voor de komende … dagen (0 = alle)",
    l_todo_calendar: "Agenda met komende herhalingen (optioneel)",
    l_todo_show_completed: "Afgeronde taken tonen",
    l_todo_completed_days: "Afgerond in de laatste … dagen",
    grp_each: "Elke agenda tonen of verbergen",
    l_group: "Groep (optioneel)",
    ed_group_help: "Agenda's met dezelfde groepsnaam delen één knop die ze allemaal toont/verbergt, bijv. Kinderen",
    ed_look: "Uiterlijk",
    l_appearance: "Uiterlijk",
    l_show_countdowns: "Aftellers tonen",
    l_countdown_style: "Stijl van aftellers",
    o_cards: "Kaarten",
    o_compact: "Compact (één regel)",
    l_countdown_size: "Grootte van aftellers",
    l_event_size: "Grootte van dagen en afspraken", l_toolbar_size: "Grootte van bovenbalk en agenda's", l_popup_size: "Grootte van pop-ups (toevoegen / bewerken)",
    l_show_calendar_chips: "Agendaknoppen tonen",
    o_clock: "Alleen klok",
    o_dim: "Agenda dimmen",
    ed_media_help: "bijv. media-source://media_source/local/photos – leeg laten voor een schermbeveiliging met alleen een klok",
  },
  de: {
    l_title_persons: "Namen am Anfang von Termintiteln",
    l_title_person: "Zuordnung nach Namen",
    o_title_person_none: "Keine Namenszuordnung",
    o_title_person_unmatched: "Übrige Termine",
    l_planner_hide_person_prefix: "Führende Namensliste im Planer ausblenden",
    l_planner_title_prefix: "Diesen Titelanfang im Planer ausblenden",
    ed_planner_title_prefix_help: "Nur die Anzeige, z. B. Lea: Klavier → Klavier. Originaltitel bleiben erhalten.",
    l_multiday_bars: "Mehrtägige Termine als ein Balken",
    l_todo: "Eigene Aufgabenliste (optional)", ed_todo_help: "Aufgaben in dieser Liste gehören dieser Person – kein „For:“ nötig",
    l_todo_show_empty: "Personen mit leerer eigener Liste anzeigen", tg_empty: "Nichts zu tun",
    l_todo_lists: "Weitere Listen als Tabs (z. B. Einkauf)", ed_todo_lists_help: "Jede Liste bekommt einen eigenen Tab im Aufgabenblock. Titel oder Symbol in YAML festlegen.",
    l_month_show_time: "Startzeit in der Monatsansicht anzeigen", l_month_time_end: "Auch Endzeit in der Monatsansicht anzeigen", l_month_time_position: "Position der Uhrzeit in der Monatsansicht", l_priority: "Priorität", o_prio_high: "Hoch (immer sichtbar)", o_prio_normal: "Normal", o_prio_low: "Niedrig (zuerst in +N)", l_priority_keywords: "Prioritäts-Stichwörter (immer sichtbar), z. B. Aral, Zahnarzt",
    o_ys_half: "Halbjahr (dieses und das nächste)", l_type_hide_name: "Nur das Symbol an Terminen (ohne Artname)", l_hide_past_events: "Heutige Termine ausblenden, sobald sie vorbei sind", l_combine_duplicates: "Termine mit demselben Namen nur einmal anzeigen",
    l_allow_add_tasks: "Feld „Aufgabe hinzufügen“ anzeigen",
    l_geocode: "Adressen mit OpenStreetMap suchen", ed_geocode_help: "Waze findet Adressen nicht mehr selbst. Terminorte werden an OpenStreetMap gesendet (kostenlos, ohne Schlüssel), um ihre Koordinaten zu ermitteln.", multi_sel: "Mehrere", added_n: "„{t}“ zu {n} Kalendern hinzugefügt", err_some: "Konnte nicht hinzugefügt werden zu: {c}",
    ed_backup: "Sichern & Wiederherstellen", ed_backup_sub: "Einstellungen dieser Karte in einer Datei sichern oder wieder laden – vor größeren Änderungen oder um die Karte auf ein anderes Dashboard zu übernehmen.", ed_bk_download: "Sicherung herunterladen", ed_bk_copy: "Kopieren", ed_bk_copied: "Kopiert", ed_bk_restore: "Aus Datei wiederherstellen", ed_bk_confirm: "Aktuelle Einstellungen durch diese Sicherung ersetzen ({d}, {n} Kalender)?", ed_bk_replace: "Ersetzen", ed_bk_done: "Einstellungen wiederhergestellt – zum Übernehmen Speichern drücken.", ed_bk_bad: "Diese Datei ist keine Home-Calendar-Card-Sicherung.",
    ed_types: "Terminarten", ed_types_sub: "Arten zur Auswahl beim Hinzufügen eines Termins oder für einen ganzen Kalender. Integrierte umbenennen, Symbol ändern oder entfernen – oder eigene hinzufügen.", ed_add_type: "Art hinzufügen", ed_new_type: "Neue Art…", ed_new_type_help: "Seine Termine bekommen Symbol und Stil dieser Art. Später unter Terminarten änderbar.", ed_create_type: "Art erstellen", l_type_name: "Name", l_type_icon: "Symbol", l_type_all_day: "Standardmäßig ganztägig", l_type_countdown: "Countdown-Karte", o_st_normal: "Normal", o_st_banner: "Urlaubsbanner", o_st_birthday: "Geburtstag (wird X)", o_st_anniversary: "Jahrestag (Jahre)", o_st_nameday: "Namenstag", ed_type_style_help: "Ein Kalender mit Urlaub, Geburtstagen, Jahrestagen oder Namenstagen ist keine Person: keine Spalte im Planer.", ed_note2: "Countdowns werden im Code-Editor eingestellt – siehe README.",
    sync: "Kalender jetzt synchronisieren", sync_err: "Kalender konnten nicht synchronisiert werden", l_show_refresh_button: "Aktualisieren-Schaltfläche anzeigen", l_calendar_sync_minutes: "Kalender alle … Minuten synchronisieren (0 = aus)",
    year: "Jahr", l_week_style: "Stil der Wochenansicht", o_ws_list: "Liste", o_ws_timeline: "Zeitleiste (Stunden, wie Outlook)", l_week_hour_start: "Zeitleiste ab (Uhr)", l_week_hour_end: "Zeitleiste bis (Uhr)", l_show_year_view: "Jahresansicht anzeigen", l_year_timed_dots: "Punkte für Termine mit Uhrzeit in der Jahresansicht", l_year_start: "Jahresansicht beginnt", o_ys_jan: "Im Januar", o_ys_month: "Diesen Monat (nächste 12 Monate)", l_year_view: "In der Jahresansicht anzeigen", ed_year_help: "Ganztägige Termine dieses Kalenders erscheinen in der Jahresansicht. Ist kein Kalender ausgewählt, werden alle angezeigt.",
    l_agenda_multiday: "Mehrtägige Termine in der Agenda", l_agenda_max_events: "Max. Termine in der Agenda (0 = kein Limit)", o_am_every: "Jeden Tag", o_am_first: "Nur am ersten Tag", am_until: "bis {d}", am_day: "Tag {n} von {t}",
    l_exclude: "Termine ausblenden mit", l_include: "Nur Termine anzeigen mit", l_exclude_all_day: "Ganztägige Termine ausblenden", ed_exclude_help: "Wörter im Titel, getrennt durch | – z. B. Urlaub|abwesend", ed_include_help: "Leer lassen, um alles anzuzeigen", ed_filtered: "gefiltert", ed_travel: "Fahrzeit (Waze)", l_origin: "Abfahrt von", ed_origin_help: "Meist zone.home. Benötigt die Integration Waze Travel Time (Einstellungen → Geräte & Dienste).", l_region: "Waze-Region", o_reg_auto: "Automatisch", o_reg_eu: "Europa", o_reg_us: "USA", o_reg_na: "Nordamerika", o_reg_il: "Israel", o_reg_au: "Australien", l_vehicle_type: "Fahrzeug", o_car: "Auto", o_taxi: "Taxi", o_motorcycle: "Motorrad", l_hours_ahead: "Für Termine in den nächsten (Stunden)", l_avoid_toll_roads: "Mautstraßen meiden", l_avoid_ferries: "Fähren meiden", tt_min: "{n} Min.", tt_hm: "{h} Std. {m} Min.", tt_drive: "{d} Fahrt", tt_leave_by: "Losfahren um {t}", tt_leave_now: "Jetzt losfahren",
    ld_todo_pop: "Erscheint als Pop-up über eine kleine Taste in der Ecke – der Kalender nutzt den Platz.", ld_todo_close: "Pop-up schließen nach (Sekunden)",
    ld_drag_line: "Ziehen, um die Spalten oder Zeilen auf beiden Seiten größer oder kleiner zu machen",
    ld_title: "Layout-Designer", ld_on: "an", ld_intro: "Ordne die Karte in einem Raster an: verschiebe Blöcke wie Datum, Uhr, Wetter, Kalender und Aufgaben und ändere ihre Größe. Dein aktuelles Layout bleibt, bis du anfängst.", ld_start: "Eigenes Layout gestalten", ld_or_preset: "oder starte mit", ld_pre_classic: "Klassisch", ld_pre_wall: "Wanddisplay", ld_pre_tv: "TV – ohne Tasten", ld_pre_phone: "Kompakt fürs Handy", ld_desktop: "Desktop", ld_phone: "Handy", ld_presets: "Vorlagen", ld_reset: "Zurücksetzen", ld_phone_auto: "Auf dem Handy werden die Blöcke automatisch untereinander gestapelt. Erstelle ein Handy-Layout, um sie selbst anzuordnen.", ld_make_phone: "Handy-Layout erstellen", ld_copy_desktop: "Desktop-Layout kopieren", ld_del_phone: "Handy-Layout entfernen", ld_bp: "Handy-Layout unter (px)", ld_off: "Zurück zum klassischen Layout", ld_help: "Ziehe einen Block, um ihn zu verschieben; ziehe Rand oder Ecke, um die Größe zu ändern. Alles rastet im Raster ein. Tippe auf einen Block für seine Einstellungen.", ld_cols: "Spalten", ld_rows: "Zeilen", ld_rows_auto: "Auto", ld_gap: "Abstand (px)", ld_more: "Weitere Rasteroptionen", ld_col_sizes: "Spaltenbreiten", ld_row_sizes: "Zeilenhöhen", ld_sizes_help: "Relative Größen wie 1 2 1 oder px-Werte – leer = gleich groß", ld_row_h: "Zeilenhöhe in einer normalen Karte (px)", ld_ah_secs: "Ausblenden nach (Sekunden)", ld_padding: "Innenabstand (px)", ld_hidden: "Ausgeblendet", ld_hidden_help: "Block hier ablegen, um ihn auszublenden", ld_unhide: "Wieder anzeigen", ld_tap_block: "Tippe auf einen Block, um Sichtbarkeit, Größe und Optionen zu ändern.", ld_vis: "Sichtbarkeit", ld_show: "Anzeigen", ld_hide: "Ausblenden", ld_autohide: "Auto-Ausblenden", ld_ah_help: "Ausgeblendet, bis jemand auf den Bildschirm tippt, dann wieder weg. Auto-Ausblenden-Blöcke dürfen über anderen liegen.", ld_size: "Größe", ld_pos: "Position", ld_agenda_date: "Datum in der Agenda", l_agenda_date: "Datum in der Agenda-Ansicht", o_ad_both: "Links und oben", o_ad_left: "Links", o_ad_above: "Oben", lb_date: "Datum", lb_clock: "Uhr", lb_weather: "Wetter", lb_countdowns: "Countdowns", lb_views: "Ansichtstasten", lb_nav: "Datumsnavigation", lb_add: "+ Termin", lb_chips: "Kalender-Schaltflächen", lb_calendar: "Kalender", lb_todo: "Aufgaben",
    edit_task: "Aufgabe bearbeiten", task_for: "Für", replace_note: "Dieser Kalender kann Termine nicht direkt ändern, daher ersetzt das Speichern den Termin durch einen neuen. Gäste, Erinnerungen und Farben aus der Kalender-App werden nicht übernommen.", l_planner_days: "Tage im Planer", l_planner_start: "Planer beginnt", o_pl_week: "Am Wochenanfang", o_pl_today: "Heute", l_month_weeks: "Wochen in der Monatsansicht (leer = ganzer Monat)", l_month_start: "Monatsansicht beginnt", l_week_start: "Wochenansicht beginnt", o_pc_own: "Eigene Spalte", o_pc_group: "Gruppenspalte", o_pc_side: "Neben dem Datum", l_month_mobile: "Monatsansicht auf dem Handy", o_mm_list: "Liste des angetippten Tages", o_mm_text: "Kurze Titel", o_mm_dots: "Nur Punkte", o_mm_both: "Kurze Titel und Liste des angetippten Tages", ed_layout: "Layout", l_sections: "Bereiche über dem Kalender (ziehen zum Sortieren, abwählen zum Ausblenden)", o_sec_header: "Datum & Wetter", o_sec_countdowns: "Countdowns", o_sec_toolbar: "Ansichtstasten & Datumsnavigation", o_sec_chips: "Kalender-Schaltflächen", l_show_view_selector: "Ansichtstasten anzeigen (Agenda / Woche / …)", l_show_date_navigation: "Datumsnavigation anzeigen (‹ Heute ›)", l_swipe_navigation: "Nach links / rechts wischen, um den Zeitraum zu wechseln (Touchscreens)", l_event_time_position: "Uhrzeit des Termins", o_tp_above: "Über dem Titel", o_tp_left: "Links vom Titel", o_tp_right: "Rechts vom Titel", l_show_event_location: "Ort des Termins anzeigen", l_show_event_calendar: "Kalendername bei Terminen anzeigen", l_planner_column: "Planer-Ansicht", ed_planner_help: "Eigene Spalte, gemeinsame Gruppenspalte oder neben dem Datum",
    wk: "KW {n}",
    wk_short: "KW",
    l_show_week_numbers: "Kalenderwochen anzeigen",
    private_ev: "Privat",
    private_sw: "Privat",
    private_help: "Auf dem Bildschirm nur \"Privat\" und die Uhrzeit anzeigen",
    l_show_clock: "Uhr anzeigen",
    l_clock_seconds: "Sekunden anzeigen",
    l_clock_format: "Uhrformat",
    agenda: "Agenda",
    week: "Woche",
    month: "Monat",
    planner: "Planer",
    pl_add: "Termin für {n} hinzufügen",
    pl_none: "Keine Personenkalender zum Anzeigen – oben welche einschalten",
    today: "Heute",
    tomorrow: "Morgen",
    yesterday: "Gestern",
    prev: "Zurück",
    next: "Weiter",
    event_btn: "Termin",
    back_fs: "Zurück zum Vollbild",
    all_day: "Ganztägig",
    all_day_n: "Ganztägig · {n}/{t}",
    until: "Bis {t}",
    from: "Ab {t}",
    now: "Jetzt",
    nothing: "Nichts geplant",
    no_events: "Keine Termine in diesem Zeitraum",
    repeating: "Wiederkehrender Termin",
    birthday: "Geburtstag",
    anniversary: "Jahrestag",
    nameday: "Namenstag",
    close: "Schließen",
    delete: "Löschen",
    edit: "Bearbeiten",
    cancel: "Abbrechen",
    save: "Speichern",
    saving: "Wird gespeichert…",
    back: "Zurück",
    add_event: "Termin hinzufügen",
    new_event: "Neuer Termin",
    edit_event: "Termin bearbeiten",
    add_title: "Titel hinzufügen",
    type: "Art",
    repeat: "Wiederholen",
    calendar: "Kalender",
    starts: "Beginn",
    ends: "Ende",
    location: "Ort",
    description: "Beschreibung",
    forecast: "Vorhersage: {f}",
    rain: "{p}% Regenwahrscheinlichkeit",
    rep_none: "Keine Wiederholung",
    rep_daily: "Jeden Tag",
    rep_weekly: "Jede Woche",
    rep_2weeks: "Alle 2 Wochen",
    rep_monthly: "Jeden Monat",
    rep_yearly: "Jedes Jahr",
    rep_custom: "Benutzerdefiniert (unverändert lassen)",
    rec_note: "Wiederkehrender Termin – beim Speichern wählst du, welche Termine geändert werden.",
    err_title: "Bitte einen Titel eingeben.",
    err_start: "Bitte ein Startdatum wählen.",
    err_end_date: "Das Enddatum liegt vor dem Startdatum.",
    err_times: "Bitte Beginn und Ende wählen.",
    err_order: "Das Ende muss nach dem Beginn liegen.",
    err_create: "Der Termin konnte nicht erstellt werden.",
    err_save: "Die Änderungen konnten nicht gespeichert werden.",
    err_delete: "Der Termin konnte nicht gelöscht werden.",
    added: "„{t}“ hinzugefügt",
    saved: "„{t}“ gespeichert",
    moved: "„{t}“ nach {c} verschoben",
    deleted: "„{t}“ gelöscht",
    deleted_all: "Alle Termine „{t}“ gelöscht",
    deleted_from: "„{t}“ ab {d} gelöscht",
    del_rec_q: "Wiederkehrenden Termin löschen",
    del_q: "„{t}“ löschen? Das kann nicht rückgängig gemacht werden.",
    this_event: "Diesen Termin",
    this_following: "Diesen und folgende",
    all_events: "Alle Termine",
    save_rec_q: "Änderungen an einem wiederkehrenden Termin speichern",
    ro_event: "Dieser Termin kann hier nicht geändert werden.",
    ro_cal: "Dieser Kalender ist in Home Assistant schreibgeschützt.",
    no_edit: "Dieser Kalender kann in Home Assistant keine Termine bearbeiten.",
    no_delete: "Dieser Kalender kann in Home Assistant keine Termine löschen.",
    countdown: "Countdown",
    todo: "Aufgaben",
    todo_toggle: "Aufgabenliste ein-/ausblenden",
    add_task: "Aufgabe hinzufügen…",
    due: "Fällig am",
    add_task_btn: "Aufgabe hinzufügen",
    everyone: "Alle",
    mark_done: "Als erledigt markieren",
    all_done: "Alles erledigt – nichts auf der Liste",
    done: "Erledigt: {t}",
    undo: "Rückgängig",
    err_task_add: "Die Aufgabe konnte nicht hinzugefügt werden.",
    err_task_upd: "Die Aufgabe konnte nicht aktualisiert werden.",
    err_undo: "Rückgängig machen fehlgeschlagen.",
    fs_browser: "Browser-Vollbild",
    fs_exit: "Browser-Vollbild beenden",
    fs_off: "Home Assistant anzeigen (bis zum Neuladen)",
    type_standard: "Standard",
    type_holiday: "Urlaub",
    type_birthday: "Geburtstag",
    type_anniversary: "Jahrestag",
    type_work: "Arbeitstermin",
    type_dhs: "DHS",
    type_nameday: "Namenstag",
    "wx_clear-night": "klar",
    wx_cloudy: "bewölkt",
    wx_exceptional: "außergewöhnlich",
    wx_fog: "Nebel",
    wx_hail: "Hagel",
    wx_lightning: "Gewitter",
    "wx_lightning-rainy": "Gewitter mit Regen",
    wx_partlycloudy: "teilweise bewölkt",
    wx_pouring: "Starkregen",
    wx_rainy: "regnerisch",
    wx_snowy: "Schnee",
    "wx_snowy-rainy": "Schneeregen",
    wx_sunny: "sonnig",
    wx_windy: "windig",
    "wx_windy-variant": "windig",
    ed_theme: "Design",
    ed_theme_sub: "Farbschema der Karte. „Home Assistant“ folgt dem Design deines Dashboards.",
    ed_cals: "Kalender",
    ed_cals_sub: "Wähle jeden Kalender, gib ihm einen Namen und eine Farbe und verknüpfe ihn optional mit einer Person.",
    ed_add_cal: "Kalender hinzufügen",
    ed_display: "Anzeige",
    ed_note: "Countdowns und eigene Terminarten werden im Code-Editor eingestellt – siehe README.",
    ed_colour: "Farbe",
    ed_up: "Nach oben",
    ed_down: "Nach unten",
    ed_remove: "Entfernen",
    ed_leave_empty: "Leer lassen, um „{n}“ zu verwenden",
    l_title: "Titel",
    l_weather_entity: "Wetter-Entität",
    l_language: "Sprache",
    l_layout: "Layout",
    l_keep_awake: "Bildschirm wach halten",
    l_todo_entity: "Aufgabenliste (optional)",
    l_todo_title: "Überschrift der Aufgaben",
    l_todo_position: "Position der Aufgaben",
    l_todo_autohide: "Aufgaben ausblenden nach (0 = aus)",
    l_default_view: "Standardansicht",
    l_days_to_show: "Tage in der Agenda",
    l_first_day_of_week: "Erster Wochentag",
    l_time_format: "Zeitformat",
    l_show_header: "Kopfzeile mit Datum und Wetter anzeigen",
    l_allow_add: "Termine hinzufügen erlauben",
    l_allow_edit: "Termine bearbeiten erlauben",
    l_allow_delete: "Termine löschen erlauben",
    l_show_empty_days: "Tage ohne Termine anzeigen",
    l_max_height: "Maximale Höhe (z. B. 600px)",
    l_entity: "Kalender",
    l_name: "Anzeigename",
    l_person: "Person (zeigt ihr Foto)",
    l_type: "Kalenderart",
    o_auto: "Automatisch",
    o_top: "Oben",
    o_bottom: "Unten",
    o_left: "Links",
    o_right: "Rechts",
    o_monday: "Montag",
    o_sunday: "Sonntag",
    o_saturday: "Samstag",
    o_tf_auto: "Aus dem HA-Profil",
    o_24h: "24 Stunden",
    o_12h: "12 Stunden",
    o_card: "Karte (normal)",
    o_fill: "Seite füllen (Panel-Ansicht)",
    o_fullscreen: "Vollbild (Wanddisplay)",
    o_events: "Termine",
    o_birthdays: "Geburtstage",
    o_anniversaries: "Jahrestage",
    o_namedays: "Namenstage",
    o_holidays: "Feiertage (Tagesbanner)",
    o_lang_auto: "Aus Home Assistant",
    up_next: "Als Nächstes",
    nothing_today: "Heute nichts mehr",
    nothing_tomorrow: "Morgen nichts geplant",
    tap_wake: "Zum Aufwecken tippen",
    ed_night: "Nachtmodus",
    ed_saver: "Bildschirmschoner",
    l_night_mode: "Nachtmodus",
    l_screensaver: "Bildschirmschoner",
    l_enabled: "Aktiviert",
    l_start: "Von",
    l_end: "Bis",
    l_style: "Stil",
    l_brightness: "Helligkeit",
    l_when_entity: "Oder mit einer Entität einschalten (optional)",
    l_wake_entity: "Mit Bewegungsmelder aufwecken (optional)",
    l_wake_seconds: "Wach bleiben für (Sekunden)",
    l_after: "Starten nach (Minuten)",
    l_media: "Fotoordner (Medienquelle)",
    l_interval: "Sekunden pro Foto",
    l_show_info: "Uhr und nächsten Termin anzeigen",
    l_shuffle: "Fotos mischen",
    ed_new_cal: "Neuer Kalender – bitte wählen",
    ed_expand: "Einstellungen anzeigen",
    ed_collapse: "Einstellungen ausblenden",
    ed_expand_all: "Alle aufklappen",
    ed_collapse_all: "Alle zuklappen",
    tg_overdue: "Überfällig",
    tg_nodate: "Jederzeit",
    tg_upcoming: "Demnächst",
    done_section: "Erledigt",
    upcoming_hint: "Kommt bald – kann abgehakt werden, wenn sie fällig ist",
    undo_done: "Als nicht erledigt markieren",
    l_todo_group_by: "Aufgaben gruppieren nach",
    o_group_person: "Person",
    o_group_due: "Fälligkeit (Überfällig / Heute / …)",
    l_todo_days_ahead: "Aufgaben der nächsten … Tage anzeigen (0 = alle)",
    l_todo_calendar: "Kalender mit kommenden Wiederholungen (optional)",
    l_todo_show_completed: "Erledigte Aufgaben anzeigen",
    l_todo_completed_days: "Erledigt in den letzten … Tagen",
    grp_each: "Jeden Kalender ein- oder ausblenden",
    l_group: "Gruppe (optional)",
    ed_group_help: "Kalender mit demselben Gruppennamen teilen sich eine Schaltfläche, die alle ein-/ausblendet, z. B. Kinder",
    ed_look: "Darstellung",
    l_appearance: "Darstellung",
    l_show_countdowns: "Countdowns anzeigen",
    l_countdown_style: "Countdown-Stil",
    o_cards: "Karten",
    o_compact: "Kompakt (eine Zeile)",
    l_countdown_size: "Countdown-Größe",
    l_event_size: "Tages- und Termingröße", l_toolbar_size: "Größe der oberen Leiste und Kalender", l_popup_size: "Größe der Dialoge (hinzufügen / bearbeiten)",
    l_show_calendar_chips: "Kalender-Schaltflächen anzeigen",
    o_clock: "Nur Uhr",
    o_dim: "Kalender abdunkeln",
    ed_media_help: "z. B. media-source://media_source/local/photos – leer lassen für einen Bildschirmschoner nur mit Uhr",
  },
  hu: {
    l_title_persons: "Az eseménycímek elején felismert nevek",
    l_title_person: "Név szerinti hozzárendelés",
    o_title_person_none: "Nincs név szerinti hozzárendelés",
    o_title_person_unmatched: "Minden más esemény",
    l_planner_hide_person_prefix: "A kezdő névlista elrejtése a Tervezőben",
    l_planner_title_prefix: "Ennek a címelőtagnak az elrejtése a Tervezőben",
    ed_planner_title_prefix_help: "Csak a megjelenítésben, pl. Lea: Zongora → Zongora. Az eredeti címek megmaradnak.",
    l_multiday_bars: "Többnapos események egy sávként",
    l_todo: "Saját teendőlista (opcionális)", ed_todo_help: "A lista teendői ehhez a személyhez tartoznak – nem kell „For:”",
    l_todo_show_empty: "Üres saját listájú személyek megjelenítése", tg_empty: "Nincs teendő",
    l_todo_lists: "További listák fülként (pl. bevásárlás)", ed_todo_lists_help: "Minden lista saját fület kap a teendők blokkban. A címet vagy ikont YAML-ben lehet megadni.",
    l_month_show_time: "Kezdési idő megjelenítése a havi nézetben", l_month_time_end: "Befejezés idejét is mutassa a havi nézetben", l_month_time_position: "Az idő helye a havi nézetben", l_priority: "Prioritás", o_prio_high: "Magas (mindig látható)", o_prio_normal: "Normál", o_prio_low: "Alacsony (először a +N-be)", l_priority_keywords: "Kiemelt kulcsszavak (mindig láthatók), pl. Aral, Fogorvos",
    o_ys_half: "Félév (ez és a következő)", l_type_hide_name: "Csak az ikon az eseményeknél (típusnév nélkül)", l_hide_past_events: "A mai, már véget ért események elrejtése", l_combine_duplicates: "Az azonos nevű események csak egyszer jelenjenek meg",
    l_allow_add_tasks: "„Teendő hozzáadása” mező megjelenítése",
    l_geocode: "Címek keresése OpenStreetMappel", ed_geocode_help: "A Waze már nem keresi meg a címeket. Az események helyszíneit az OpenStreetMap kapja meg (ingyenes, kulcs nélkül) a koordináták meghatározásához.", multi_sel: "Több", added_n: "„{t}” hozzáadva {n} naptárhoz", err_some: "Nem sikerült hozzáadni ide: {c}",
    ed_backup: "Mentés és visszaállítás", ed_backup_sub: "Mentsd fájlba a kártya beállításait, vagy töltsd vissza őket – nagyobb módosítás előtt, vagy hogy a kártyát egy másik műszerfalra másold.", ed_bk_download: "Mentés letöltése", ed_bk_copy: "Másolás", ed_bk_copied: "Másolva", ed_bk_restore: "Visszaállítás fájlból", ed_bk_confirm: "Lecseréled a jelenlegi beállításokat erre a mentésre ({d}, {n} naptár)?", ed_bk_replace: "Csere", ed_bk_done: "Beállítások visszaállítva – a megtartáshoz nyomd meg a Mentést.", ed_bk_bad: "Ez a fájl nem Home Calendar Card mentés.",
    ed_types: "Eseménytípusok", ed_types_sub: "Választható típusok új eseményhez vagy egy egész naptárhoz. A beépítettek átnevezhetők, ikonjuk módosítható, törölhetők, vagy adj hozzá sajátot.", ed_add_type: "Típus hozzáadása", ed_new_type: "Új típus…", ed_new_type_help: "Eseményei megkapják ennek a típusnak az ikonját és stílusát. Később az Eseménytípusoknál módosítható.", ed_create_type: "Típus létrehozása", l_type_name: "Név", l_type_icon: "Ikon", l_type_all_day: "Alapból egész napos", l_type_countdown: "Visszaszámláló kártya", o_st_normal: "Normál", o_st_banner: "Szabadság szalag", o_st_birthday: "Születésnap (betölti X)", o_st_anniversary: "Évforduló (évek)", o_st_nameday: "Névnap", ed_type_style_help: "A szabadság-, születésnap-, évforduló- vagy névnapnaptár nem személy: nincs oszlopa a Tervezőben.", ed_note2: "A visszaszámlálások a kódszerkesztőben állíthatók – lásd a README-t.",
    sync: "Naptárak szinkronizálása most", sync_err: "Nem sikerült szinkronizálni a naptárakat", l_show_refresh_button: "Frissítés gomb megjelenítése", l_calendar_sync_minutes: "Naptárak szinkronizálása … percenként (0 = ki)",
    year: "Év", l_week_style: "Heti nézet stílusa", o_ws_list: "Lista", o_ws_timeline: "Idővonal (órák, mint az Outlookban)", l_week_hour_start: "Idővonal kezdete (óra)", l_week_hour_end: "Idővonal vége (óra)", l_show_year_view: "Éves nézet megjelenítése", l_year_timed_dots: "Pöttyök az időponthoz kötött eseményekhez az éves nézetben", l_year_start: "Az éves nézet kezdete", o_ys_jan: "Januárban", o_ys_month: "Ebben a hónapban (következő 12 hónap)", l_year_view: "Megjelenítés az éves nézetben", ed_year_help: "Az egész napos eseményei megjelennek az éves nézetben. Ha egy naptár sincs bejelölve, mind látszik.",
    l_agenda_multiday: "Többnapos események a Napirendben", l_agenda_max_events: "Max. esemény a Napirendben (0 = nincs korlát)", o_am_every: "Minden nap", o_am_first: "Csak az első napon", am_until: "{d}-ig", am_day: "{n}. nap / {t}",
    l_exclude: "Elrejtés, ha tartalmazza", l_include: "Csak ezeket tartalmazók", l_exclude_all_day: "Egész napos események elrejtése", ed_exclude_help: "Szavak a címben | jellel elválasztva – pl. szabadság|házon kívül", ed_include_help: "Hagyd üresen, ha mindent mutatna", ed_filtered: "szűrt", ed_travel: "Utazási idő (Waze)", l_origin: "Indulás innen", ed_origin_help: "Általában zone.home. A Waze Travel Time integráció kell hozzá (Beállítások → Eszközök és szolgáltatások).", l_region: "Waze régió", o_reg_auto: "Automatikus", o_reg_eu: "Európa", o_reg_us: "Egyesült Államok", o_reg_na: "Észak-Amerika", o_reg_il: "Izrael", o_reg_au: "Ausztrália", l_vehicle_type: "Jármű", o_car: "Autó", o_taxi: "Taxi", o_motorcycle: "Motor", l_hours_ahead: "Események a következő (óra) belül", l_avoid_toll_roads: "Fizetős utak elkerülése", l_avoid_ferries: "Kompok elkerülése", tt_min: "{n} perc", tt_hm: "{h} ó {m} perc", tt_drive: "{d} autóval", tt_leave_by: "Indulj {t}-kor", tt_leave_now: "Indulj most",
    ld_todo_pop: "Felugró ablakként nyílik egy kis gombbal a sarokban – a naptár kitölti a helyét.", ld_todo_close: "Felugró ablak bezárása ennyi után (mp)",
    ld_drag_line: "Húzd a két oldalán lévő oszlopok vagy sorok átméretezéséhez",
    ld_title: "Elrendezés-tervező", ld_on: "bekapcsolva", ld_intro: "Rendezd el a kártyát egy rácson: mozgasd és méretezd át a blokkokat, például a dátumot, az órát, az időjárást, a naptárat és a teendőket. A mostani elrendezés marad, amíg el nem kezded.", ld_start: "Saját elrendezés tervezése", ld_or_preset: "vagy kezdd ezzel", ld_pre_classic: "Klasszikus", ld_pre_wall: "Fali kijelző", ld_pre_tv: "TV – gombok nélkül", ld_pre_phone: "Kompakt telefon", ld_desktop: "Asztali", ld_phone: "Telefon", ld_presets: "Sablonok", ld_reset: "Visszaállítás", ld_phone_auto: "Telefonon a blokkok automatikusan egymás alá kerülnek. Hozz létre telefonos elrendezést, ha magad szeretnéd elrendezni őket.", ld_make_phone: "Telefonos elrendezés létrehozása", ld_copy_desktop: "Asztali elrendezés másolása", ld_del_phone: "Telefonos elrendezés törlése", ld_bp: "Telefonos elrendezés ez alatt (px)", ld_off: "Vissza a klasszikus elrendezéshez", ld_help: "Húzd a blokkot a mozgatáshoz, a szélét vagy sarkát az átméretezéshez. Minden a rácshoz igazodik. Érintsd meg a blokkot a beállításaihoz.", ld_cols: "Oszlopok", ld_rows: "Sorok", ld_rows_auto: "Auto", ld_gap: "Térköz (px)", ld_more: "További rácsbeállítások", ld_col_sizes: "Oszlopszélességek", ld_row_sizes: "Sormagasságok", ld_sizes_help: "Arányos méretek, pl. 1 2 1, vagy px értékek – üresen egyenlő", ld_row_h: "Sormagasság normál kártyában (px)", ld_ah_secs: "Elrejtés ennyi után (mp)", ld_padding: "Belső margó (px)", ld_hidden: "Rejtett", ld_hidden_help: "Húzz ide egy blokkot az elrejtéshez", ld_unhide: "Újra megjelenítés", ld_tap_block: "Érints meg egy blokkot a láthatóság, a méret és a beállítások módosításához.", ld_vis: "Láthatóság", ld_show: "Látható", ld_hide: "Rejtett", ld_autohide: "Automatikus elrejtés", ld_ah_help: "Rejtve marad, amíg valaki meg nem érinti a képernyőt, aztán újra elrejtőzik. Átfedhet más blokkokat.", ld_size: "Méret", ld_pos: "Pozíció", ld_agenda_date: "Dátum a Napirendben", l_agenda_date: "Dátum a Napirend nézetben", o_ad_both: "Balra és felül", o_ad_left: "Balra", o_ad_above: "Felül", lb_date: "Dátum", lb_clock: "Óra", lb_weather: "Időjárás", lb_countdowns: "Visszaszámlálások", lb_views: "Nézetgombok", lb_nav: "Dátumnavigáció", lb_add: "+ Esemény", lb_chips: "Naptárgombok", lb_calendar: "Naptár", lb_todo: "Teendők",
    edit_task: "Teendő szerkesztése", task_for: "Kinek", replace_note: "Ez a naptár nem tudja közvetlenül módosítani az eseményeket, ezért mentéskor az esemény egy újra cserélődik. A naptáralkalmazásban beállított vendégek, emlékeztetők és színek nem másolódnak át.", l_planner_days: "Napok a Tervezőben", l_planner_start: "A Tervező kezdete", o_pl_week: "A hét elejétől", o_pl_today: "Mától", l_month_weeks: "Hetek a havi nézetben (üres = teljes hónap)", l_month_start: "A havi nézet kezdete", l_week_start: "A heti nézet kezdete", o_pc_own: "Saját oszlop", o_pc_group: "Csoport oszlopa", o_pc_side: "A dátum mellett", l_month_mobile: "Havi nézet telefonon", o_mm_list: "A megérintett nap listája", o_mm_text: "Rövid címek", o_mm_dots: "Csak pontok", o_mm_both: "Rövid címek és a megérintett nap listája", ed_layout: "Elrendezés", l_sections: "Részek a naptár felett (húzással rendezhető, kipipálás nélkül rejtve)", o_sec_header: "Dátum és időjárás", o_sec_countdowns: "Visszaszámlálások", o_sec_toolbar: "Nézetgombok és dátumnavigáció", o_sec_chips: "Naptárgombok", l_show_view_selector: "Nézetgombok megjelenítése (Napirend / Hét / …)", l_show_date_navigation: "Dátumnavigáció megjelenítése (‹ Ma ›)", l_swipe_navigation: "Húzd balra / jobbra az időszak váltásához (érintőképernyő)", l_event_time_position: "Esemény időpontja", o_tp_above: "A cím felett", o_tp_left: "A címtől balra", o_tp_right: "A címtől jobbra", l_show_event_location: "Helyszín megjelenítése", l_show_event_calendar: "Naptár nevének megjelenítése az eseményeknél", l_planner_column: "Tervező nézet", ed_planner_help: "Saját oszlop, közös csoportoszlop vagy a dátum mellett",
    wk: "{n}. hét",
    wk_short: "Hét",
    l_show_week_numbers: "Hetek számának megjelenítése",
    private_ev: "Privát",
    private_sw: "Privát",
    private_help: "A képernyőn csak a \"Privát\" felirat és az időpont látszik",
    l_show_clock: "Óra megjelenítése",
    l_clock_seconds: "Másodpercek az órán",
    l_clock_format: "Óra formátuma",
    agenda: "Napirend",
    week: "Hét",
    month: "Hónap",
    planner: "Tervező",
    pl_add: "Esemény hozzáadása: {n}",
    pl_none: "Nincs megjeleníthető személyes naptár – kapcsolj be néhányat fent",
    today: "Ma",
    tomorrow: "Holnap",
    yesterday: "Tegnap",
    prev: "Előző",
    next: "Következő",
    event_btn: "Esemény",
    back_fs: "Vissza a teljes képernyőhöz",
    all_day: "Egész nap",
    all_day_n: "Egész nap · {n}/{t}",
    until: "{t}-ig",
    from: "{t}-tól",
    now: "Most",
    nothing: "Nincs program",
    no_events: "Nincs esemény ebben az időszakban",
    repeating: "Ismétlődő esemény",
    birthday: "Születésnap",
    anniversary: "Évforduló",
    nameday: "Névnap",
    close: "Bezárás",
    delete: "Törlés",
    edit: "Szerkesztés",
    cancel: "Mégse",
    save: "Mentés",
    saving: "Mentés…",
    back: "Vissza",
    add_event: "Esemény hozzáadása",
    new_event: "Új esemény",
    edit_event: "Esemény szerkesztése",
    add_title: "Cím megadása",
    type: "Típus",
    repeat: "Ismétlés",
    calendar: "Naptár",
    starts: "Kezdete",
    ends: "Vége",
    location: "Helyszín",
    description: "Leírás",
    forecast: "Előrejelzés: {f}",
    rain: "{p}% esőesély",
    rep_none: "Nem ismétlődik",
    rep_daily: "Minden nap",
    rep_weekly: "Minden héten",
    rep_2weeks: "Kéthetente",
    rep_monthly: "Minden hónapban",
    rep_yearly: "Minden évben",
    rep_custom: "Egyéni (marad, ahogy van)",
    rec_note: "Ismétlődő esemény – mentéskor választhatod ki, mely események változzanak.",
    err_title: "Adj meg egy címet.",
    err_start: "Válassz kezdő dátumot.",
    err_end_date: "A záró dátum korábbi a kezdő dátumnál.",
    err_times: "Válaszd ki a kezdés és a befejezés idejét.",
    err_order: "A befejezésnek a kezdés után kell lennie.",
    err_create: "Az eseményt nem sikerült létrehozni.",
    err_save: "A módosításokat nem sikerült menteni.",
    err_delete: "Az eseményt nem sikerült törölni.",
    added: "Hozzáadva: „{t}”",
    saved: "Mentve: „{t}”",
    moved: "„{t}” áthelyezve ide: {c}",
    deleted: "Törölve: „{t}”",
    deleted_all: "Minden „{t}” esemény törölve",
    deleted_from: "„{t}” törölve {d}-tól",
    del_rec_q: "Ismétlődő esemény törlése",
    del_q: "Törlöd ezt: „{t}”? Ez nem vonható vissza.",
    this_event: "Csak ezt",
    this_following: "Ezt és a következőket",
    all_events: "Az összeset",
    save_rec_q: "Ismétlődő esemény módosításainak mentése",
    ro_event: "Ez az esemény innen nem módosítható.",
    ro_cal: "Ez a naptár csak olvasható a Home Assistantban.",
    no_edit: "Ez a naptár nem tud eseményt szerkeszteni a Home Assistantból.",
    no_delete: "Ez a naptár nem tud eseményt törölni a Home Assistantból.",
    countdown: "Visszaszámlálás",
    todo: "Teendők",
    todo_toggle: "Teendőlista megjelenítése / elrejtése",
    add_task: "Teendő hozzáadása…",
    due: "Határidő",
    add_task_btn: "Teendő hozzáadása",
    everyone: "Mindenki",
    mark_done: "Késznek jelölés",
    all_done: "Minden kész – üres a lista",
    done: "Kész: {t}",
    undo: "Visszavonás",
    err_task_add: "A teendőt nem sikerült hozzáadni.",
    err_task_upd: "A teendőt nem sikerült frissíteni.",
    err_undo: "A visszavonás nem sikerült.",
    fs_browser: "Böngésző teljes képernyő",
    fs_exit: "Kilépés a böngésző teljes képernyőjéből",
    fs_off: "Home Assistant megjelenítése (újratöltésig)",
    type_standard: "Általános",
    type_holiday: "Szabadság",
    type_birthday: "Születésnap",
    type_anniversary: "Évforduló",
    type_work: "Munka",
    type_dhs: "DHS",
    type_nameday: "Névnap",
    "wx_clear-night": "derült",
    wx_cloudy: "felhős",
    wx_exceptional: "rendkívüli",
    wx_fog: "köd",
    wx_hail: "jégeső",
    wx_lightning: "villámlás",
    "wx_lightning-rainy": "zivatar",
    wx_partlycloudy: "részben felhős",
    wx_pouring: "felhőszakadás",
    wx_rainy: "esős",
    wx_snowy: "havazás",
    "wx_snowy-rainy": "havas eső",
    wx_sunny: "napos",
    wx_windy: "szeles",
    "wx_windy-variant": "szeles",
    ed_theme: "Téma",
    ed_theme_sub: "A kártya színsémája. A „Home Assistant” a műszerfal témáját követi.",
    ed_cals: "Naptárak",
    ed_cals_sub: "Válaszd ki a naptárakat, adj nekik nevet és színt, és ha szeretnéd, kapcsold őket egy személyhez.",
    ed_add_cal: "Naptár hozzáadása",
    ed_display: "Megjelenítés",
    ed_note: "A visszaszámlálásokat és az egyéni eseménytípusokat a kódszerkesztőben lehet beállítani – lásd a README-t.",
    ed_colour: "Szín",
    ed_up: "Fel",
    ed_down: "Le",
    ed_remove: "Eltávolítás",
    ed_leave_empty: "Hagyd üresen a(z) „{n}” használatához",
    l_title: "Cím",
    l_weather_entity: "Időjárás-entitás",
    l_language: "Nyelv",
    l_layout: "Elrendezés",
    l_keep_awake: "Képernyő ébren tartása",
    l_todo_entity: "Teendőlista (opcionális)",
    l_todo_title: "Teendőlista címe",
    l_todo_position: "Teendőlista helye",
    l_todo_autohide: "Teendőlista elrejtése ennyi után (0 = ki)",
    l_default_view: "Alapnézet",
    l_days_to_show: "Napok a napirendben",
    l_first_day_of_week: "A hét első napja",
    l_time_format: "Időformátum",
    l_show_header: "Dátumot és időjárást mutató fejléc",
    l_allow_add: "Események hozzáadásának engedélyezése",
    l_allow_edit: "Események szerkesztésének engedélyezése",
    l_allow_delete: "Események törlésének engedélyezése",
    l_show_empty_days: "Esemény nélküli napok megjelenítése",
    l_max_height: "Maximális magasság (pl. 600px)",
    l_entity: "Naptár",
    l_name: "Megjelenített név",
    l_person: "Személy (a fotóját mutatja)",
    l_type: "Naptár típusa",
    o_auto: "Automatikus",
    o_top: "Fent",
    o_bottom: "Lent",
    o_left: "Balra",
    o_right: "Jobbra",
    o_monday: "Hétfő",
    o_sunday: "Vasárnap",
    o_saturday: "Szombat",
    o_tf_auto: "A HA-profilból",
    o_24h: "24 órás",
    o_12h: "12 órás",
    o_card: "Kártya (normál)",
    o_fill: "Oldal kitöltése (panel nézet)",
    o_fullscreen: "Teljes képernyő (fali kijelző)",
    o_events: "Események",
    o_birthdays: "Születésnapok",
    o_anniversaries: "Évfordulók",
    o_namedays: "Névnapok",
    o_holidays: "Ünnepek (napi szalag)",
    o_lang_auto: "A Home Assistantból",
    up_next: "Következik",
    nothing_today: "Ma már nincs más",
    nothing_tomorrow: "Holnapra nincs program",
    tap_wake: "Érintsd meg az ébresztéshez",
    ed_night: "Éjszakai mód",
    ed_saver: "Képernyővédő",
    l_night_mode: "Éjszakai mód",
    l_screensaver: "Képernyővédő",
    l_enabled: "Bekapcsolva",
    l_start: "Ettől",
    l_end: "Eddig",
    l_style: "Stílus",
    l_brightness: "Fényerő",
    l_when_entity: "Vagy bekapcsolás entitással (opcionális)",
    l_wake_entity: "Ébresztés mozgásérzékelővel (opcionális)",
    l_wake_seconds: "Ébren marad (másodperc)",
    l_after: "Indulás ennyi után (perc)",
    l_media: "Fotómappa (médiaforrás)",
    l_interval: "Másodperc fotónként",
    l_show_info: "Óra és következő esemény megjelenítése",
    l_shuffle: "Fotók véletlen sorrendben",
    ed_new_cal: "Új naptár – válassz egyet",
    ed_expand: "Beállítások megjelenítése",
    ed_collapse: "Beállítások elrejtése",
    ed_expand_all: "Összes kibontása",
    ed_collapse_all: "Összes becsukása",
    tg_overdue: "Lejárt",
    tg_nodate: "Bármikor",
    tg_upcoming: "Hamarosan",
    done_section: "Kész",
    upcoming_hint: "Hamarosan esedékes – akkor pipálható ki, amikor eljön az ideje",
    undo_done: "Nem késznek jelölés",
    l_todo_group_by: "Teendők csoportosítása",
    o_group_person: "Személy szerint",
    o_group_due: "Határidő szerint (Lejárt / Ma / …)",
    l_todo_days_ahead: "A következő … nap teendőinek megjelenítése (0 = mind)",
    l_todo_calendar: "Naptár a közelgő ismétlésekkel (opcionális)",
    l_todo_show_completed: "Elvégzett teendők megjelenítése",
    l_todo_completed_days: "Az elmúlt … napban elvégzett",
    grp_each: "Naptárak egyenkénti megjelenítése vagy elrejtése",
    l_group: "Csoport (opcionális)",
    ed_group_help: "Az azonos csoportnevű naptárak egy közös gombot kapnak, amely mindet megjeleníti/elrejti, pl. Gyerekek",
    ed_look: "Megjelenés",
    l_appearance: "Megjelenés",
    l_show_countdowns: "Visszaszámlálások megjelenítése",
    l_countdown_style: "Visszaszámlálás stílusa",
    o_cards: "Kártyák",
    o_compact: "Kompakt (egy sor)",
    l_countdown_size: "Visszaszámlálás mérete",
    l_event_size: "Napok és események mérete", l_toolbar_size: "Felső sáv és naptárak mérete", l_popup_size: "Felugró ablakok mérete (hozzáadás / szerkesztés)",
    l_show_calendar_chips: "Naptárgombok megjelenítése",
    o_clock: "Csak óra",
    o_dim: "Naptár elsötétítése",
    ed_media_help: "pl. media-source://media_source/local/photos – hagyd üresen a csak órát mutató képernyővédőhöz",
  },
  pt: {
    l_title_persons: "Nomes reconhecidos no início dos títulos dos eventos",
    l_title_person: "Atribuição por nome",
    o_title_person_none: "Sem atribuição por nome",
    o_title_person_unmatched: "Demais eventos",
    l_planner_hide_person_prefix: "Ocultar a lista inicial de nomes no Planejador",
    l_planner_title_prefix: "Ocultar este prefixo do título no Planejador",
    ed_planner_title_prefix_help: "Só na exibição, ex.: Lea: Piano → Piano. Os títulos originais são mantidos.",
    l_multiday_bars: "Eventos de vários dias como uma barra",
    l_todo: "Lista de tarefas própria (opcional)", ed_todo_help: "As tarefas desta lista pertencem a esta pessoa – sem precisar de “For:”",
    l_todo_show_empty: "Mostrar pessoas com a própria lista vazia", tg_empty: "Nada a fazer",
    l_todo_lists: "Mais listas como abas (ex.: compras)", ed_todo_lists_help: "Cada lista ganha sua própria aba no bloco de tarefas. Título ou ícone podem ser definidos no YAML.",
    l_month_show_time: "Mostrar horário de início na visão Mês", l_month_time_end: "Mostrar também a hora de fim na vista Mês", l_month_time_position: "Posição da hora na vista Mês", l_priority: "Prioridade", o_prio_high: "Alta (sempre visível)", o_prio_normal: "Normal", o_prio_low: "Baixa (primeiro para +N)", l_priority_keywords: "Palavras prioritárias (sempre visíveis), ex. Aral, Dentista",
    o_ys_half: "Semestre (este e o próximo)", l_type_hide_name: "Só o ícone nos eventos (sem o nome do tipo)", l_hide_past_events: "Ocultar os eventos de hoje que já terminaram", l_combine_duplicates: "Mostrar só uma vez os eventos com o mesmo nome",
    l_allow_add_tasks: "Mostrar a caixa “Adicionar tarefa”",
    l_geocode: "Buscar endereços com o OpenStreetMap", ed_geocode_help: "O Waze não encontra mais endereços sozinho. Os locais dos eventos são enviados ao OpenStreetMap (grátis, sem chave) para obter as coordenadas.", multi_sel: "Várias", added_n: "“{t}” adicionado a {n} agendas", err_some: "Não foi possível adicionar a: {c}",
    ed_backup: "Backup e restauração", ed_backup_sub: "Salve as configurações deste cartão em um arquivo ou carregue-as de volta – antes de grandes mudanças ou para copiar o cartão para outro painel.", ed_bk_download: "Baixar backup", ed_bk_copy: "Copiar", ed_bk_copied: "Copiado", ed_bk_restore: "Restaurar de arquivo", ed_bk_confirm: "Substituir as configurações atuais por este backup ({d}, {n} agendas)?", ed_bk_replace: "Substituir", ed_bk_done: "Configurações restauradas – toque em Salvar para mantê-las.", ed_bk_bad: "Este arquivo não é um backup do Home Calendar Card.",
    ed_types: "Tipos de evento", ed_types_sub: "Tipos para escolher ao adicionar um evento ou para uma agenda inteira. Renomeie, troque o ícone ou remova os embutidos, ou adicione os seus.", ed_add_type: "Adicionar tipo", ed_new_type: "Novo tipo…", ed_new_type_help: "Os eventos dela recebem o ícone e o estilo deste tipo. Dá para mudar depois em Tipos de evento.", ed_create_type: "Criar tipo", l_type_name: "Nome", l_type_icon: "Ícone", l_type_all_day: "Dia inteiro por padrão", l_type_countdown: "Cartão de contagem regressiva", o_st_normal: "Normal", o_st_banner: "Faixa de férias", o_st_birthday: "Aniversário (faz X)", o_st_anniversary: "Bodas (anos)", o_st_nameday: "Dia do santo", ed_type_style_help: "Uma agenda de férias, aniversários, bodas ou dias do santo não é uma pessoa: sem coluna no Planejador.", ed_note2: "As contagens regressivas são definidas no editor de código – veja o README.",
    sync: "Sincronizar agendas agora", sync_err: "Não foi possível sincronizar as agendas", l_show_refresh_button: "Mostrar botão de atualizar", l_calendar_sync_minutes: "Sincronizar agendas a cada … minutos (0 = desligado)",
    year: "Ano", l_week_style: "Estilo da visão Semana", o_ws_list: "Lista", o_ws_timeline: "Linha do tempo (horas, como no Outlook)", l_week_hour_start: "Linha do tempo a partir de (hora)", l_week_hour_end: "Linha do tempo até (hora)", l_show_year_view: "Mostrar visão Ano", l_year_timed_dots: "Pontos para eventos com hora na vista Ano", l_year_start: "A visão Ano começa", o_ys_jan: "Em janeiro", o_ys_month: "Neste mês (próximos 12 meses)", l_year_view: "Mostrar na visão Ano", ed_year_help: "Os eventos de dia inteiro desta agenda aparecem na visão Ano. Se nenhuma estiver marcada, todas aparecem.",
    l_agenda_multiday: "Eventos de vários dias na Agenda", l_agenda_max_events: "Máx. eventos na Agenda (0 = sem limite)", o_am_every: "Todos os dias", o_am_first: "Só no primeiro dia", am_until: "até {d}", am_day: "dia {n} de {t}",
    l_exclude: "Ocultar eventos que contenham", l_include: "Mostrar só eventos que contenham", l_exclude_all_day: "Ocultar eventos de dia inteiro", ed_exclude_help: "Palavras do título separadas por | – ex.: férias|fora do escritório", ed_include_help: "Deixe vazio para mostrar tudo", ed_filtered: "filtrado", ed_travel: "Tempo de trajeto (Waze)", l_origin: "Sair de", ed_origin_help: "Normalmente zone.home. Precisa da integração Waze Travel Time (Configurações → Dispositivos e serviços).", l_region: "Região do Waze", o_reg_auto: "Automática", o_reg_eu: "Europa", o_reg_us: "Estados Unidos", o_reg_na: "América do Norte", o_reg_il: "Israel", o_reg_au: "Austrália", l_vehicle_type: "Veículo", o_car: "Carro", o_taxi: "Táxi", o_motorcycle: "Moto", l_hours_ahead: "Para eventos nas próximas (horas)", l_avoid_toll_roads: "Evitar pedágios", l_avoid_ferries: "Evitar balsas", tt_min: "{n} min", tt_hm: "{h} h {m} min", tt_drive: "{d} de carro", tt_leave_by: "Saia até {t}", tt_leave_now: "Saia agora",
    ld_todo_pop: "Abre como janela a partir de um pequeno botão no canto – o calendário ocupa o espaço dela.", ld_todo_close: "Fechar a janela após (segundos)",
    ld_drag_line: "Arraste para aumentar ou diminuir as colunas ou linhas de cada lado",
    ld_title: "Editor de layout", ld_on: "ativado", ld_intro: "Organize o cartão em uma grade: mova e redimensione blocos como a data, o relógio, o clima, o calendário e as tarefas. Seu layout atual fica como está até você começar.", ld_start: "Criar meu próprio layout", ld_or_preset: "ou comece com", ld_pre_classic: "Clássico", ld_pre_wall: "Tela de parede", ld_pre_tv: "TV – sem botões", ld_pre_phone: "Celular compacto", ld_desktop: "Computador", ld_phone: "Celular", ld_presets: "Modelos", ld_reset: "Redefinir", ld_phone_auto: "No celular, os blocos são empilhados automaticamente. Crie um layout para celular para organizá-los você mesmo.", ld_make_phone: "Criar layout para celular", ld_copy_desktop: "Copiar layout do computador", ld_del_phone: "Remover layout para celular", ld_bp: "Layout de celular abaixo de (px)", ld_off: "Voltar ao layout clássico", ld_help: "Arraste um bloco para movê-lo; arraste a borda ou o canto para redimensionar. Tudo se encaixa na grade. Toque em um bloco para ver as configurações.", ld_cols: "Colunas", ld_rows: "Linhas", ld_rows_auto: "Auto", ld_gap: "Espaçamento (px)", ld_more: "Mais opções de grade", ld_col_sizes: "Tamanhos das colunas", ld_row_sizes: "Tamanhos das linhas", ld_sizes_help: "Tamanhos relativos como 1 2 1, ou valores em px – deixe vazio para tamanhos iguais", ld_row_h: "Altura da linha em um cartão normal (px)", ld_ah_secs: "Ocultar após (segundos)", ld_padding: "Margem interna (px)", ld_hidden: "Ocultos", ld_hidden_help: "Solte um bloco aqui para ocultá-lo", ld_unhide: "Mostrar de novo", ld_tap_block: "Toque em um bloco para mudar a visibilidade, o tamanho e as opções.", ld_vis: "Visibilidade", ld_show: "Mostrar", ld_hide: "Ocultar", ld_autohide: "Ocultar sozinho", ld_ah_help: "Fica oculto até alguém tocar na tela e depois se oculta de novo. Blocos que se ocultam sozinhos podem ficar por cima de outros.", ld_size: "Tamanho", ld_pos: "Posição", ld_agenda_date: "Data na Agenda", l_agenda_date: "Data na visão Agenda", o_ad_both: "À esquerda e acima", o_ad_left: "À esquerda", o_ad_above: "Acima", lb_date: "Data", lb_clock: "Relógio", lb_weather: "Clima", lb_countdowns: "Contagens regressivas", lb_views: "Botões de visão", lb_nav: "Navegação de datas", lb_add: "+ Evento", lb_chips: "Botões de calendários", lb_calendar: "Calendário", lb_todo: "Tarefas",
    edit_task: "Editar tarefa", task_for: "Para", replace_note: "Este calendário não altera eventos diretamente, então salvar substitui o evento por um novo. Convidados, lembretes e cores definidos no app de calendário não são copiados.", l_planner_days: "Dias no Planejador", l_planner_start: "O Planejador começa em", o_pl_week: "Início da semana", o_pl_today: "Hoje", l_month_weeks: "Semanas na visão Mês (vazio = mês inteiro)", l_month_start: "A visão Mês começa em", l_week_start: "A visão Semana começa em", o_pc_own: "Coluna própria", o_pc_group: "Coluna do grupo", o_pc_side: "Ao lado da data", l_month_mobile: "Visão Mês no celular", o_mm_list: "Lista do dia tocado", o_mm_text: "Títulos curtos", o_mm_dots: "Só pontos", o_mm_both: "Títulos curtos e lista do dia tocado", ed_layout: "Layout", l_sections: "Seções acima do calendário (arraste para reordenar, desmarque para ocultar)", o_sec_header: "Data e clima", o_sec_countdowns: "Contagens regressivas", o_sec_toolbar: "Botões de visão e navegação de datas", o_sec_chips: "Botões de calendários", l_show_view_selector: "Mostrar botões de visão (Agenda / Semana / …)", l_show_date_navigation: "Mostrar navegação de datas (‹ Hoje ›)", l_swipe_navigation: "Deslize para a esquerda / direita para mudar de período (ecrãs táteis)", l_event_time_position: "Horário do evento", o_tp_above: "Acima do título", o_tp_left: "À esquerda do título", o_tp_right: "À direita do título", l_show_event_location: "Mostrar local do evento", l_show_event_calendar: "Mostrar nome do calendário nos eventos", l_planner_column: "Visão Planejador", ed_planner_help: "Coluna própria, uma coluna compartilhada do grupo ou ao lado da data",
    private_ev: "Privado", private_sw: "Privado", private_help: "Mostrar só \"Privado\" e o horário na tela", l_show_clock: "Mostrar relógio", l_clock_seconds: "Segundos no relógio", l_clock_format: "Formato do relógio",
    wk: "Semana {n}", wk_short: "Sem.", l_show_week_numbers: "Mostrar números das semanas",
    agenda: "Agenda", week: "Semana", month: "Mês", planner: "Planejador", pl_add: "Adicionar evento para {n}", pl_none: "Nenhum calendário de pessoa para mostrar – ative algum acima", today: "Hoje", tomorrow: "Amanhã", yesterday: "Ontem",
    prev: "Anterior", next: "Próximo", event_btn: "Evento", back_fs: "Voltar à tela cheia",
    all_day: "Dia inteiro", all_day_n: "Dia inteiro · {n}/{t}", until: "Até {t}", from: "A partir de {t}", now: "Agora",
    nothing: "Nada planejado", no_events: "Nenhum evento neste período", repeating: "Evento recorrente",
    birthday: "Aniversário", anniversary: "Aniversário de casamento", nameday: "Dia do santo",
    close: "Fechar", delete: "Excluir", edit: "Editar", cancel: "Cancelar", save: "Salvar", saving: "Salvando…", back: "Voltar",
    add_event: "Adicionar evento", new_event: "Novo evento", edit_event: "Editar evento", add_title: "Adicionar título",
    type: "Tipo", repeat: "Repetir", calendar: "Calendário", starts: "Início", ends: "Fim",
    location: "Local", description: "Descrição", forecast: "Previsão: {f}", rain: "{p}% de chance de chuva",
    rep_none: "Não se repete", rep_daily: "Todos os dias", rep_weekly: "Toda semana", rep_2weeks: "A cada 2 semanas",
    rep_monthly: "Todo mês", rep_yearly: "Todo ano", rep_custom: "Personalizado (manter como está)",
    rec_note: "Evento recorrente – ao salvar, você escolhe quais eventos alterar.",
    err_title: "Adicione um título.", err_start: "Escolha uma data de início.", err_end_date: "A data de término é anterior à de início.",
    err_times: "Escolha os horários de início e de término.", err_order: "O término deve ser depois do início.",
    err_create: "Não foi possível criar o evento.", err_save: "Não foi possível salvar as alterações.", err_delete: "Não foi possível excluir o evento.",
    added: "“{t}” adicionado", saved: "“{t}” salvo", moved: "“{t}” movido para {c}", deleted: "“{t}” excluído",
    deleted_all: "Todos os eventos “{t}” excluídos", deleted_from: "“{t}” excluído a partir de {d}",
    del_rec_q: "Excluir evento recorrente", del_q: "Excluir “{t}”? Isso não pode ser desfeito.",
    this_event: "Este evento", this_following: "Este e os seguintes", all_events: "Todos os eventos",
    save_rec_q: "Salvar alterações em um evento recorrente",
    ro_event: "Este evento não pode ser alterado daqui.", ro_cal: "Este calendário é somente leitura no Home Assistant.",
    no_edit: "Este calendário não permite editar eventos pelo Home Assistant.", no_delete: "Este calendário não permite excluir eventos pelo Home Assistant.",
    countdown: "Contagem regressiva",
    todo: "Tarefas", todo_toggle: "Mostrar / ocultar a lista de tarefas", add_task: "Adicionar uma tarefa…", due: "Prazo", add_task_btn: "Adicionar tarefa",
    everyone: "Todos", mark_done: "Marcar como concluída", all_done: "Tudo feito – nada na lista",
    done: "Concluída: {t}", undo: "Desfazer", err_task_add: "Não foi possível adicionar a tarefa.", err_task_upd: "Não foi possível atualizar a tarefa.", err_undo: "Não foi possível desfazer.",
    fs_browser: "Tela cheia do navegador", fs_exit: "Sair da tela cheia do navegador", fs_off: "Mostrar o Home Assistant (até recarregar)",
    type_standard: "Padrão", type_holiday: "Férias", type_birthday: "Aniversário", type_anniversary: "Aniversário de casamento",
    type_work: "Trabalho", type_dhs: "DHS", type_nameday: "Dia do santo",
    "wx_clear-night": "céu limpo", wx_cloudy: "nublado", wx_exceptional: "excepcional", wx_fog: "neblina", wx_hail: "granizo",
    wx_lightning: "raios", "wx_lightning-rainy": "tempestade", wx_partlycloudy: "parcialmente nublado", wx_pouring: "chuva forte",
    wx_rainy: "chuvoso", wx_snowy: "neve", "wx_snowy-rainy": "chuva com neve", wx_sunny: "ensolarado", wx_windy: "ventoso", "wx_windy-variant": "ventoso",
    // editor
    ed_theme: "Tema", ed_theme_sub: "Esquema de cores do cartão. “Home Assistant” segue o tema do seu painel.",
    ed_cals: "Calendários", ed_cals_sub: "Escolha cada calendário, dê um nome e uma cor e, se quiser, vincule-o a uma pessoa.",
    ed_add_cal: "Adicionar calendário", ed_display: "Exibição", ed_note: "Contagens regressivas e tipos de evento personalizados são definidos no editor de código – veja o README.",
    ed_colour: "Cor", ed_up: "Mover para cima", ed_down: "Mover para baixo", ed_remove: "Remover", ed_leave_empty: "Deixe vazio para usar “{n}”",
    l_title: "Título", l_weather_entity: "Entidade de clima", l_language: "Idioma", l_layout: "Layout", l_keep_awake: "Manter a tela ligada",
    l_todo_entity: "Lista de tarefas (opcional)", l_todo_title: "Título da lista de tarefas", l_todo_position: "Posição da lista de tarefas",
    l_todo_autohide: "Ocultar a lista após (0 = nunca)", l_default_view: "Visão padrão", l_days_to_show: "Dias na agenda",
    l_first_day_of_week: "Primeiro dia da semana", l_time_format: "Formato de hora", l_show_header: "Mostrar cabeçalho com data e clima",
    l_allow_add: "Permitir adicionar eventos", l_allow_edit: "Permitir editar eventos", l_allow_delete: "Permitir excluir eventos",
    l_show_empty_days: "Mostrar dias sem eventos", l_max_height: "Altura máxima (ex.: 600px)",
    l_entity: "Calendário", l_name: "Nome de exibição", l_person: "Pessoa (mostra a foto)", l_type: "Tipo de calendário",
    o_auto: "Automático", o_top: "Em cima", o_bottom: "Embaixo", o_left: "Esquerda", o_right: "Direita",
    o_monday: "Segunda-feira", o_sunday: "Domingo", o_saturday: "Sábado",
    o_tf_auto: "Do perfil do HA", o_24h: "24 horas", o_12h: "12 horas",
    o_card: "Cartão (normal)", o_fill: "Preencher a página (visão de painel)", o_fullscreen: "Tela cheia (tela de parede)",
    o_events: "Eventos", o_birthdays: "Aniversários", o_anniversaries: "Aniversários de casamento", o_namedays: "Dias do santo", o_holidays: "Feriados (faixa no dia)",
    o_lang_auto: "Do Home Assistant",
    up_next: "A seguir", nothing_today: "Nada mais hoje", nothing_tomorrow: "Nada planejado para amanhã", tap_wake: "Toque para despertar",
    ed_night: "Modo noturno", ed_saver: "Proteção de tela", l_night_mode: "Modo noturno", l_screensaver: "Proteção de tela",
    l_enabled: "Ativado", l_start: "Das", l_end: "Até", l_style: "Estilo", l_brightness: "Brilho",
    l_when_entity: "Ou ligar com uma entidade (opcional)", l_wake_entity: "Despertar com um sensor de movimento (opcional)", l_wake_seconds: "Ficar ativo por (segundos)",
    l_after: "Iniciar após (minutos)", l_media: "Pasta de fotos (media source)", l_interval: "Segundos por foto", l_show_info: "Mostrar relógio e próximo evento", l_shuffle: "Embaralhar fotos",
    ed_new_cal: "Novo calendário – escolha um", ed_expand: "Mostrar configurações", ed_collapse: "Ocultar configurações", ed_expand_all: "Expandir tudo", ed_collapse_all: "Recolher tudo", tg_overdue: "Atrasadas", tg_nodate: "Sem data", tg_upcoming: "Próximas", done_section: "Concluídas", upcoming_hint: "Em breve – pode ser marcada quando chegar a data", undo_done: "Marcar como não concluída", l_todo_group_by: "Agrupar tarefas por", o_group_person: "Pessoa", o_group_due: "Prazo (Atrasadas / Hoje / …)", l_todo_days_ahead: "Mostrar tarefas com prazo nos próximos … dias (0 = todas)", l_todo_calendar: "Calendário com as próximas repetições (opcional)", l_todo_show_completed: "Mostrar tarefas concluídas", l_todo_completed_days: "Concluídas nos últimos … dias", grp_each: "Mostrar ou ocultar cada calendário", l_group: "Grupo (opcional)", ed_group_help: "Calendários com o mesmo nome de grupo compartilham um botão que mostra/oculta todos, ex.: Crianças", ed_look: "Aparência", l_appearance: "Aparência", l_show_countdowns: "Mostrar contagens regressivas", l_countdown_style: "Estilo das contagens regressivas", o_cards: "Cartões", o_compact: "Compacto (uma linha)", l_countdown_size: "Tamanho das contagens regressivas", l_event_size: "Tamanho dos dias e eventos", l_toolbar_size: "Tamanho da barra superior e calendários", l_popup_size: "Tamanho das janelas (adicionar / editar)", l_show_calendar_chips: "Mostrar botões de calendários", o_clock: "Só relógio", o_dim: "Escurecer o calendário", ed_media_help: "ex.: media-source://media_source/local/photos – deixe vazio para uma proteção de tela só com relógio",
  },
  sr: {
    l_title_persons: "Имена која се препознају на почетку наслова термина",
    l_title_person: "Додела према имену",
    o_title_person_none: "Без доделе према имену",
    o_title_person_unmatched: "Остали термини",
    l_planner_hide_person_prefix: "Сакриј почетну листу имена у планеру",
    l_planner_title_prefix: "Сакриј овај префикс наслова у Планеру",
    ed_planner_title_prefix_help: "Само у приказу, нпр. Lea: Клавир → Клавир. Оригинални наслови остају.",
    l_multiday_bars: "Вишедневни термини као једна трака",
    l_todo: "Сопствена листа задатака (опционо)", ed_todo_help: "Задаци са ове листе припадају овој особи – није потребно „For:”",
    l_todo_show_empty: "Прикажи особе са празном сопственом листом", tg_empty: "Нема задатака",
    l_todo_lists: "Још листа као картице (нпр. куповина)", ed_todo_lists_help: "Свака листа добија своју картицу у блоку задатака. Наслов или иконица се подешавају у YAML-у.",
    l_month_show_time: "Прикажи време почетка у месечном приказу", l_month_time_end: "Прикажи и време завршетка у месечном приказу", l_month_time_position: "Положај времена у месечном приказу", l_priority: "Приоритет", o_prio_high: "Висок (увек видљиво)", o_prio_normal: "Нормалан", o_prio_low: "Низак (прво у +N)", l_priority_keywords: "Приоритетне речи (увек видљиве), нпр. Aral, Зубар",
    o_ys_half: "Полугодиште (ово и следеће)", l_type_hide_name: "Само иконица на догађајима (без назива типа)", l_hide_past_events: "Сакриј данашње догађаје када прођу", l_combine_duplicates: "Прикажи догађаје са истим називом само једном",
    l_allow_add_tasks: "Прикажи поље „Додај задатак”",
    l_geocode: "Тражи адресе преко OpenStreetMap-а", ed_geocode_help: "Waze више сам не проналази адресе. Локације догађаја се шаљу OpenStreetMap-у (бесплатно, без кључа) да би се добиле координате.", multi_sel: "Више", added_n: "„{t}” додат у {n} календара", err_some: "Није додато у: {c}",
    ed_backup: "Резервна копија", ed_backup_sub: "Сачувај подешавања ове картице у фајл или их врати – пре већих измена или да копираш картицу на другу контролну таблу.", ed_bk_download: "Преузми копију", ed_bk_copy: "Копирај", ed_bk_copied: "Копирано", ed_bk_restore: "Врати из фајла", ed_bk_confirm: "Заменити тренутна подешавања овом копијом ({d}, календара: {n})?", ed_bk_replace: "Замени", ed_bk_done: "Подешавања враћена – притисни Сачувај да их задржиш.", ed_bk_bad: "Овај фајл није резервна копија Home Calendar Card-а.",
    ed_types: "Типови догађаја", ed_types_sub: "Типови за избор при додавању догађаја или за цео календар. Преименуј, промени иконицу или уклони уграђене, или додај своје.", ed_add_type: "Додај тип", ed_new_type: "Нови тип…", ed_new_type_help: "Његови догађаји добијају иконицу и стил овог типа. Можеш то касније да промениш у Типовима догађаја.", ed_create_type: "Направи тип", l_type_name: "Назив", l_type_icon: "Иконица", l_type_all_day: "Подразумевано целодневно", l_type_countdown: "Картица одбројавања", o_st_normal: "Обично", o_st_banner: "Трака одмора", o_st_birthday: "Рођендан (пуни X)", o_st_anniversary: "Годишњица (године)", o_st_nameday: "Имендан", ed_type_style_help: "Календар одмора, рођендана, годишњица или имендана није особа: нема колону у Планеру.", ed_note2: "Одбројавања се подешавају у уређивачу кода – погледај README.",
    sync: "Синхронизуј календаре сада", sync_err: "Синхронизација календара није успела", l_show_refresh_button: "Прикажи дугме за освежавање", l_calendar_sync_minutes: "Синхронизуј календаре на сваких … минута (0 = искључено)",
    year: "Година", l_week_style: "Стил недељног приказа", o_ws_list: "Листа", o_ws_timeline: "Временска линија (сати, као у Outlook-у)", l_week_hour_start: "Временска линија од (сат)", l_week_hour_end: "Временска линија до (сат)", l_show_year_view: "Прикажи годишњи приказ", l_year_timed_dots: "Тачке за догађаје са временом у годишњем приказу", l_year_start: "Годишњи приказ почиње", o_ys_jan: "У јануару", o_ys_month: "Од овог месеца (12 месеци)", l_year_view: "Прикажи у годишњем приказу", ed_year_help: "Целодневни догађаји овог календара се приказују у годишњем приказу. Ако ниједан календар није означен, приказују се сви.",
    l_agenda_multiday: "Вишедневни термини у Агенди", l_agenda_max_events: "Макс. догађаја у Агенди (0 = без ограничења)", o_am_every: "Сваког дана", o_am_first: "Само првог дана", am_until: "до {d}", am_day: "{n}. дан од {t}",
    l_exclude: "Сакриј термине који садрже", l_include: "Прикажи само термине који садрже", l_exclude_all_day: "Сакриј целодневне термине", ed_exclude_help: "Речи у наслову, одвојене знаком | – нпр. Одмор|одсутан", ed_include_help: "Оставите празно за приказ свега", ed_filtered: "филтрирано", ed_travel: "Време путовања (Waze)", l_origin: "Полазак из", ed_origin_help: "Углавном zone.home. Захтева интеграцију Waze Travel Time (Подешавања → Уређаји и услуге).", l_region: "Waze регион", o_reg_auto: "Аутоматски", o_reg_eu: "Европа", o_reg_us: "САД", o_reg_na: "Северна Америка", o_reg_il: "Израел", o_reg_au: "Аустралија", l_vehicle_type: "Возило", o_car: "Аутомобил", o_taxi: "Такси", o_motorcycle: "Мотоцикл", l_hours_ahead: "За термине у наредних (сати)", l_avoid_toll_roads: "Избегавај путеве са наплатом путарине", l_avoid_ferries: "Избегавај трајекте", tt_min: "{n} мин.", tt_hm: "{h} ч. {m} мин.", tt_drive: "{d} вожње", tt_leave_by: "Крените у {t}", tt_leave_now: "Крените одмах",
    ld_todo_pop: "Појављује се као искачући прозор преко малог дугмета у углу – календар користи сав простор.", ld_todo_close: "Затвори искачући прозор након (секунди)",
    ld_drag_line: "Повуците да бисте повећали или смањили колоне или редове са обе стране",
    ld_title: "Дизајнер распореда", ld_on: "укључено", ld_intro: "Организујте картицу у мрежу: померајте блокове као што су датум, сат, време, календар и задаци и мењајте им величину. Ваш тренутни распоред остаје непромењен док не почнете.", ld_start: "Дизајнирајте сопствени распоред", ld_or_preset: "или почните са шаблоном", ld_pre_classic: "Класично", ld_pre_wall: "Зидни екран", ld_pre_tv: "ТВ – без дугмади", ld_pre_phone: "Компактно за мобилни", ld_desktop: "Рачунар", ld_phone: "Мобилни телефон", ld_presets: "Шаблони", ld_reset: "Ресетуј", ld_phone_auto: "На мобилном телефону блокови се аутоматски ређају један испод другог. Креирајте распоред за мобилни да бисте их сами распоредили.", ld_make_phone: "Креирај распоред за мобилни", ld_copy_desktop: "Копирај распоред са рачунара", ld_del_phone: "Уклони распоред за мобилни", ld_bp: "Распоред за мобилни испод (px)", ld_off: "Повратак на класични распоред", ld_help: "Повуците блок да бисте га померили; повуците ивицу или угао да бисте му променили величину. Све се уклапа у мрежу. Додирните блок за његова подешавања.", ld_cols: "Колоне", ld_rows: "Редови", ld_rows_auto: "Ауто", ld_gap: "Размак (px)", ld_more: "Додатне опције мреже", ld_col_sizes: "Ширине колона", ld_row_sizes: "Висине редова", ld_sizes_help: "Релативне величине као 1 2 1 или вредности у px – празно = једнака величина", ld_row_h: "Висина реда у нормалној картици (px)", ld_ah_secs: "Сакриј након (секунди)", ld_padding: "Унутрашња маргина (px)", ld_hidden: "Сакривено", ld_hidden_help: "Спустите блок овде да бисте га сакрили", ld_unhide: "Поново прикажи", ld_tap_block: "Додирните блок да бисте променили видљивост, величину и опције.", ld_vis: "Видљивост", ld_show: "Прикажи", ld_hide: "Сакриј", ld_autohide: "Аутоматско скривање", ld_ah_help: "Сакривено док неко не додирне екран, а затим поново нестаје. Блокови са аутоматским скривањем могу бити преко других блокова.", ld_size: "Величина", ld_pos: "Позиција", ld_agenda_date: "Датум у прегледу агенде", l_agenda_date: "Датум у прегледу агенде", o_ad_both: "Лево и горе", o_ad_left: "Лево", o_ad_above: "Горе", lb_date: "Датум", lb_clock: "Сат", lb_weather: "Време", lb_countdowns: "Одбројавања", lb_views: "Дугмад за преглед", lb_nav: "Навигација датума", lb_add: "+ Термин", lb_chips: "Календарска дугмад", lb_calendar: "Календар", lb_todo: "Задаци",
    edit_task: "Уреди задатак", task_for: "За", replace_note: "Овај календар не може директно да мења термине, па ће чување заменити постојећи термин новим. Гости, подсетници и боје из апликације за календар неће бити пренети.", l_planner_days: "Дана у планеру", l_planner_start: "Планер почиње", o_pl_week: "На почетку недеље", o_pl_today: "Данас", l_month_weeks: "Недеља у месечном прегледу (празно = цео месец)", l_month_start: "Месечни преглед почиње", l_week_start: "Недељни преглед почиње", o_pc_own: "Сопствена колона", o_pc_group: "Заједничка колона", o_pc_side: "Поред датума", l_month_mobile: "Месечни преглед на мобилном", o_mm_list: "Листа за додирнути дан", o_mm_text: "Кратки наслови", o_mm_dots: "Само тачке", o_mm_both: "Кратки наслови и листа за додирнути дан", ed_layout: "Распоред", l_sections: "Одељци изнад календара (превуците за сортирање, одзначите за скривање)", o_sec_header: "Датум и време", o_sec_countdowns: "Одбројавања", o_sec_toolbar: "Дугмад за преглед и навигација датума", o_sec_chips: "Календарска дугмад", l_show_view_selector: "Прикажи дугмад за преглед (Агенда / Недеља / …)", l_show_date_navigation: "Прикажи навигацију датума (‹ Данас ›)", l_swipe_navigation: "Превуци лево / десно за промену периода (екрани на додир)", l_event_time_position: "Време термина", o_tp_above: "Изнад наслова", o_tp_left: "Лево од наслова", o_tp_right: "Десно од наслова", l_show_event_location: "Прикажи локацију термина", l_show_event_calendar: "Прикажи назив календара код термина", l_planner_column: "Преглед планера", ed_planner_help: "Сопствена колона, заједничка колона или поред датума",
    wk: "Недеља {n}",
    wk_short: "НЕД",
    l_show_week_numbers: "Прикажи бројеве календарских недеља",
    private_ev: "Приватно",
    private_sw: "Приватно",
    private_help: "На екрану прикажи само „Приватно” и време",
    l_show_clock: "Прикажи сат",
    l_clock_seconds: "Прикажи секунде",
    l_clock_format: "Формат сата",
    agenda: "Агенда",
    week: "Недеља",
    month: "Месец",
    planner: "Планер",
    pl_add: "Додај термин за: {n}",
    pl_none: "Нема личних календара за приказ – укључите их изнад",
    today: "Данас",
    tomorrow: "Сутра",
    yesterday: "Јуче",
    prev: "Назад",
    next: "Напред",
    event_btn: "Термин",
    back_fs: "Повратак на цео екран",
    all_day: "Цео дан",
    all_day_n: "Цео дан · {n}/{t}",
    until: "До {t}",
    from: "Од {t}",
    now: "Сада",
    nothing: "Ништа није планирано",
    no_events: "Нема термина у овом периоду",
    repeating: "Поновљиви термин",
    birthday: "Рођендан",
    anniversary: "Годишњица",
    nameday: "Имендан",
    close: "Затвори",
    delete: "Обриши",
    edit: "Уреди",
    cancel: "Откажи",
    save: "Сачувај",
    saving: "Чување…",
    back: "Назад",
    add_event: "Додај термин",
    new_event: "Нови термин",
    edit_event: "Уреди термин",
    add_title: "Додај наслов",
    type: "Врста",
    repeat: "Понови",
    calendar: "Календар",
    starts: "Почетак",
    ends: "Крај",
    location: "Локација",
    description: "Опис",
    forecast: "Прогноза: {f}",
    rain: "{p}% шансе за кишу",
    rep_none: "Без понављања",
    rep_daily: "Сваки дан",
    rep_weekly: "Сваке недеље",
    rep_2weeks: "Сваке 2 недеље",
    rep_monthly: "Сваког месеца",
    rep_yearly: "Сваке године",
    rep_custom: "Прилагођено (оставити непромењено)",
    rec_note: "Поновљиви термин – приликом чувања бирате које термине желите да измените.",
    err_title: "Унесите наслов.",
    err_start: "Изаберите датум почетка.",
    err_end_date: "Датум завршетка не може бити пре датума почетка.",
    err_times: "Изаберите време почетка и завршетка.",
    err_order: "Време завршетка мора бити након времена почетка.",
    err_create: "Термин није могао бити креиран.",
    err_save: "Измене нису могле бити сачуване.",
    err_delete: "Термин није могао бити обрисан.",
    added: "„{t}” је додат",
    saved: "„{t}” је сачуван",
    moved: "„{t}” је померен у {c}",
    deleted: "„{t}” је обрисан",
    deleted_all: "Сви термини „{t}“ су обрисани",
    deleted_from: "„{t}“ је обрисан од {d}",
    del_rec_q: "Обриши поновљиви термин",
    del_q: "Обрисати „{t}“? Ова акција се не може поништити.",
    this_event: "Овај термин",
    this_following: "Овај и следећи",
    all_events: "Сви термини",
    save_rec_q: "Сачувај измене за поновљиви термин",
    ro_event: "Овај термин се не може мењати овде.",
    ro_cal: "Овај календар је у „Home Assistant”-у заштићен од уписа (само за читање).",
    no_edit: "Овај календар не дозвољава уређивање термина у „Home Assistant”-у.",
    no_delete: "Овај календар не дозвољава брисање термина у „Home Assistant”-у.",
    countdown: "Одбројавање",
    todo: "Задаци",
    todo_toggle: "Прикажи/сакриј листу задатака",
    add_task: "Додај задатак…",
    due: "Рок до",
    add_task_btn: "Додај задатак",
    everyone: "Сви",
    mark_done: "Означи као завршено",
    all_done: "Све је завршено – нема ничега на листи",
    done: "Завршено: {t}",
    undo: "Поништи",
    err_task_add: "Задатак није могао бити додат.",
    err_task_upd: "Задатак није могао бити ажуриран.",
    err_undo: "Поништавање акције није успело.",
    fs_browser: "Цео екран прегледача",
    fs_exit: "Изађи из целог екрана прегледача",
    fs_off: "Прикажи „Home Assistant” (до поновног учитавања)",
    type_standard: "Стандардно",
    type_holiday: "Одмор / Празник",
    type_birthday: "Рођендан",
    type_anniversary: "Годишњица",
    type_work: "Пословни термин",
    type_dhs: "DHS",
    type_nameday: "Имендан",
    "wx_clear-night": "ведро",
    wx_cloudy: "облачно",
    wx_exceptional: "неуобичајено / екстремно",
    wx_fog: "магла",
    wx_hail: "град",
    wx_lightning: "грмљавина",
    "wx_lightning-rainy": "грмљавина са кишом",
    wx_partlycloudy: "делимично облачно",
    wx_pouring: "пљусак / јака киша",
    wx_rainy: "кишовито",
    wx_snowy: "снег",
    "wx_snowy-rainy": "суснежица",
    wx_sunny: "сунчано",
    wx_windy: "ветровито",
    "wx_windy-variant": "ветровито",
    ed_theme: "Дизајн",
    ed_theme_sub: "Шема боја картице. Опција „Home Assistant” прати дизајн ваше контролне табле.",
    ed_cals: "Календари",
    ed_cals_sub: "Изаберите сваки календар, доделите му назив и боју, и опционо га повежите са неком особом.",
    ed_add_cal: "Додај календар",
    ed_display: "Приказ",
    ed_note: "Одбројавања и посебне врсте термина подешавају се у кодног едитору – погледајте README датотеку.",
    ed_colour: "Боја",
    ed_up: "Помери горе",
    ed_down: "Помери доле",
    ed_remove: "Уклони",
    ed_leave_empty: "Оставите празно да бисте користили „{n}“",
    l_title: "Наслов",
    l_weather_entity: "Ентитет за време (Временска прогноза)",
    l_language: "Језик",
    l_layout: "Распоред",
    l_keep_awake: "Држи екран активним",
    l_todo_entity: "Листа задатака (опционо)",
    l_todo_title: "Наслов одељка са задацима",
    l_todo_position: "Позиција задатака",
    l_todo_autohide: "Сакриј задатке након (0 = искључено)",
    l_default_view: "Подразумевани преглед",
    l_days_to_show: "Дана у агенди",
    l_first_day_of_week: "Први дан у недељи",
    l_time_format: "Формат времена",
    l_show_header: "Прикажи заглавље са датумом и временом",
    l_allow_add: "Дозволи додавање термина",
    l_allow_edit: "Дозволи уређивање термина",
    l_allow_delete: "Дозволи брисање термина",
    l_show_empty_days: "Прикажи дане без термина",
    l_max_height: "Максимална висина (нпр. 600px)",
    l_entity: "Календар",
    l_name: "Приказани назив",
    l_person: "Особа (приказује њену фотографију)",
    l_type: "Врста календара",
    o_auto: "Аутоматски",
    o_top: "Горе",
    o_bottom: "Доле",
    o_left: "Лево",
    o_right: "Десно",
    o_monday: "Понедељак",
    o_sunday: "Недеља",
    o_saturday: "Субота",
    o_tf_auto: "Из HA профила",
    o_24h: "24 сата",
    o_12h: "12 сати",
    o_card: "Картица (нормално)",
    o_fill: "Попуни страницу (Панелни преглед)",
    o_fullscreen: "Цео екран (Зидни екран)",
    o_events: "Термини",
    o_birthdays: "Рођендани",
    o_anniversaries: "Годишњице",
    o_namedays: "Имендани",
    o_holidays: "Празници (дневни банер)",
    o_lang_auto: "Из „Home Assistant”-а",
    up_next: "Следеће",
    nothing_today: "Нема више ништа за данас",
    nothing_tomorrow: "Ништа није планирано за сутра",
    tap_wake: "Додирните да бисте пробудили екран",
    ed_night: "Ноћни режим",
    ed_saver: "Чувар екрана",
    l_night_mode: "Ноћни режим",
    l_screensaver: "Чувар екрана",
    l_enabled: "Активирано",
    l_start: "Од",
    l_end: "До",
    l_style: "Стил",
    l_brightness: "Осветљеност",
    l_when_entity: "Или укључи помоћу ентитета (опционо)",
    l_wake_entity: "Пробуди помоћу сензора покрета (опционо)",
    l_wake_seconds: "Остани активан (секунди)",
    l_after: "Покрени након (минута)",
    l_media: "Фолдер са фотографијама (Извор медија)",
    l_interval: "Секунди по фотографији",
    l_show_info: "Прикажи сат и следећи термин",
    l_shuffle: "Насумичан редослед фотографија",
    ed_new_cal: "Нови календар – изаберите",
    ed_expand: "Прикажи подешавања",
    ed_collapse: "Сакриј подешавања",
    ed_expand_all: "Расклопи све",
    ed_collapse_all: "Склопи све",
    tg_overdue: "Пропуштено / Са закашњењем",
    tg_nodate: "Било када",
    tg_upcoming: "Ускоро",
    done_section: "Завршено",
    upcoming_hint: "Долази ускоро – може се штиклирати када дође на ред",
    undo_done: "Означи као незавршено",
    l_todo_group_by: "Групиши задатке по",
    o_group_person: "Особа",
    o_group_due: "Рок (Пропуштено / Данас / …)",
    l_todo_days_ahead: "Прикажи задатке за наредних … дана (0 = све)",
    l_todo_calendar: "Календар са предстојећим понављањима (опционо)",
    l_todo_show_completed: "Прикажи завршене задатке",
    l_todo_completed_days: "Завршено у последњих … дана",
    grp_each: "Прикажи или сакриј сваки календар",
    l_group: "Група (опционо)",
    ed_group_help: "Календари са истим називом групе деле једно заједничко дугме које их све заједно приказује/сакрива, нпр. Деца",
    ed_look: "Изглед",
    l_appearance: "Изглед",
    l_show_countdowns: "Прикажи одбројавања",
    l_countdown_style: "Стил одбројавања",
    o_cards: "Картице",
    o_compact: "Компактно (један ред)",
    l_countdown_size: "Величина одбројавања",
    l_event_size: "Величина дана и термина", l_toolbar_size: "Величина горње траке и календара", l_popup_size: "Величина прозора (додавање / измена)",
    l_show_calendar_chips: "Прикажи календарску дугмад",
    o_clock: "Само сат",
    o_dim: "Затамни календар",
    ed_media_help: "нпр. media-source://media_source/local/photos – оставите празно за чувар екрана који приказује само сат",
  },
  "sr-Latn": {
    l_title_persons: "Imena koja se prepoznaju na početku naslova termina",
    l_title_person: "Dodela prema imenu",
    o_title_person_none: "Bez dodele prema imenu",
    o_title_person_unmatched: "Ostali termini",
    l_planner_hide_person_prefix: "Sakrij početnu listu imena u planeru",
    l_planner_title_prefix: "Sakrij ovaj prefiks naslova u Planeru",
    ed_planner_title_prefix_help: "Samo u prikazu, npr. Lea: Klavir → Klavir. Originalni naslovi ostaju.",
    l_multiday_bars: "Višednevni termini kao jedna traka",
    l_todo: "Sopstvena lista zadataka (opciono)", ed_todo_help: "Zadaci sa ove liste pripadaju ovoj osobi – nije potrebno „For:”",
    l_todo_show_empty: "Prikaži osobe sa praznom sopstvenom listom", tg_empty: "Nema zadataka",
    l_todo_lists: "Još lista kao kartice (npr. kupovina)", ed_todo_lists_help: "Svaka lista dobija svoju karticu u bloku zadataka. Naslov ili ikonica se podešavaju u YAML-u.",
    l_month_show_time: "Prikaži vreme početka u mesečnom prikazu", l_month_time_end: "Prikaži i vreme završetka u mesečnom prikazu", l_month_time_position: "Položaj vremena u mesečnom prikazu", l_priority: "Prioritet", o_prio_high: "Visok (uvek vidljivo)", o_prio_normal: "Normalan", o_prio_low: "Nizak (prvo u +N)", l_priority_keywords: "Prioritetne reči (uvek vidljive), npr. Aral, Zubar",
    o_ys_half: "Polugodište (ovo i sledeće)", l_type_hide_name: "Samo ikonica na događajima (bez naziva tipa)", l_hide_past_events: "Sakrij današnje događaje kada prođu", l_combine_duplicates: "Prikaži događaje sa istim nazivom samo jednom",
    l_allow_add_tasks: "Prikaži polje „Dodaj zadatak”",
    l_geocode: "Traži adrese preko OpenStreetMap-a", ed_geocode_help: "Waze više sam ne pronalazi adrese. Lokacije događaja se šalju OpenStreetMap-u (besplatno, bez ključa) da bi se dobile koordinate.", multi_sel: "Više", added_n: "„{t}” dodat u {n} kalendara", err_some: "Nije dodato u: {c}",
    ed_backup: "Rezervna kopija", ed_backup_sub: "Sačuvaj podešavanja ove kartice u fajl ili ih vrati – pre većih izmena ili da kopiraš karticu na drugu kontrolnu tablu.", ed_bk_download: "Preuzmi kopiju", ed_bk_copy: "Kopiraj", ed_bk_copied: "Kopirano", ed_bk_restore: "Vrati iz fajla", ed_bk_confirm: "Zameniti trenutna podešavanja ovom kopijom ({d}, kalendara: {n})?", ed_bk_replace: "Zameni", ed_bk_done: "Podešavanja vraćena – pritisni Sačuvaj da ih zadržiš.", ed_bk_bad: "Ovaj fajl nije rezervna kopija Home Calendar Card-a.",
    ed_types: "Tipovi događaja", ed_types_sub: "Tipovi za izbor pri dodavanju događaja ili za ceo kalendar. Preimenuj, promeni ikonicu ili ukloni ugrađene, ili dodaj svoje.", ed_add_type: "Dodaj tip", ed_new_type: "Novi tip…", ed_new_type_help: "Njegovi događaji dobijaju ikonicu i stil ovog tipa. Možeš to kasnije da promeniš u Tipovima događaja.", ed_create_type: "Napravi tip", l_type_name: "Naziv", l_type_icon: "Ikonica", l_type_all_day: "Podrazumevano celodnevno", l_type_countdown: "Kartica odbrojavanja", o_st_normal: "Obično", o_st_banner: "Traka odmora", o_st_birthday: "Rođendan (puni X)", o_st_anniversary: "Godišnjica (godine)", o_st_nameday: "Imendan", ed_type_style_help: "Kalendar odmora, rođendana, godišnjica ili imendana nije osoba: nema kolonu u Planeru.", ed_note2: "Odbrojavanja se podešavaju u uređivaču koda – pogledaj README.",
    sync: "Sinhronizuj kalendare sada", sync_err: "Sinhronizacija kalendara nije uspela", l_show_refresh_button: "Prikaži dugme za osvežavanje", l_calendar_sync_minutes: "Sinhronizuj kalendare na svakih … minuta (0 = isključeno)",
    year: "Godina", l_week_style: "Stil nedeljnog prikaza", o_ws_list: "Lista", o_ws_timeline: "Vremenska linija (sati, kao u Outlook-u)", l_week_hour_start: "Vremenska linija od (sat)", l_week_hour_end: "Vremenska linija do (sat)", l_show_year_view: "Prikaži godišnji prikaz", l_year_timed_dots: "Tačke za događaje sa vremenom u godišnjem prikazu", l_year_start: "Godišnji prikaz počinje", o_ys_jan: "U januaru", o_ys_month: "Od ovog meseca (12 meseci)", l_year_view: "Prikaži u godišnjem prikazu", ed_year_help: "Celodnevni događaji ovog kalendara se prikazuju u godišnjem prikazu. Ako nijedan kalendar nije označen, prikazuju se svi.",
    l_agenda_multiday: "Višednevni termini u Agendi", l_agenda_max_events: "Maks. događaja u Agendi (0 = bez ograničenja)", o_am_every: "Svakog dana", o_am_first: "Samo prvog dana", am_until: "do {d}", am_day: "{n}. dan od {t}",
    l_exclude: "Sakrij termine koji sadrže", l_include: "Prikaži samo termine koji sadrže", l_exclude_all_day: "Sakrij celodnevne termine", ed_exclude_help: "Reči u naslovu, odvojene znakom | – npr. Odmor|odsutan", ed_include_help: "Ostavite prazno za prikaz svega", ed_filtered: "filtrirano", ed_travel: "Vreme putovanja (Waze)", l_origin: "Polazak iz", ed_origin_help: "Uglavnom zone.home. Zahteva integraciju Waze Travel Time (Podešavanja → Uređaji i usluge).", l_region: "Waze region", o_reg_auto: "Automatski", o_reg_eu: "Evropa", o_reg_us: "SAD", o_reg_na: "Severna Amerika", o_reg_il: "Izrael", o_reg_au: "Australija", l_vehicle_type: "Vozilo", o_car: "Automobil", o_taxi: "Taksi", o_motorcycle: "Motocikl", l_hours_ahead: "Za termine u narednih (sati)", l_avoid_toll_roads: "Izbegavaj puteve sa naplatom putarine", l_avoid_ferries: "Izbegavaj trajekte", tt_min: "{n} min.", tt_hm: "{h} č. {m} min.", tt_drive: "{d} vožnje", tt_leave_by: "Krenite u {t}", tt_leave_now: "Krenite odmah",
    ld_todo_pop: "Pojavljuje se kao iskačući prozor preko malog dugmeta u uglu – kalendar koristi sav prostor.", ld_todo_close: "Zatvori iskačući prozor nakon (sekundi)",
    ld_drag_line: "Povucite da biste povećali ili smanjili kolone ili redove sa obe strane",
    ld_title: "Dizajner rasporeda", ld_on: "uključeno", ld_intro: "Organizujte karticu u mrežu (grid): pomerajte blokove kao što su datum, sat, vreme, kalendar i zadaci i menjajte im veličinu. Vaš trenutni raspored ostaje nepromenjen dok ne počnete.", ld_start: "Dizajnirajte sopstveni raspored", ld_or_preset: "ili počnite sa šablonom", ld_pre_classic: "Klasično", ld_pre_wall: "Zidni ekran", ld_pre_tv: "TV – bez dugmadi", ld_pre_phone: "Kompaktno za mobilni", ld_desktop: "Računar", ld_phone: "Mobilni telefon", ld_presets: "Šabloni", ld_reset: "Resetuj", ld_phone_auto: "Na mobilnom telefonu blokovi se automatski ređaju jedan ispod drugog. Kreirajte raspored za mobilni da biste ih sami rasporedili.", ld_make_phone: "Kreiraj raspored za mobilni", ld_copy_desktop: "Kopiraj raspored sa računara", ld_del_phone: "Ukloni raspored za mobilni", ld_bp: "Raspored za mobilni ispod (px)", ld_off: "Povratak na klasični raspored", ld_help: "Povucite blok da biste ga pomerili; povucite ivicu ili ugao da biste mu promenili veličinu. Sve se uklapa u mrežu. Dodirnite blok za njegova podešavanja.", ld_cols: "Kolone", ld_rows: "Redovi", ld_rows_auto: "Auto", ld_gap: "Razmak (px)", ld_more: "Dodatne opcije mreže", ld_col_sizes: "Širine kolona", ld_row_sizes: "Visine redova", ld_sizes_help: "Relativne veličine kao 1 2 1 or px vrednosti – prazno = jednaka veličina", ld_row_h: "Visina reda u normalnoj kartici (px)", ld_ah_secs: "Sakrij nakon (sekundi)", ld_padding: "Unutrašnja margina (px)", ld_hidden: "Sakriveno", ld_hidden_help: "Spustite blok ovde da biste ga sakrili", ld_unhide: "Ponovo prikaži", ld_tap_block: "Dodirnite blok da biste promenili vidljivost, veličinu i opcije.", ld_vis: "Vidljivost", ld_show: "Prikaži", ld_hide: "Sakrij", ld_autohide: "Automatsko skrivanje", ld_ah_help: "Sakriveno dok neko ne dodirne ekran, a zatim ponovo nestaje. Blokovi sa automatskim skrivanjem mogu biti preko drugih blokova.", ld_size: "Veličina", ld_pos: "Pozicija", ld_agenda_date: "Datum u pregledu agende", l_agenda_date: "Datum u pregledu agenda-prikaza", o_ad_both: "Levo i gore", o_ad_left: "Levo", o_ad_above: "Gore", lb_date: "Datum", lb_clock: "Sat", lb_weather: "Vreme", lb_countdowns: "Odbrojavanja", lb_views: "Dugmad za pregled", lb_nav: "Navigacija datuma", lb_add: "+ Termin", lb_chips: "Kalendarska dugmad", lb_calendar: "Kalendar", lb_todo: "Zadaci",
    edit_task: "Uredi zadatak", task_for: "Za", replace_note: "Ovaj kalendar ne može direktno da menja termine, pa će čuvanje zameniti postojeći termin novim. Gosti, podsetnici i boje iz aplikacije za kalendar neće biti preneti.", l_planner_days: "Dana u planeru", l_planner_start: "Planer počinje", o_pl_week: "Na početku nedelje", o_pl_today: "Danas", l_month_weeks: "Nedelja u mesečnom pregledu (prazno = ceo mesec)", l_month_start: "Mesečni pregled počinje", l_week_start: "Nedeljni pregled počinje", o_pc_own: "Sopstvena kolona", o_pc_group: "Zajednička kolona", o_pc_side: "Pored datuma", l_month_mobile: "Mesečni pregled na mobilnom", o_mm_list: "Lista za dodirnuti dan", o_mm_text: "Kratki naslovi", o_mm_dots: "Samo tačke", o_mm_both: "Kratki naslovi i lista za dodirnuti dan", ed_layout: "Raspored", l_sections: "Odeljci iznad kalendara (prevucite za sortiranje, odznačite za skrivanje)", o_sec_header: "Datum i vreme", o_sec_countdowns: "Odbrojavanja", o_sec_toolbar: "Dugmad za pregled i navigacija datuma", o_sec_chips: "Kalendarska dugmad", l_show_view_selector: "Prikaži dugmad za pregled (Agenda / Nedelja / …)", l_show_date_navigation: "Prikaži navigaciju datuma (‹ Danas ›)", l_swipe_navigation: "Prevuci levo / desno za promenu perioda (ekrani na dodir)", l_event_time_position: "Vreme termina", o_tp_above: "Iznad naslova", o_tp_left: "Levo od naslova", o_tp_right: "Desno od naslova", l_show_event_location: "Prikaži lokaciju termina", l_show_event_calendar: "Prikaži naziv kalendara kod termina", l_planner_column: "Pregled planera", ed_planner_help: "Sopstvena kolona, zajednička kolona ili pored datuma",
    wk: "Nedelja {n}",
    wk_short: "NED",
    l_show_week_numbers: "Prikaži brojeve kalendarskih nedelja",
    private_ev: "Privatno",
    private_sw: "Privatno",
    private_help: "Na ekranu prikaži samo „Privatno” i vreme",
    l_show_clock: "Prikaži sat",
    l_clock_seconds: "Prikaži sekunde",
    l_clock_format: "Format sata",
    agenda: "Agenda",
    week: "Nedelja",
    month: "Mesec",
    planner: "Planer",
    pl_add: "Dodaj termin za: {n}",
    pl_none: "Nema ličnih kalendara za prikaz – uključite ih iznad",
    today: "Danas",
    tomorrow: "Sutra",
    yesterday: "Juče",
    prev: "Nazad",
    next: "Napred",
    event_btn: "Termin",
    back_fs: "Povratak na ceo ekran",
    all_day: "Ceo dan",
    all_day_n: "Ceo dan · {n}/{t}",
    until: "Do {t}",
    from: "Od {t}",
    now: "Sada",
    nothing: "Ništa nije planirano",
    no_events: "Nema termina u ovom periodu",
    repeating: "Ponovljivi termin",
    birthday: "Rođendan",
    anniversary: "Godišnjica",
    nameday: "Imendan",
    close: "Zatvori",
    delete: "Obriši",
    edit: "Uredi",
    cancel: "Otkaži",
    save: "Sačuvaj",
    saving: "Čuvanje…",
    back: "Nazad",
    add_event: "Dodaj termin",
    new_event: "Novi termin",
    edit_event: "Uredi termin",
    add_title: "Dodaj naslov",
    type: "Vrsta",
    repeat: "Ponovi",
    calendar: "Kalendar",
    starts: "Početak",
    ends: "Kraj",
    location: "Lokacija",
    description: "Opis",
    forecast: "Prognoza: {f}",
    rain: "{p}% šanse za kišu",
    rep_none: "Bez ponavljanja",
    rep_daily: "Svaki dan",
    rep_weekly: "Svake nedelje",
    rep_2weeks: "Svake 2 nedelje",
    rep_monthly: "Svakog meseca",
    rep_yearly: "Svake godine",
    rep_custom: "Prilagođeno (ostaviti nepromenjeno)",
    rec_note: "Ponovljivi termin – prilikom čuvanja birate koje termine želite da izmenite.",
    err_title: "Unesite naslov.",
    err_start: "Izaberite datum početka.",
    err_end_date: "Datum završetka ne može biti pre datuma početka.",
    err_times: "Izaberite vreme početka i završetka.",
    err_order: "Vreme završetka mora biti nakon vremena početka.",
    err_create: "Termin nije mogao biti kreiran.",
    err_save: "Izmene nisu mogle biti sačuvane.",
    err_delete: "Termin nije mogao biti obrisan.",
    added: "„{t}” je dodat",
    saved: "„{t}” je sačuvan",
    moved: "„{t}” je pomeren u {c}",
    deleted: "„{t}” je obrisan",
    deleted_all: "Svi termini „{t}“ su obrisani",
    deleted_from: "„{t}“ je obrisan od {d}",
    del_rec_q: "Obriši ponovljivi termin",
    del_q: "Obrisati „{t}“? Ova akcija se ne može poništiti.",
    this_event: "Ovaj termin",
    this_following: "Ovaj i sledeći",
    all_events: "Svi termini",
    save_rec_q: "Sačuvaj izmene za ponovljivi termin",
    ro_event: "Ovaj termin se ne može menjati ovde.",
    ro_cal: "Ovaj kalendar je u „Home Assistant”-u zaštićen od upisa (samo za čitanje).",
    no_edit: "Ovaj kalendar ne dozvoljava uređivanje termina u „Home Assistant”-u.",
    no_delete: "Ovaj kalendar ne dozvoljava brisanje termina u „Home Assistant”-u.",
    countdown: "Odbrojavanje",
    todo: "Zadaci",
    todo_toggle: "Prikaži/sakriju listu zadataka",
    add_task: "Dodaj zadatak…",
    due: "Rok do",
    add_task_btn: "Dodaj zadatak",
    everyone: "Svi",
    mark_done: "Označi kao završeno",
    all_done: "Sve je završeno – nema ničega na listi",
    done: "Završeno: {t}",
    undo: "Poništi",
    err_task_add: "Zadatak nije mogao biti dodat.",
    err_task_upd: "Zadatak nije mogao biti ažuriran.",
    err_undo: "Poništavanje akcije nije uspelo.",
    fs_browser: "Ceo ekran pregledača",
    fs_exit: "Izađi iz celog ekrana pregledača",
    fs_off: "Prikaži „Home Assistant” (do ponovnog učitavanja)",
    type_standard: "Standardno",
    type_holiday: "Odmor / Praznik",
    type_birthday: "Rođendan",
    type_anniversary: "Godišnjica",
    type_work: "Poslovni termin",
    type_dhs: "DHS",
    type_nameday: "Imendan",
    "wx_clear-night": "vedro",
    wx_cloudy: "oblačno",
    wx_exceptional: "neuobičajeno / ekstremno",
    wx_fog: "magla",
    wx_hail: "grad",
    wx_lightning: "grmljavina",
    "wx_lightning-rainy": "grmljavina sa kišom",
    wx_partlycloudy: "delimično oblačno",
    wx_pouring: "pljusak / jaka kiša",
    wx_rainy: "kišovito",
    wx_snowy: "sneg",
    "wx_snowy-rainy": "susnežica",
    wx_sunny: "sunčano",
    wx_windy: "vetrovito",
    "wx_windy-variant": "vetrovito",
    ed_theme: "Dizajn",
    ed_theme_sub: "Šema boja kartice. Opcija „Home Assistant” prati dizajn vaše kontrolne table.",
    ed_cals: "Kalendari",
    ed_cals_sub: "Izaberite svaki kalendar, dodelite mu naziv i boju, i opciono ga povežite sa nekom osobom.",
    ed_add_cal: "Dodaj kalendar",
    ed_display: "Prikaz",
    ed_note: "Odbrojavanja i posebne vrste termina podešavaju se u kodnom editoru – pogledajte README datoteku.",
    ed_colour: "Boja",
    ed_up: "Pomeri gore",
    ed_down: "Pomeri dole",
    ed_remove: "Ukloni",
    ed_leave_empty: "Ostavite prazno da biste koristili „{n}“",
    l_title: "Naslov",
    l_weather_entity: "Entitet za vreme (Vremenska prognoza)",
    l_language: "Jezik",
    l_layout: "Raspored",
    l_keep_awake: "Drži ekran aktivnim",
    l_todo_entity: "Lista zadataka (opciono)",
    l_todo_title: "Naslov odeljka sa zadacima",
    l_todo_position: "Pozicija zadataka",
    l_todo_autohide: "Sakrij zadatke nakon (0 = isključeno)",
    l_default_view: "Podrazumevani pregled",
    l_days_to_show: "Dana u agendi",
    l_first_day_of_week: "Prvi dan u nedelji",
    l_time_format: "Format vremena",
    l_show_header: "Prikaži zaglavlje sa datumom i vremenom",
    l_allow_add: "Dozvoli dodavanje termina",
    l_allow_edit: "Dozvoli uređivanje termina",
    l_allow_delete: "Dozvoli brisanje termina",
    l_show_empty_days: "Prikaži dane bez termina",
    l_max_height: "Maksimalna visina (npr. 600px)",
    l_entity: "Kalendar",
    l_name: "Prikazani naziv",
    l_person: "Osoba (prikazuje njenu fotografiju)",
    l_type: "Vrsta kalendara",
    o_auto: "Automatski",
    o_top: "Gore",
    o_bottom: "Dole",
    o_left: "Levo",
    o_right: "Desno",
    o_monday: "Ponedeljak",
    o_sunday: "Nedelja",
    o_saturday: "Subota",
    o_tf_auto: "Iz HA profila",
    o_24h: "24 sata",
    o_12h: "12 sati",
    o_card: "Kartica (normalno)",
    o_fill: "Popuni stranicu (Panelni pregled)",
    o_fullscreen: "Ceo ekran (Zidni ekran)",
    o_events: "Termini",
    o_birthdays: "Rođendani",
    o_anniversaries: "Godišnjice",
    o_namedays: "Imendani",
    o_holidays: "Praznici (dnevni baner)",
    o_lang_auto: "Iz „Home Assistant”-a",
    up_next: "Sledeće",
    nothing_today: "Nema više ništa za danas",
    nothing_tomorrow: "Ništa nije planirano za sutra",
    tap_wake: "Dodirnite da biste probudili ekran",
    ed_night: "Noćni režim",
    ed_saver: "Čuvar ekrana",
    l_night_mode: "Noćni režim",
    l_screensaver: "Čuvar ekrana",
    l_enabled: "Aktivirano",
    l_start: "Od",
    l_end: "Do",
    l_style: "Stil",
    l_brightness: "Osvetljenost",
    l_when_entity: "Ili uključi pomoću entiteta (opciono)",
    l_wake_entity: "Probudi pomoću senzora pokreta (opciono)",
    l_wake_seconds: "Ostani aktivan (sekundi)",
    l_after: "Pokreni nakon (minuta)",
    l_media: "Folder sa fotografijama (Izvor medija)",
    l_interval: "Sekundi po fotografiji",
    l_show_info: "Prikaži sat i sledeći termin",
    l_shuffle: "Nasumičan redosled fotografija",
    ed_new_cal: "Novi kalendar – izaberite",
    ed_expand: "Prikaži podešavanja",
    ed_collapse: "Sakrij podešavanja",
    ed_expand_all: "Rasklopi sve",
    ed_collapse_all: "Sklopi sve",
    tg_overdue: "Propušteno / Sa zakašnjenjem",
    tg_nodate: "Bilo kada",
    tg_upcoming: "Uskoro",
    done_section: "Završeno",
    upcoming_hint: "Dolazi uskoro – može se štiklirati kada dođe na red",
    undo_done: "Označi kao nezavršeno",
    l_todo_group_by: "Grupiši zadatke po",
    o_group_person: "Osoba",
    o_group_due: "Rok (Propušteno / Danas / …)",
    l_todo_days_ahead: "Prikaži zadatke za narednih … dana (0 = sve)",
    l_todo_calendar: "Kalendar sa predstojećim ponavljanjima (opciono)",
    l_todo_show_completed: "Prikaži završene zadatke",
    l_todo_completed_days: "Završeno u poslednjih … dana",
    grp_each: "Prikaži ili sakrij svaki kalendar",
    l_group: "Grupa (opciono)",
    ed_group_help: "Kalendari sa istim nazivom grupe dele jedno zajedničko dugme koje ih sve zajedno prikazuje/sakriva, npr. Deca",
    ed_look: "Izgled",
    l_appearance: "Izgled",
    l_show_countdowns: "Prikaži odbrojavanja",
    l_countdown_style: "Stil odbrojavanja",
    o_cards: "Kartice",
    o_compact: "Kompaktno (jedan red)",
    l_countdown_size: "Veličina odbrojavanja",
    l_event_size: "Veličina dana i termina", l_toolbar_size: "Veličina gornje trake i kalendara", l_popup_size: "Veličina prozora (dodavanje / izmena)",
    l_show_calendar_chips: "Prikaži kalendarsku dugmad",
    o_clock: "Samo sat",
    o_dim: "Zatamni kalendar",
    ed_media_help: "npr. media-source://media_source/local/photos – ostavite prazno za čuvar ekrana koji prikazuje samo sat",
  },  
  fr: {
    l_title_persons: "Noms reconnus au début des titres d’événements", l_title_person: "Attribution par nom",
    o_title_person_none: "Pas d’attribution par nom", o_title_person_unmatched: "Tous les autres événements",
    l_planner_hide_person_prefix: "Masquer les noms en début de titre dans le Planning",
    l_planner_title_prefix: "Masquer ce préfixe de titre dans le Planning",
    ed_planner_title_prefix_help: "Affichage uniquement, ex. Léa : Piano → Piano. Les titres d’origine sont conservés.",
    l_multiday_bars: "Événements de plusieurs jours en une seule barre",
    l_todo: "Liste de tâches personnelle (facultatif)", ed_todo_help: "Les tâches de cette liste appartiennent à cette personne – pas besoin de « Pour : »",
    l_todo_show_empty: "Afficher les personnes dont la liste est vide", tg_empty: "Rien à faire",
    l_todo_lists: "Autres listes en onglets (ex. courses)", ed_todo_lists_help: "Chaque liste a son propre onglet dans le bloc des tâches. Définissez un titre ou une icône en YAML.",
    l_month_show_time: "Afficher l’heure de début dans la vue Mois", l_month_time_end: "Afficher aussi l'heure de fin dans la vue Mois", l_month_time_position: "Position de l'heure dans la vue Mois", l_priority: "Priorité", o_prio_high: "Haute (toujours visible)", o_prio_normal: "Normale", o_prio_low: "Basse (d'abord dans +N)", l_priority_keywords: "Mots prioritaires (toujours visibles), ex. Aral, Dentiste",
    o_ys_half: "Semestre (celui-ci et le suivant)", l_type_hide_name: "Seulement l’icône sur les événements (sans le nom du type)", l_hide_past_events: "Masquer les événements d’aujourd’hui une fois terminés", l_combine_duplicates: "Afficher une seule fois les événements portant le même nom",
    l_allow_add_tasks: "Afficher la zone « Ajouter une tâche »", 
    added_n: "« {t} » ajouté à {n} calendriers", err_some: "Impossible de l’ajouter à : {c}", multi_sel: "Plusieurs",
    ed_backup: "Sauvegarde et restauration", ed_backup_sub: "Enregistrez les réglages de cette carte dans un fichier, ou rechargez-les – avant de gros changements, ou pour copier la carte vers un autre tableau de bord.",
    ed_bk_bad: "Ce fichier n’est pas une sauvegarde de Home Calendar Card.", ed_bk_confirm: "Remplacer les réglages actuels par cette sauvegarde ({d}, {n} calendriers) ?",
    ed_bk_copied: "Copié", ed_bk_copy: "Copier", ed_bk_done: "Réglages restaurés – appuyez sur Enregistrer pour les conserver.",
    ed_bk_download: "Télécharger la sauvegarde", ed_bk_replace: "Remplacer", ed_bk_restore: "Restaurer depuis un fichier",
    ed_types: "Types d’événements", ed_types_sub: "Types proposés à l’ajout d’un événement ou pour un calendrier entier. Renommez, changez l’icône ou supprimez les types intégrés, ou ajoutez les vôtres.",
    ed_add_type: "Ajouter un type", ed_create_type: "Créer le type", ed_new_type: "Nouveau type…", ed_new_type_help: "Ses événements reçoivent l’icône et le style de ce type. Vous pourrez le modifier plus tard dans Types d’événements.",
    ed_note2: "Les comptes à rebours se règlent dans l’éditeur de code – voir le README.",
    ed_type_style_help: "Un calendrier de jours fériés, d’anniversaires, d’anniversaires de mariage ou de fêtes n’est pas une personne : pas de colonne dans le Planning.",
    ed_geocode_help: "Waze ne trouve plus les adresses lui-même. Cela envoie les lieux des événements à OpenStreetMap (gratuit, sans clé) pour obtenir leurs coordonnées.", l_geocode: "Rechercher les adresses avec OpenStreetMap",
    l_type_all_day: "Journée entière par défaut", l_type_countdown: "Carte de compte à rebours", l_type_icon: "Icône", l_type_name: "Nom",
    o_st_anniversary: "Anniversaire de mariage (années)", o_st_banner: "Bandeau de jour férié", o_st_birthday: "Anniversaire (a X ans)", o_st_nameday: "Fête", o_st_normal: "Normal",
    sync: "Synchroniser les calendriers maintenant", sync_err: "Impossible de synchroniser les calendriers", l_show_refresh_button: "Afficher le bouton d’actualisation", l_calendar_sync_minutes: "Synchroniser les calendriers toutes les … minutes (0 = désactivé)",
    year: "Année", l_week_style: "Style de la vue Semaine", o_ws_list: "Liste", o_ws_timeline: "Chronologie (heures, comme Outlook)", l_week_hour_start: "Chronologie à partir de (heure)", l_week_hour_end: "Chronologie jusqu’à (heure)", l_show_year_view: "Afficher la vue Année", l_year_timed_dots: "Points pour les événements avec heure dans la vue Année", l_year_start: "La vue Année commence", o_ys_jan: "En janvier", o_ys_month: "Ce mois-ci (12 prochains mois)", l_year_view: "Afficher dans la vue Année", ed_year_help: "Ses événements de journée entière apparaissent dans la vue Année. Si aucun calendrier n’est coché, tous sont affichés.",
    l_agenda_multiday: "Événements de plusieurs jours dans l’Agenda", l_agenda_max_events: "Max. d'événements dans l'Agenda (0 = sans limite)", o_am_every: "Chaque jour", o_am_first: "Premier jour uniquement", am_until: "jusqu’au {d}", am_day: "jour {n} sur {t}",
    l_exclude: "Masquer les événements contenant", l_include: "Afficher uniquement les événements contenant", l_exclude_all_day: "Masquer les événements de journée entière", ed_exclude_help: "Mots du titre, séparés par | – ex. vacances|absent", ed_include_help: "Laisser vide pour tout afficher", ed_filtered: "filtré", ed_travel: "Temps de trajet (Waze)", l_origin: "Départ de", ed_origin_help: "En général zone.home. Nécessite l’intégration Waze Travel Time (Paramètres → Appareils et services).", l_region: "Région Waze", o_reg_auto: "Automatique", o_reg_eu: "Europe", o_reg_us: "États-Unis", o_reg_na: "Amérique du Nord", o_reg_il: "Israël", o_reg_au: "Australie", l_vehicle_type: "Véhicule", o_car: "Voiture", o_taxi: "Taxi", o_motorcycle: "Moto", l_hours_ahead: "Pour les événements des prochaines (heures)", l_avoid_toll_roads: "Éviter les péages", l_avoid_ferries: "Éviter les ferries", tt_min: "{n} min", tt_hm: "{h} h {m} min", tt_drive: "{d} en voiture", tt_leave_by: "Partir avant {t}", tt_leave_now: "Partir maintenant",
    ld_todo_pop: "Affichée en fenêtre contextuelle depuis un petit bouton dans le coin – le calendrier reprend sa place.", ld_todo_close: "Fermer la fenêtre après (secondes)",
    ld_drag_line: "Faites glisser pour agrandir ou réduire les colonnes ou lignes de chaque côté",
    ld_title: "Concepteur de mise en page", ld_on: "activé", ld_intro: "Disposez la carte sur une grille : déplacez et redimensionnez des blocs comme la date, l’horloge, la météo, le calendrier et la liste de tâches. Votre mise en page actuelle reste inchangée tant que vous ne commencez pas.", ld_start: "Créer ma propre mise en page", ld_or_preset: "ou partir de", ld_pre_classic: "Classique", ld_pre_wall: "Affichage mural", ld_pre_tv: "TV – sans boutons", ld_pre_phone: "Téléphone compact", ld_desktop: "Ordinateur", ld_phone: "Téléphone", ld_presets: "Préréglages", ld_reset: "Réinitialiser", ld_phone_auto: "Sur téléphone, les blocs s’empilent automatiquement. Créez une mise en page téléphone pour les organiser vous-même.", ld_make_phone: "Créer une mise en page téléphone", ld_copy_desktop: "Copier la mise en page ordinateur", ld_del_phone: "Supprimer la mise en page téléphone", ld_bp: "Mise en page téléphone en dessous de (px)", ld_off: "Revenir à la mise en page classique", ld_help: "Faites glisser un bloc pour le déplacer, faites glisser son bord ou son coin pour le redimensionner. Tout s’aligne sur la grille. Touchez un bloc pour ses réglages.", ld_cols: "Colonnes", ld_rows: "Lignes", ld_rows_auto: "Auto", ld_gap: "Espacement (px)", ld_more: "Plus d’options de grille", ld_col_sizes: "Taille des colonnes", ld_row_sizes: "Taille des lignes", ld_sizes_help: "Tailles relatives comme 1 2 1, ou valeurs en px – laisser vide pour des tailles égales", ld_row_h: "Hauteur de ligne dans une carte normale (px)", ld_ah_secs: "Masquer automatiquement après (secondes)", ld_padding: "Marge intérieure (px)", ld_hidden: "Masqués", ld_hidden_help: "Déposez un bloc ici pour le masquer", ld_unhide: "Afficher à nouveau", ld_tap_block: "Touchez un bloc pour modifier sa visibilité, sa taille et ses options.", ld_vis: "Visibilité", ld_show: "Afficher", ld_hide: "Masquer", ld_autohide: "Masquage automatique", ld_ah_help: "Masqué jusqu’à ce que quelqu’un touche l’écran, puis se masque de nouveau. Les blocs à masquage automatique peuvent se superposer aux autres.", ld_size: "Taille", ld_pos: "Position", ld_agenda_date: "Date dans l’Agenda", l_agenda_date: "Date dans la vue Agenda", o_ad_both: "À gauche et au-dessus", o_ad_left: "À gauche", o_ad_above: "Au-dessus", lb_date: "Date", lb_clock: "Horloge", lb_weather: "Météo", lb_countdowns: "Comptes à rebours", lb_views: "Boutons de vue", lb_nav: "Navigation par date", lb_add: "+ Événement", lb_chips: "Boutons de calendrier", lb_calendar: "Calendrier", lb_todo: "Liste de tâches",
    edit_task: "Modifier la tâche", task_for: "Pour", replace_note: "Ce calendrier ne peut pas modifier directement les événements : l’enregistrement remplace l’événement par un nouveau. Les invités, rappels et couleurs définis dans l’application de calendrier ne sont pas copiés.", l_planner_days: "Jours dans le Planning", l_planner_start: "Le Planning commence", o_pl_week: "Début de la semaine", o_pl_today: "Aujourd’hui", l_month_weeks: "Semaines dans la vue Mois (vide = mois entier)", l_month_start: "La vue Mois commence", l_week_start: "La vue Semaine commence", o_pc_own: "Colonne individuelle", o_pc_group: "Colonne de groupe", o_pc_side: "À côté de la date", l_month_mobile: "Vue Mois sur téléphone", o_mm_list: "Liste du jour touché", o_mm_text: "Titres courts", o_mm_dots: "Points uniquement", o_mm_both: "Titres courts et liste du jour touché", ed_layout: "Mise en page", l_sections: "Sections au-dessus du calendrier (glisser pour réorganiser, décocher pour masquer)", o_sec_header: "Date et météo", o_sec_countdowns: "Comptes à rebours", o_sec_toolbar: "Boutons de vue et navigation par date", o_sec_chips: "Boutons de calendrier", l_show_view_selector: "Afficher les boutons de vue (Agenda / Semaine / …)", l_show_date_navigation: "Afficher la navigation par date (‹ Aujourd’hui ›)", l_swipe_navigation: "Balayer à gauche / droite pour changer de période (écrans tactiles)", l_event_time_position: "Heure de l’événement", o_tp_above: "Au-dessus du titre", o_tp_left: "À gauche du titre", o_tp_right: "À droite du titre", l_show_event_location: "Afficher le lieu de l’événement", l_show_event_calendar: "Afficher le nom du calendrier sur les événements", l_planner_column: "Vue Planning", ed_planner_help: "Colonne individuelle, colonne partagée pour son groupe, ou à côté de la date",
    private_ev: "Privé", private_sw: "Privé", private_help: "Afficher uniquement « Privé » et l’heure à l’écran", l_show_clock: "Afficher l’horloge", l_clock_seconds: "Secondes de l’horloge", l_clock_format: "Format de l’horloge",
    wk: "Semaine {n}", wk_short: "Sem", l_show_week_numbers: "Afficher les numéros de semaine",
    agenda: "Agenda", week: "Semaine", month: "Mois", planner: "Planning", pl_add: "Ajouter un événement pour {n}", pl_none: "Aucun calendrier de personne à afficher – activez-en ci-dessus", today: "Aujourd’hui", tomorrow: "Demain", yesterday: "Hier",
    prev: "Précédent", next: "Suivant", event_btn: "Événement", back_fs: "Retour au plein écran",
    all_day: "Toute la journée", all_day_n: "Toute la journée · {n}/{t}", until: "Jusqu’à {t}", from: "À partir de {t}", now: "Maintenant",
    nothing: "Rien de prévu", no_events: "Aucun événement sur cette période", repeating: "Événement récurrent",
    birthday: "Anniversaire", anniversary: "Anniversaire de mariage", nameday: "Fête",
    close: "Fermer", delete: "Supprimer", edit: "Modifier", cancel: "Annuler", save: "Enregistrer", saving: "Enregistrement…", back: "Retour",
    add_event: "Ajouter un événement", new_event: "Nouvel événement", edit_event: "Modifier l’événement", add_title: "Ajouter un titre",
    type: "Type", repeat: "Répétition", calendar: "Calendrier", starts: "Début", ends: "Fin",
    location: "Lieu", description: "Description", forecast: "Prévisions : {f}", rain: "{p} % de risque de pluie",
    rep_none: "Ne se répète pas", rep_daily: "Tous les jours", rep_weekly: "Toutes les semaines", rep_2weeks: "Toutes les 2 semaines",
    rep_monthly: "Tous les mois", rep_yearly: "Tous les ans", rep_custom: "Personnalisée (conserver telle quelle)",
    rec_note: "Événement récurrent – vous choisirez quels événements modifier à l’enregistrement.",
    err_title: "Veuillez ajouter un titre.", err_start: "Veuillez choisir une date de début.", err_end_date: "La date de fin est antérieure à la date de début.",
    err_times: "Veuillez choisir les heures de début et de fin.", err_order: "La fin doit être après le début.",
    err_create: "Impossible de créer l’événement.", err_save: "Impossible d’enregistrer les modifications.", err_delete: "Impossible de supprimer l’événement.",
    added: "« {t} » ajouté", saved: "« {t} » enregistré", moved: "« {t} » déplacé vers {c}", deleted: "« {t} » supprimé",
    deleted_all: "Tous les événements « {t} » supprimés", deleted_from: "« {t} » supprimé à partir du {d}",
    del_rec_q: "Supprimer l’événement récurrent", del_q: "Supprimer « {t} » ? Cette action est irréversible.",
    this_event: "Cet événement", this_following: "Celui-ci et les suivants", all_events: "Tous les événements",
    save_rec_q: "Enregistrer les modifications d’un événement récurrent",
    ro_event: "Cet événement ne peut pas être modifié d’ici.", ro_cal: "Ce calendrier est en lecture seule dans Home Assistant.",
    no_edit: "Ce calendrier ne permet pas de modifier les événements depuis Home Assistant.", no_delete: "Ce calendrier ne permet pas de supprimer les événements depuis Home Assistant.",
    countdown: "Compte à rebours",
    todo: "Tâches", todo_toggle: "Afficher / masquer la liste de tâches", add_task: "Ajouter une tâche…", due: "Échéance", add_task_btn: "Ajouter la tâche",
    everyone: "Tout le monde", mark_done: "Marquer comme fait", all_done: "Tout est fait – rien dans la liste",
    done: "Fait : {t}", undo: "Annuler", err_task_add: "Impossible d’ajouter la tâche.", err_task_upd: "Impossible de mettre à jour la tâche.", err_undo: "Impossible d’annuler.",
    fs_browser: "Plein écran du navigateur", fs_exit: "Quitter le plein écran du navigateur", fs_off: "Afficher Home Assistant (jusqu’au rechargement)",
    type_standard: "Standard", type_holiday: "Jour férié", type_birthday: "Anniversaire", type_anniversary: "Anniversaire de mariage",
    type_work: "Événement professionnel", type_dhs: "DHS", type_nameday: "Fête",
    "wx_clear-night": "nuit claire", wx_cloudy: "nuageux", wx_exceptional: "exceptionnel", wx_fog: "brouillard", wx_hail: "grêle",
    wx_lightning: "éclairs", "wx_lightning-rainy": "orages", wx_partlycloudy: "partiellement nuageux", wx_pouring: "pluie battante",
    wx_rainy: "pluvieux", wx_snowy: "neigeux", "wx_snowy-rainy": "pluie et neige", wx_sunny: "ensoleillé", wx_windy: "venteux", "wx_windy-variant": "venteux",
    // editor
    ed_theme: "Thème", ed_theme_sub: "Palette de couleurs de la carte. « Home Assistant » suit le thème de votre tableau de bord.",
    ed_cals: "Calendriers", ed_cals_sub: "Choisissez chaque calendrier, donnez-lui un nom et une couleur, et liez-le éventuellement à une personne.",
    ed_add_cal: "Ajouter un calendrier", ed_display: "Affichage", ed_note: "Les comptes à rebours et les types d’événements personnalisés se règlent dans l’éditeur de code – voir le README.",
    ed_colour: "Couleur", ed_up: "Monter", ed_down: "Descendre", ed_remove: "Supprimer", ed_leave_empty: "Laisser vide pour utiliser « {n} »",
    l_title: "Titre", l_weather_entity: "Entité météo", l_language: "Langue", l_layout: "Mise en page", l_keep_awake: "Garder l’écran allumé",
    l_todo_entity: "Liste de tâches (facultatif)", l_todo_title: "Titre des tâches", l_todo_position: "Position des tâches",
    l_todo_autohide: "Masquage auto des tâches après (0 = désactivé)", l_default_view: "Vue par défaut", l_days_to_show: "Jours dans l’agenda",
    l_first_day_of_week: "Premier jour de la semaine", l_time_format: "Format de l’heure", l_show_header: "Afficher l’en-tête date et météo",
    l_allow_add: "Autoriser l’ajout d’événements", l_allow_edit: "Autoriser la modification d’événements", l_allow_delete: "Autoriser la suppression d’événements",
    l_show_empty_days: "Afficher les jours sans événement", l_max_height: "Hauteur maximale (ex. 600px)",
    l_entity: "Calendrier", l_name: "Nom affiché", l_person: "Personne (affiche sa photo)", l_type: "Type de calendrier",
    o_auto: "Automatique", o_top: "Haut", o_bottom: "Bas", o_left: "Gauche", o_right: "Droite",
    o_monday: "Lundi", o_sunday: "Dimanche", o_saturday: "Samedi",
    o_tf_auto: "Selon le profil HA", o_24h: "24 heures", o_12h: "12 heures",
    o_card: "Carte (normale)", o_fill: "Remplir la page (vue panneau)", o_fullscreen: "Plein écran (affichage mural)",
    o_events: "Événements", o_birthdays: "Anniversaires", o_anniversaries: "Anniversaires de mariage", o_namedays: "Fêtes", o_holidays: "Jours fériés (bandeau du jour)",
    o_lang_auto: "Selon Home Assistant",
    up_next: "Prochain", nothing_today: "Rien d’autre aujourd’hui", nothing_tomorrow: "Rien de prévu demain", tap_wake: "Touchez pour réveiller",
    ed_night: "Mode nuit", ed_saver: "Économiseur d’écran", l_night_mode: "Mode nuit", l_screensaver: "Économiseur d’écran",
    l_enabled: "Activé", l_start: "De", l_end: "Jusqu’à", l_style: "Style", l_brightness: "Luminosité",
    l_when_entity: "Ou activer avec une entité (facultatif)", l_wake_entity: "Réveiller avec un détecteur de mouvement (facultatif)", l_wake_seconds: "Rester allumé pendant (secondes)",
    l_after: "Démarrer après (minutes)", l_media: "Dossier de photos (source multimédia)", l_interval: "Secondes par photo", l_show_info: "Afficher l’horloge et le prochain événement", l_shuffle: "Mélanger les photos",
    ed_new_cal: "Nouveau calendrier – choisissez-en un", ed_expand: "Afficher les réglages", ed_collapse: "Masquer les réglages", ed_expand_all: "Tout développer", ed_collapse_all: "Tout réduire", tg_overdue: "En retard", tg_nodate: "À tout moment", tg_upcoming: "À venir", done_section: "Fait", upcoming_hint: "À venir – peut être coché à l’échéance", undo_done: "Marquer comme non fait", l_todo_group_by: "Grouper les tâches par", o_group_person: "Personne", o_group_due: "Échéance (En retard / Aujourd’hui / …)", l_todo_days_ahead: "Afficher les tâches dues dans les … prochains jours (0 = toutes)", l_todo_calendar: "Calendrier avec répétitions à venir (facultatif)", l_todo_show_completed: "Afficher les tâches terminées", l_todo_completed_days: "Terminées au cours des … derniers jours", grp_each: "Afficher ou masquer chaque calendrier", l_group: "Groupe (facultatif)", ed_group_help: "Les calendriers ayant le même nom de groupe partagent un bouton qui les affiche/masque tous, ex. Enfants", ed_look: "Apparence", l_appearance: "Apparence", l_show_countdowns: "Afficher les comptes à rebours", l_countdown_style: "Style des comptes à rebours", o_cards: "Cartes", o_compact: "Compact (une ligne)", l_countdown_size: "Taille des comptes à rebours", l_event_size: "Taille des jours et événements", l_toolbar_size: "Taille de la barre du haut et des calendriers", l_popup_size: "Taille des fenêtres (ajout / modification)", l_show_calendar_chips: "Afficher les boutons de calendrier", o_clock: "Horloge uniquement", o_dim: "Atténuer le calendrier", ed_media_help: "ex. media-source://media_source/local/photos – laisser vide pour un économiseur d’écran avec horloge seule",
  },
  et: {
    l_title_persons: "Sündmuse pealkirja alguses äratuntavad nimed",
    l_title_person: "Määramine nime järgi",
    o_title_person_none: "Nime järgi ei määrata",
    o_title_person_unmatched: "Kõik muu",
    l_planner_hide_person_prefix: "Peida plaanivaates pealkirja alguses olevad nimed",
    l_planner_title_prefix: "Peida plaanivaates see pealkirja algus",
    ed_planner_title_prefix_help: "Ainult kuvamiseks, nt Lea: Klaver → Klaver. Algsed pealkirjad jäävad alles.",
    l_multiday_bars: "Mitmepäevased sündmused ühe ribana",
    l_todo: "Oma ülesannete loend (valikuline)",
    ed_todo_help: "Selle loendi ülesanded kuuluvad sellele inimesele – välja „Kellele“ pole vaja täita",
    l_todo_show_empty: "Näita ka tühja loendiga inimesi",
    tg_empty: "Ülesandeid pole",
    l_todo_lists: "Muud loendid vahekaartidena (nt ostunimekiri)",
    ed_todo_lists_help: "Iga loend saab ülesannete plokis oma vahekaardi. Pealkirja või ikooni saad määrata YAML-is.",
    l_month_show_time: "Näita kuuvaates algusaega",
    l_month_time_end: "Näita kuuvaates ka lõpuaega",
    l_month_time_position: "Kellaaja asukoht kuuvaates",
    l_priority: "Tähtsus",
    o_prio_high: "Kõrge (alati nähtav)",
    o_prio_normal: "Tavaline",
    o_prio_low: "Madal (läheb esimesena +N alla)",
    l_priority_keywords: "Tähtsad märksõnad (alati nähtavad), nt Aral, hambaarst",
    o_ys_half: "Poolaasta (see ja järgmised kuus kuud)",
    l_type_hide_name: "Näita sündmustel ainult ikooni (ilma tüübi nimeta)",
    l_hide_past_events: "Peida tänased sündmused, kui need on läbi",
    l_combine_duplicates: "Näita samanimelisi sündmusi ainult üks kord",
    l_allow_add_tasks: "Näita välja „Lisa ülesanne“",
    l_geocode: "Otsi aadresse OpenStreetMapist",
    ed_geocode_help: "Waze ei leia enam ise aadresse. See valik saadab sündmuste asukohad koordinaatide leidmiseks OpenStreetMapi (tasuta, võtit pole vaja).",
    multi_sel: "Mitu",
    added_n: "„{t}“ lisatud, kalendreid: {n}",
    err_some: "Ei õnnestunud lisada: {c}",
    ed_backup: "Varundamine ja taastamine",
    ed_backup_sub: "Salvesta kaardi seaded faili või laadi need tagasi – enne suuri muudatusi või kaardi kopeerimiseks teisele koondpaneelile.",
    ed_bk_download: "Laadi varukoopia alla",
    ed_bk_copy: "Kopeeri",
    ed_bk_copied: "Kopeeritud",
    ed_bk_restore: "Taasta failist",
    ed_bk_confirm: "Kas asendada praegused seaded selle varukoopiaga ({d}, kalendreid: {n})?",
    ed_bk_replace: "Asenda",
    ed_bk_done: "Seaded on taastatud – nende säilitamiseks vajuta Salvesta.",
    ed_bk_bad: "See fail ei ole Home Calendar Cardi varukoopia.",
    ed_types: "Sündmuste tüübid",
    ed_types_sub: "Tüübid, mida saab valida sündmuse lisamisel või tervele kalendrile. Muuda olemasolevate nime ja ikooni, eemalda neid või lisa oma tüüpe.",
    ed_add_type: "Lisa tüüp",
    ed_new_type: "Uus tüüp…",
    ed_new_type_help: "Selle sündmused saavad tüübi ikooni ja stiili. Hiljem saad seda muuta sündmuste tüüpide all.",
    ed_create_type: "Loo tüüp",
    l_type_name: "Nimi",
    l_type_icon: "Ikoon",
    l_type_all_day: "Vaikimisi kogu päev",
    l_type_countdown: "Stardiloenduse kaart",
    o_st_normal: "Tavaline",
    o_st_banner: "Püha riba",
    o_st_birthday: "Sünnipäev (saab X)",
    o_st_anniversary: "Aastapäev (aastad)",
    o_st_nameday: "Nimepäev",
    ed_type_style_help: "Pühade, sünnipäevade, aastapäevade või nimepäevade kalender ei ole inimene: plaanivaates sellel veergu ei ole.",
    ed_note2: "Stardiloendusi saab seadistada koodiredaktoris – vaata README-faili.",
    sync: "Sünkrooni kalendrid kohe",
    sync_err: "Kalendreid ei õnnestunud sünkroonida",
    l_show_refresh_button: "Näita värskendamise nuppu",
    l_calendar_sync_minutes: "Kalendrite sünkroonimise vahe minutites (0 = väljas)",
    year: "Aasta",
    l_week_style: "Nädalavaate stiil",
    o_ws_list: "Loend",
    o_ws_timeline: "Ajatelg (tunnid, nagu Outlookis)",
    l_week_hour_start: "Ajatelje algus (tund)",
    l_week_hour_end: "Ajatelje lõpp (tund)",
    l_show_year_view: "Näita aastavaadet",
    l_year_timed_dots: "Kellaajaga sündmused aastavaates täppidena",
    l_year_start: "Aastavaate algus",
    o_ys_jan: "Jaanuar",
    o_ys_month: "See kuu (järgmised 12 kuud)",
    l_year_view: "Näita aastavaates",
    ed_year_help: "Kalendri kogupäevasündmused ilmuvad aastavaatesse. Kui ühtegi kalendrit pole märgitud, näidatakse kõiki.",
    l_agenda_multiday: "Mitmepäevased sündmused päevakavas",
    l_agenda_max_events: "Sündmusi päevakavas kõige rohkem (0 = piiramata)",
    o_am_every: "Iga päev",
    o_am_first: "Ainult esimene päev",
    am_until: "kuni {d}",
    am_day: "{n}. päev {t}-st",
    l_exclude: "Peida sündmused, mis sisaldavad",
    l_include: "Näita ainult sündmusi, mis sisaldavad",
    l_exclude_all_day: "Peida kogupäevasündmused",
    ed_exclude_help: "Pealkirja sõnad, eraldajaks | – nt puhkus|kontorist väljas",
    ed_include_help: "Jäta tühjaks, et näidata kõike",
    ed_filtered: "filtreeritud",
    ed_travel: "Sõiduaeg (Waze)",
    l_origin: "Sõidu alguspunkt",
    ed_origin_help: "Tavaliselt zone.home. Vajab Waze Travel Time’i integratsiooni (Seaded → Seadmed ja teenused).",
    l_region: "Waze’i piirkond",
    o_reg_auto: "Automaatne",
    o_reg_eu: "Euroopa",
    o_reg_us: "Ameerika Ühendriigid",
    o_reg_na: "Põhja-Ameerika",
    o_reg_il: "Iisrael",
    o_reg_au: "Austraalia",
    l_vehicle_type: "Sõiduk",
    o_car: "Auto",
    o_taxi: "Takso",
    o_motorcycle: "Mootorratas",
    l_hours_ahead: "Sündmustele järgmise … tunni jooksul",
    l_avoid_toll_roads: "Väldi tasulisi teid",
    l_avoid_ferries: "Väldi praame",
    tt_min: "{n} min",
    tt_hm: "{h} h {m} min",
    tt_drive: "Sõiduaeg {d}",
    tt_leave_by: "Mine hiljemalt {t}",
    tt_leave_now: "Mine kohe",
    ld_todo_pop: "Avaneb hüpikaknana nurgas olevast väikesest nupust – vabanenud ruumi võtab üle kalender.",
    ld_todo_close: "Sulge hüpikaken pärast (sekundit)",
    ld_drag_line: "Lohista, et muuta kummalgi pool olevaid veerge või ridu suuremaks või väiksemaks",
    ld_title: "Paigutuse kujundaja",
    ld_on: "sees",
    ld_intro: "Paiguta kaart ruudustikule: liiguta plokke, nagu kuupäev, kell, ilm, kalender ja ülesanded, ning muuda nende suurust. Praegune paigutus jääb samaks, kuni alustad.",
    ld_start: "Kujunda oma paigutus",
    ld_or_preset: "või alusta mallist",
    ld_pre_classic: "Klassikaline",
    ld_pre_wall: "Seinaekraan",
    ld_pre_tv: "Teler – nuppudeta",
    ld_pre_phone: "Kompaktne telefon",
    ld_desktop: "Arvuti",
    ld_phone: "Telefon",
    ld_presets: "Mallid",
    ld_reset: "Lähtesta",
    ld_phone_auto: "Telefonis paigutatakse plokid automaatselt üksteise alla. Kui tahad neid ise paigutada, loo telefoni paigutus.",
    ld_make_phone: "Loo telefoni paigutus",
    ld_copy_desktop: "Kopeeri arvuti paigutus",
    ld_del_phone: "Eemalda telefoni paigutus",
    ld_bp: "Telefoni paigutus kitsamal ekraanil kui (px)",
    ld_off: "Tagasi klassikalise paigutuse juurde",
    ld_help: "Ploki liigutamiseks lohista seda, suuruse muutmiseks lohista serva või nurka. Kõik joondub ruudustikuga. Seadete nägemiseks puuduta plokki.",
    ld_cols: "Veerud",
    ld_rows: "Read",
    ld_rows_auto: "Automaatne",
    ld_gap: "Vahe (px)",
    ld_more: "Veel ruudustiku valikuid",
    ld_col_sizes: "Veergude laiused",
    ld_row_sizes: "Ridade kõrgused",
    ld_sizes_help: "Suhtelised suurused, nt 1 2 1, või väärtused pikslites – tühjaks jättes on kõik võrdsed",
    ld_row_h: "Rea kõrgus tavalises kaardis (px)",
    ld_ah_secs: "Peida automaatselt pärast (sekundit)",
    ld_padding: "Sisemine veeris (px)",
    ld_hidden: "Peidetud",
    ld_hidden_help: "Ploki peitmiseks lohista see siia",
    ld_unhide: "Näita uuesti",
    ld_tap_block: "Puuduta plokki, et muuta selle nähtavust, suurust ja valikuid.",
    ld_vis: "Nähtavus",
    ld_show: "Näita",
    ld_hide: "Peida",
    ld_autohide: "Peida automaatselt",
    ld_ah_help: "Peidetud, kuni keegi ekraani puudutab, seejärel peidetakse uuesti. Automaatselt peidetavad plokid võivad olla teiste peal.",
    ld_size: "Suurus",
    ld_pos: "Asukoht",
    ld_agenda_date: "Kuupäev päevakavas",
    l_agenda_date: "Kuupäev päevakava vaates",
    o_ad_both: "Vasakul ja kohal",
    o_ad_left: "Vasakul",
    o_ad_above: "Kohal",
    lb_date: "Kuupäev",
    lb_clock: "Kell",
    lb_weather: "Ilm",
    lb_countdowns: "Stardiloendused",
    lb_views: "Vaadete nupud",
    lb_nav: "Kuupäeva valik",
    lb_add: "+ Sündmus",
    lb_chips: "Kalendrite nupud",
    lb_calendar: "Kalender",
    lb_todo: "Ülesanded",
    edit_task: "Muuda ülesannet",
    task_for: "Kellele",
    replace_note: "Selles kalendris ei saa sündmusi otse muuta, seega asendatakse sündmus salvestamisel uuega. Kalendrirakenduses määratud külalisi, meeldetuletusi ja värve ei kopeerita.",
    l_planner_days: "Päevi plaanivaates",
    l_planner_start: "Plaanivaate algus",
    o_pl_week: "Nädala algus",
    o_pl_today: "Täna",
    l_month_weeks: "Nädalaid kuuvaates (tühi = terve kuu)",
    l_month_start: "Kuuvaate algus",
    l_week_start: "Nädalavaate algus",
    o_pc_own: "Oma veerg",
    o_pc_group: "Rühma veerg",
    o_pc_side: "Kuupäeva kõrval",
    l_month_mobile: "Kuuvaade telefonis",
    o_mm_list: "Puudutatud päeva loend",
    o_mm_text: "Lühikesed pealkirjad",
    o_mm_dots: "Ainult täpid",
    o_mm_both: "Lühikesed pealkirjad ja puudutatud päeva loend",
    ed_layout: "Paigutus",
    l_sections: "Kalendri kohal olevad osad (järjestamiseks lohista, peitmiseks eemalda linnuke)",
    o_sec_header: "Kuupäev ja ilm",
    o_sec_countdowns: "Stardiloendused",
    o_sec_toolbar: "Vaadete nupud ja kuupäeva valik",
    o_sec_chips: "Kalendrite nupud",
    l_show_view_selector: "Näita vaadete nuppe (Päevakava / Nädal / …)",
    l_show_date_navigation: "Näita kuupäeva valikut (‹ Täna ›)", l_swipe_navigation: "Perioodi vahetamiseks libista vasakule / paremale (puuteekraanid)",
    l_event_time_position: "Sündmuse kellaaeg",
    o_tp_above: "Pealkirja kohal",
    o_tp_left: "Pealkirjast vasakul",
    o_tp_right: "Pealkirjast paremal",
    l_show_event_location: "Näita sündmuse asukohta",
    l_show_event_calendar: "Näita sündmustel kalendri nime",
    l_planner_column: "Plaanivaade",
    ed_planner_help: "Oma veerg, rühmaga ühine veerg või kuupäeva kõrval",
    private_ev: "Privaatne",
    private_sw: "Privaatne",
    private_help: "Näita ekraanil ainult sõna „Privaatne“ ja kellaaega",
    l_show_clock: "Näita kella",
    l_clock_seconds: "Näita sekundeid",
    l_clock_format: "Kella vorming",
    wk: "Nädal {n}",
    wk_short: "Näd",
    l_show_week_numbers: "Näita nädalanumbreid",
    agenda: "Päevakava",
    week: "Nädal",
    month: "Kuu",
    planner: "Plaan",
    pl_add: "Lisa sündmus: {n}",
    pl_none: "Ühtegi inimese kalendrit pole näidata – lülita mõni ülal sisse",
    today: "Täna",
    tomorrow: "Homme",
    yesterday: "Eile",
    prev: "Eelmine",
    next: "Järgmine",
    event_btn: "Sündmus",
    back_fs: "Tagasi täisekraanile",
    all_day: "Kogu päev",
    all_day_n: "Kogu päev · {n}/{t}",
    until: "Kuni {t}",
    from: "Alates {t}",
    now: "Praegu",
    nothing: "Midagi pole plaanis",
    no_events: "Sel perioodil sündmusi pole",
    repeating: "Korduv sündmus",
    birthday: "Sünnipäev",
    anniversary: "Aastapäev",
    nameday: "Nimepäev",
    close: "Sulge",
    delete: "Kustuta",
    edit: "Muuda",
    cancel: "Tühista",
    save: "Salvesta",
    saving: "Salvestamine…",
    back: "Tagasi",
    add_event: "Lisa sündmus",
    new_event: "Uus sündmus",
    edit_event: "Muuda sündmust",
    add_title: "Lisa pealkiri",
    type: "Tüüp",
    repeat: "Kordus",
    calendar: "Kalender",
    starts: "Algus",
    ends: "Lõpp",
    location: "Asukoht",
    description: "Kirjeldus",
    forecast: "Prognoos: {f}",
    rain: "Vihma tõenäosus {p}%",
    rep_none: "Ei kordu",
    rep_daily: "Iga päev",
    rep_weekly: "Iga nädal",
    rep_2weeks: "Iga kahe nädala tagant",
    rep_monthly: "Iga kuu",
    rep_yearly: "Igal aastal",
    rep_custom: "Kohandatud (jäta samaks)",
    rec_note: "Korduv sündmus – salvestamisel saad valida, milliseid kordi muuta.",
    err_title: "Palun lisa pealkiri.",
    err_start: "Palun vali alguskuupäev.",
    err_end_date: "Lõppkuupäev on enne alguskuupäeva.",
    err_times: "Palun vali algus- ja lõpuaeg.",
    err_order: "Lõpp peab olema pärast algust.",
    err_create: "Sündmust ei õnnestunud luua.",
    err_save: "Muudatusi ei õnnestunud salvestada.",
    err_delete: "Sündmust ei õnnestunud kustutada.",
    added: "„{t}“ on lisatud",
    saved: "„{t}“ on salvestatud",
    moved: "„{t}“ on teisaldatud. Uus kalender: {c}",
    deleted: "„{t}“ on kustutatud",
    deleted_all: "Kõik „{t}“ sündmused on kustutatud",
    deleted_from: "„{t}“ on kustutatud alates {d}",
    del_rec_q: "Kustuta korduv sündmus",
    del_q: "Kas kustutada „{t}“? Seda ei saa tagasi võtta.",
    this_event: "See sündmus",
    this_following: "See ja järgmised",
    all_events: "Kõik sündmused",
    save_rec_q: "Salvesta korduva sündmuse muudatused",
    ro_event: "Seda sündmust ei saa siin muuta.",
    ro_cal: "See kalender on Home Assistantis kirjutuskaitstud.",
    no_edit: "Selle kalendri sündmusi ei saa Home Assistantis muuta.",
    no_delete: "Selle kalendri sündmusi ei saa Home Assistantis kustutada.",
    countdown: "Stardiloendus",
    todo: "Ülesanded",
    todo_toggle: "Näita/peida ülesanded",
    add_task: "Lisa ülesanne…",
    due: "Tähtaeg",
    add_task_btn: "Lisa ülesanne",
    everyone: "Kõik",
    mark_done: "Märgi tehtuks",
    all_done: "Kõik on tehtud – loend on tühi",
    done: "Tehtud: {t}",
    undo: "Võta tagasi",
    err_task_add: "Ülesannet ei õnnestunud lisada.",
    err_task_upd: "Ülesannet ei õnnestunud muuta.",
    err_undo: "Tagasivõtmine ei õnnestunud.",
    fs_browser: "Brauseri täisekraan",
    fs_exit: "Välju brauseri täisekraanist",
    fs_off: "Näita Home Assistanti (kuni lehe uuesti laadimiseni)",
    type_standard: "Tavaline",
    type_holiday: "Püha",
    type_birthday: "Sünnipäev",
    type_anniversary: "Aastapäev",
    type_work: "Töö",
    type_dhs: "DHS",
    type_nameday: "Nimepäev",
    "wx_clear-night": "selge",
    wx_cloudy: "pilvine",
    wx_exceptional: "erakordne ilm",
    wx_fog: "udu",
    wx_hail: "rahe",
    wx_lightning: "äike",
    "wx_lightning-rainy": "äikesevihm",
    wx_partlycloudy: "vahelduv pilvisus",
    wx_pouring: "paduvihm",
    wx_rainy: "vihmane",
    wx_snowy: "lumesadu",
    "wx_snowy-rainy": "lörts",
    wx_sunny: "päikeseline",
    wx_windy: "tuuline",
    "wx_windy-variant": "tuuline",
    ed_theme: "Teema",
    ed_theme_sub: "Kaardi värvid. „Home Assistant“ järgib koondpaneeli teemat.",
    ed_cals: "Kalendrid",
    ed_cals_sub: "Vali kalendrid, anna neile nimi ja värv ning soovi korral seo inimesega.",
    ed_add_cal: "Lisa kalender",
    ed_display: "Kuvamine",
    ed_note: "Stardiloendusi ja oma sündmusetüüpe saab seadistada koodiredaktoris – vaata README-faili.",
    ed_colour: "Värv",
    ed_up: "Liiguta üles",
    ed_down: "Liiguta alla",
    ed_remove: "Eemalda",
    ed_leave_empty: "Jäta tühjaks, et kasutada nime „{n}“",
    l_title: "Pealkiri",
    l_weather_entity: "Ilma olem",
    l_language: "Keel",
    l_layout: "Paigutus",
    l_keep_awake: "Hoia ekraan sees",
    l_todo_entity: "Ülesannete loend (valikuline)",
    l_todo_title: "Ülesannete pealkiri",
    l_todo_position: "Ülesannete asukoht",
    l_todo_autohide: "Peida ülesanded automaatselt pärast (0 = väljas)",
    l_default_view: "Vaikevaade",
    l_days_to_show: "Päevi päevakavas",
    l_first_day_of_week: "Nädala esimene päev",
    l_time_format: "Kellaaja vorming",
    l_show_header: "Näita kuupäeva ja ilma päist",
    l_allow_add: "Luba sündmusi lisada",
    l_allow_edit: "Luba sündmusi muuta",
    l_allow_delete: "Luba sündmusi kustutada",
    l_show_empty_days: "Näita sündmusteta päevi",
    l_max_height: "Suurim kõrgus (nt 600px)",
    l_entity: "Kalender",
    l_name: "Kuvatav nimi",
    l_person: "Inimene (näitab tema fotot)",
    l_type: "Kalendri tüüp",
    o_auto: "Automaatne",
    o_top: "Üleval",
    o_bottom: "All",
    o_left: "Vasakul",
    o_right: "Paremal",
    o_monday: "Esmaspäev",
    o_sunday: "Pühapäev",
    o_saturday: "Laupäev",
    o_tf_auto: "HA profiilist",
    o_24h: "24 tundi",
    o_12h: "12 tundi",
    o_card: "Kaart (tavaline)",
    o_fill: "Täida leht (paneelivaade)",
    o_fullscreen: "Täisekraan (seinaekraan)",
    o_events: "Sündmused",
    o_birthdays: "Sünnipäevad",
    o_anniversaries: "Aastapäevad",
    o_namedays: "Nimepäevad",
    o_holidays: "Pühad (päeva riba)",
    o_lang_auto: "Home Assistantist",
    up_next: "Järgmisena",
    nothing_today: "Täna rohkem midagi pole",
    nothing_tomorrow: "Homseks pole midagi plaanis",
    tap_wake: "Äratamiseks puuduta",
    ed_night: "Öörežiim",
    ed_saver: "Ekraanisäästja",
    l_night_mode: "Öörežiim",
    l_screensaver: "Ekraanisäästja",
    l_enabled: "Sisse lülitatud",
    l_start: "Algus",
    l_end: "Lõpp",
    l_style: "Stiil",
    l_brightness: "Heledus",
    l_when_entity: "Või lülita sisse olemi abil (valikuline)",
    l_wake_entity: "Ärata liikumisanduriga (valikuline)",
    l_wake_seconds: "Hoia ärkvel (sekundit)",
    l_after: "Käivita pärast (minutit)",
    l_media: "Fotode kaust (meediaallikas)",
    l_interval: "Sekundeid foto kohta",
    l_show_info: "Näita kella ja järgmist sündmust",
    l_shuffle: "Näita fotosid juhuslikus järjekorras",
    ed_new_cal: "Uus kalender – vali",
    ed_expand: "Näita seadeid",
    ed_collapse: "Peida seaded",
    ed_expand_all: "Ava kõik",
    ed_collapse_all: "Sulge kõik",
    tg_overdue: "Tähtaeg möödas",
    tg_nodate: "Tähtajata",
    tg_upcoming: "Tulekul",
    done_section: "Tehtud",
    upcoming_hint: "Tulekul – tehtuks saab märkida, kui tähtaeg on käes",
    undo_done: "Märgi tegemata",
    l_todo_group_by: "Ülesannete rühmitamine",
    o_group_person: "Inimese järgi",
    o_group_due: "Tähtaja järgi (Tähtaeg möödas / Täna / …)",
    l_todo_days_ahead: "Näita ülesandeid, mille tähtaeg on järgmise … päeva jooksul (0 = kõik)",
    l_todo_calendar: "Tulevaste kordustega kalender (valikuline)",
    l_todo_show_completed: "Näita tehtud ülesandeid",
    l_todo_completed_days: "Tehtud viimase … päeva jooksul",
    grp_each: "Näita või peida kalendreid ükshaaval",
    l_group: "Rühm (valikuline)",
    ed_group_help: "Sama rühmanimega kalendritel on ühine nupp, mis näitab või peidab need kõik korraga, nt Lapsed",
    ed_look: "Välimus",
    l_appearance: "Välimus",
    l_show_countdowns: "Näita stardiloendusi",
    l_countdown_style: "Stardiloenduste stiil",
    o_cards: "Kaardid",
    o_compact: "Kompaktne (üks rida)",
    l_countdown_size: "Stardiloenduste suurus",
    l_event_size: "Päevade ja sündmuste suurus",
    l_toolbar_size: "Ülariba ja kalendrite nuppude suurus",
    l_popup_size: "Hüpikakna suurus (sündmuse lisamine/muutmine)",
    l_show_calendar_chips: "Näita kalendrite nuppe",
    o_clock: "Ainult kell",
    o_dim: "Tuhmista kalender",
    ed_media_help: "nt media-source://media_source/local/photos – tühjaks jättes näitab ekraanisäästja ainult kella",
  },
};
const LANGS = { en: "English", pl: "Polski", es: "Español", de: "Deutsch", it: "Italiano", nl: "Nederlands", fr: "Français", hu: "Magyar", pt: "Português (Brasil)", sr: "Српски", "sr-Latn": "Srpski (latinica)", et: "Eesti" };

// "pl-PL" -> "pl", "sr-Latn" -> "sr-Latn"; unknown languages fall back to English
const uiLang = (code) => {
  const fullCode = String(code || "en");
  
  // First, check for an exact full match (e.g., if Home Assistant sends "sr-Latn")
  if (I18N[fullCode]) return fullCode;
  
  // Normalize variations like sr_Latn or sr-latn to the standard "sr-Latn" format
  const formatted = fullCode.split(/[-_]/).map((part, i) => i === 0 ? part.toLowerCase() : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join('-');
  if (I18N[formatted]) return formatted;

  // Standard fallback: extract the primary language code (e.g., "de-CH" -> "de")
  const shortCode = fullCode.toLowerCase().split(/[-_]/)[0];
  return I18N[shortCode] ? shortCode : "en";
};

const tr = (lang, key, vars) => {
  let s = I18N[lang]?.[key] ?? I18N.en[key] ?? key;
  if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.split(`{${k}}`).join(v); });
  return s;
};

// Polish: 1 rok, 2–4 lata (not 12–14), 5+ lat
const plYears = (n) => (n === 1 ? "rok" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "lata" : "lat");

// Serbian Cyrillic: 1 годину, 2-4 године (except 12-14), 5+ година (за рођендане: "пуни 21 годину")
const srGodine = (n) => (n % 10 === 1 && n % 100 !== 11 ? "годину" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "године" : "година");

// Serbian Latin: 1 godinu, 2-4 godine (except 12-14), 5+ godina (za rođendane: "puni 21 godinu")
const srGodina = (n) => (n % 10 === 1 && n % 100 !== 11 ? "godinu" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "godine" : "godina");

// Serbian Days: 1 dan, 2-4 dana (except 11-14), 5+ dana (21 dan, 22 dana...)
const srDani = (n) => (n % 10 === 1 && n % 100 !== 11 ? 0 : 1);

const NUM = {
  en: { days: (n) => (n === 1 ? "day" : "days"), turns: (n) => `turns ${n}`, ord: (n) => ordinal(n), anniv: (n) => `${ordinal(n)} anniversary` },
  pl: { days: (n) => (n === 1 ? "dzień" : "dni"), turns: (n) => `kończy ${n} ${plYears(n)}`, ord: (n) => `${n}. rocznica`, anniv: (n) => `${n}. rocznica` },
  es: { days: (n) => (n === 1 ? "día" : "días"), turns: (n) => `cumple ${n}`, ord: (n) => `${n}.º`, anniv: (n) => `${n}.º aniversario` },
  de: { days: (n) => (n === 1 ? "Tag" : "Tage"), turns: (n) => `wird ${n}`, ord: (n) => `${n}.`, anniv: (n) => `${n}. Jahrestag` },
  it: { days: (n) => (n === 1 ? "giorno" : "giorni"), turns: (n) => `compie ${n} ${n === 1 ? "anno" : "anni"}`, ord: (n) => `${n}º`, anniv: (n) => `${n}º anniversario` },
  nl: { days: (n) => (n === 1 ? "dag" : "dagen"), turns: (n) => `wordt ${n}`, ord: (n) => `${n}e`, anniv: (n) => `${n} jaar` },
  hu: { days: () => "nap", turns: (n) => `${n} éves lesz`, ord: (n) => `${n}.`, anniv: (n) => `${n}. évforduló` },
  pt: { days: (n) => (n === 1 ? "dia" : "dias"), turns: (n) => `faz ${n} ${n === 1 ? "ano" : "anos"}`, ord: (n) => `${n}º`, anniv: (n) => `${n}º aniversário` },
  sr: { days: (n) => (srDani(n) === 0 ? "дан" : "дана"), turns: (n) => `пуни ${n} ${srGodine(n)}`, ord: (n) => `${n}.`, anniv: (n) => `${n}. годишњица` },
  "sr-Latn": { days: (n) => (srDani(n) === 0 ? "dan" : "dana"), turns: (n) => `puni ${n} ${srGodina(n)}`, ord: (n) => `${n}.`, anniv: (n) => `${n}. godišnjica` },
  fr: { days: (n) => (n < 2 ? "jour" : "jours"), turns: (n) => `aura ${n} ${n < 2 ? "an" : "ans"}`, ord: (n) => (n === 1 ? "1er" : `${n}e`), anniv: (n) => (n === 1 ? "1er anniversaire" : `${n}e anniversaire`) },
  et: { days: (n) => (n === 1 ? "päev" : "päeva"), turns: (n) => `saab ${n}`, ord: (n) => `${n}.`, anniv: (n) => `${n}. aastapäev` },
};


// Tags people may type themselves in Google/Apple (e.g. "#imieniny") map to the built-in types
const TYPE_ALIASES = {
  imieniny: "nameday", urodziny: "birthday", rocznica: "anniversary", wakacje: "holiday", urlop: "holiday", praca: "work",
  onomastica: "nameday", santo: "nameday", cumpleanos: "birthday", aniversario: "anniversary", vacaciones: "holiday", trabajo: "work",
  geburtstag: "birthday", jahrestag: "anniversary", urlaub: "holiday", ferien: "holiday", arbeit: "work", namenstag: "nameday",
  compleanno: "birthday", anniversario: "anniversary", vacanza: "holiday", vacanze: "holiday", ferie: "holiday", lavoro: "work", onomastico: "nameday",
  verjaardag: "birthday", jubileum: "anniversary", vakantie: "holiday", werk: "work", naamdag: "nameday",
  szuletesnap: "birthday", szulinap: "birthday", evfordulo: "anniversary", szabadsag: "holiday", munka: "work", nevnap: "nameday",
  niver: "birthday", bodas: "anniversary", ferias: "holiday", feriado: "holiday", trabalho: "work",

  // Serbian (Cyrillic, Latin with and without diacritics)
  rodjendan: "birthday", rodj: "birthday", rođendan: "birthday", rođ: "birthday", рођендан: "birthday", рођ: "birthday",
  godisnjica: "anniversary", godišnjica: "anniversary", годишњица: "anniversary",
  odmor: "holiday", одмор: "holiday",
  bolovanje: "holiday", боловање: "holiday",
  posao: "work", посао: "work",
  imendan: "nameday", имендан: "nameday",

  // French
  anniversaire: "birthday", vacances: "holiday", conges: "holiday", congés: "holiday", travail: "work", fete: "nameday", fête: "nameday",

  // Estonian (with and without diacritics)
  sünnipäev: "birthday", sunnipaev: "birthday", aastapäev: "anniversary", aastapaev: "anniversary",
  püha: "holiday", puhkus: "holiday", töö: "work", nimepäev: "nameday", nimepaev: "nameday",
};


// Calendar entity feature flags (homeassistant.components.calendar.CalendarEntityFeature)
const FEATURE_CREATE = 1;
const FEATURE_DELETE = 2;
const FEATURE_UPDATE = 4;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
// #46: escaped text with http(s) links made clickable (opened in a new tab); trailing punctuation stays text
const linkify = (text) => {
  const t = String(text ?? "");
  let out = "";
  let last = 0;
  for (const m of t.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    const url = m[0].replace(/[),.!?;:\]]+$/, "");
    out += esc(t.slice(last, m.index)) + `<a class="hcc-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`;
    last = m.index + url.length;
  }
  return out + esc(t.slice(last));
};
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeKey = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isoLocal = (d) => {
  const o = -d.getTimezoneOffset();
  const a = Math.abs(o);
  return `${dayKey(d)}T${timeKey(d)}:00${o >= 0 ? "+" : "-"}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
};
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const parseDate = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const sameDay = (a, b) => dayKey(a) === dayKey(b);
// ---- Grid layout (v1.17): the card is a grid of blocks the user can move and resize in the editor.
const GRID_BLOCKS = ["date", "clock", "weather", "countdowns", "views", "nav", "add", "chips", "calendar", "todo"];
const BLOCK_ICONS = { date: "mdi:calendar-today", clock: "mdi:clock-outline", weather: "mdi:weather-partly-cloudy", countdowns: "mdi:timer-sand",
  views: "mdi:view-week-outline", nav: "mdi:arrow-left-right", add: "mdi:plus-circle-outline", chips: "mdi:toggle-switch-outline",
  calendar: "mdi:calendar-month-outline", todo: "mdi:checkbox-marked-circle-outline" };
const BLOCK_MIN = { calendar: [2, 1], todo: [2, 1] };
const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
// One layout (desktop or phone): { columns, rows ("auto" | n), col_sizes, row_sizes, blocks: { name: { col, row, w, h, show } } }
const normLayout = (L) => {
  const cols = clampInt(L?.columns, 1, 24, 12);
  const fixed = L?.rows !== undefined && L?.rows !== "auto" && Number(L.rows) > 0 ? clampInt(L.rows, 1, 24, 6) : 0;
  const blocks = [];
  const src = L?.blocks && typeof L.blocks === "object" ? L.blocks : {};
  GRID_BLOCKS.forEach((name) => {
    const b = src[name];
    if (!b || typeof b !== "object") { if (name === "calendar") blocks.push({ name, col: 1, row: 99, w: cols, h: 1, show: "show" }); return; }
    const show = ["hide", "autohide"].includes(b.show) ? b.show : "show";
    const col = clampInt(b.col, 1, cols, 1);
    const w = clampInt(b.w, 1, cols - col + 1, Math.min(cols, 4));
    blocks.push({ name, col, row: clampInt(b.row, 1, 99, 1), w, h: clampInt(b.h, 1, 24, 1), show: name === "calendar" && show === "hide" ? "show" : show });
  });
  return { columns: cols, rows: fixed || "auto", col_sizes: L?.col_sizes, row_sizes: L?.row_sizes, blocks };
};
const trackList = (sizes, n, fallback) => {
  const arr = Array.isArray(sizes) ? sizes : typeof sizes === "string" && sizes.trim() ? sizes.trim().split(/[\s,]+/) : null;
  if (!arr || !arr.length) return null;
  const out = [];
  for (let i = 0; i < n; i++) {
    const v = String(arr[i] ?? arr[arr.length - 1]).trim();
    if (/^\d+(\.\d+)?$/.test(v)) out.push(`minmax(0, ${v}fr)`);
    else if (/^\d+(\.\d+)?(px|%|rem|em)$|^auto$|^min-content$|^max-content$/.test(v)) out.push(v);
    else out.push(fallback);
  }
  return out.join(" ");
};

// Starting layout built from the current (classic) settings, so switching to the designer changes nothing visible.
// To-do lists (#20): the shared `todo_entity` plus each calendar's own `todo` list (one list per person).
const VIEWS = ["agenda", "week", "month", "planner", "year"];
const todoLists = (c) => {
  const out = [];
  const add = (entity, cal) => { if (entity && typeof entity === "string" && !out.some((x) => x.entity === entity)) out.push({ entity, cal }); };
  add(c?.todo_entity, null);
  (Array.isArray(c?.calendars) ? c.calendars : []).forEach((x) => { if (x && typeof x === "object" && x.entity) add(x.todo, x.entity); });
  // extra lists (#21), e.g. a shopping list – each gets its own tab in the to-do block
  todoTabLists(c).forEach((t) => { if (!out.some((x) => x.entity === t.entity)) out.push({ entity: t.entity, cal: null, tab: t }); });
  return out;
};
// `todo_lists`: [todo.shopping, { entity: todo.shopping, title: Shopping, icon: mdi:cart }]
const todoTabLists = (c) => (Array.isArray(c?.todo_lists) ? c.todo_lists : [])
  .map((x) => (typeof x === "string" ? { entity: x } : x && typeof x === "object" ? { ...x } : null))
  .filter((x) => x && typeof x.entity === "string" && x.entity);
const hasTodo = (c) => todoLists(c).length > 0;

const defaultGrid = (c) => {
  const blocks = {};
  const hide = (n) => { blocks[n] = { col: 1, row: 1, w: 1, h: 1, show: "hide" }; };
  let pos = String(c.todo_position || "auto").toLowerCase();
  if (pos === "side") pos = "right";
  if (!["top", "bottom", "left", "right"].includes(pos)) pos = !c.layout || c.layout === "card" ? "bottom" : "right";
  const side = hasTodo(c) && (pos === "left" || pos === "right");
  const M = side ? 8 : 12;
  const O = side && pos === "left" ? 4 : 0;
  let row = hasTodo(c) && pos === "top" ? 2 : 1;
  const put = (items) => { // items: [name, fraction]; fills one row of the main area
    let col = 1;
    items.forEach(([n, f], i) => {
      const w = i === items.length - 1 ? M - col + 1 : Math.max(1, Math.round(f * M));
      blocks[n] = { col: O + col, row, w, h: 1, show: "show" };
      col += w;
    });
    row++;
  };
  const secs = sectionList(c);
  const all = ["header", "countdowns", "toolbar", "chips"];
  all.filter((x) => !secs.includes(x)).forEach((x) => (x === "header" ? ["date", "clock", "weather"] : x === "toolbar" ? ["views", "nav", "add"] : [x]).forEach(hide));
  secs.forEach((x) => {
    if (x === "header") {
      if (c.show_clock) put([["date", 5 / 12], ["clock", 3 / 12], ["weather", 4 / 12]]); else { hide("clock"); put([["date", 8 / 12], ["weather", 4 / 12]]); }
    } else if (x === "toolbar") {
      const items = [];
      if (c.show_view_selector !== false) items.push(["views", 5 / 12]); else hide("views");
      if (c.show_date_navigation !== false) items.push(["nav", 5 / 12]); else hide("nav");
      items.push(["add", 2 / 12]);
      put(items);
    } else put([[x, 1]]);
  });
  put([["calendar", 1]]);
  if (!hasTodo(c)) hide("todo");
  else if (side) blocks.todo = { col: pos === "left" ? 1 : 9, row: 1, w: 4, h: row - 1, show: "show" };
  else blocks.todo = { col: 1, row: pos === "top" ? 1 : row, w: 12, h: 1, show: "show" };
  return { columns: 12, rows: "auto", blocks };
};
const B = (col, row, w, h = 1, show = "show") => ({ col, row, w, h, show });
const presetGrid = (name, c) => {
  const todo = hasTodo(c);
  if (name === "wall") {
    const W = todo ? 9 : 12;
    return { columns: 12, rows: 8, blocks: {
      date: B(1, 1, 4), clock: B(5, 1, 4), weather: B(9, 1, 4), countdowns: B(1, 2, W), calendar: B(1, 3, W, 6),
      views: B(1, 3, 4, 1, "autohide"), nav: B(5, 3, 4, 1, "autohide"), add: B(W, 3, 1, 1, "autohide"), chips: B(1, 8, W, 1, "autohide"),
      todo: todo ? B(10, 2, 3, 7) : B(1, 1, 1, 1, "hide") } };
  }
  if (name === "tv") {
    return { columns: 12, rows: "auto", blocks: {
      date: B(1, 1, 6), clock: B(7, 1, 3), weather: B(10, 1, 3), countdowns: B(1, 2, 12), calendar: B(1, 3, todo ? 9 : 12),
      todo: todo ? B(10, 3, 3) : B(1, 1, 1, 1, "hide"),
      views: B(1, 1, 1, 1, "hide"), nav: B(1, 1, 1, 1, "hide"), add: B(1, 1, 1, 1, "hide"), chips: B(1, 1, 1, 1, "hide") } };
  }
  if (name === "phone") {
    return { columns: 4, rows: "auto", blocks: {
      date: B(1, 1, 2), weather: B(3, 1, 2), clock: B(1, 1, 1, 1, "hide"), countdowns: B(1, 2, 4), views: B(1, 3, 4), nav: B(1, 4, 3), add: B(4, 4, 1),
      chips: B(1, 5, 4), calendar: B(1, 6, 4), todo: todo ? B(1, 7, 4) : B(1, 1, 1, 1, "hide") } };
  }
  return defaultGrid(c);
};

// Layout configurator (#11, #14): the parts above the calendar, in order. Missing = hidden.
const SECTIONS = ["header", "countdowns", "toolbar", "chips"];
const sectionList = (c) => {
  const list = Array.isArray(c.sections) ? c.sections.filter((x, i, a) => SECTIONS.includes(x) && a.indexOf(x) === i) : SECTIONS;
  return list.filter((x) => !((x === "header" && c.show_header === false) || (x === "countdowns" && c.show_countdowns === false)
    || (x === "chips" && c.show_calendar_chips === false)));
};
// Calendar list entries: "calendar.x" or { entity: "calendar.x", ... }. Versions up to 1.15.0 could save a plain
// "calendar.x" as { "0": "c", "1": "a", …, entity: "" } after an edit in the visual editor (#9) – rebuild those.
const fixCalEntry = (c) => {
  if (typeof c === "string") return c;
  if (!c || typeof c !== "object") return c;
  if (c.entity || !("0" in c)) return c;
  const keys = Object.keys(c).filter((k) => /^\d+$/.test(k)).sort((a, b) => a - b);
  const entity = keys.map((k) => c[k]).join("");
  const rest = Object.fromEntries(Object.entries(c).filter(([k]) => !/^\d+$/.test(k) && k !== "entity"));
  return Object.keys(rest).length ? { entity, ...rest } : entity;
};
// ISO 8601 week number (weeks start on Monday; week 1 contains the first Thursday of the year)
const isoWeek = (d) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - wd);
  return Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};
// Countdown dates. HA's YAML editor turns an unquoted `date: 2026-10-24` into a JS Date and saves it as
// "2026-10-24T00:00:00.000Z" (midnight UTC), which is the day before in the Americas – so midnight UTC
// is read as a plain calendar date. Any other time keeps its exact moment.
const cdDate = (v) => {
  if (v instanceof Date) {
    if (v.getUTCHours() + v.getUTCMinutes() + v.getUTCSeconds() + v.getUTCMilliseconds() === 0)
      return { d: new Date(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()), timed: false };
    return { d: new Date(v), timed: true };
  }
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}([T ]00:00(:00(\.0+)?)?(Z|[+-]00:?00)?)?$/i.test(s)) return { d: parseDate(s), timed: false };
  return { d: new Date(s), timed: true };
};
const round = (n) => (n == null || isNaN(n) ? "–" : Math.round(Number(n)));
const wxIcon = (c) => WX_ICON[c] || "mdi:weather-partly-cloudy";
const wxColor = (c) => WX_COLOR[c] || "var(--hcc-muted)";
const wxName = (c) => ({ partlycloudy: "partly cloudy", "clear-night": "clear", "lightning-rainy": "thunderstorms",
  "snowy-rainy": "sleet", "windy-variant": "windy" }[c] || String(c || "").replace(/-/g, " "));

let EV_SEQ = 0;

class HomeCalendarCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._events = [];
    this._forecast = {};
    this._hidden = new Set();
    this._fetchId = 0;
    this._loading = false;
    this._error = null;
    this._built = false;
    this._fmts = {};
  }

  /* ---------------------------------------------------------------- config */

  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {});
    const cfg = { calendars: ids.filter((i) => i.startsWith("calendar.")).slice(0, 3), default_view: "agenda" };
    const w = ids.find((i) => i.startsWith("weather."));
    if (w) cfg.weather_entity = w;
    return cfg;
  }

  static getConfigElement() { return document.createElement("home-calendar-card-editor"); }

  setConfig(config) {
    if (!config || !Array.isArray(config.calendars) || !config.calendars.length) {
      throw new Error("Add at least one calendar entity under 'calendars'");
    }
    const oldCals = this._calendars || [];
    const oldWeather = this._config?.weather_entity;
    const oldTodo = JSON.stringify(todoLists(this._config));
    this._config = {
      default_view: "agenda", days_to_show: 7, first_day_of_week: "monday", time_format: "auto",
      show_empty_days: false, show_header: true, show_calendar_chips: true, allow_add: true,
      ...config,
    };
    this._calendars = config.calendars
      .map(fixCalEntry)
      .map((c, i) => {
        const o = typeof c === "string" ? { entity: c } : { ...c };
        o._titlePersonsKey = o.title_person ? JSON.stringify(config.title_persons || []) : null;
        const pal = themePalette(config.theme);
        o.color = o.color || pal[i % pal.length];
        const t = String(o.type || "events").toLowerCase();
        o.type = t.startsWith("birthday") ? "birthday" : t.startsWith("holiday") ? "holiday" : t.startsWith("anniversar") ? "anniversary"
          : (t.startsWith("nameday") || t.startsWith("imieniny")) ? "nameday" : "events";
        // any other value may be an event type id (built-in or from event_types) – resolved below once the types are known
        o._rawType = o.type === "events" && !["events", "event", "standard", ""].includes(t) ? t : null;
        // icon_rules: [{ match: "glass|bottle", icon: "mdi:bottle-wine" }] – icon by title keyword ("|" = or). Thanks @wit3 (PR #5)
        // Calendar filters: exclude / include ("word|other words", case-insensitive), exclude_all_day, match_in
        const words = (v) => (Array.isArray(v) ? v.join("|") : String(v ?? "")).toLowerCase().split("|").map((w) => w.trim()).filter(Boolean);
        o._excl = words(o.exclude);
        o._incl = words(o.include);
        const mi = Array.isArray(o.match_in) ? o.match_in : String(o.match_in || "title").split(/[\s,|]+/);
        o._matchIn = ["title", "description", "location"].filter((k) => mi.map((x) => String(x).toLowerCase()).includes(k));
        if (!o._matchIn.length) o._matchIn = ["title"];
        o._iconRules = (Array.isArray(o.icon_rules) ? o.icon_rules : [])
          .map((r) => ({ words: String(r?.match || "").toLowerCase().split("|").map((w) => w.trim()).filter(Boolean), icon: r?.icon || "", type: String(r?.type || "").trim().toLowerCase() }))
          .filter((r) => r.words.length && (r.icon || r.type));
        return o;
      })
      .filter((c) => c.entity);
    // Rebind cached events before the immediate render. Match source/filter
    // identity rather than position so reordering cannot swap people's events.
    const key = (c) => JSON.stringify([c.entity, c._incl, c._excl, c._matchIn,
      !!c.exclude_all_day, c._rawType || c.type, !!c.private, c.title_person, c._titlePersonsKey]);
    const available = new Map();
    this._calendars.forEach((c) => {
      const k = key(c);
      if (!available.has(k)) available.set(k, []);
      available.get(k).push(c);
    });
    const rebound = new Map(oldCals.map((c) => [c, available.get(key(c))?.shift()]));
    this._events = (this._events || []).flatMap((ev) => {
      const cal = rebound.get(ev.cal);
      return cal ? [{ ...ev, cal }] : [];
    });
    const defs = Object.fromEntries(DEFAULT_TYPES.map((t) => [t.id, t]));
    const resolveCalTypes = () => this._calendars.forEach((c) => {
      // a calendar typed with an event type: all its events get that type; banner/birthday-style types are not people
      delete c.etype;
      if (!c._rawType) return;
      const want = c._rawType.replace(/[^a-z0-9_-]+/g, "_");
      const ty = this._types.find((x) => x.id === want);
      if (!ty) return;
      c.etype = ty.id;
      const special = { banner: "holiday", birthday: "birthday", anniversary: "anniversary", nameday: "nameday" }[ty.style];
      if (special) c.type = special;
    });
    this._configTypes = Array.isArray(config.event_types) && config.event_types.length > 0;
    this._types = Array.isArray(config.event_types) && config.event_types.length
      ? config.event_types.map((t) => {
        const o = typeof t === "string" ? { id: t } : { ...t };
        o.id = String(o.id || o.name || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
        return { ...(defs[o.id] || { name: o.id, icon: "mdi:tag-outline" }), ...o, customName: o.name };
      }).filter((t) => t.id)
      : DEFAULT_TYPES.map((t) => ({ ...t }));
    resolveCalTypes();
    this._storeKey = "home-calendar-card:" + this._calendars.map((c) => c.entity).join(",");
    try {
      const saved = JSON.parse(localStorage.getItem(this._storeKey) || "{}");
      this._hidden = new Set(saved.hidden || []);
    } catch (e) { this._hidden = new Set(); }
    if (!VIEWS.includes(this._view) || !this._configured || (this._view === "year" && this._config.show_year_view === false && this._config.default_view !== "year")) {
      this._view = VIEWS.includes(this._config.default_view) ? this._config.default_view : "agenda";
    }
    this._configured = true;
    if (this._built) setTimeout(() => this._ambientTick(), 0);
    if (!this._anchor) this._anchor = startOfDay(new Date());

    if (oldWeather !== this._config.weather_entity) this._unsubscribeWeather();
    if (oldTodo !== JSON.stringify(todoLists(this._config))) { this._unsubscribeTodo(); this._todos = []; }
    if (this.isConnected && (Number(this._config.calendar_sync_minutes) || 0) !== (this._syncEvery || 0)) this._startSyncTimer();
    this._todoKey = null; // rebuild the to-do form for the new config
    if (this._hass) {
      this._subscribeWeather();
      this._subscribeTodo();
      this._configFetch();
    }
    this._render();
  }


  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (!old) {
      this._subscribeWeather();
      this._subscribeTodo();
      this._evKey = undefined;
      this._configFetch();
      this._render();
      return;
    }
    for (const { entity: t } of todoLists(this._config)) {
      if (old.states[t] !== hass.states[t] && !this._todoLiveSet?.has(t)) this._loadTodos(t);
    }
    const tc = this._config.todo_calendar;
    if (tc && old.states[tc] !== hass.states[tc]) this._fetchTodoCal();
    const { night } = this._ambientCfg();
    if (night?.wake_entity && hass.states[night.wake_entity]?.state === "on" && old.states[night.wake_entity]?.state !== "on") this._wake();
    if (night?.when_entity && old.states[night.when_entity] !== hass.states[night.when_entity]) this._ambientTick();
    let rerender = old.locale !== hass.locale;
    const w = this._config.weather_entity;
    if (w && old.states[w] !== hass.states[w]) rerender = true;
    if (this._calendars.some((c) => old.states[c.entity] !== hass.states[c.entity])) {
      this._scheduleRefetch();
      rerender = true;
    }
    if (rerender) this._render();
  }

  get hass() { return this._hass; }

  getCardSize() { return this._view === "month" ? 10 : 7; }

  getGridOptions() { return { columns: 12, min_columns: 6, min_rows: 4 }; }

  connectedCallback() {
    this._today = dayKey(new Date());
    // #49: a reconnect on a later day resets _today from the wall clock above but
    // leaves a stale _anchor, and the rollover guard in _tick can then never match
    // again, pinning the agenda to the old day. Re-anchor unless the user navigated
    // away from the default view.
    if (this._anchor && this._config && dayKey(this._anchor) !== this._today &&
        this._view === (VIEWS.includes(this._config.default_view) ? this._config.default_view : "agenda")) {
      this._anchor = startOfDay(new Date());
      setTimeout(() => this._fetchEvents(false), 0);
    }
    this._onResize = () => { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => { this._applyLayout(true); this._placeWeekBars(); }); };
    this._onVis = () => { this._keepAwake(); if (!document.hidden) this._refreshTick(); };
    window.addEventListener("resize", this._onResize);
    // #38: keep the night clock / screensaver on screen when the card is taller than the screen
    this._onAmbScroll = () => { if (this._nightOn || this._saverOn) { cancelAnimationFrame(this._ambRaf); this._ambRaf = requestAnimationFrame(() => this._ambFit()); } };
    window.addEventListener("scroll", this._onAmbScroll, { capture: true, passive: true });
    window.addEventListener("resize", this._onAmbScroll);
    if (window.ResizeObserver && !this._ro) { this._ro = new ResizeObserver(() => { if (this._gridOn()) this._onResize(); }); this._ro.observe(this); }
    document.addEventListener("visibilitychange", this._onVis);
    this._keepAwake();
    this._ambientStart();
    this._clockTimer = setInterval(() => this._clockTick(), 1000);
    this._tick = setInterval(() => {
      const k = dayKey(new Date());
      // #49: with date navigation hidden nobody can move off today, so a view left on an old day (timers paused
      // overnight in a kiosk WebView, a missed rollover…) always comes back to today
      if (this._config?.show_date_navigation === false && this._anchor && dayKey(this._anchor) !== k
          && this._view === (VIEWS.includes(this._config.default_view) ? this._config.default_view : "agenda")) {
        this._anchor = startOfDay(new Date());
        if (k === this._today) { this._fetchEvents(); this._render(); }
      }
      if (k !== this._today) {
        // Day rolled over: keep the view following "today" if it was on today.
        if (dayKey(this._anchor) === this._today) this._anchor = startOfDay(new Date());
        this._today = k;
        this._fetchEvents();
        this._fetchCountdowns();
        this._renderTodoList();
        this._fetchTodoCal();
      }
      this._render();
    }, 60 * 1000);
    // checked every minute: refresh when refresh_interval has passed – but not while the page is hidden
    // (screen off / another tab); it catches up as soon as the page is visible again (#32)
    this._lastRefresh = Date.now();
    this._refresh = setInterval(() => this._refreshTick(), 60 * 1000);
    this._startSyncTimer();
    clearInterval(this._travelTimer);
    this._travelTimer = setInterval(() => this._updateTravel(), 60 * 1000); // re-checks every minute; each place is refreshed after `refresh` minutes
    if (this._hass && this._config) {
      this._subscribeWeather();
      this._subscribeTodo();
      this._fetchEvents();
      this._fetchCountdowns();
    }
  }

  disconnectedCallback() {
    clearInterval(this._tick);
    clearInterval(this._clockTimer);
    clearInterval(this._travelTimer);
    clearInterval(this._refresh);
    clearInterval(this._syncTimer);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("scroll", this._onAmbScroll, { capture: true });
    window.removeEventListener("resize", this._onAmbScroll);
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    clearTimeout(this._ahTimer);
    document.removeEventListener("visibilitychange", this._onVis);
    if (this._wakeLock) { this._wakeLock.release().catch(() => {}); this._wakeLock = null; }
    clearTimeout(this._refetchTimer);
    this._unsubscribeWeather();
    this._unsubscribeTodo();
    this._ambientStop();
  }

  /* ----------------------------------------------------------------- to-do */
  // Uses a Home Assistant to-do entity (e.g. Local To-do). The person is stored as
  // "For: <name>" in the item's description (or a "[Name] " title prefix when the
  // list doesn't support descriptions), using the calendar's display name.

  // Each list is subscribed separately; items carry their list (_ent) and a key unique across lists (_key).
  _subscribeTodo() {
    if (!this._hass || !this.isConnected) return;
    this._todoSubs = this._todoSubs || {};
    this._todoLiveSet = this._todoLiveSet || new Set();
    for (const { entity: ent } of todoLists(this._config)) {
      if (this._todoSubs[ent]) continue;
      this._todoSubs[ent] = this._hass.connection.subscribeMessage((msg) => {
        this._todoLiveSet.add(ent);
        this._setTodoItems(ent, msg.items || [], null);
      }, { type: "todo/item/subscribe", entity_id: ent }).catch((err) => {
        console.warn("home-calendar-card: live to-do updates unavailable, polling instead", ent, err);
        this._todoLiveSet.delete(ent);
        this._loadTodos(ent);
      });
    }
  }

  _unsubscribeTodo() {
    Object.values(this._todoSubs || {}).forEach((p) => p.then((u) => u && u()).catch(() => {}));
    this._todoSubs = {};
    this._todoLiveSet = new Set();
    this._todoItems = {};
    this._todoErrs = {};
  }

  _setTodoItems(ent, items, err) {
    this._todoItems = this._todoItems || {};
    this._todoErrs = this._todoErrs || {};
    // tasks in the shared list keep their own uid; personal lists get "<list>#<uid>" so ids never clash
    const shared = ent === this._config?.todo_entity;
    this._todoItems[ent] = items.map((i) => ({ ...i, _ent: ent, _key: shared ? i.uid : `${ent}#${i.uid}` }));
    this._todoErrs[ent] = err;
    const ents = todoLists(this._config).map((l) => l.entity);
    this._todos = ents.flatMap((e) => this._todoItems[e] || []);
    this._todoError = ents.map((e) => this._todoErrs[e]).filter(Boolean).join(" · ") || null;
    this._renderTodoList();
  }

  async _loadTodos(only) {
    if (!this._hass) return;
    const ents = only ? [only] : todoLists(this._config).map((l) => l.entity);
    await Promise.all(ents.map(async (ent) => {
      try {
        const r = await this._hass.callWS({ type: "todo/item/list", entity_id: ent });
        this._setTodoItems(ent, r.items || [], null);
      } catch (e) {
        this._setTodoItems(ent, this._todoItems?.[ent] || [], `${ent}: ${e?.message || "could not load the to-do list"}`);
      }
    }));
  }

  // after a change: reload that list unless it updates live
  _todoRefresh(ent) { if (!this._todoLiveSet?.has(ent)) this._loadTodos(ent); }

  // tabs: the main to-do view (shared + personal lists) first, then each extra list (#21)
  _todoTabs() {
    const tabs = [];
    if (todoLists(this._config).some((l) => !l.tab)) tabs.push({ id: "", title: this._config.todo_title || this._t("todo"), icon: "mdi:checkbox-marked-circle-outline" });
    todoTabLists(this._config).forEach((t) => {
      if (tabs.some((x) => x.id === t.entity) || t.entity === this._config.todo_entity) return;
      const st = this._hass?.states?.[t.entity];
      tabs.push({ id: t.entity, title: t.title || st?.attributes?.friendly_name || t.entity.replace(/^todo\./, ""), icon: t.icon || st?.attributes?.icon || "mdi:format-list-checks" });
    });
    return tabs;
  }

  _curTodoTab() {
    const tabs = this._todoTabs();
    if (this._todoTab === undefined) { try { this._todoTab = localStorage.getItem("hcc-todo-tab") ?? ""; } catch (e) { this._todoTab = ""; } }
    return tabs.find((t) => t.id === this._todoTab) || tabs[0] || { id: "" };
  }

  // items of one tab: the main view, or a single extra list
  _todoInTab(raw, tab) { return tab.id ? raw._ent === tab.id : !this._todoTabs().some((t) => t.id && t.id === raw._ent); }

  _todoLists() {
    return todoLists(this._config).filter((l) => !l.tab).map((l) => ({ entity: l.entity, cal: l.cal ? this._calendars.find((c) => c.entity === l.cal) || null : null }));
  }

  // where a new task for this person goes: their own list, or the shared list with "For: <name>"
  _todoTarget(who) {
    const tab = this._curTodoTab();
    if (tab.id) return { ent: tab.id, name: "" };
    const lists = this._todoLists();
    const own = who && lists.find((l) => l.cal?.entity === who);
    if (own) return { ent: own.entity, name: "" };
    const shared = lists.find((l) => !l.cal);
    if (!shared) return null;
    const cal = this._todoPeople().find((c) => c.entity === who);
    return { ent: shared.entity, name: cal ? this._calName(cal) : "" };
  }

  _todoRaw(key) { return (this._todos || []).find((i) => (i._key || i.uid) === key); }

  _todoPeople() { return this._calendars.filter((c) => c.type === "events"); }

  _parseTodo(it) {
    let summary = it.summary || "";
    let who = null;
    const pre = summary.match(/^\[([^\]]+)\]\s*/);
    if (pre) { who = pre[1].trim(); summary = summary.slice(pre[0].length); }
    const d = String(it.description || "").match(/^\s*For:\s*(.+?)\s*$/mi);
    if (d) who = d[1];
    let cal = who ? this._todoPeople().find((c) => this._calName(c).toLowerCase() === who.toLowerCase()) : null;
    // a task in a person's own list always belongs to that person (#20)
    const owner = it._ent ? this._todoLists().find((l) => l.entity === it._ent)?.cal : null;
    if (owner) { cal = owner; who = this._calName(owner); }
    const timed = !!(it.due && String(it.due).length > 10);
    const due = it.due ? (timed ? new Date(it.due) : parseDate(it.due)) : null;
    // "Done by: Dom (2026-10-12 14:30)" is written by this card when a task is ticked
    const db = String(it.description || "").match(DONE_BY_RE);
    let completedAt = it.completed ? new Date(it.completed) : null;
    if (!completedAt && db?.[2]) completedAt = new Date(`${db[2]}T${db[3] || "12:00"}`);
    if (completedAt && isNaN(completedAt)) completedAt = null;
    const inTab = !!it._ent && todoTabLists(this._config).some((t) => t.entity === it._ent) && it._ent !== this._config.todo_entity;
    return { raw: it, uid: it._key || it.uid, ent: it._ent, own: !!owner || inTab, tabList: inTab, summary, who, cal, due, timed, done: it.status === "completed", doneBy: db ? db[1] : null, completedAt };
  }

  _todoOpts() {
    const c = this._config;
    const days = Number(c.todo_days_ahead);
    const cdays = Number(c.todo_completed_days);
    return {
      groupBy: c.todo_group_by === "due" ? "due" : "person",
      daysAhead: days > 0 ? days : (c.todo_calendar ? 7 : 0), // 0 = no limit
      calendar: c.todo_calendar || "",
      showCompleted: c.todo_show_completed === true,
      completedDays: cdays > 0 ? cdays : 7,
      recordDoneBy: c.todo_record_done_by !== false,
      showEmpty: c.todo_show_empty !== false, // people with their own list keep their group even when it's empty (#20)
    };
  }

  // Future repeats of recurring chores, read from a calendar (e.g. Chore Calendar). Shown read-only.
  async _fetchTodoCal() {
    const { calendar, daysAhead } = this._todoOpts();
    if (!calendar || !this._hass?.states[calendar]) { this._todoCal = []; return; }
    const start = startOfDay(new Date());
    const end = addDays(start, (daysAhead || 7) + 1);
    try {
      const res = await this._hass.callApi("GET",
        `calendars/${calendar}?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`);
      this._todoCal = (res || []).map((e) => {
        const allDay = !!(e.start && e.start.date);
        const st = allDay ? parseDate(e.start.date) : new Date(e.start?.dateTime || e.start);
        return { uid: `cal:${e.uid || ""}:${st.getTime()}`, summary: e.summary || "", due: st, timed: !allDay, upcoming: true, description: e.description || "" };
      }).filter((e) => e.summary && !isNaN(e.due));
    } catch (e) {
      console.warn("home-calendar-card: could not read todo_calendar", calendar, e);
      this._todoCal = [];
    }
    this._renderTodoList();
  }

  _buildTodo() {
    const box = this._todoBox;
    if (!box) return;
    const tabs = this._todoTabs();
    if (!tabs.length) { box.hidden = true; box.innerHTML = ""; this._todoKey = null; return; }
    const tab = this._curTodoTab();
    // an extra list's tab adds straight to that list, with no person buttons
    const lists = tab.id ? [{ entity: tab.id, cal: null }] : this._todoLists();
    const shared = !tab.id && lists.some((l) => !l.cal);
    // people you can add a task for: everyone with the shared list, otherwise those with their own list
    const people = tab.id ? [] : this._todoPeople().filter((c) => shared || lists.some((l) => l.cal === c));
    const o = this._todoOpts();
    const key = JSON.stringify([tab.id, tabs.map((t) => [t.id, t.title, t.icon]), lists.map((l) => [l.entity, l.cal?.entity, this._features(l.entity)]), this._config.todo_title, this._config.todo_autohide, this._config.allow_add_tasks, o, people.map((c) => [c.entity, this._calName(c), c.color])]);
    if (key === this._todoKey) return;
    this._todoKey = key;
    box.hidden = false;
    if (!tab.id && (this._todoWho === undefined || (this._todoWho && !people.some((c) => c.entity === this._todoWho)) || (!shared && !this._todoWho))) {
      this._todoWho = people[0]?.entity || "";
    }
    const can = (bits) => lists.some((l) => !this._hass || !this._hass.states[l.entity] || (this._features(l.entity) & bits));
    const canDue = can(16 | 32);
    const canAdd = this._config.allow_add_tasks !== false && can(1);
    const chip = (entity, label, color, av) => `<button type="button" class="chip ${this._todoWho === entity ? "sel" : ""}" style="--c:${esc(color)}" data-action="todo-who" data-entity="${esc(entity)}">${av || `<span class="dot"></span>`}${esc(label)}</button>`;
    box.innerHTML = `
      <div class="todo-head" ${this._todoAutohide() ? `data-action="todo-toggle" role="button" title="${esc(this._t("todo_toggle"))}"` : ""}>
        ${tabs.length > 1 ? `<div class="todo-tabs" role="tablist">${tabs.map((t) => `<button type="button" role="tab" class="todo-tab ${t.id === tab.id ? "sel" : ""}" aria-selected="${t.id === tab.id}" data-action="todo-tab" data-tab="${esc(t.id)}" title="${esc(t.title)}"><ha-icon icon="${esc(t.icon)}"></ha-icon><span class="tab-tx">${esc(t.title)}</span><span class="n" data-n="${esc(t.id)}"></span></button>`).join("")}</div>
        <span class="todo-title tab-title">${esc(tab.title)}</span>` : `<ha-icon icon="${esc(tab.icon || "mdi:checkbox-marked-circle-outline")}"></ha-icon>
        <span class="todo-title">${esc(tab.title || this._config.todo_title || this._t("todo"))}</span>`}
        <span class="todo-count"></span>
        ${this._todoAutohide() ? `<ha-icon class="todo-chev" icon="mdi:chevron-down"></ha-icon>` : ""}
        <button class="todo-x" data-action="todo-pop" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      <div class="todo-err"></div>
      <div class="todo-list"></div>
      ${canAdd ? `<form class="todo-add" autocomplete="off">
        <div class="todo-row">
          <input class="inp" id="t-text" placeholder="${esc(this._t("add_task"))}" enterkeyhint="done">
          ${canDue ? `<input class="inp" type="date" id="t-due" title="${esc(this._t("due"))}">` : ""}
          <button class="t-addbtn" type="submit" title="${esc(this._t("add_task_btn"))}"><ha-icon icon="mdi:plus"></ha-icon></button>
        </div>
        <div class="t-who" ${people.length || shared ? "" : "hidden"}>
          ${people.map((c) => chip(c.entity, this._calName(c), c.color, this._avatar(c, "sm"))).join("")}
          ${shared ? chip("", this._t("everyone"), "var(--hcc-accent)", `<ha-icon class="t-all" icon="mdi:account-group"></ha-icon>`) : ""}
        </div>
      </form>` : ""}`;
    const form = box.querySelector(".todo-add");
    if (form) {
      form.addEventListener("submit", (e) => { e.preventDefault(); this._addTodo(); });
      form.addEventListener("keydown", (e) => e.stopPropagation()); // don't trigger HA shortcuts while typing
    }
    this._applyTodoState();
    this._renderTodoList();
    this._fetchTodoCal();
  }

  // Auto-hide: seconds of inactivity before the list folds away (0 = off).
  _todoAutohide() {
    if (this._gridOn?.()) return 0; // the Layout designer uses a pop-up instead (see _todoPopup)
    const a = this._config?.todo_autohide;
    if (a === true) return 30;
    const n = Number(a);
    return n > 0 ? n : 0;
  }

  _applyTodoState() {
    const box = this._todoBox;
    if (!box) return;
    const auto = this._todoAutohide();
    if (!auto) this._todoOpen = true;
    else if (!this._todoAutoPrev) this._todoOpen = false; // auto-hide just switched on: start folded
    this._todoAutoPrev = auto;
    box.classList.toggle("autohide", !!auto);
    box.classList.toggle("collapsed", !!auto && !this._todoOpen);
  }

  // Layout designer: a to-do block set to Auto-hide becomes a pop-up opened from a small button.
  _todoPopup() { return !!this._todoPopMode; }

  _todoPopSecs() {
    const a = this._config?.todo_autohide;
    const n = a === true ? 30 : Number(a);
    return n > 0 ? n : 30;
  }

  _setTodoPop(open) {
    this._todoPopOpen = !!open;
    this._todoBox?.classList.toggle("pop-open", this._todoPopOpen);
    this.shadowRoot.querySelector(".todo-fab")?.classList.toggle("on", this._todoPopOpen);
    clearTimeout(this._todoHideTimer);
    if (open) this._todoActivity();
  }

  _todoActivity() {
    if (this._todoPopup()) {
      clearTimeout(this._todoHideTimer);
      if (!this._todoPopOpen) return;
      this._todoHideTimer = setTimeout(() => {
        const t = this._todoBox?.querySelector("#t-text");
        if (t && (t.value || this.shadowRoot.activeElement === t) || this._dlg?.open) { this._todoActivity(); return; }
        this._setTodoPop(false);
      }, this._todoPopSecs() * 1000);
      return;
    }
    const auto = this._todoAutohide();
    clearTimeout(this._todoHideTimer);
    if (!auto || !this._todoOpen) return;
    this._todoHideTimer = setTimeout(() => {
      const t = this._todoBox?.querySelector("#t-text");
      // don't fold away while someone is typing a task
      if (t && (t.value || this.shadowRoot.activeElement === t)) { this._todoActivity(); return; }
      this._todoOpen = false;
      this._applyTodoState();
    }, auto * 1000);
  }

  _dueChip(t, upcoming = false) {
    if (!t.due) return "";
    const n = Math.round((startOfDay(t.due) - startOfDay(new Date())) / 864e5);
    const date = this._fmt({ weekday: "short", day: "numeric", month: "short" }).format(t.due);
    let label = n === 0 ? this._t("today") : n === 1 ? this._t("tomorrow") : n === -1 ? this._t("yesterday") : date;
    if (t.timed) label += ` ${this._time(t.due)}`;
    const cls = !upcoming && (n < 0 || (t.timed && t.due < new Date())) ? "overdue" : n === 0 ? "due-today" : "";
    return `<span class="due ${cls}" title="${esc(date)}"><ha-icon icon="${cls === "overdue" ? "mdi:alert-circle-outline" : "mdi:calendar-blank-outline"}"></ha-icon>${esc(label)}</span>`;
  }

  _todoRow(t, showWho, dateInHeading = false) {
    // when the group heading already says the day, only show a time (if any)
    const chip = (up) => (!dateInHeading ? this._dueChip(t, up)
      : t.timed ? `<span class="due ${!up && t.due < new Date() ? "overdue" : ""}"><ha-icon icon="mdi:clock-outline"></ha-icon>${esc(this._time(t.due))}</span>` : "");
    const who = showWho && (t.cal || t.who)
      ? `<span class="ti-who" style="--c:${esc(t.cal?.color || "var(--hcc-accent)")}">${t.cal ? this._avatar(t.cal, "sm") : ""}${esc(t.cal ? this._calName(t.cal) : t.who)}</span>` : "";
    if (t.upcoming) {
      return `<div class="ti upcoming" title="${esc(this._t("upcoming_hint"))}">
        <span class="tick ghost"><ha-icon icon="mdi:calendar-clock"></ha-icon></span>
        <span class="ti-text">${esc(t.summary)}</span>${who}${chip(true)}
      </div>`;
    }
    return `<div class="ti" data-uid="${esc(t.uid)}">
      <button class="tick" data-action="todo-done" data-uid="${esc(t.uid)}" title="${esc(this._t("mark_done"))}"><ha-icon icon="mdi:check"></ha-icon></button>
      <span class="ti-text" ${this._todoCanEdit(t.ent) ? `data-action="todo-edit" data-uid="${esc(t.uid)}" role="button" title="${esc(this._t("edit_task"))}"` : ""}>${esc(t.summary)}</span>${who}${chip(false)}
    </div>`;
  }

  // Edit / delete tasks (#12). Needs the to-do integration to support updating (4) or deleting (2) items.
  _todoCanEdit(ent) {
    return this._config.allow_edit_tasks !== false && !!(this._features(ent) & (2 | 4));
  }

  _openTodoEdit(uid) {
    const raw = this._todoRaw(uid);
    if (!raw) return;
    const ent = raw._ent;
    const t = this._parseTodo(raw);
    const feats = this._features(ent);
    const canUpd = !!(feats & 4);
    const canDel = !!(feats & 2) && this._config.allow_delete_tasks !== false;
    const canDate = canUpd && !!(feats & (16 | 32));
    const canTime = canUpd && !!(feats & 32);
    const people = this._todoPeople();
    this._editTodo = { uid, ent, raw, t, who: t.cal ? t.cal.entity : t.who ? `name:${t.who}` : "" };
    const chip = (key, label, color, av) => `<button type="button" class="chip ${this._editTodo.who === key ? "sel" : ""}" style="--c:${esc(color)}" data-action="todo-edit-who" data-key="${esc(key)}">${av || `<span class="dot"></span>`}${esc(label)}</button>`;
    const extra = t.who && !t.cal ? chip(`name:${t.who}`, t.who, "var(--hcc-accent)") : "";
    this._openDialog(`
      <div class="dlg-head">
        <div class="dlg-title">${esc(this._t("edit_task"))}</div>
        <button class="icon" data-action="close" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      <div class="dlg-body form tform">
        <input id="te-title" class="inp" value="${esc(t.summary)}" ${canUpd ? "" : "disabled"} autocomplete="off" placeholder="${esc(this._t("add_task"))}">
        ${canDate ? `<div class="dt"><span class="lbl">${esc(this._t("due"))}</span>
          <input class="inp" type="date" id="te-date" value="${t.due ? dayKey(t.due) : ""}">
          ${canTime ? `<input class="inp" type="time" id="te-time" value="${t.due && t.timed ? timeKey(t.due) : ""}">` : ""}</div>` : ""}
        ${canUpd && people.length && !t.own ? `<div><div class="lbl">${esc(this._t("task_for"))}</div><div class="cal-pick">
          ${people.map((c) => chip(c.entity, this._calName(c), c.color, this._avatar(c, "sm"))).join("")}${extra}
          ${chip("", this._t("everyone"), "var(--hcc-accent)", `<ha-icon class="t-all" icon="mdi:account-group"></ha-icon>`)}
        </div></div>` : ""}
        <div class="f-err"></div>
      </div>
      <div class="dlg-foot">
        ${canDel ? `<button class="btn danger" data-action="todo-delete"><ha-icon icon="mdi:delete-outline"></ha-icon><span>${esc(this._t("delete"))}</span></button>` : ""}
        <span class="sp"></span>
        <button class="btn" data-action="close">${esc(this._t("cancel"))}</button>
        ${canUpd ? `<button class="btn primary" data-action="todo-save">${esc(this._t("save"))}</button>` : ""}
      </div>`);
    const inp = this._q("#te-title");
    inp?.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") this._saveTodoEdit(); });
  }

  async _saveTodoEdit() {
    const ed = this._editTodo;
    if (!ed) return;
    const ent = ed.ent;
    const feats = this._features(ent);
    const title = this._q("#te-title")?.value.trim();
    if (!title) { this._setFormError(this._t("err_title")); return; }
    const data = { item: ed.raw.uid };
    // person: "For: Name" in the notes when the list supports notes, otherwise a "[Name] " title prefix
    const cal = this._todoPeople().find((c) => c.entity === ed.who);
    const name = cal ? this._calName(cal) : ed.who.startsWith("name:") ? ed.who.slice(5) : "";
    let summary = title;
    if (ed.t.own) { /* a person's own list: no "For:" needed */ }
    else if (feats & 64) {
      const base = String(ed.raw.description || "").replace(/^\s*For:.*$\n?/gmi, "").trim();
      const desc = [name ? `For: ${name}` : "", base].filter(Boolean).join("\n");
      if (desc !== String(ed.raw.description || "").trim()) data.description = desc;
    } else if (name) summary = `[${name}] ${title}`;
    if (summary !== ed.raw.summary) data.rename = summary;
    const d = this._q("#te-date")?.value || "";
    const tm = this._q("#te-time")?.value || "";
    if (this._q("#te-date")) {
      const old = ed.raw.due ? String(ed.raw.due) : "";
      if (d && tm) { const v = `${d} ${tm}:00`; if (!old.startsWith(`${d}T${tm}`) && old !== v) data.due_datetime = v; }
      else if (d) { if (old !== d) data.due_date = d; }
      else if (old) data.due_date = null; // cleared
    }
    if (Object.keys(data).length === 1) { this._closeDialog(); return; }
    const btn = this._q('[data-action="todo-save"]');
    if (btn) { btn.disabled = true; btn.textContent = this._t("saving"); }
    try {
      await this._hass.callService("todo", "update_item", data, { entity_id: ent });
      this._closeDialog();
      this._toast(this._t("saved", { t: title }));
      this._todoRefresh(ent);
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = this._t("save"); }
      this._setFormError(e?.message || this._t("err_task_upd"));
    }
  }

  async _deleteTodo() {
    const ed = this._editTodo;
    if (!ed) return;
    const ent = ed.ent;
    try {
      await this._hass.callService("todo", "remove_item", { item: [ed.raw.uid] }, { entity_id: ent });
      this._closeDialog();
      const raw = ed.raw;
      this._notify(this._t("deleted", { t: ed.t.summary }), { text: this._t("undo"), action: () => this._todoUndo(ed.uid, raw, true) });
      this._todoRefresh(ent);
    } catch (e) { this._setFormError(e?.message || this._t("err_task_upd")); }
  }

  _renderTodoList() {
    const box = this._todoBox;
    const list = box?.querySelector(".todo-list");
    if (!list) return;
    box.querySelector(".todo-err").textContent = this._todoError || "";
    this._pendingDone = this._pendingDone || new Set();
    const o = this._todoOpts();
    const today = startOfDay(new Date());
    const horizon = o.daysAhead ? addDays(today, o.daysAhead + 1) : null;
    const tab = this._curTodoTab();
    const allTabs = (this._todos || []).map((i) => this._parseTodo(i));
    const all = allTabs.filter((t) => this._todoInTab(t.raw, tab));
    const inWindow = (t) => !horizon || !t.due || t.due < horizon;
    const items = all.filter((t) => !t.done && !this._pendingDone.has(t.uid) && inWindow(t));
    const norm = (x) => String(x || "").trim().toLowerCase();
    // future repeats from the linked calendar – skip the ones already present as a real task on that day
    const upcoming = (tab.id ? [] : this._todoCal || [])
      .map((e) => ({ ...e, ...this._parseTodo({ summary: e.summary, description: e.description, due: null }), due: e.due, timed: e.timed, upcoming: true, uid: e.uid }))
      .filter((e) => e.due >= today && inWindow(e)
        && !all.some((t) => norm(t.summary) === norm(e.summary) && t.due && sameDay(t.due, e.due)
          && (!t.done || (t.completedAt && sameDay(t.completedAt, new Date())))));
    const sort = (a, b) => ((a.due ? a.due.getTime() : Infinity) - (b.due ? b.due.getTime() : Infinity)) || (a.upcoming - b.upcoming) || a.summary.localeCompare(b.summary);
    let groups = [];
    if (o.groupBy === "due") {
      const by = new Map();
      const put = (k, g, t) => { if (!by.has(k)) by.set(k, { ...g, items: [] }); by.get(k).items.push(t); };
      [...items, ...upcoming].forEach((t) => {
        if (!t.due) return put("z", { name: this._t("tg_nodate"), icon: "mdi:calendar-blank-outline", order: 9e15 }, t);
        const n = Math.round((startOfDay(t.due) - today) / 864e5);
        if (n < 0 || (t.timed && t.due < new Date() && !t.upcoming)) return put("o", { name: this._t("tg_overdue"), icon: "mdi:alert-circle-outline", cls: "overdue", order: -1 }, t);
        if (n === 0) return put("t", { name: this._t("today"), icon: "mdi:calendar-today", cls: "today", order: 0 }, t);
        if (n === 1) return put("m", { name: this._t("tomorrow"), icon: "mdi:calendar-arrow-right", order: 1 }, t);
        put(`d${n}`, { name: this._fmt({ weekday: "long", day: "numeric", month: "short" }).format(t.due), icon: "mdi:calendar", order: n }, t);
      });
      groups = [...by.values()].sort((a, b) => a.order - b.order);
    } else if (tab.id) {
      // an extra list (e.g. shopping) is a plain checklist
      groups = [{ name: tab.title, plain: true, items }];
    } else {
      groups = this._todoPeople().map((c) => ({ name: this._calName(c), cal: c, items: items.filter((t) => t.cal === c) }));
      const loose = {};
      const EVERY = "\u0000everyone";
      items.filter((t) => !t.cal).forEach((t) => { const k = t.who || EVERY; (loose[k] = loose[k] || []).push(t); });
      Object.entries(loose).sort(([a], [b]) => (a === EVERY) - (b === EVERY) || a.localeCompare(b))
        .forEach(([name, its]) => groups.push({ name: name === EVERY ? this._t("everyone") : name, every: name === EVERY, cal: null, items: its }));
      if (upcoming.length) groups.push({ name: this._t("tg_upcoming"), icon: "mdi:calendar-clock", upcomingGroup: true, items: upcoming });
    }
    box.querySelector(".todo-count").textContent = items.length ? String(items.length) : "";
    // open tasks per tab, for the tab buttons; the pop-up button counts every list
    const openIn = (tb) => allTabs.filter((t) => !t.done && !this._pendingDone.has(t.uid) && inWindow(t) && this._todoInTab(t.raw, tb)).length;
    let total = 0;
    this._todoTabs().forEach((tb) => {
      const n = tb.id === tab.id ? items.length : openIn(tb);
      total += n;
      const el = box.querySelector(`.todo-tab .n[data-n="${CSS.escape(tb.id)}"]`);
      if (el) el.textContent = n ? String(n) : "";
    });
    const fabN = this.shadowRoot.querySelector(".todo-fab .n");
    if (fabN) fabN.textContent = total ? String(total) : "";
    const ownLists = new Set(this._todoLists().filter((l) => l.cal).map((l) => l.cal));
    const keepEmpty = (g) => o.groupBy !== "due" && o.showEmpty && g.cal && ownLists.has(g.cal);
    const shown = groups.filter((g) => g.items.length || keepEmpty(g));
    const due = o.groupBy === "due";
    let html = shown.length ? shown.map((g) => {
      const color = g.cal?.color || (g.cls === "overdue" ? "var(--error-color, #db4437)" : "var(--hcc-accent)");
      const av = g.cal ? this._avatar(g.cal, "sm") : "";
      const head = av || (g.every ? `<ha-icon class="t-all" icon="mdi:account-group"></ha-icon>` : g.icon ? `<ha-icon class="t-all" icon="${g.icon}"></ha-icon>` : `<span class="dot"></span>`);
      return `<div class="tg ${g.cls || ""} ${g.upcomingGroup ? "upcoming-group" : ""} ${g.plain ? "plain" : ""}" style="--c:${esc(color)}">
        ${g.plain ? "" : `<div class="tg-head">${head}<span class="tg-name">${esc(g.name)}</span><span class="tg-n">${g.items.length || ""}</span></div>`}
        ${g.items.length ? g.items.sort(sort).map((t) => this._todoRow(t, due || g.upcomingGroup, due && g.cls !== "overdue")).join("")
          : `<div class="tg-empty"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${esc(this._t("tg_empty"))}</div>`}
      </div>`;
    }).join("") : `<div class="todo-empty"><ha-icon icon="mdi:party-popper"></ha-icon>${esc(this._t("all_done"))}</div>`;

    // recently completed
    if (o.showCompleted) {
      const since = addDays(today, -(o.completedDays - 1));
      const doneAll = all.filter((t) => t.done);
      const dated = doneAll.filter((t) => t.completedAt && t.completedAt >= since).sort((a, b) => b.completedAt - a.completedAt);
      const undated = doneAll.filter((t) => !t.completedAt).slice(-10).reverse(); // no timestamp: show the last few
      const done = [...dated, ...undated];
      if (done.length) {
        const open = !!this._doneOpen;
        html += `<div class="tg done-group ${open ? "open" : ""}" style="--c:var(--hcc-muted)">
          <button class="tg-head done-head" data-action="todo-done-toggle"><ha-icon class="t-all" icon="mdi:check-all"></ha-icon>
            <span class="tg-name">${esc(this._t("done_section"))}</span><span class="tg-n">${done.length}</span><ha-icon class="done-chev" icon="mdi:chevron-down"></ha-icon></button>
          ${open ? done.map((t) => {
            const when = t.completedAt ? (sameDay(t.completedAt, new Date()) ? this._t("today") : sameDay(t.completedAt, addDays(new Date(), -1)) ? this._t("yesterday")
              : this._fmt({ weekday: "short", day: "numeric", month: "short" }).format(t.completedAt)) : "";
            const meta = [when, t.doneBy].filter(Boolean).join(" · ");
            const who = t.cal || t.who ? `<span class="ti-who" style="--c:${esc(t.cal?.color || "var(--hcc-accent)")}">${t.cal ? this._avatar(t.cal, "sm") : ""}${esc(t.cal ? this._calName(t.cal) : t.who)}</span>` : "";
            return `<div class="ti is-done" data-uid="${esc(t.uid)}">
              <button class="tick on" data-action="todo-undone" data-uid="${esc(t.uid)}" title="${esc(this._t("undo_done"))}"><ha-icon icon="mdi:check"></ha-icon></button>
              <span class="ti-text">${esc(t.summary)}</span>${who}${meta ? `<span class="done-meta">${esc(meta)}</span>` : ""}
            </div>`;
          }).join("") : ""}
        </div>`;
      }
    }
    list.innerHTML = html;
  }

  async _addTodo() {
    const box = this._todoBox;
    const input = box.querySelector("#t-text");
    const dueInp = box.querySelector("#t-due");
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const tg = this._todoTarget(this._todoWho);
    if (!tg) return;
    const { ent, name } = tg;
    const feats = this._features(ent);
    const data = { item: text };
    if (name) {
      if (feats & 64) data.description = `For: ${name}`;
      else data.item = `[${name}] ${text}`;
    }
    if (dueInp?.value) data.due_date = dueInp.value;
    const btn = box.querySelector(".t-addbtn");
    btn.disabled = true;
    try {
      await this._hass.callService("todo", "add_item", data, { entity_id: ent });
      input.value = "";
      if (dueInp) dueInp.value = "";
      input.focus();
      this._todoRefresh(ent);
    } catch (e) {
      box.querySelector(".todo-err").textContent = e?.message || this._t("err_task_add");
    }
    btn.disabled = false;
  }

  async _todoDone(uid) {
    const raw = this._todoRaw(uid);
    if (!raw) return;
    const ent = raw._ent;
    const t = this._parseTodo(raw);
    const row = [...this._todoBox.querySelectorAll(".ti")].find((r) => r.dataset.uid === uid);
    row?.classList.add("done");
    this._pendingDone = this._pendingDone || new Set();
    this._pendingDone.add(uid);
    setTimeout(() => this._renderTodoList(), 550);
    const remove = this._config.todo_on_done === "remove";
    try {
      if (remove) await this._hass.callService("todo", "remove_item", { item: [raw.uid] }, { entity_id: ent });
      else {
        const data = { item: raw.uid, status: "completed" };
        const user = this._hass.user?.name;
        if (user && this._todoOpts().recordDoneBy && (this._features(ent) & 64)) {
          const n = new Date();
          const base = String(raw.description || "").replace(DONE_BY_LINE_RE, "").trim();
          data.description = `${base ? `${base}\n` : ""}Done by: ${user} (${dayKey(n)} ${timeKey(n)})`;
        }
        await this._hass.callService("todo", "update_item", data, { entity_id: ent });
      }
      this._notify(this._t("done", { t: t.summary }), { text: this._t("undo"), action: () => this._todoUndo(uid, raw, remove) });
      this._todoRefresh(ent);
    } catch (e) {
      this._pendingDone.delete(uid);
      this._renderTodoList();
      this._toast(e?.message || this._t("err_task_upd"));
    }
  }

  // Un-tick a task from the Done section
  async _todoUndone(uid) {
    const raw = this._todoRaw(uid);
    if (!raw) return;
    const ent = raw._ent;
    this._pendingDone?.delete(uid);
    const data = { item: raw.uid, status: "needs_action" };
    if ((this._features(ent) & 64) && raw.description) data.description = String(raw.description).replace(DONE_BY_LINE_RE, "").trim();
    try {
      await this._hass.callService("todo", "update_item", data, { entity_id: ent });
      this._todoRefresh(ent);
    } catch (e) { this._toast(e?.message || this._t("err_task_upd")); }
  }

  async _todoUndo(uid, raw, removed) {
    const ent = raw._ent || this._config.todo_entity;
    try {
      if (removed) {
        const data = { item: raw.summary };
        if (raw.description) data.description = raw.description;
        if (raw.due) data[String(raw.due).length > 10 ? "due_datetime" : "due_date"] = raw.due;
        await this._hass.callService("todo", "add_item", data, { entity_id: ent });
      } else {
        const data = { item: raw.uid, status: "needs_action" };
        if ((this._features(ent) & 64) && raw.description != null) data.description = String(raw.description).replace(DONE_BY_LINE_RE, "").trim();
        await this._hass.callService("todo", "update_item", data, { entity_id: ent });
      }
    } catch (e) { this._toast(e?.message || this._t("err_undo")); }
    this._pendingDone.delete(uid);
    if (!this._todoLiveSet?.has(ent)) this._loadTodos(ent); else this._renderTodoList();
  }

  /* ------------------------------------------------------------------ data */

  _scheduleRefetch() {
    clearTimeout(this._refetchTimer);
    this._refetchTimer = setTimeout(() => this._fetchEvents(), 1500);
  }

  _startOfWeek(d) {
    const fd = { sunday: 0, monday: 1, saturday: 6 }[String(this._config.first_day_of_week).toLowerCase()] ?? 1;
    const x = startOfDay(d);
    return addDays(x, -((x.getDay() - fd + 7) % 7));
  }

  _range() {
    const a = this._anchor;
    if (this._view === "year") {
      // a calendar year, or 12 months from the shown month with year_start: month (#25)
      // year_start: january | month (next 12 months) | half (#34: this half-year and the next – Jul–Jun or Jan–Dec)
      const ys = this._config.year_start;
      const start = ys === "month" ? new Date(a.getFullYear(), a.getMonth(), 1)
        : ys === "half" ? new Date(a.getFullYear(), a.getMonth() < 6 ? 0 : 6, 1) : new Date(a.getFullYear(), 0, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 12, 1);
      return { start, end, days: Math.round((end - start) / 864e5) };
    }
    if (this._view === "month" && this._monthWeeks()) {
      // month_weeks: a rolling grid of N weeks from the week start, or from today / the shown day with month_start: today
      const n = this._monthWeeks() * 7;
      const start = this._config.month_start === "today" ? startOfDay(a) : this._startOfWeek(a);
      return { start, end: addDays(start, n), days: n };
    }
    if (this._view === "month") {
      const first = new Date(a.getFullYear(), a.getMonth(), 1);
      const start = this._startOfWeek(first);
      const daysInMonth = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
      const lead = Math.round((first - start) / 864e5);
      const days = Math.ceil((lead + daysInMonth) / 7) * 7;
      return { start, end: addDays(start, days), days };
    }
    if (this._view === "planner") {
      // planner_days (default 7) starting at the week start, or at today / the shown day with planner_start: today (#13)
      const n = this._plannerDays();
      const start = this._config.planner_start === "today" ? startOfDay(a) : this._startOfWeek(a);
      return { start, end: addDays(start, n), days: n };
    }
    if (this._view === "week") {
      // week_start: today shows 7 days from today / the shown day instead of the calendar week
      const start = this._config.week_start === "today" ? startOfDay(a) : this._startOfWeek(a);
      return { start, end: addDays(start, 7), days: 7 };
    }
    const n = Math.max(1, Number(this._config.days_to_show) || 7);
    return { start: a, end: addDays(a, n), days: n };
  }

  // #32: the visual editor calls setConfig on every keystroke. Re-read calendars only when something that
  // affects them changed, and only once typing pauses; countdowns only when a countdown setting changed.
  _configFetch() {
    const c = this._config;
    const cals = JSON.stringify(this._calendars.map((x) => [x.entity, x._incl, x._excl, x._matchIn, x.exclude_all_day, x.type, x.etype, x.title_person, x.private]));
    const evKey = JSON.stringify([cals, c.title_persons, c.event_types, c.days_to_show, c.default_view, c.month_weeks, c.month_start, c.week_start, c.planner_days, c.planner_start, c.year_start, c.first_day_of_week, (this._calendars || []).map((x) => x.year_view)]);
    const cdKey = JSON.stringify([cals, c.countdowns, c.countdown_days, c.countdown_scan_days, c.event_types, c.max_countdowns, c.show_countdowns]);
    const first = this._evKey === undefined;
    const evChanged = evKey !== this._evKey;
    const cdChanged = cdKey !== this._cdKey;
    this._evKey = evKey; this._cdKey = cdKey;
    clearTimeout(this._cfgFetchTimer);
    if (first) { this._fetchEvents(); this._fetchCountdowns(); return; }
    if (!evChanged && !cdChanged) return;
    this._cfgFetchTimer = setTimeout(() => {
      if (evChanged) this._fetchEvents();
      if (cdChanged) this._fetchCountdowns(true);
    }, 800);
  }

  // #32: read calendars through a small queue – at most 2 requests to Home Assistant at a time,
  // so a dashboard with many (or heavy, repeating-event) calendars never hits HA with a burst.
  _calGet(ent, start, end) {
    const run = () => this._hass.callApi("GET", `calendars/${ent}?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`);
    this._calQ = this._calQ || { active: 0, wait: [] };
    const q = this._calQ;
    return new Promise((resolve, reject) => {
      const go = () => {
        q.active++;
        run().then(resolve, reject).finally(() => { q.active--; const next = q.wait.shift(); if (next) next(); });
      };
      if (q.active < 2) go(); else q.wait.push(go);
    });
  }

  // force = false (switching views, ‹ ›, Today): reuse events already loaded when they cover the new range,
  // instead of asking Home Assistant again (#32). Refreshes, changes and ⟳ always fetch.
  async _fetchEvents(force = true) {
    if (!this._hass || !this._config) return;
    const { start, end } = this._range();
    // Year view: only the calendars shown there (#32 – a year of every calendar is heavy)
    const cals = this._view === "year" ? this._calendars.filter((c) => this._yearCal(c)) : this._calendars;
    const ents = [...new Set(cals.map((c) => c.entity))];
    const L = this._loaded;
    if (!force && L && start >= L.start && end <= L.end && ents.every((e) => L.ents.has(e)) && Date.now() - L.at < this._refreshMs()) {
      this._render();
      return;
    }
    const id = ++this._fetchId;
    this._loading = true;
    this._render();
    const errors = [];
    const once = {}; // one request per calendar, even when it's listed several times (one entry per person)
    const lists = await Promise.all(cals.map(async (cal) => {
      if (!this._hass.states[cal.entity]) { errors.push(`${cal.entity} not found`); return []; }
      try {
        once[cal.entity] = once[cal.entity] || this._calGet(cal.entity, start, end);
        const res = await once[cal.entity];
        return (res || []).filter((e) => this._keep(e, cal)).map((e) => this._normalize(e, cal));
      } catch (e) {
        errors.push(`${cal.entity}: ${e?.body?.message || e?.message || "could not load events"}`);
        return [];
      }
    }));
    if (id !== this._fetchId) return; // a newer fetch superseded this one
    this._loaded = errors.length ? null : { start, end, ents: new Set(ents), at: Date.now() };
    this._events = lists.flat().sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start) || a.summary.localeCompare(b.summary));
    this._error = errors.length ? errors.join(" · ") : null;
    this._loading = false;
    this._render();
    this._updateTravel();
  }

  /* --------------------------------------------------------- travel time (#10) */
  // Live drive time to upcoming events with a location, from Home Assistant's Waze Travel Time integration
  // (action waze_travel_time.get_travel_times). Results are cached per location and refreshed every few minutes.
  _travelCfg() {
    const v = this._config?.travel_time;
    if (!v) return null;
    const o = v === true ? {} : typeof v === "object" ? v : null;
    if (!o || o.enabled === false) return null;
    const country = String(this._hass?.config?.country || "").toUpperCase();
    const autoRegion = country === "US" ? "us" : country === "CA" || country === "MX" ? "na" : country === "IL" ? "il" : ["AU", "NZ"].includes(country) ? "au" : "eu";
    return {
      origin: o.origin || "zone.home",
      region: ["us", "na", "eu", "il", "au"].includes(o.region) ? o.region : autoRegion,
      vehicle_type: ["car", "taxi", "motorcycle"].includes(o.vehicle_type) ? o.vehicle_type : "car",
      units: ["metric", "imperial"].includes(o.units) ? o.units : this._hass?.config?.unit_system?.length === "mi" ? "imperial" : "metric",
      hours: clampInt(o.hours_ahead, 1, 72, 12),
      refresh: clampInt(o.refresh, 2, 120, 10),
      avoid_toll_roads: o.avoid_toll_roads === true,
      avoid_ferries: o.avoid_ferries === true,
      avoid_subscription_roads: o.avoid_subscription_roads === true,
      geocode: o.geocode === true,
    };
  }

  // #28: Waze in HA no longer turns addresses into coordinates, so (opt-in) look them up with OpenStreetMap.
  async _travelDest(loc, t) {
    if (/^\s*-?\d{1,3}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?\s*$/.test(loc) || !t.geocode) return loc;
    const KEY = "hcc-geo-v2"; // v2: retries with simpler forms of the address (beta.4)
    if (!this._geo) {
      try { this._geo = JSON.parse(localStorage.getItem(KEY) || "{}"); localStorage.removeItem("hcc-geo-v1"); } catch (e) { this._geo = {}; }
    }
    const hit = this._geo[loc];
    if (hit && Date.now() - hit.at < (hit.c ? 30 : 3) * 864e5) return hit.c;
    let c = null;
    let used = null;
    for (const q of this._geoCandidates(loc)) {
      let r;
      try { r = await this._geoQuery(q); } catch (e) {
        console.warn(`home-calendar-card: address lookup failed (${e?.message || e}) for "${loc}" – will try again later`);
        return null; // network trouble or blocked: don't remember it
      }
      if (r) { c = r; used = q; break; }
    }
    if (c) console.info(`home-calendar-card: travel – "${loc}"${used !== loc ? ` (as "${used}")` : ""} → ${c}`);
    else console.warn(`home-calendar-card: travel – OpenStreetMap couldn't find "${loc}" – no travel time for it`);
    this._geo[loc] = { c, at: Date.now() };
    const keys = Object.keys(this._geo);
    if (keys.length > 300) keys.sort((a, b) => this._geo[a].at - this._geo[b].at).slice(0, keys.length - 300).forEach((k) => delete this._geo[k]);
    try { localStorage.setItem(KEY, JSON.stringify(this._geo)); } catch (e) { /* storage full or blocked */ }
    return c;
  }

  // Calendar apps often store "Business name, 123 Main St, Suite 4, City, ST 12345, USA" – OpenStreetMap
  // finds the plain street address more reliably, so try simpler forms when the full text finds nothing.
  _geoCandidates(loc) {
    const clean = (x) => x.replace(/\s*\n+\s*/g, ", ").replace(/\s{2,}/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
    const out = [clean(loc)];
    const parts = out[0].split(",").map((x) => x.trim()).filter(Boolean);
    const noUnit = (arr) => arr.filter((x) => !/^(suite|ste\.?|unit|apt\.?|apartment|flat|floor|fl\.?|room|rm\.?|building|bldg\.?|#)\s*\S*/i.test(x))
      .map((x) => x.replace(/\s+(suite|ste\.?|unit|apt\.?|#)\s*[\w-]+$/i, ""));
    const noCountry = (arr) => arr.filter((x) => !/^(usa|u\.s\.a\.|united states( of america)?|us|uk|united kingdom|great britain|canada|australia|deutschland|germany|polska|poland|españa|spain|italia|italy|nederland|netherlands|magyarország|hungary|brasil|brazil|srbija|србија|serbia)$/i.test(x));
    // the first part looks like a name (no digits) and an address follows: drop it
    const startsWithName = parts.length >= 3 && !/\d/.test(parts[0]) && /\d/.test(parts.slice(1).join(" "));
    const base = startsWithName ? parts.slice(1) : parts;
    out.push(base.join(", "));
    out.push(noCountry(noUnit(base)).join(", "));
    return [...new Set(out.filter((x) => x && x.length > 3))].slice(0, 3);
  }

  async _geoQuery(q) {
    // Nominatim allows one request per second
    const wait = (this._geoLast || 0) + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this._geoLast = Date.now();
    const lang = this._hass?.locale?.language || this._hass?.language || "en";
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`OpenStreetMap HTTP ${r.status}`);
    const j = await r.json();
    return j?.[0]?.lat && j?.[0]?.lon ? `${Number(j[0].lat).toFixed(6)},${Number(j[0].lon).toFixed(6)}` : null;
  }


  _travelAvailable() { return !!this._hass?.services?.waze_travel_time?.get_travel_times; }

  // events that get a drive time: timed, with a location, not private, not over yet and starting within the next `hours`
  _travelEvent(ev) {
    const t = this._travelCfg();
    if (!t || !ev || ev.allDay || ev.private || !ev.location || this._isBanner(ev)) return false;
    const now = Date.now();
    return ev.end.getTime() > now && ev.start.getTime() <= now + t.hours * 3600e3;
  }

  async _updateTravel(force = false) {
    const t = this._travelCfg();
    if (!t || !this._hass || !this._travelAvailable() || this._travelBusy) return;
    this._travel = this._travel || new Map();
    const key = JSON.stringify([t.origin, t.region, t.vehicle_type, t.units, t.avoid_toll_roads, t.avoid_ferries, t.avoid_subscription_roads, t.geocode]);
    if (key !== this._travelKey) { this._travel.clear(); this._travelKey = key; }
    const todo = [...new Set((this._events || []).filter((ev) => this._travelEvent(ev)).map((ev) => ev.location.trim()))]
      .filter((loc) => {
        const c = this._travel.get(loc);
        if (!c) return true;
        const age = Date.now() - c.at;
        return force || (c.err ? age > 60 * 60e3 : age > t.refresh * 60e3); // failed lookups are retried after an hour
      }).slice(0, 8);
    const n = (this._events || []).filter((ev) => this._travelEvent(ev)).length;
    if (n !== this._travelLogN) {
      this._travelLogN = n;
      console.info(`home-calendar-card: travel – ${n} event(s) with a location in the next ${t.hours} h${t.geocode ? " (address lookup on)" : ""}`);
    }
    if (!todo.length) return;
    this._travelBusy = true;
    let changed = false;
    for (const loc of todo) {
      try {
        const dest = await this._travelDest(loc, t);
        if (!dest) { this._travel.set(loc, { err: true, at: Date.now() }); changed = true; continue; }
        const res = await this._hass.callWS({ type: "call_service", domain: "waze_travel_time", service: "get_travel_times", return_response: true,
          service_data: { origin: t.origin, destination: dest, region: t.region, vehicle_type: t.vehicle_type, units: t.units, realtime: true,
            avoid_toll_roads: t.avoid_toll_roads, avoid_ferries: t.avoid_ferries, avoid_subscription_roads: t.avoid_subscription_roads } });
        const routes = (res?.response?.routes || []).filter((r) => Number(r.duration) > 0);
        const best = routes.sort((a, b) => a.duration - b.duration)[0];
        if (!best) console.warn(`home-calendar-card: travel – Waze found no route to "${loc}"${dest !== loc ? ` (${dest})` : ""}`);
        this._travel.set(loc, best ? { min: Number(best.duration), dist: Number(best.distance), at: Date.now() } : { err: true, at: Date.now() });
      } catch (e) {
        console.warn(`home-calendar-card: travel – Waze error for "${loc}": ${e?.message || e?.code || e}`);
        this._travel.set(loc, { err: true, at: Date.now() });
      }
      changed = true;
    }
    this._travelBusy = false;
    if (changed) this._render();
  }

  _travelInfo(ev) {
    if (!this._travelAvailable() || !this._travelEvent(ev)) return null;
    const c = this._travel?.get(ev.location.trim());
    if (!c || c.err || !(c.min > 0)) return null;
    const min = Math.round(c.min);
    const dur = min < 60 ? this._t("tt_min", { n: min }) : this._t("tt_hm", { h: Math.floor(min / 60), m: min % 60 });
    const leave = new Date(ev.start.getTime() - min * 60e3);
    const now = new Date();
    let state = "";
    if (ev.start > now && now >= leave) state = "now";
    else if (ev.start > now && leave - now <= 60 * 60e3) state = "soon";
    const unit = this._travelCfg().units === "imperial" ? "mi" : "km";
    return { min, dur, leave, state, dist: c.dist > 0 ? `${c.dist >= 10 ? Math.round(c.dist) : Math.round(c.dist * 10) / 10} ${unit}` : "" };
  }

  _travelChip(ev) {
    const i = this._travelInfo(ev);
    if (!i) return "";
    const extra = i.state === "now" ? ` · ${this._t("tt_leave_now")}` : i.state === "soon" ? ` · ${this._t("tt_leave_by", { t: this._time(i.leave) })}` : "";
    return `<span class="tt ${i.state}" title="${esc(this._t("tt_drive", { d: i.dur }))}${i.dist ? ` · ${esc(i.dist)}` : ""}"><ha-icon icon="${i.state === "now" ? "mdi:car-clock" : "mdi:car"}"></ha-icon>${esc(i.dur)}${esc(extra)}</span>`;
  }

  // Calendar filters: false = leave this event out of the card (it stays in Home Assistant).
  _keep(e, cal) {
    if (!cal) return true;
    if (cal.title_person) {
      const { persons } = titlePersons(e.summary, this._config.title_persons);
      const person = String(cal.title_person).trim().toLowerCase();
      if (person === "unmatched" ? persons.length > 0 : !persons.includes(person)) return false;
    }
    if (cal.exclude_all_day && e?.start?.date) return false;
    if (!cal._excl?.length && !cal._incl?.length) return true;
    const text = cal._matchIn.map((k) => (k === "title" ? e.summary : e[k]) || "").join(" \n ").toLowerCase();
    if (cal._excl.some((w) => text.includes(w))) return false;
    if (cal._incl.length && !cal._incl.some((w) => text.includes(w))) return false;
    return true;
  }

  _normalize(e, cal) {
    const allDay = !!(e.start && e.start.date);
    const start = allDay ? parseDate(e.start.date) : new Date(e.start?.dateTime || e.start);
    let end = e.end ? (allDay ? parseDate(e.end.date) : new Date(e.end.dateTime || e.end)) : null;
    if (!end || isNaN(end)) end = allDay ? addDays(start, 1) : start;
    // Event type: a "#tag" in the title/description wins, otherwise the calendar's type.
    let tagged = null;
    let isPrivate = cal.private === true;
    const strip = (txt) => String(txt || "").replace(TAG_RE, (m, sp, t) => {
      if (PRIVATE_TAGS.includes(t.toLowerCase())) { isPrivate = true; return sp; }
      const ty = this._typeById(t, true);
      if (!ty) return m;
      tagged = tagged || ty.id;
      return sp;
    }).trim();
    let summary = strip(e.summary);
    const title = summary;
    const description = strip(e.description);
    // #33: icon_rules can also set the type – { match: "Geburtstag", type: birthday } – for birthdays mixed into another calendar
    const typeId = tagged || this._baseType(cal, title);
    let age = null;
    if (["birthday", "anniversary"].includes(this._typeById(typeId).style)) {
      const m = `${summary} ${description}`.match(/\b(19\d{2}|20\d{2})\b/);
      const a = m ? start.getFullYear() - Number(m[1]) : 0;
      if (a > 0 && a < 130) age = a;
      summary = summary.replace(/\s*[([]?\b(19|20)\d{2}\b[)\]]?/, "").trim() || summary;
    }
    // #33: types with hide_name also drop their word from the title – "Geburtstag Test" / "Test's birthday" → "Test"
    // (display only: editing keeps the original title)
    const tyNow = this._typeById(typeId);
    if (tyNow.hide_name) summary = this._stripTypeWord(summary, tyNow) || summary;
    const hay = `${title} ${summary}`.toLowerCase();
    const ruleIcon = (cal._iconRules || []).find((r) => r.icon && r.words.some((w) => hay.includes(w)))?.icon || "";
    const ev = {
      age, type: typeId, tagged: !!tagged, title, ruleIcon,
      id: `e${++EV_SEQ}`, summary: summary || "(No title)", description,
      location: e.location || "", uid: e.uid, recurrence_id: e.recurrence_id, rrule: e.rrule,
      allDay, start, end, cal,
    };
    if (!isPrivate) return ev;
    // Private: keep the real details for editing, show only "Private" + the time everywhere else.
    ev.real = { summary: ev.summary, title, description, location: ev.location, type: typeId, age };
    return Object.assign(ev, { private: true, summary: this._t("private_ev"), title: this._t("private_ev"), description: "", location: "", type: "standard", tagged: false, age: null, ruleIcon: "" });
  }

  _onDay(day, dedupe = true) {
    const s = startOfDay(day);
    const e = addDays(s, 1);
    // #36: hide_past_events – today's timed events disappear once they're over (the card redraws every minute)
    const now = new Date();
    const hidePast = this._config.hide_past_events === true && sameDay(s, now);
    const list = this._events.filter((ev) => !this._hidden.has(ev.cal.entity)
      && !(hidePast && !ev.allDay && ev.end <= now)
      && ev.start < e
      && (ev.end > s || (ev.end.getTime() === ev.start.getTime() && ev.start >= s)));
    return dedupe ? this._dedupe(list) : list;
  }

  // combine_duplicates: events with the same name (case-insensitive) and the same start are shown once –
  // e.g. one family event that sits in several people's calendars. The first copy wins (list is already sorted).
  _dedupe(list) {
    if (this._config.combine_duplicates !== true) return list;
    const seen = new Set();
    return list.filter((ev) => {
      const name = String(ev.real?.summary ?? ev.summary).trim().toLowerCase(); // private events: use the real title
      const k = `${name}|${ev.allDay}|${ev.start.getTime()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // the type an event gets without a #tag: from an icon rule, else from its calendar (#33, #42)
  _baseType(cal, title) {
    const rule = (cal?._iconRules || []).find((r) => r.type && r.words.some((w) => String(title || "").toLowerCase().includes(w)));
    const ruleType = rule?.type ? this._typeById(rule.type, true)?.id : null;
    return ruleType || cal?.etype || (["birthday", "holiday", "anniversary", "nameday"].includes(cal?.type) ? cal.type : "standard");
  }

  _typeById(id, strict = false) {
    let k = String(id || "").toLowerCase();
    if (TYPE_ALIASES[k] && !this._types?.some((t) => t.id === k)) k = TYPE_ALIASES[k];
    return this._types?.find((t) => t.id === k) || DEFAULT_TYPES.find((t) => t.id === k)
      || (strict ? null : DEFAULT_TYPES[0]);
  }

  _ty(ev) { return this._typeById(ev.type); }

  _isBanner(ev) { return this._ty(ev).style === "banner"; }

  /* ------------------------------------------- multi-day bars (#16) */
  // All-day events lasting 2+ days are drawn as one continuous bar across their days (multiday_bars: false = per day).
  _multiBars() { return this._config.multiday_bars !== false; }

  _isMulti(ev) { return !!ev?.allDay && ev.end - ev.start > 864e5 * 1.5; }

  // #48: event priority – keywords (priority_keywords) = high, else the calendar's priority (high / normal / low)
  _prio(ev) {
    const kw = this._prioWords || [];
    const hay = `${ev.summary || ""} ${ev.title || ""}`.toLowerCase();
    if (kw.length && kw.some((w) => hay.includes(w))) return 3;
    const p = ev.cal?.priority;
    return p === "high" ? 3 : p === "low" ? 1 : 2;
  }

  // the n events that stay visible when a day is full: highest priority first, then shown in their usual order
  _byPriority(list, n) {
    if (list.length <= n) return list;
    const keep = new Set(list.map((ev, i) => [ev, i]).sort((a, b) => this._prio(b[0]) - this._prio(a[0]) || a[1] - b[1]).slice(0, n).map(([ev]) => ev));
    return list.filter((ev) => keep.has(ev));
  }

  // a timed event that ends on a later day than it starts (ending exactly at midnight doesn't count)
  _spansDays(ev) { return !!ev && !ev.allDay && startOfDay(new Date(ev.end.getTime() - 1)) > startOfDay(ev.start); }

  // pieces of multi-day events inside the n days from `start`: a/b = first/last day index, cl/cr = continues left/right
  _barSegs(start, n, filter) {
    const end = addDays(start, n);
    const idx = (d) => Math.round((startOfDay(d) - start) / 864e5);
    return this._dedupe((this._events || []).filter((ev) => !this._hidden.has(ev.cal.entity) && this._isMulti(ev) && ev.start < end && ev.end > start && (!filter || filter(ev))))
      .map((ev) => {
        const a = idx(ev.start);
        const b = idx(addDays(ev.end, -1));
        return { ev, a: Math.max(0, a), b: Math.min(n - 1, b), cl: a < 0, cr: b > n - 1 };
      })
      .sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a) || x.ev.summary.localeCompare(y.ev.summary));
  }

  // stack the pieces in lanes (rows); pieces that don't fit in `max` lanes stay as per-day events
  _barLanes(segs, max) {
    const ends = [];
    const bars = [];
    const over = [];
    segs.forEach((sg) => {
      let k = ends.findIndex((e) => e < sg.a);
      if (k < 0 && ends.length < max) { k = ends.length; ends.push(-1); }
      if (k < 0) { over.push(sg); return; }
      ends[k] = sg.b;
      bars.push({ ...sg, lane: k });
    });
    return { bars, over, lanes: ends.length };
  }

  _barHtml(sg, cls, style) {
    const ev = sg.ev;
    const ban = this._isBanner(ev);
    const icon = ban ? (ev.tagged ? this._typeIcon(ev) : ev.cal.icon) || "mdi:party-popper" : this._typeIcon(ev);
    return `<div class="${cls} ${ban ? "ban" : ""} ${sg.cl ? "cl" : ""} ${sg.cr ? "cr" : ""} ${ev.end <= new Date() ? "past" : ""}" style="--c:${esc(ev.cal.color)};--lane:${sg.lane};${style}" data-action="open-event" data-id="${ev.id}" title="${esc(`${ev.summary} · ${this._whenText(ev)}`)}">${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : ""}<span>${esc(cls === "pbar" ? this._plannerTitle(ev) : ev.summary)}</span></div>`;
  }

  // Birthdays and anniversaries: all-day, yearly, with an age/years count.
  _isBday(ev) { return ["birthday", "anniversary", "nameday"].includes(this._ty(ev).style); }

  _typeWords(ty) {
    this._twCache = this._twCache || {};
    const key = `${ty.id}|${ty.customName || ty.name || ""}|${ty.style || ""}`;
    if (this._twCache[key]) return this._twCache[key];
    const words = new Set([ty.id, ty.customName, ty.name].filter(Boolean).map((w) => String(w).toLowerCase().replace(/_/g, " ")));
    const langs = Object.values(I18N);
    const KIND = { birthday: ["birthday", "type_birthday"], anniversary: ["anniversary", "type_anniversary"], nameday: ["nameday", "type_nameday"] };
    // which built-in kind is this? its style, or a name/id that is (or contains) a birthday / anniversary / name-day word
    let kind = KIND[ty.style] ? ty.style : null;
    if (!kind) {
      for (const [k, keys] of Object.entries(KIND)) {
        const all = langs.flatMap((L) => keys.map((x) => String(L[x] || "").toLowerCase())).filter(Boolean)
          .concat(Object.entries(TYPE_ALIASES).filter(([, v]) => v === k).map(([a]) => a), [k]);
        if ([...words].some((w) => all.some((x) => w.includes(x)))) { kind = k; break; }
      }
    }
    if (kind) {
      langs.forEach((L) => KIND[kind].forEach((x) => L[x] && words.add(String(L[x]).toLowerCase())));
      Object.entries(TYPE_ALIASES).forEach(([a, v]) => { if (v === kind) words.add(a); });
      words.add(kind);
    }
    const list = [...words].filter((w) => w.length > 1).sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    this._twCache[key] = list;
    return list;
  }

  _stripTypeWord(text, ty) {
    const list = this._typeWords(ty);
    if (!list.length) return text;
    const alt = list.join("|");
    const B = "(?![\\p{L}\\p{N}])";
    let t = String(text).replace(new RegExp(`^\\s*(?:${alt})${B}(?:\\s+(?:von|of|de|di|van|od|z))?[\\s:–—·-]*`, "iu"), "");
    t = t.replace(new RegExp(`(?:['’]s)?[\\s:–—·-]*(?<![\\p{L}\\p{N}])(?:${alt})\\s*[!.]*\\s*$`, "iu"), "");
    t = t.replace(new RegExp(`^(.*?)\\s+(?:ma|hat|har|has|fête son|fait)\\s*$`, "iu"), "$1"); // "Test hat" left over from "Test hat Geburtstag"
    return t.trim();
  }

  _yearlyLabel(ev, short = false) {
    const anniv = this._ty(ev).style === "anniversary";
    const style = this._ty(ev).style;
    // #33: hide_name – show only the icon (and the age / years, if known) instead of "Birthday"
    if (this._ty(ev).hide_name) {
      if (short || !ev.age || style === "nameday") return "";
      return anniv ? this._n().ord(ev.age) : this._n().turns(ev.age);
    }
    const name = this._t(style === "nameday" ? "nameday" : anniv ? "anniversary" : "birthday");
    if (short || !ev.age || style === "nameday") return name;
    return anniv ? this._n().anniv(ev.age) : `${name} · ${this._n().turns(ev.age)}`;
  }

  _typeIcon(ev) { return ev.private ? "mdi:lock-outline" : (!ev.tagged && ev.ruleIcon) || this._ty(ev).icon || ""; }

  _eventsOn(day, dedupe = true) { return this._onDay(day, dedupe).filter((ev) => !this._isBanner(ev)); }

  _holidaysOn(day) { return this._onDay(day).filter((ev) => this._isBanner(ev)); }

  _holidayTags(day) {
    return this._holidaysOn(day).map((ev) => `<span class="hol" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}">
      <ha-icon icon="${esc((ev.tagged || ev.ruleIcon || ev.private ? this._typeIcon(ev) : ev.cal.icon) || "mdi:party-popper")}"></ha-icon>${esc(ev.summary)}</span>`).join("");
  }

  /* ------------------------------------------------------------ countdowns */

  async _fetchCountdowns(force = false) {
    const list = (this._config?.countdowns || []).map((c) => (typeof c === "string" ? { calendar: c } : { ...c }));
    const cdTypes = (this._types || []).filter((t) => t.countdown).map((t) => t.id);
    if ((!list.length && !cdTypes.length) || !this._hass || this._config.show_countdowns === false) { this._countdowns = []; return; }
    const id = (this._cdId = (this._cdId || 0) + 1);
    const now = new Date();
    const today = startOfDay(now);
    // #32: a full-year scan only where countdowns are likely (birthday/holiday-type calendars and the ones
    // listed under `countdowns:`); ordinary calendars are scanned `countdown_scan_days` (default: all) ahead for #tags.
    // Results are kept for an hour – countdowns rarely change, and ⟳ or adding an event refreshes them.
    const full = Math.max(7, Number(this._config.countdown_days) || 365);
    // #43: by default the whole countdown range (a year), so e.g. a holiday next September gets its countdown;
    // slow servers can shorten it with countdown_scan_days (fetched at most once an hour)
    const scan = Math.min(full, Math.max(7, Number(this._config.countdown_scan_days) || full));
    const listed = new Set(list.map((c) => c.calendar).filter(Boolean));
    const daysFor = (ent) => (listed.has(ent) || this._calendars.some((c) => c.entity === ent && c.type !== "events") ? full : scan);
    if (force || !this._cdCache || this._cdCache.day !== dayKey(today)) this._cdCache = { day: dayKey(today), m: {} };
    const C = this._cdCache.m;
    const look = (ent) => {
      const days = daysFor(ent);
      const k = `${ent}|${days}`;
      const hit = C[k];
      if (hit && Date.now() - hit.at < 3600e3) return hit.p;
      const p = this._calGet(ent, today, addDays(today, days));
      C[k] = { at: Date.now(), p };
      p.catch(() => { if (C[k]?.p === p) delete C[k]; }); // don't keep failures
      return p;
    };
    const out = await Promise.all(list.map(async (cd) => {
      const cal = this._calendars.find((c) => c.entity === cd.calendar);
      const color = cd.color || cal?.color || "var(--hcc-accent)";
      const fixed = cd.color || null;
      if (cd.date) {
        const { d, timed } = cdDate(cd.date);
        if (isNaN(d)) return null;
        if (cd.repeat === "yearly") while (startOfDay(d) < today) d.setFullYear(d.getFullYear() + 1);
        if ((timed ? d : addDays(d, 1)) <= now) return null;
        return { name: cd.name || this._t("countdown"), start: d, end: d, icon: cd.icon, color, fixed, kind: cd.type || "custom" };
      }
      if (!cd.calendar || !this._hass.states[cd.calendar]) return null;
      try {
        const evs = (await look(cd.calendar)).filter((e) => this._keep(e, cal)).map((e) => this._normalize(e, cal || { entity: cd.calendar, color }));
        let re = null;
        if (cd.match) {
          try { re = new RegExp(cd.match, "i"); } catch (e) { re = { test: (t) => t.toLowerCase().includes(String(cd.match).toLowerCase()) }; }
        }
        const hit = evs.filter((ev) => ev.end > now && (!re || re.test(ev.real?.summary ?? ev.summary))).sort((a, b) => a.start - b.start)[0];
        if (!hit) return null;
        return { name: cd.name || hit.summary, start: hit.start, end: hit.end, icon: cd.icon || this._typeIcon(hit) || undefined, color, fixed, ev: hit, kind: cd.type || this._cdKind(hit) };
      } catch (e) {
        console.warn("home-calendar-card: countdown failed", cd, e);
        return null;
      }
    }));
    // Events whose type has `countdown: true` get a countdown automatically.
    //  - countdown_limit: only the next N events of that type (birthdays: next 2)
    //  - countdown_days: only events within N days (per type; default = card's countdown_days)
    //  - countdown_calendars: also count events from calendars of that type, not just tagged events
    if (cdTypes.length) {
      const seen = new Set(out.filter(Boolean).map((c) => c.ev && `${c.ev.uid}|${c.start.getTime()}`));
      const auto = await Promise.all(this._calendars.filter((c) => this._hass.states[c.entity] && !this._hidden.has(c.entity)).map(async (cal) => {
        try {
          return (await look(cal.entity)).filter((e) => this._keep(e, cal)).map((e) => this._normalize(e, cal)).filter((ev) => {
            if (ev.private || !cdTypes.includes(ev.type) || ev.end <= now) return false;
            const ty = this._ty(ev);
            if (!ev.tagged && !ty.countdown_calendars) return false;
            const days = Number(ty.countdown_days);
            return !(days > 0 && startOfDay(ev.start) > addDays(today, days));
          });
        } catch (e) { return []; }
      }));
      const perType = {};
      auto.flat().sort((a, b) => a.start - b.start).forEach((ev) => {
        const k = `${ev.uid}|${ev.start.getTime()}`;
        if (seen.has(k)) return;
        const limit = Number(this._ty(ev).countdown_limit);
        perType[ev.type] = perType[ev.type] || out.filter((c) => c?.ev?.type === ev.type).length;
        if (limit > 0 && perType[ev.type] >= limit) return;
        perType[ev.type] += 1;
        seen.add(k);
        out.push({ name: ev.summary, start: ev.start, end: ev.end, icon: this._typeIcon(ev), color: ev.cal.color, ev, kind: this._cdKind(ev) });
      });
    }
    if (id !== this._cdId) return;
    this._countdowns = out.filter(Boolean).sort((a, b) => a.start - b.start).slice(0, Number(this._config.max_countdowns) || 8);
    this._render();
  }

  _cdKind(ev) {
    const ty = this._ty(ev);
    if (ty.style === "birthday") return "birthday";
    if (ty.style === "anniversary") return "anniversary";
    if (ty.style === "nameday") return "nameday";
    if (ty.style === "banner") return "holiday";
    return ty.id === "standard" ? "event" : ty.id;
  }

  // countdown_colors: "calendar" = use calendar colours (old behaviour), or a map overriding theme colours
  _cdColor(cd, customIdx) {
    if (cd.fixed) return cd.fixed;
    const opt = this._config.countdown_colors;
    if (opt === "calendar") return cd.color;
    const base = COUNTDOWN_COLORS[THEMES[this._config.theme] ? this._config.theme : "auto"] || COUNTDOWN_COLORS.auto;
    const map = { ...base, ...(opt && typeof opt === "object" ? opt : {}) };
    const custom = [].concat(map.custom || base.custom);
    if (map[cd.kind] && cd.kind !== "custom") return map[cd.kind];
    if (cd.kind === "custom" || !cd.ev) return custom[customIdx % custom.length];
    return this._ty(cd.ev).color || map.event;
  }

  _renderCountdowns() {
    if (!this._countdowns?.length || this._config.show_countdowns === false) return "";
    const compact = this._config.countdown_style === "compact";
    let customIdx = 0;
    const now = new Date();
    const today = startOfDay(now);
    const f = this._fmt({ weekday: "short", day: "numeric", month: "short" });
    return `<div class="cds ${compact ? "compact" : ""}">${this._countdowns.map((cd) => {
      const n = Math.round((startOfDay(cd.start) - today) / 864e5);
      const ongoing = cd.start <= now && cd.end > now;
      const num = n > 0 ? n : ongoing && n < 0 ? this._t("now") : this._t("today");
      const unit = n > 0 ? this._n().days(n) : "";
      const color = this._cdColor(cd, !cd.fixed && (cd.kind === "custom" || !cd.ev) ? customIdx++ : 0);
      return `<div class="cd ${n <= 0 ? "cd-due" : ""}" style="--c:${esc(color)}" title="${esc(`${cd.name} · ${f.format(cd.start)}`)}" ${cd.ev ? `data-action="open-cd" data-start="${cd.start.getTime()}" data-name="${esc(cd.ev.summary)}"` : ""}>
        <div class="cd-top"><span class="cd-icon"><ha-icon icon="${esc(cd.icon || "mdi:timer-sand")}"></ha-icon></span>
        <span class="cd-num">${num}${unit ? `<span>${unit}</span>` : ""}</span></div>
        <div class="cd-name">${esc(cd.name)}</div>
        <div class="cd-date">${esc(f.format(cd.start))}${n === 0 && cd.ev && !cd.ev.allDay ? ` · ${esc(this._time(cd.start))}` : ""}${cd.kind === "nameday" ? ` · ${esc(this._t("nameday"))}` : ""}${cd.ev?.age && this._isBday(cd.ev) ? ` · ${esc(this._ty(cd.ev).style === "anniversary" ? this._n().ord(cd.ev.age) : this._n().turns(cd.ev.age))}` : ""}</div>
      </div>`;
    }).join("")}</div>`;
  }

  /* --------------------------------------------------------------- people */

  _avatar(cal, cls = "") {
    const p = cal.person && this._hass?.states[cal.person];
    const pic = cal.picture || p?.attributes?.entity_picture;
    const style = `style="--c:${esc(cal.color)}"`;
    if (pic) return `<img class="av ${cls}" src="${esc(pic)}" alt="" ${style}>`;
    if (cal.icon) return `<span class="av ${cls}" ${style}><ha-icon icon="${esc(cal.icon)}"></ha-icon></span>`;
    if (cal.person) {
      const ini = this._calName(cal).split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      return `<span class="av ${cls}" ${style}>${esc(ini)}</span>`;
    }
    if (cal.etype && cal.type !== "events" && this._typeById(cal.etype).icon) return `<span class="av ${cls}" ${style}><ha-icon icon="${esc(this._typeById(cal.etype).icon)}"></ha-icon></span>`;
    if (cal.type === "birthday") return `<span class="av ${cls}" ${style}><ha-icon icon="mdi:cake-variant"></ha-icon></span>`;
    if (cal.type === "anniversary") return `<span class="av ${cls}" ${style}><ha-icon icon="mdi:heart"></ha-icon></span>`;
    if (cal.type === "nameday") return `<span class="av ${cls}" ${style}><ha-icon icon="mdi:flower-tulip"></ha-icon></span>`;
    return "";
  }

  _subscribeWeather() {
    const ent = this._config?.weather_entity;
    if (!ent || !this._hass || this._wxSub || !this.isConnected) return;
    this._wxSub = this._hass.connection.subscribeMessage((msg) => {
      const map = {};
      (msg.forecast || []).forEach((f) => {
        if (!f.datetime) return;
        const k = String(f.datetime).slice(0, 10);
        if (!map[k]) map[k] = f;
      });
      this._forecast = map;
      this._render();
    }, { type: "weather/subscribe_forecast", entity_id: ent, forecast_type: "daily" })
      .catch((err) => {
        console.warn("home-calendar-card: daily forecast unavailable for", ent, err);
        this._wxSub = null;
      });
  }

  _unsubscribeWeather() {
    if (this._wxSub) {
      this._wxSub.then((unsub) => unsub && unsub()).catch(() => {});
      this._wxSub = null;
    }
    this._forecast = {};
  }

  _features(entity) { return Number(this._hass?.states[entity]?.attributes?.supported_features) || 0; }

  _canReplace(ev) {
    const f = this._features(ev.cal.entity);
    return this._config.edit_by_replace !== false && !!(f & FEATURE_CREATE) && !!(f & FEATURE_DELETE) && !this._isRecurring(ev);
  }

  _writable() { return this._calendars.filter((c) => this._features(c.entity) & FEATURE_CREATE); }

  _calName(c) {
    return c.name || (c.person && this._hass?.states[c.person]?.attributes?.friendly_name)
      || this._hass?.states[c.entity]?.attributes?.friendly_name || c.entity.replace("calendar.", "");
  }

  _saveHidden() {
    try { localStorage.setItem(this._storeKey, JSON.stringify({ hidden: [...this._hidden] })); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ formatting */

  _lang() {
    const l = this._config?.language;
    return (l && l !== "auto" ? l : null) || this._hass?.locale?.language || this._hass?.language || navigator.language || "en";
  }

  _ui() { return uiLang(this._lang()); }

  _t(key, vars) { return tr(this._ui(), key, vars); }

  _n() { return NUM[this._ui()]; }

  _wx(c) { const k = `wx_${c}`; const v = this._t(k); return v === k ? wxName(c) : v; }

  _typeName(ty) {
    if (!ty) return "";
    if (ty.customName) return ty.customName;
    const k = `type_${ty.id}`;
    const v = this._t(k);
    return v === k ? (ty.name || ty.id) : v;
  }

  _fmt(opts) {
    const key = this._lang() + JSON.stringify(opts);
    if (!this._fmts[key]) {
      try { this._fmts[key] = new Intl.DateTimeFormat(this._lang(), opts); } catch (e) { this._fmts[key] = new Intl.DateTimeFormat("en", opts); }
    }
    return this._fmts[key];
  }

  _time(d) {
    const tf = this._config.time_format;
    const prof = this._hass?.locale?.time_format;
    const o = { hour: "numeric", minute: "2-digit" };
    if (tf === "12h" || (tf === "auto" && prof === "12")) o.hour12 = true;
    else if (tf === "24h" || (tf === "auto" && prof === "24")) { o.hour12 = false; o.hour = "2-digit"; }
    return this._fmt(o).format(d);
  }

  _relDay(d) {
    const diff = Math.round((startOfDay(d) - startOfDay(new Date())) / 864e5);
    if (diff >= -1 && diff <= 1) {
      try {
        const s = new Intl.RelativeTimeFormat(this._lang(), { numeric: "auto" }).format(diff, "day");
        return s.charAt(0).toUpperCase() + s.slice(1);
      } catch (e) { /* fall through */ }
    }
    return this._fmt({ weekday: "long", day: "numeric", month: "long" }).format(d);
  }

  _timeLabel(ev, day) {
    if (ev.allDay) {
      const total = Math.round((ev.end - ev.start) / 864e5);
      if (total > 1 && day) {
        const n = Math.round((startOfDay(day) - ev.start) / 864e5) + 1;
        // Agenda "First day only" (#16): one entry with the end date instead of a copy per day
        if (this._agFirst) {
          const u = this._t("am_until", { d: this._fmt({ day: "numeric", month: "short" }).format(addDays(ev.end, -1)) }).replace(".-", "-");
          if (n <= 1) return `${this._t("all_day")} · ${u} · ${total} ${this._n().days(total)}`;
          return `${u.charAt(0).toUpperCase()}${u.slice(1)} · ${this._t("am_day", { n, t: total })}`;
        }
        return this._t("all_day_n", { n, t: total });
      }
      return this._t("all_day");
    }
    if (!day) return `${this._time(ev.start)} – ${this._time(ev.end)}`;
    // Agenda "First day only" (#45): one entry for a timed event over several days, with its end day
    if (this._agFirst && this._spansDays(ev)) {
      const endTxt = `${this._fmt({ weekday: "short", day: "numeric", month: "short" }).format(ev.end)} ${this._time(ev.end)}`;
      // already under way on this day: "Until Mon 14 Dec 10:00"
      if (day && ev.start < startOfDay(day)) return this._t("until", { t: endTxt });
      return `${this._time(ev.start)} – ${endTxt}`;
    }
    const ds = startOfDay(day);
    const de = addDays(ds, 1);
    const startsBefore = ev.start < ds;
    const endsAfter = ev.end > de;
    if (startsBefore && endsAfter) return this._t("all_day");
    if (startsBefore) return this._t("until", { t: this._time(ev.end) });
    if (endsAfter) return this._t("from", { t: this._time(ev.start) });
    if (ev.start.getTime() === ev.end.getTime()) return this._time(ev.start);
    return `${this._time(ev.start)} – ${this._time(ev.end)}`;
  }

  _shortLabel(ev, day) {
    if (ev.allDay) return this._t("all_day");
    const ds = startOfDay(day);
    if (ev.start < ds) return ev.end > addDays(ds, 1) ? this._t("all_day") : `→ ${this._time(ev.end)}`;
    return this._time(ev.start);
  }

  _whenText(ev) {
    const longDay = this._fmt({ weekday: "long", day: "numeric", month: "long" });
    const shortDay = this._fmt({ weekday: "short", day: "numeric", month: "short" });
    if (ev.allDay) {
      const lastDay = addDays(ev.end, -1);
      if (sameDay(ev.start, lastDay) || ev.end <= ev.start) return `${longDay.format(ev.start)} · ${this._t("all_day")}`;
      return `${shortDay.format(ev.start)} – ${shortDay.format(lastDay)} · ${this._t("all_day")}`;
    }
    if (sameDay(ev.start, ev.end)) return `${longDay.format(ev.start)} · ${this._time(ev.start)} – ${this._time(ev.end)}`;
    return `${shortDay.format(ev.start)} ${this._time(ev.start)} – ${shortDay.format(ev.end)} ${this._time(ev.end)}`;
  }

  _rangeLabel() {
    if (this._view === "year") {
      const { start, end } = this._range();
      if (start.getMonth() === 0) return String(start.getFullYear());
      const f = this._fmt({ month: "short", year: "numeric" });
      return `${f.format(start)} – ${f.format(addDays(end, -1))}`;
    }
    if (this._view === "month" && !this._monthWeeks()) return this._fmt({ month: "long", year: "numeric" }).format(this._anchor);
    const { start, end } = this._range();
    const last = addDays(end, -1);
    const f = this._fmt({ day: "numeric", month: "short" });
    const txt = sameDay(start, last) ? f.format(start) : `${f.format(start)} – ${f.format(last)}`;
    const rolling = this._view === "month" && this._monthWeeks();
    if (!this._config.show_week_numbers || !(["week", "planner"].includes(this._view) || rolling)) return txt;
    // the ISO week of the Monday in this range (ranges can start on Sunday/Saturday)
    const mon = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(start, i)).find((d) => d.getDay() === 1) || start;
    const span = (this._view === "planner" && (this._config.planner_start === "today" || this._plannerDays() !== 7))
      || (this._view === "week" && this._config.week_start === "today") || rolling;
    const a = span ? isoWeek(start) : isoWeek(mon);
    const b = span ? isoWeek(last) : a;
    return `${this._t("wk", { n: a === b ? a : `${a}–${b}` })} · ${txt}`;
  }

  /* ------------------------------------------------------------- rendering */

  _build() {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><ha-card><div class="inner"><div class="wrap"></div><div class="todo" hidden></div></div><div class="amb night"></div><div class="amb saver"></div><div class="fs-ctl"></div><div class="hcc-toast"></div></ha-card><dialog></dialog>`;
    this._main = this.shadowRoot.querySelector(".wrap");
    const card = this.shadowRoot.querySelector("ha-card");
    card.addEventListener("pointerdown", (e) => this._ahPointer(e), true);
    card.addEventListener("click", (e) => { if (this._ahSwallow) { this._ahSwallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
    this._todoBox = this.shadowRoot.querySelector(".todo");
    ["pointerdown", "keydown", "input", "focusin"].forEach((ev) => this._todoBox.addEventListener(ev, () => this._todoActivity()));
    this._inner = this.shadowRoot.querySelector(".inner");
    this._nightEl = this.shadowRoot.querySelector(".amb.night");
    this._saverEl = this.shadowRoot.querySelector(".amb.saver");
    // Taps on the night/screensaver overlays only wake the screen – they never reach the calendar underneath.
    [this._nightEl, this._saverEl].forEach((el) => {
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
      el.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    });
    this._nightEl.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); this._wake(); });
    const dismissSaver = () => { this._lastActivity = Date.now(); this._setSaver(null); };
    this._saverEl.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); dismissSaver(); });
    let moved = 0;
    this._saverEl.addEventListener("pointermove", (e) => {
      e.stopPropagation();
      if (e.pointerType !== "mouse") return;
      moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
      if (moved > 40) { moved = 0; dismissSaver(); }
    });
    this._dlg = this.shadowRoot.querySelector("dialog");
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    // Swipe left/right to navigate between periods on touch screens (#52, #53).
    // Only a one-finger, mostly sideways swipe that starts on the calendar itself – not in a row that scrolls
    // sideways, the to-do panel, a pop-up or the night clock / screensaver – and only when date navigation is shown.
    let swipe = null;
    this.shadowRoot.addEventListener("touchstart", (e) => {
      swipe = null;
      if (e.touches.length !== 1 || !this._swipeOk(e)) return;
      swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    this.shadowRoot.addEventListener("touchmove", (e) => { if (e.touches.length > 1) swipe = null; }, { passive: true });
    this.shadowRoot.addEventListener("touchend", (e) => {
      if (!swipe) return;
      const dx = e.changedTouches[0].clientX - swipe.x;
      const dy = e.changedTouches[0].clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || this._dlg.open || this._nightOn || this._saverOn) return;
      this._navigate(dx < 0 ? 1 : -1);
    }, { passive: true });
    // Full-screen controls stay hidden until someone moves the mouse or touches the screen.
    const reveal = () => {
      if (this._mode !== "fullscreen") return;
      const c = this.shadowRoot.querySelector(".fs-ctl");
      c.classList.add("show");
      clearTimeout(this._fsHide);
      this._fsHide = setTimeout(() => c.classList.remove("show"), 3000);
    };
    this.shadowRoot.addEventListener("pointermove", reveal);
    this.shadowRoot.addEventListener("pointerdown", reveal);
    this._dlg.addEventListener("change", (e) => this._onFormChange(e));
    this._dlg.addEventListener("keydown", (e) => {
      // Keep HA's global keyboard shortcuts from firing while typing in the form.
      e.stopPropagation();
      if (e.key === "Enter" && e.target.id === "f-title") { e.preventDefault(); this._saveEvent(); }
    });
    this._dlg.addEventListener("close", () => { this._dlg.innerHTML = ""; this._curEv = null; this._editEv = null; });
    this._built = true;
  }

  /* --------------------------------------------------------------- ambient */
  // Night mode and screensaver for always-on screens. Both are overlays inside the card,
  // so in `layout: fullscreen` they cover the whole screen. Never active while editing.

  _ambientCfg() {
    const on = (v) => v === true || (v && typeof v === "object" && v.enabled !== false);
    const n = this._config?.night_mode;
    const s = this._config?.screensaver;
    const night = on(n) ? { start: "22:00", end: "06:30", style: "clock", brightness: 30, wake_seconds: 60, ...(typeof n === "object" ? n : {}) } : null;
    const saver = on(s) ? { after: 5, interval: 20, show_info: true, shuffle: true, ...(typeof s === "object" ? s : {}) } : null;
    return { night, saver };
  }

  _isNight(cfg) {
    if (!cfg) return false;
    if (cfg.when_entity) {
      const st = this._hass?.states[cfg.when_entity]?.state;
      return st === "on" || st === "true";
    }
    const mins = (t) => { const m = String(t || "").match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
    const s = mins(cfg.start);
    const e = mins(cfg.end);
    if (s == null || e == null || s === e) return false;
    const d = new Date();
    const m = d.getHours() * 60 + d.getMinutes();
    return s < e ? m >= s && m < e : m >= s || m < e; // start > end = overnight (e.g. 22:00–06:30)
  }

  _ambientStart() {
    this._lastActivity = Date.now();
    this._onActivity = () => {
      const now = Date.now();
      this._lastActivity = now;
      const { night } = this._ambientCfg();
      if (this._wakeUntil && now < this._wakeUntil && night) this._wakeUntil = now + (Number(night.wake_seconds) || 60) * 1000;
    };
    this._activityEvents = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    this._activityEvents.forEach((ev) => window.addEventListener(ev, this._onActivity, { passive: true }));
    clearInterval(this._ambTimer);
    this._ambTimer = setInterval(() => this._ambientTick(), 5000);
    setTimeout(() => this._ambientTick(), 0);
  }

  _ambientStop() {
    (this._activityEvents || []).forEach((ev) => window.removeEventListener(ev, this._onActivity));
    clearInterval(this._ambTimer);
    clearInterval(this._slideTimer);
    this._saverOn = false;
    this._nightOn = false;
  }

  _ambientTick() {
    if (!this._built || !this._config || !this._nightEl) return;
    const { night, saver } = this._ambientCfg();
    const editing = this._inEditor();
    const now = Date.now();
    const awake = this._wakeUntil && now < this._wakeUntil;
    const nightOn = !!(!editing && night && this._isNight(night) && !awake);
    const active = this.shadowRoot.activeElement;
    const busy = this._dlg?.open || (active && this._todoBox?.contains(active));
    const idle = saver ? now - this._lastActivity >= Math.max(0.05, Number(saver.after) || 5) * 60000 : false;
    const saverOn = !!(!editing && !nightOn && saver && !busy && (this._saverOn || idle));
    if ((nightOn && !this._nightOn) || (saverOn && !this._saverOn)) this._ambientEnter();
    this._setNight(nightOn ? night : null);
    this._setSaver(saverOn ? saver : null);
    if (nightOn || saverOn) {
      if (!this._ambFetched || now - this._ambFetched > 10 * 60000) this._fetchAmbient();
      this._updateAmbient();
    }
  }

  // Going dark or into the screensaver: show today again in the default view.
  // #38: the overlays cover the whole card, but their content (clock, photos, events) sits on the part of the
  // card that is actually on screen – so a card taller than the screen doesn't push the clock below the fold.
  _ambFit() {
    const card = this.shadowRoot?.querySelector("ha-card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || r.height;
    const top = Math.max(r.top, 0);
    const bot = Math.min(r.bottom, vh);
    const fits = r.top >= -1 && r.bottom <= vh + 1;
    const ok = !fits && bot - top > 120;
    [this._nightEl, this._saverEl].forEach((el) => {
      if (!el) return;
      el.style.setProperty("--at", ok ? `${Math.round(top - r.top)}px` : "0px");
      el.style.setProperty("--ah", ok ? `${Math.round(bot - top)}px` : "100%");
    });
  }

  _ambientEnter() {
    const def = VIEWS.includes(this._config.default_view) ? this._config.default_view : "agenda";
    if (!sameDay(this._anchor, new Date()) || this._view !== def) {
      this._anchor = startOfDay(new Date());
      this._view = def;
      this._fetchEvents(false);
    }
    this._fetchAmbient();
  }

  _wake(seconds) {
    const { night } = this._ambientCfg();
    this._wakeUntil = Date.now() + (seconds || Number(night?.wake_seconds) || 60) * 1000;
    this._lastActivity = Date.now();
    this._ambientTick();
  }

  // Today + the next two days from every visible calendar, independent of the calendar view.
  async _fetchAmbient() {
    if (!this._hass) return;
    this._ambFetched = Date.now();
    const start = startOfDay(new Date());
    const end = addDays(start, 3);
    const lists = await Promise.all(this._calendars.filter((c) => this._hass.states[c.entity] && !this._hidden.has(c.entity)).map(async (cal) => {
      try {
        const res = await this._hass.callApi("GET",
          `calendars/${cal.entity}?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`);
        return (res || []).filter((e) => this._keep(e, cal)).map((e) => this._normalize(e, cal));
      } catch (e) { return []; }
    }));
    this._ambEvents = lists.flat().filter((ev) => !this._isBanner(ev)).sort((a, b) => a.start - b.start);
    this._updateAmbient();
  }

  _ambLine(ev, dayLabel) {
    const running = !ev.allDay && ev.start <= new Date() && ev.end > new Date();
    const when = ev.allDay ? (this._isBday(ev) ? this._yearlyLabel(ev, true) : this._t("all_day")) : running ? this._t("now") : this._time(ev.start);
    const icon = this._typeIcon(ev);
    return `<div class="amb-ev" style="--c:${esc(ev.cal.color)}"><span class="amb-ev-day">${esc(dayLabel)}</span>
      <span class="amb-ev-when">${esc(when)}</span>${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : `<span class="amb-dot"></span>`}
      <span class="amb-ev-title">${esc(ev.summary)}</span></div>`;
  }

  _ambWeather(day, withLow = true) {
    const f = this._forecast[dayKey(day)];
    const st = this._config.weather_entity && this._hass?.states[this._config.weather_entity];
    if (sameDay(day, new Date()) && st) {
      return `<span class="amb-wx"><ha-icon icon="${wxIcon(st.state)}" style="color:${wxColor(st.state)}"></ha-icon>${round(st.attributes.temperature)}°${f && withLow ? `<i>${round(f.temperature)}° / ${round(f.templow)}°</i>` : ""}</span>`;
    }
    if (!f) return "";
    return `<span class="amb-wx"><ha-icon icon="${wxIcon(f.condition)}" style="color:${wxColor(f.condition)}"></ha-icon>${round(f.temperature)}°${withLow && f.templow != null ? `<i>/ ${round(f.templow)}°</i>` : ""}</span>`;
  }

  _updateAmbient() {
    if (this._nightOn || this._saverOn) this._ambFit();
    const now = new Date();
    const evs = this._ambEvents || [];
    const tomorrow = addDays(startOfDay(now), 1);
    const dateTxt = this._fmt({ weekday: "long", day: "numeric", month: "long" }).format(now);
    // small drift every minute so nothing stays burnt into the screen
    const minute = Math.floor(now.getTime() / 60000);
    if (minute !== this._driftMin) {
      this._driftMin = minute;
      this._drift = [Math.round((Math.random() - 0.5) * 80), Math.round((Math.random() - 0.5) * 60)];
    }
    const [dx, dy] = this._drift || [0, 0];

    if (this._nightOn && this._nightStyle === "clock") {
      const tmr = evs.filter((e) => sameDay(e.start, tomorrow) || (e.allDay && e.start <= tomorrow && e.end > tomorrow)).slice(0, 2);
      const box = this._nightEl.querySelector(".amb-box");
      box.style.setProperty("--sx", `${dx}px`);
      box.style.setProperty("--sy", `${dy}px`);
      box.querySelector(".amb-time").textContent = this._time(now);
      box.querySelector(".amb-date").textContent = dateTxt;
      box.querySelector(".amb-next").innerHTML = (tmr.length ? tmr.map((e) => this._ambLine(e, this._t("tomorrow"))).join("") : `<div class="amb-ev muted">${esc(this._t("nothing_tomorrow"))}</div>`)
        + (this._forecast[dayKey(tomorrow)] ? `<div class="amb-tw">${esc(this._t("tomorrow"))} ${this._ambWeather(tomorrow)}</div>` : "");
    }

    if (this._saverOn) {
      const info = this._saverEl.querySelector(".saver-info");
      info.hidden = this._saverCfg?.show_info === false;
      info.style.setProperty("--sx", `${dx / 2}px`);
      info.style.setProperty("--sy", `${dy / 3}px`);
      info.querySelector(".amb-time").textContent = this._time(now);
      info.querySelector(".amb-date").innerHTML = `${esc(dateTxt)} ${this._ambWeather(now)}`;
      const nowMs = now.getTime();
      const todayLeft = evs.filter((e) => sameDay(e.start, now) && !e.allDay && e.end.getTime() > nowMs);
      const allDayToday = evs.filter((e) => e.allDay && e.start <= now && e.end > now && this._isBday(e));
      const tomorrowEvs = evs.filter((e) => sameDay(e.start, tomorrow));
      let lines = [...allDayToday.slice(0, 1).map((e) => this._ambLine(e, this._t("today"))), ...todayLeft.slice(0, 2).map((e) => this._ambLine(e, this._t("today")))];
      if (!todayLeft.length) {
        lines.push(`<div class="amb-ev muted">${esc(this._t("nothing_today"))}</div>`);
        if (tomorrowEvs[0]) lines.push(this._ambLine(tomorrowEvs[0], this._t("tomorrow")));
      }
      const cd = (this._countdowns || []).find((c) => startOfDay(c.start) > startOfDay(now));
      if (cd) {
        const n = Math.round((startOfDay(cd.start) - startOfDay(now)) / 864e5);
        lines.push(`<div class="amb-cd"><ha-icon icon="${esc(cd.icon || "mdi:timer-sand")}"></ha-icon><b>${n}</b> ${esc(this._n().days(n))} · ${esc(cd.name)}</div>`);
      }
      info.querySelector(".amb-next").innerHTML = lines.join("");
    }
  }

  _setNight(cfg) {
    const el = this._nightEl;
    if (!cfg) {
      if (this._nightOn) { el.classList.remove("on"); this._nightOn = false; }
      return;
    }
    const style = cfg.style === "dim" ? "dim" : "clock";
    const b = Math.max(5, Math.min(100, Number(cfg.brightness) || 30)) / 100;
    el.style.setProperty("--nb", String(b));
    if (!this._nightOn || this._nightStyle !== style) {
      this._nightStyle = style;
      el.className = `amb night style-${style} on`;
      el.innerHTML = `<div class="amb-stage">${style === "clock"
        ? `<div class="amb-box"><div class="amb-time"></div><div class="amb-date"></div><div class="amb-next"></div></div><div class="amb-hint">${esc(this._t("tap_wake"))}</div>`
        : `<div class="amb-hint">${esc(this._t("tap_wake"))}</div>`}</div>`;
      this._nightOn = true;
      this._ambFit();
      this._updateAmbient();
    }
  }

  _setSaver(cfg) {
    const el = this._saverEl;
    if (!cfg) {
      if (this._saverOn) {
        this._saverOn = false;
        el.classList.remove("on");
        clearInterval(this._slideTimer);
      }
      return;
    }
    this._saverCfg = cfg;
    if (this._saverOn) return;
    this._saverOn = true;
    el.className = "amb saver on nophotos";
    el.innerHTML = `<div class="amb-stage"><div class="ph"><div class="ph-bg"></div><div class="ph-img"></div></div><div class="ph"><div class="ph-bg"></div><div class="ph-img"></div></div>
      <div class="saver-shade"></div>
      <div class="saver-info"><div class="saver-left"><div class="amb-time"></div><div class="amb-date"></div></div><div class="amb-next"></div></div></div>`;
    this._phFront = 0;
    this._updateAmbient();
    this._loadPhotos(cfg).then(() => {
      if (!this._saverOn) return;
      if (this._photos?.length) {
        this._nextPhoto();
        clearInterval(this._slideTimer);
        this._slideTimer = setInterval(() => this._nextPhoto(), Math.max(5, Number(cfg.interval) || 20) * 1000);
      }
    });
  }

  // Photos: `media:` is a Home Assistant media source folder (e.g. media-source://media_source/local/photos),
  // `images:` a list of plain URLs (e.g. /local/photos/beach.jpg). Both can be combined.
  async _loadPhotos(cfg) {
    const key = JSON.stringify([cfg.media || cfg.folder || "", cfg.images || [], cfg.shuffle]);
    if (this._photos && this._photosKey === key && Date.now() - this._photosAt < 3600e3) return;
    const list = [];
    [].concat(cfg.images || []).forEach((u) => u && list.push({ url: String(u) }));
    const walk = async (id, depth) => {
      const r = await this._hass.callWS({ type: "media_source/browse_media", media_content_id: id });
      for (const c of r?.children || []) {
        if (list.length >= 500) break;
        if (c.media_class === "image" || String(c.media_content_type || "").startsWith("image")) list.push({ id: c.media_content_id });
        else if (c.can_expand && depth < 2) await walk(c.media_content_id, depth + 1);
      }
    };
    const src = cfg.media || cfg.folder;
    if (src && this._hass) {
      try { await walk(src, 0); } catch (e) { console.warn("home-calendar-card: could not read screensaver photos from", src, e); }
    }
    if (cfg.shuffle !== false) {
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    }
    this._photos = list;
    this._photosKey = key;
    this._photosAt = Date.now();
    this._photoIdx = 0;
  }

  async _photoUrl(p) {
    if (p.url) return p.url;
    const r = await this._hass.callWS({ type: "media_source/resolve_media", media_content_id: p.id, expires: 3600 });
    return this._hass.hassUrl ? this._hass.hassUrl(r.url) : r.url;
  }

  async _nextPhoto(tries = 0) {
    if (!this._saverOn || !this._photos?.length || tries > 3) return;
    const p = this._photos[this._photoIdx++ % this._photos.length];
    let url;
    try { url = await this._photoUrl(p); } catch (e) { this._nextPhoto(tries + 1); return; }
    const img = new Image();
    img.onload = () => {
      if (!this._saverOn) return;
      const layers = this._saverEl.querySelectorAll(".ph");
      const next = layers[this._phFront ? 0 : 1];
      const prev = layers[this._phFront ? 1 : 0];
      const css = `url("${String(url).replace(/"/g, "%22")}")`;
      next.querySelector(".ph-bg").style.backgroundImage = css;
      const im = next.querySelector(".ph-img");
      im.style.backgroundImage = css;
      im.style.animation = "none";
      void im.offsetWidth; // restart the slow zoom
      im.style.animation = "";
      next.classList.add("show");
      prev.classList.remove("show");
      this._phFront = this._phFront ? 0 : 1;
      this._saverEl.classList.remove("nophotos");
    };
    img.onerror = () => this._nextPhoto(tries + 1);
    img.src = url;
  }

  /* ---------------------------------------------------------------- layout */

  _inEditor() {
    if (this.preview || this.editMode) return true;
    try { if (new URLSearchParams(location.search).get("edit") === "1") return true; } catch (e) { /* ignore */ }
    let n = this;
    for (let i = 0; i < 40 && n; i++) {
      const tag = n.localName || "";
      if (tag === "hui-card-preview" || tag === "hui-dialog-edit-card" || tag === "hui-card-edit-mode" || tag === "hui-card-options") return true;
      n = n.parentNode || n.host;
    }
    return false;
  }

  _computeMode() {
    const want = String(this._config.layout || "card").toLowerCase();
    if (want !== "fill" && want !== "fullscreen") return "card";
    if (this._inEditor()) return "card"; // never cover the screen while editing the dashboard
    if (want === "fullscreen") {
      let off = false;
      try { off = sessionStorage.getItem("home-calendar-card:fs-off") === "1"; } catch (e) { /* ignore */ }
      return off ? "fill" : "fullscreen";
    }
    return "fill";
  }

  _zoom(mode) {
    const s = this._config.scale;
    if (s != null && s !== "auto" && s !== "") return Math.max(0.5, Math.min(3, Number(s) || 1));
    if (mode === "card") return 1;
    const z = Math.min(window.innerWidth / 1440, window.innerHeight / 860);
    return Math.round(Math.max(1, Math.min(2.5, z)) * 100) / 100;
  }

  _applyLayout(fromResize = false) {
    if (!this._inner) return;
    const mode = this._computeMode();
    const zoom = this._zoom(mode);
    const changed = mode !== this._mode || zoom !== this._zoomVal;
    this._mode = mode;
    this._zoomVal = zoom;
    if (changed) {
      this.setAttribute("layout", mode);
      this.style.setProperty("--hcc-zoom", String(zoom));
      this._keepAwake();
      this._renderFsControls();
      if (fromResize) this._render();
    }
    // appearance sliders: countdown_size / event_size in % (80) or as a factor (0.8)
    const pct = (v, lo, hi) => {
      let n = Number(v);
      if (!(n > 0)) return 1;
      if (n > 3) n /= 100;
      return Math.max(lo, Math.min(hi, n));
    };
    this.style.setProperty("--cd-scale", String(pct(this._config.countdown_size, 0.5, 1.5)));
    this.style.setProperty("--ev-scale", String(pct(this._config.event_size, 0.8, 1.6)));
    // #40: top bar (tabs, navigation, date range, + Event) and calendar chips
    this.style.setProperty("--tb-scale", String(pct(this._config.toolbar_size, 0.8, 1.6)));
    // #41: add / edit / event pop-ups
    this.style.setProperty("--dlg-scale", String(pct(this._config.popup_size, 0.8, 1.6)));
    const pk = this._config.priority_keywords;
    this._prioWords = (Array.isArray(pk) ? pk : String(pk || "").split(/[,|]/)).map((w) => String(w).trim().toLowerCase()).filter(Boolean);
    // dialogs are zoomed, so their screen-based limits (vw / vh) are divided by the same factor to stay on screen
    this.style.setProperty("--dlg-z", String((this._zoomVal || 1) * pct(this._config.popup_size, 0.8, 1.6)));
    this._inner.classList.toggle("has-todo", hasTodo(this._config));
    // Timeline week switches to the list week on narrow cards (phones)
    if (fromResize && this._view === "week" && this._config.week_style === "timeline" && this._tlWide !== undefined
      && this._tlWide !== (this._main?.clientWidth || this.clientWidth || 9999) >= 600) this._render();
    if (this._gridOn()) {
      const bp = clampInt(this._config.grid.phone_breakpoint, 200, 2000, 600);
      const w = this.clientWidth || 9999;
      if (fromResize && (w < bp) !== !!this._isPhone) this._render();
      return;
    }
    let pos = String(this._config.todo_position || "auto").toLowerCase();
    if (pos === "side") pos = "right";
    if (!["top", "bottom", "left", "right"].includes(pos)) pos = mode === "card" ? "bottom" : "right";
    ["top", "bottom", "left", "right"].forEach((p) => this._inner.classList.toggle(`pos-${p}`, p === pos));
  }

  _renderFsControls() {
    const box = this.shadowRoot.querySelector(".fs-ctl");
    if (!box) return;
    if (this._mode !== "fullscreen") { box.innerHTML = ""; return; }
    const isFs = !!document.fullscreenElement;
    box.innerHTML = `
      ${document.fullscreenEnabled ? `<button class="icon" data-action="browser-fs" title="${esc(this._t(isFs ? "fs_exit" : "fs_browser"))}"><ha-icon icon="${isFs ? "mdi:fullscreen-exit" : "mdi:fullscreen"}"></ha-icon></button>` : ""}
      <button class="icon" data-action="fs-off" title="${esc(this._t("fs_off"))}"><ha-icon icon="mdi:dock-window"></ha-icon></button>`;
  }

  async _keepAwake() {
    const want = this._config?.keep_awake ?? (this._mode === "fullscreen" || this._mode === "fill");
    if (!want || !this.isConnected) {
      if (this._wakeLock) { this._wakeLock.release().catch(() => {}); this._wakeLock = null; }
      return;
    }
    if (this._wakeLock || !navigator.wakeLock || document.visibilityState !== "visible") return;
    try {
      this._wakeLock = await navigator.wakeLock.request("screen");
      this._wakeLock.addEventListener("release", () => { this._wakeLock = null; });
    } catch (e) { /* not allowed (needs HTTPS) – ignore */ }
  }

  async _browserFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch (e) { /* ignore */ }
    setTimeout(() => this._renderFsControls(), 300);
  }

  _applyTheme() {
    const key = THEMES[this._config.theme] ? this._config.theme : "auto";
    if (key === this._themeKey) return;
    this._themeKey = key;
    const t = THEMES[key];
    Object.entries(THEME_VARS).forEach(([k, cssVar]) => {
      if (t.vars) this.style.setProperty(cssVar, t.vars[k]); else this.style.removeProperty(cssVar);
    });
    if (t.vars) this.style.setProperty("color-scheme", t.dark ? "dark" : "light"); else this.style.removeProperty("color-scheme");
    this.setAttribute("data-theme", key);
  }

  _render() {
    if (!this._config) return;
    if (!this._built) this._build();
    this._applyTheme();
    this._applyLayout();
    if (this._todoKey === null || this._todoKey === undefined || this._hass) this._buildTodo();
    const c = this._config;
    const body = this._view === "month" ? this._renderMonth() : this._view === "week" ? (this._timeline() ? this._renderTimeline() : this._renderWeek())
      : this._view === "planner" ? this._renderPlanner() : this._view === "year" ? this._renderYear() : this._renderAgenda();
    const maxH = c.max_height ? ` style="max-height:${esc(c.max_height)};overflow:auto"` : "";
    if (this._gridOn()) { this._renderGrid(body, maxH); return; }
    if (this._inner.classList.contains("lg")) this._leaveGrid();
    const part = {
      header: () => this._renderHeader(),
      countdowns: () => this._renderCountdowns(),
      toolbar: () => this._renderToolbar(),
      chips: () => (this._calendars.length > 1 ? this._renderChips() : ""),
    };
    this._main.innerHTML = `
      ${sectionList(c).map((k) => part[k]()).join("")}
      <div class="progress ${this._loading ? "on" : ""}"></div>
      ${this._error ? `<div class="error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${esc(this._error)}</div>` : ""}
      <div class="body view-${this._view}"${maxH}>${body}</div>`;
  }

  /* ------------------------------------------------------------- grid layout */

  _gridOn() { const g = this._config?.grid; return !!(g && typeof g === "object" && g.blocks && typeof g.blocks === "object"); }

  // The layout in use right now: the phone layout on narrow cards, else desktop. Without a phone layout,
  // narrow cards stack the desktop blocks full-width in reading order.
  _activeLayout() {
    const g = this._config.grid;
    const bp = clampInt(g.phone_breakpoint, 200, 2000, 600);
    const w = this.clientWidth || this.getBoundingClientRect().width || 9999;
    this._isPhone = w > 0 && w < bp;
    if (this._isPhone && g.phone?.blocks) return { ...normLayout(g.phone), phone: true };
    const L = normLayout(g);
    if (!this._isPhone) return L;
    // phones are touched anyway, so auto-hide blocks simply show in the stack
    const rank = (b) => (b.name === "calendar" ? 1e4 : b.name === "todo" ? 2e4 : b.row * 100 + b.col);
    const order = L.blocks.filter((b) => b.show !== "hide").sort((a, b) => rank(a) - rank(b));
    const blocks = order.map((b, i) => ({ ...b, col: 1, w: 1, h: 1, row: i + 1, show: "show" }));
    return { columns: 1, rows: "auto", blocks, phone: true, stacked: true };
  }

  _gridTemplate(L) {
    const full = this._mode !== "card";
    const cols = trackList(L.col_sizes, L.columns, "minmax(0, 1fr)") || `repeat(${L.columns}, minmax(0, 1fr))`;
    const vis = L.blocks.filter((b) => b.show !== "hide");
    const used = Math.max(1, ...vis.map((b) => b.row + b.h - 1));
    let rows;
    if (L.rows !== "auto") {
      const n = Math.max(L.rows, used);
      const rowH = `${clampInt(this._config.grid.row_height, 20, 600, 80)}px`;
      rows = trackList(L.row_sizes, n, full ? "minmax(0, 1fr)" : `minmax(${rowH}, auto)`)
        || (full ? `repeat(${n}, minmax(0, 1fr))` : `repeat(${n}, minmax(${rowH}, auto))`);
    } else {
      // auto rows: the calendar's rows stretch to fill the screen, the rest fit their content
      const grow = new Set();
      vis.filter((b) => b.name === "calendar")
        .forEach((b) => { for (let r = b.row; r < b.row + b.h; r++) grow.add(r); });
      rows = trackList(L.row_sizes, used, "auto")
        || Array.from({ length: used }, (_, i) => (grow.has(i + 1) && full ? "minmax(0, 1fr)" : "auto")).join(" ");
    }
    return { cols, rows };
  }

  _renderGrid(body, maxH) {
    const c = this._config;
    const g = c.grid;
    const L = this._activeLayout();
    const inner = this._inner;
    inner.classList.add("lg");
    inner.classList.toggle("lg-phone", !!L.phone);
    inner.classList.toggle("lg-fixed", L.rows !== "auto" && this._mode !== "card");
    ["top", "bottom", "left", "right"].forEach((p) => inner.classList.remove(`pos-${p}`));
    const { cols, rows } = this._gridTemplate(L);
    inner.style.gridTemplateColumns = cols;
    inner.style.gridTemplateRows = rows;
    const gap = clampInt(g.gap, 0, 64, 12);
    inner.style.gap = `${gap}px`;
    if (g.padding !== undefined && g.padding !== "") inner.style.padding = `${clampInt(g.padding, 0, 80, 0)}px`; else inner.style.removeProperty("padding");
    const area = (b) => `grid-area:${b.row} / ${b.col} / span ${b.h} / span ${b.w}`;
    // To-do block on Auto-hide = a pop-up opened from a small button; the calendar grows into its space if it can.
    const tbk = L.blocks.find((b) => b.name === "todo");
    const pop = hasTodo(c) && !!tbk && tbk.show === "autohide";
    if (pop !== this._todoPopMode) { this._todoPopMode = pop; if (!pop) this._todoPopOpen = false; }
    let calRect = null;
    if (pop) {
      const cal = L.blocks.find((b) => b.name === "calendar");
      const others = L.blocks.filter((b) => b.show === "show" && b.name !== "calendar" && b.name !== "todo" && (b.name !== "todo"));
      const box = (r1, c1, r2, c2) => ({ row: r1, col: c1, h: r2 - r1 + 1, w: c2 - c1 + 1 });
      const r1 = Math.min(cal.row, tbk.row); const r2 = Math.max(cal.row + cal.h, tbk.row + tbk.h) - 1;
      const c1 = Math.min(cal.col, tbk.col); const c2 = Math.max(cal.col + cal.w, tbk.col + tbk.w) - 1;
      const hit = (a) => others.some((b) => a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h);
      calRect = [box(r1, c1, r2, c2), box(cal.row, c1, cal.row + cal.h - 1, c2), box(r1, cal.col, r2, cal.col + cal.w - 1)]
        .find((a) => !hit(a)) || null;
    }
    const editing = this._inEditor();
    const views = this._viewList();
    const canAdd = c.allow_add !== false && this._writable().length > 0;
    const parts = {
      date: () => `<div class="title-block"><div class="eyebrow">${esc(c.title || this._fmt({ weekday: "long" }).format(new Date()))}</div><div class="big">${esc(c.title
        ? this._fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date()) : this._fmt({ day: "numeric", month: "long" }).format(new Date()))}</div></div>`,
      clock: () => `<div class="hclock">${this._clockHtml()}</div>`,
      weather: () => this._renderNowWeather(),
      countdowns: () => this._renderCountdowns(),
      // #14: "Show view selector" / "Show date navigation" off also hide their boxes in a custom grid
      views: () => this._config.show_view_selector === false ? "" : `<div class="seg">${views.map(([v, l]) => `<button class="${this._view === v ? "on" : ""}" data-action="view" data-view="${v}">${l}</button>`).join("")}</div>`,
      nav: () => this._config.show_date_navigation === false ? "" : `<div class="nav">
        <button class="icon" data-action="prev" title="${esc(this._t("prev"))}"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
        <button class="today" data-action="today">${esc(this._t("today"))}</button>
        <button class="icon" data-action="next" title="${esc(this._t("next"))}"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
        ${this._syncBtn()}
        <span class="range">${esc(this._rangeLabel())}</span>
        ${c.layout === "fullscreen" && this._mode === "fill" && !editing ? `<button class="icon" data-action="fs-on" title="${esc(this._t("back_fs"))}"><ha-icon icon="mdi:fullscreen"></ha-icon></button>` : ""}
      </div>`,
      add: () => (canAdd ? `<button class="add" data-action="add"><ha-icon icon="mdi:plus"></ha-icon><span>${esc(this._t("event_btn"))}</span></button>` : ""),
      chips: () => (this._calendars.length > 1 ? this._renderChips() : ""),
      calendar: () => `<div class="body view-${this._view}"${maxH}>${body}</div>`,
    };
    let html = "";
    let hasAh = false;
    L.blocks.forEach((b) => {
      if (b.name === "todo" || b.show === "hide") return;
      const inner = parts[b.name]();
      if (!inner && b.name !== "calendar") return;
      if (b.show === "autohide") hasAh = true;
      html += `<div class="lb lb-${b.name} ${b.show === "autohide" ? "ah" : ""}" style="${area(b.name === "calendar" && calRect ? calRect : b)}">${inner}</div>`;
    });
    if (pop) html += `<button class="todo-fab ${this._todoPopOpen ? "on" : ""}" data-action="todo-pop" title="${esc(c.todo_title || this._t("todo"))}"><ha-icon icon="mdi:checkbox-marked-circle-outline"></ha-icon><span class="n"></span></button>`;
    this._main.innerHTML = `${html}
      <div class="progress ${this._loading ? "on" : ""}"></div>
      ${this._error ? `<div class="error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${esc(this._error)}</div>` : ""}`;
    // the to-do list is a persistent element, so it's placed rather than re-drawn
    const tb = L.blocks.find((b) => b.name === "todo");
    const box = this._todoBox;
    if (box) {
      const showTodo = hasTodo(c) && tb && tb.show !== "hide";
      box.classList.toggle("lg-off", !showTodo);
      box.classList.remove("ah");
      box.classList.toggle("todo-pop", !!showTodo && pop);
      box.classList.toggle("pop-open", !!showTodo && pop && !!this._todoPopOpen);
      // the pop-up opens in the place and size given to the to-do block in the designer, on top of the calendar
      if (showTodo) box.style.gridArea = `${tb.row} / ${tb.col} / span ${tb.h} / span ${tb.w}`;
      else box.style.gridArea = "";
      if (pop) { const n = box.querySelector(".todo-count")?.textContent || ""; const f = this.shadowRoot.querySelector(".todo-fab .n"); if (f) f.textContent = n; }
    }
    this._hasAh = hasAh;
    inner.classList.toggle("ah-show", editing || !!this._ahShown);
  }

  _leaveGrid() {
    const inner = this._inner;
    inner.classList.remove("lg", "lg-phone", "lg-fixed", "ah-show");
    ["gridTemplateColumns", "gridTemplateRows", "gap", "padding"].forEach((k) => { inner.style[k] = ""; });
    if (this._todoBox) { this._todoBox.style.gridArea = ""; this._todoBox.classList.remove("lg-off", "ah", "todo-pop", "pop-open"); }
    this._todoPopMode = false;
    this._todoPopOpen = false;
    this._hasAh = false;
    this._applyLayout();
  }

  // Auto-hide blocks: the first tap shows them (and is swallowed so it doesn't also press something),
  // they hide again after grid.autohide_seconds without a tap.
  _ahPointer(e) {
    if (this._todoPopOpen && !e.composedPath().some((n) => n === this._todoBox || n === this._dlg || n?.classList?.contains?.("todo-fab"))) {
      this._setTodoPop(false); // tap outside the to-do pop-up closes it
    }
    if (e.composedPath().some((n) => n === this._todoBox || n?.classList?.contains?.("todo-fab"))) return;
    if (!this._hasAh || !this._gridOn() || this._inEditor()) return;
    const secs = clampInt(this._config.grid.autohide_seconds, 2, 600, 10);
    clearTimeout(this._ahTimer);
    if (!this._ahShown) {
      this._ahShown = true;
      this._ahSwallow = true;
      this._inner.classList.add("ah-show");
    }
    this._ahTimer = setTimeout(() => { this._ahShown = false; this._inner?.classList.remove("ah-show"); }, secs * 1000);
  }

  _renderHeader() {
    const now = new Date();
    const c = this._config;
    const eyebrow = c.title || this._fmt({ weekday: "long" }).format(now);
    const big = c.title
      ? this._fmt({ weekday: "long", day: "numeric", month: "long" }).format(now)
      : this._fmt({ day: "numeric", month: "long" }).format(now);
    return `<div class="header">
      <div class="title-block"><div class="eyebrow">${esc(eyebrow)}</div><div class="big">${esc(big)}</div></div>
      ${c.show_clock ? `<div class="hclock">${this._clockHtml()}</div>` : ""}
      ${this._renderNowWeather()}
    </div>`;
  }

  // Header clock: 24h/12h from clock_format ("auto" follows time_format / the HA profile), seconds optional.
  _clock12() {
    const cf = this._config.clock_format || "auto";
    if (cf === "12h" || cf === "24h") return cf === "12h";
    const tf = this._config.time_format;
    if (tf === "12h" || tf === "24h") return tf === "12h";
    const prof = this._hass?.locale?.time_format;
    if (prof === "12" || prof === "24") return prof === "12";
    return !!this._fmt({ hour: "numeric" }).resolvedOptions().hour12;
  }

  _clockHtml() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const h12 = this._clock12();
    let h = now.getHours();
    let ampm = "";
    if (h12) {
      try { ampm = this._fmt({ hour: "numeric", hour12: true }).formatToParts(now).find((x) => x.type === "dayPeriod")?.value || ""; } catch (e) { /* ignore */ }
      if (!ampm) ampm = h < 12 ? "AM" : "PM";
      h = h % 12 || 12;
    }
    const secs = this._config.clock_seconds !== false;
    return `<span class="hm">${h12 ? h : pad(h)}:${pad(now.getMinutes())}</span>${secs ? `<span class="sec">:${pad(now.getSeconds())}</span>` : ""}${ampm ? `<span class="ampm">${esc(ampm)}</span>` : ""}`;
  }

  _clockTick() {
    if (!this.shadowRoot) return;
    const el = this.shadowRoot.querySelector(".hclock");
    if (el) el.innerHTML = this._clockHtml();
  }

  _renderNowWeather() {
    const id = this._config.weather_entity;
    const st = id && this._hass?.states[id];
    if (!st) return "";
    const unit = st.attributes.temperature_unit || "°";
    const today = this._forecast[dayKey(new Date())];
    const cond = this._hass.formatEntityState ? this._hass.formatEntityState(st) : this._wx(st.state);
    const hiLo = today ? ` · ${round(today.temperature)}°${today.templow != null ? ` / ${round(today.templow)}°` : ""}` : "";
    return `<button class="now-wx" data-action="more-info" data-entity="${esc(id)}" title="${esc(cond)}">
      <ha-icon icon="${wxIcon(st.state)}" style="color:${wxColor(st.state)}"></ha-icon>
      <div><div class="temp">${round(st.attributes.temperature)}<span>${esc(unit)}</span></div>
      <div class="cond">${esc(cond)}${hiLo}</div></div>
    </button>`;
  }

  _renderToolbar() {
    const views = this._viewList();
    const canAdd = this._config.allow_add !== false && this._writable().length > 0;
    const showViews = this._config.show_view_selector !== false;
    const showNav = this._config.show_date_navigation !== false;
    const fsBtn = this._config.layout === "fullscreen" && this._mode === "fill" && !this._inEditor();
    if (!showViews && !showNav && !canAdd && !fsBtn) return "";
    return `<div class="toolbar ${showNav ? "" : "no-nav"}">
      ${showViews ? `<div class="seg">${views.map(([v, l]) => `<button class="${this._view === v ? "on" : ""}" data-action="view" data-view="${v}">${l}</button>`).join("")}</div>` : ""}
      ${showNav ? `<div class="nav">
        <button class="icon" data-action="prev" title="${esc(this._t("prev"))}"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
        <button class="today" data-action="today">${esc(this._t("today"))}</button>
        <button class="icon" data-action="next" title="${esc(this._t("next"))}"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
        ${this._syncBtn()}
        <span class="range">${esc(this._rangeLabel())}</span>
      </div>` : ""}
      ${this._config.layout === "fullscreen" && this._mode === "fill" && !this._inEditor() ? `<button class="icon" data-action="fs-on" title="${esc(this._t("back_fs"))}"><ha-icon icon="mdi:fullscreen"></ha-icon></button>` : ""}
      ${canAdd ? `<button class="add" data-action="add"><ha-icon icon="mdi:plus"></ha-icon><span>${esc(this._t("event_btn"))}</span></button>` : ""}
    </div>`;
  }

  _calChip(c) {
    return `<button class="chip ${this._hidden.has(c.entity) ? "off" : ""}" style="--c:${esc(c.color)}" data-action="toggle-cal" data-entity="${esc(c.entity)}">
        ${this._avatar(c, "sm") || `<span class="dot"></span>`}${esc(this._calName(c))}
      </button>`;
  }

  // Calendars with the same `group:` share one chip that shows/hides them all; the arrow opens the members.
  _renderChips() {
    this._openGroups = this._openGroups || new Set();
    const done = new Set();
    const out = [];
    this._calendars.forEach((c) => {
      const g = String(c.group || "").trim();
      if (!g) { out.push(this._calChip(c)); return; }
      if (done.has(g)) return;
      done.add(g);
      const members = this._calendars.filter((x) => String(x.group || "").trim() === g);
      const visible = members.filter((x) => !this._hidden.has(x.entity)).length;
      const state = visible === 0 ? "off" : visible < members.length ? "part" : "";
      const open = this._openGroups.has(g);
      const stack = members.slice(0, 4).map((m) => this._avatar(m, "sm") || `<span class="dot" style="--c:${esc(m.color)}"></span>`).join("");
      out.push(`<span class="cgroup ${open ? "open" : ""}">
        <button class="chip grp ${state}" style="--c:${esc(members[0].color)}" data-action="toggle-group" data-group="${esc(g)}">
          <span class="gstack">${stack}</span>${esc(g)}<span class="gcount">${state === "part" ? `${visible}/${members.length}` : members.length}</span>
        </button><button class="chip gexp" style="--c:${esc(members[0].color)}" data-action="expand-group" data-group="${esc(g)}" title="${esc(this._t("grp_each"))}"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
        ${open ? `<span class="gmembers">${members.map((m) => this._calChip(m)).join("")}</span>` : ""}
      </span>`);
    });
    return `<div class="chips">${out.join("")}</div>`;
  }

  _wxBadge(d, compact = false) {
    const f = this._forecast[dayKey(d)];
    if (!f) return "";
    const rain = Number(f.precipitation_probability);
    return `<span class="wx ${compact ? "compact" : ""}" title="${esc(this._wx(f.condition))}">
      <ha-icon icon="${wxIcon(f.condition)}" style="color:${wxColor(f.condition)}"></ha-icon>
      <b>${round(f.temperature)}°</b>${f.templow != null ? `<i>${round(f.templow)}°</i>` : ""}
      ${!compact && rain > 0 ? `<span class="rain"><ha-icon icon="mdi:umbrella-outline"></ha-icon>${Math.round(rain)}%</span>` : ""}
    </span>`;
  }

  _eventRow(ev, day) {
    const now = new Date();
    const live = !ev.allDay && ev.start <= now && ev.end > now;
    const past = ev.end <= now;
    const bday = this._isBday(ev);
    const icon = this._typeIcon(ev);
    const label = bday ? this._yearlyLabel(ev) : this._timeLabel(ev, day);
    const c = this._config;
    const tpos = ["left", "right"].includes(c.event_time_position) ? c.event_time_position : "above";
    return `<div class="ev tpos-${tpos} ${live ? "live" : ""} ${past ? "past" : ""} ${bday ? "bday" : ""}" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}">
      <div class="bar"></div>
      <div class="ev-body">
        <div class="ev-time">${live ? `<span class="pulse"></span>${esc(this._t("now"))} · ` : ""}${esc(label)}</div>
        <div class="ev-title">${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : ""}${esc(ev.summary)}</div>
        ${(() => {
          const tt = this._travelChip(ev);
          const loc = ev.location && c.show_event_location !== false;
          return loc || tt ? `<div class="ev-sub">${loc ? `<ha-icon icon="mdi:map-marker-outline"></ha-icon><span>${esc(ev.location)}</span>` : ""}${tt}</div>` : "";
        })()}
      </div>
      ${this._calendars.length > 1 && c.show_event_calendar !== false ? `<div class="ev-cal">${this._avatar(ev.cal)}<span class="ev-cal-name">${esc(this._calName(ev.cal))}</span></div>` : ""}
    </div>`;
  }

  // refresh_interval (minutes); default 5, or 15 when a calendar uses CalDAV (iCloud etc.) – HA only syncs
  // those about every 15 minutes, and each read is heavy on small machines (#32)
  _refreshMs() {
    const set = Number(this._config?.refresh_interval);
    if (set > 0) return Math.max(1, set) * 60e3;
    const caldav = this._calendars?.some((c) => this._hass?.entities?.[c.entity]?.platform === "caldav");
    return (caldav ? 15 : 5) * 60e3;
  }

  _refreshTick() {
    if (document.hidden || !this._hass || !this._config) return;
    if (Date.now() - (this._lastRefresh || 0) < this._refreshMs()) return;
    this._lastRefresh = Date.now();
    this._fetchEvents();
    this._fetchCountdowns();
    this._fetchTodoCal();
  }

  // optional: ask HA to sync its calendars with Google/iCloud every N minutes (#23)
  _startSyncTimer() {
    clearInterval(this._syncTimer);
    this._syncTimer = null;
    const sync = Number(this._config?.calendar_sync_minutes) || 0;
    this._syncEvery = sync;
    if (sync > 0 && this.isConnected) this._syncTimer = setInterval(() => { if (!document.hidden) this._syncNow(false); }, Math.max(5, sync) * 60 * 1000);
  }

  // ⟳ button (#23): HA only syncs Google/CalDAV calendars every ~15 min, so ask it to sync now
  _syncBtn() {
    if (this._config.show_refresh_button === false) return "";
    return `<button class="icon sync ${this._syncing ? "spin" : ""}" data-action="sync" title="${esc(this._t("sync"))}" aria-label="${esc(this._t("sync"))}"><ha-icon icon="mdi:refresh"></ha-icon></button>`;
  }

  async _syncNow(manual = true) {
    if (!this._hass || this._syncing) return;
    const ents = [...new Set([
      ...this._calendars.map((c) => c.entity),
      ...todoLists(this._config).map((l) => l.entity),
      this._config.todo_calendar,
    ].filter((e) => e && this._hass.states[e]))];
    if (!ents.length) return;
    this._syncing = true;
    if (manual) this.shadowRoot?.querySelectorAll(".icon.sync").forEach((b) => b.classList.add("spin"));
    try {
      await this._hass.callService("homeassistant", "update_entity", { entity_id: ents });
      await new Promise((r) => setTimeout(r, 2500)); // give the integration a moment to finish its sync
    } catch (e) {
      if (manual) this._toast(e?.message || this._t("sync_err"));
    } finally {
      this._syncing = false;
      this.shadowRoot?.querySelectorAll(".icon.sync").forEach((b) => b.classList.remove("spin"));
      this._fetchEvents();
      this._fetchCountdowns(true);
      this._fetchTodoCal();
    }
  }

  _renderAgenda() {
    // multi-day events once, on their first visible day (#16)
    this._agFirst = this._config.agenda_multiday === "first";
    try { return this._renderAgendaDays(); } finally { this._agFirst = false; }
  }

  _renderAgendaDays() {
    const { start, days } = this._range();
    const seen = new Set();
    // where the date goes: "both" (left column + heading), "left" or "above" (#14)
    const adPos = ["left", "above"].includes(this._config.agenda_date) ? this._config.agenda_date : "both";
    const longFmt = this._fmt({ weekday: "long", day: "numeric", month: "long" });
    const today = dayKey(new Date());
    // agenda_max_events: show at most this many events in total, across all calendars (0 / unset = no limit)
    const max = Math.floor(Number(this._config.agenda_max_events)) || 0;
    let left = max > 0 ? max : Infinity;
    let out = "";
    for (let i = 0; i < days; i++) {
      if (left <= 0) break; // limit reached: no more days
      const d = addDays(start, i);
      let evs = this._eventsOn(d);
      // #45: also timed events that run over midnight (e.g. Fri 18:00 – Sun 14:00) show once
      if (this._agFirst) evs = evs.filter((ev) => !(this._isMulti(ev) || this._spansDays(ev)) || (!seen.has(ev.id) && seen.add(ev.id)));
      if (evs.length > left) evs = evs.slice(0, left);
      left -= evs.length;
      const hols = this._holidayTags(d);
      const isToday = dayKey(d) === today;
      if (!evs.length && !hols && !isToday && !this._config.show_empty_days) continue;
      out += `<div class="aday ${isToday ? "is-today" : ""} ad-${adPos}">
        <button class="aday-date" data-action="open-day" data-date="${dayKey(d)}">
          <div class="wd">${esc(this._fmt({ weekday: "short" }).format(d))}</div>
          <div class="dn">${d.getDate()}</div>
          <div class="mo">${esc(this._fmt({ month: "short" }).format(d))}</div>
        </button>
        <div class="aday-main">
          <div class="aday-head"><div class="head-l"><span class="rel">${esc(adPos === "above" && Math.abs(Math.round((startOfDay(d) - startOfDay(new Date())) / 864e5)) <= 1 ? `${this._relDay(d)} · ${longFmt.format(d)}` : this._relDay(d))}</span>${hols}</div>${this._wxBadge(d)}</div>
          ${evs.length ? evs.map((ev) => this._eventRow(ev, d)).join("") : hols ? "" : `<div class="empty-day">${esc(this._t("nothing"))}</div>`}
        </div>
      </div>`;
    }
    return out || `<div class="empty"><ha-icon icon="mdi:calendar-check-outline"></ha-icon><div>${esc(this._t("no_events"))}</div></div>`;
  }

  _renderWeek() {
    const { start } = this._range();
    const today = dayKey(new Date());
    // multi-day bars (#16): a strip under the day headings; phones (stacked days) keep the per-day copies
    const wb = this._multiBars() ? this._barLanes(this._barSegs(start, 7), 4) : { bars: [], lanes: 0 };
    const inBar = new Set(wb.bars.map((b) => b.ev.id));
    let out = `<div class="week ${wb.lanes ? "has-bars" : ""}" style="--wl:${wb.lanes}">`;
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      const evs = this._eventsOn(d);
      const copy = (ev) => (inBar.has(ev.id) ? " bar-copy" : "");
      out += `<div class="wcol ${dayKey(d) === today ? "is-today" : ""}">
        <button class="whead" data-action="open-day" data-date="${dayKey(d)}">
          <div class="wd">${esc(this._fmt({ weekday: "short" }).format(d))}</div>
          <div class="dn">${d.getDate()}</div>
          ${this._wxBadge(d, true)}
        </button>
        ${wb.lanes ? `<div class="wlanes"></div>` : ""}
        <div class="wevs">${this._holidaysOn(d).map((ev) => `<div class="whol${copy(ev)}" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}">${esc(ev.summary)}</div>`).join("")}${evs.map((ev) => `
          <div class="wev ${ev.allDay ? "allday" : ""} ${this._isBday(ev) ? "bday" : ""} ${ev.end <= new Date() ? "past" : ""}${copy(ev)}" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}">
            <div class="t"><span class="short">${esc(this._isBday(ev) ? this._yearlyLabel(ev, true) : this._shortLabel(ev, d))}</span><span class="full">${esc(this._isBday(ev) ? this._yearlyLabel(ev) : this._timeLabel(ev, d))}</span></div><div class="s">${this._typeIcon(ev) ? `<ha-icon icon="${esc(this._typeIcon(ev))}"></ha-icon>` : ""}${esc(ev.summary)}</div>
          </div>`).join("")}</div>
      </div>`;
    }
    out += wb.bars.map((b) => this._barHtml(b, "wbar", `--a:${b.a};--n:${b.b - b.a + 1}`)).join("");
    if (wb.lanes) requestAnimationFrame(() => this._placeWeekBars());
    return out + `</div>`;
  }

  _viewList() {
    const v = [["agenda", this._t("agenda")], ["week", this._t("week")], ["month", this._t("month")], ["planner", this._t("planner")]];
    if (this._config.show_year_view !== false) v.push(["year", this._t("year")]);
    return v;
  }

  _timeline() {
    if (this._config.week_style !== "timeline") return false;
    this._tlWide = !this._isPhone && (this._main?.clientWidth || this.clientWidth || 9999) >= 600;
    return this._tlWide;
  }

  // Timeline week (#24): hours down the side, events as blocks as tall as they last, overlaps side by side.
  _renderTimeline() {
    const { start } = this._range();
    const today = dayKey(new Date());
    const days = [...Array(7)].map((_, i) => addDays(start, i));
    const clampH = (v, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== "" && v != null ? Math.min(24, Math.max(0, n)) : dflt; };
    let h0 = clampH(this._config.week_hour_start, 7);
    let h1 = clampH(this._config.week_hour_end, 22);
    if (h1 <= h0) h1 = Math.min(24, h0 + 1);
    // timed events, as minutes within each day
    const cols = days.map((d) => {
      const next = addDays(d, 1);
      return this._onDay(d).filter((ev) => !ev.allDay).map((ev) => {
        const sm = ev.start <= d ? 0 : (ev.start - d) / 6e4;
        const em = ev.end >= next ? 1440 : Math.max(sm + 15, (ev.end - d) / 6e4);
        return { ev, sm, em, starts: ev.start >= d, ends: ev.end <= next };
      });
    });
    // widen the hours to fit events that start/end that day; pieces of overnight events outside the hours are pinned to the edge
    cols.flat().forEach(({ sm, em, starts, ends }) => {
      if (starts) { h0 = Math.min(h0, Math.floor(sm / 60)); if (sm >= h1 * 60) h1 = Math.min(24, Math.floor(sm / 60) + 1); }
      if (ends) h1 = Math.max(h1, Math.min(24, Math.ceil(em / 60)));
    });
    const span = (h1 - h0) * 60;
    const pct = (m) => ((m - h0 * 60) / span) * 100;
    // all-day strip: all-day events as bars across the week
    const seen = new Map();
    days.forEach((d, i) => this._onDay(d).filter((ev) => ev.allDay).forEach((ev) => {
      const sg = seen.get(ev.id) || { ev, a: i, b: i, cl: ev.start < start, cr: false };
      sg.b = i; seen.set(ev.id, sg);
    }));
    const wkEnd = addDays(start, 7);
    seen.forEach((sg) => { sg.cr = sg.ev.end > wkEnd; });
    const segs = [...seen.values()].sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a) || x.ev.summary.localeCompare(y.ev.summary));
    const lanes = this._barLanes(segs, 99);
    const label = (h) => esc(this._time(new Date(2000, 0, 1, h, 0)));
    const now = new Date();
    const nowM = now.getHours() * 60 + now.getMinutes();
    const canAdd = this._config.allow_add !== false && this._writable().length > 0;
    let out = `<div class="tl" style="--tln:${h1 - h0}">
      <div class="tl-row tl-heads"><div class="tl-gut"></div>${days.map((d) => `
        <button class="whead tl-day ${dayKey(d) === today ? "is-today" : ""}" data-action="open-day" data-date="${dayKey(d)}">
          <div class="wd">${esc(this._fmt({ weekday: "short" }).format(d))}</div><div class="dn">${d.getDate()}</div>${this._wxBadge(d, true)}
        </button>`).join("")}</div>`;
    if (lanes.bars.length) {
      out += `<div class="tl-row tl-all" style="grid-template-rows:repeat(${lanes.lanes}, auto)"><div class="tl-gut tl-alllbl" style="grid-row:1 / -1">${esc(this._t("all_day"))}</div>
        ${lanes.bars.map((b) => this._barHtml(b, "tlbar", `grid-column:${b.a + 2} / span ${b.b - b.a + 1};grid-row:${b.lane + 1}`)).join("")}</div>`;
    }
    out += `<div class="tl-row tl-body"><div class="tl-gut tl-hours">${[...Array(h1 - h0)].map((_, i) => `<span style="top:${(i / (h1 - h0)) * 100}%">${label(h0 + i)}</span>`).join("")}</div>`;
    days.forEach((d, i) => {
      const items = cols[i].sort((x, y) => x.sm - y.sm || y.em - x.em);
      // overlap layout: clusters of overlapping events share the column width
      let cluster = [], cEnd = -1, ends = [];
      const flush = () => { cluster.forEach((it) => { it.n = ends.length; }); cluster = []; ends = []; };
      items.forEach((it) => {
        if (it.sm >= cEnd) { flush(); cEnd = -1; }
        let k = ends.findIndex((e) => e <= it.sm);
        if (k < 0) { k = ends.length; ends.push(0); }
        ends[k] = it.em; it.k = k; cluster.push(it); cEnd = Math.max(cEnd, it.em);
      });
      flush();
      const isToday = dayKey(d) === today;
      out += `<div class="tl-col ${isToday ? "is-today" : ""} ${canAdd ? "can-add" : ""}" data-action="add-slot" data-date="${dayKey(d)}" data-h0="${h0}" data-h1="${h1}">
        ${items.map((it) => {
          const ev = it.ev;
          let top = pct(Math.min(Math.max(it.sm, h0 * 60), h1 * 60));
          let h = Math.max(0, pct(Math.min(Math.max(it.em, h0 * 60), h1 * 60)) - top);
          if (h === 0 && top >= 100) top = 100 - 100 / (h1 - h0) / 2; // spill-over after the hours: a chip at the bottom
          const tiny = it.em - it.sm < 40 || h < 100 / (h1 - h0) * 0.6; // short or pinned: one line
          return `<div class="tlev ${ev.end <= now ? "past" : ""} ${tiny ? "tiny" : ""}" style="--c:${esc(ev.cal.color)};top:${top}%;height:${h}%;left:${(it.k / it.n) * 100}%;width:${100 / it.n}%" data-action="open-event" data-id="${ev.id}" title="${esc(`${ev.summary} · ${this._whenText(ev)}`)}">
            <div class="tlt">${esc(this._time(ev.start < d ? d : ev.start))}${tiny ? "" : ` – ${esc(this._time(ev.end))}`}</div><div class="tls">${this._typeIcon(ev) ? `<ha-icon icon="${esc(this._typeIcon(ev))}"></ha-icon>` : ""}${esc(ev.summary)}</div>
          </div>`;
        }).join("")}
        ${isToday && nowM >= h0 * 60 && nowM <= h1 * 60 ? `<div class="tl-now" style="top:${pct(nowM)}%"></div>` : ""}
      </div>`;
    });
    return out + `</div></div>`;
  }

  // Year view (#25): months side by side, days 1–31 down, all-day events as coloured blocks – like a printed holiday planner.
  _yearCal(c) { return this._calendars.some((x) => x.year_view === true) ? c.year_view === true : true; }

  _renderYear() {
    const { start } = this._range();
    const today = dayKey(new Date());
    const months = [...Array(12)].map((_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1));
    const wd = this._fmt({ weekday: "short" });
    const mf = this._fmt({ month: "short" });
    const yf = this._fmt({ month: "short", year: "2-digit" });
    const crossYear = start.getMonth() !== 0;
    const LANES = 3;
    let out = `<div class="year">${months.map((m, i) => `<div class="yhead" style="grid-column:${i + 1}">${esc(crossYear && (i === 0 || m.getMonth() === 0) ? yf.format(m) : mf.format(m))}</div>`).join("")}`;
    months.forEach((m, mi) => {
      const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      const mStart = new Date(m.getFullYear(), m.getMonth(), 1);
      const mEnd = new Date(m.getFullYear(), m.getMonth(), dim + 1);
      // #35: each event keeps one lane for its whole stay in this month, so it reads as one continuous bar.
      // Holiday-banner types tint the days instead (like Month view) and are labelled on their first day.
      const all = this._dedupe(this._events.filter((ev) => !this._hidden.has(ev.cal.entity) && this._yearCal(ev.cal)
        && (ev.allDay || ev.end - ev.start >= 864e5) && ev.start < mEnd && ev.end > mStart));
      const dayIdx = (d) => Math.round((startOfDay(d) - mStart) / 864e5) + 1; // 1-based day of month
      const span = (ev) => {
        const a = Math.max(1, dayIdx(ev.start));
        const lastDay = ev.allDay ? addDays(ev.end, -1) : (ev.end.getHours() || ev.end.getMinutes() ? ev.end : addDays(ev.end, -1));
        return [a, Math.min(dim, Math.max(a, dayIdx(lastDay)))];
      };
      const banners = all.filter((ev) => this._isBanner(ev)).map((ev) => ({ ev, s: span(ev) }));
      const bars = all.filter((ev) => !this._isBanner(ev)).map((ev) => ({ ev, s: span(ev) }))
        .sort((x, y) => x.s[0] - y.s[0] || (y.s[1] - y.s[0]) - (x.s[1] - x.s[0]) || x.ev.summary.localeCompare(y.ev.summary));
      const laneEnd = [];
      const over = {};
      // #35: one-day events stay horizontal (a pill in the day), only longer events get a vertical bar
      const ones = {};
      bars.filter((b) => b.s[0] === b.s[1]).forEach((b) => { (ones[b.s[0]] = ones[b.s[0]] || []).push(b); });
      bars.filter((b) => b.s[0] !== b.s[1]).forEach((b) => {
        let k = laneEnd.findIndex((e) => e < b.s[0]);
        if (k < 0 && laneEnd.length < LANES) { k = laneEnd.length; laneEnd.push(0); }
        if (k < 0) { for (let x = b.s[0]; x <= b.s[1]; x++) over[x] = (over[x] || 0) + 1; return; }
        laneEnd[k] = b.s[1]; b.lane = k;
      });
      const lanes = laneEnd.length;
      // #42: days with timed (non all-day) events get a small dot – "something planned"; tap the day to see it
      const timed = {};
      if (this._config.year_timed_dots !== false) {
        this._dedupe(this._events.filter((ev) => !this._hidden.has(ev.cal.entity) && this._yearCal(ev.cal) && !ev.allDay
          && ev.end - ev.start < 864e5 && ev.start >= mStart && ev.start < mEnd)).forEach((ev) => {
          const k = ev.start.getDate();
          (timed[k] = timed[k] || []).push(ev);
        });
      }
      for (let day = 1; day <= 31; day++) {
        if (day > dim) { out += `<div class="ycell ynone" style="grid-column:${mi + 1};grid-row:${day + 1}"></div>`; continue; }
        const d = new Date(m.getFullYear(), m.getMonth(), day);
        const k = dayKey(d);
        const we = d.getDay() === 0 || d.getDay() === 6;
        const hols = banners.filter((b) => b.s[0] <= day && b.s[1] >= day);
        const tints = [...new Set(hols.map((b) => b.ev.cal.color))].slice(0, 3);
        const bg = tints.length === 1 ? `--holbg:color-mix(in srgb, ${esc(tints[0])} 22%, transparent);`
          : tints.length > 1 ? `--holbg:linear-gradient(135deg, ${tints.map((c, i) => `color-mix(in srgb, ${esc(c)} 22%, transparent) ${(i * 100) / tints.length}% ${((i + 1) * 100) / tints.length}%`).join(", ")});` : "";
        const holLabel = hols.find((b) => b.s[0] === day || day === 1);
        // keep room only for the bars that actually run through this day, so labels and one-day pills get the rest
        const used = bars.reduce((n, b) => (b.lane !== undefined && b.s[0] <= day && b.s[1] >= day ? Math.max(n, b.lane + 1) : n), 0);
        out += `<div class="ycell ${we ? "we" : ""} ${k === today ? "today" : ""} ${hols.length ? "yhd" : ""}" style="grid-column:${mi + 1};grid-row:${day + 1};--yl:${used};${bg}" data-action="open-day" data-date="${k}">
          <span class="yd">${day}</span><span class="yw">${esc(wd.format(d).replace(/\.$/, "").slice(0, 2))}</span>${timed[day] ? `<span class="ytd" style="--c:${esc(timed[day][0].cal.color)}" title="${esc(timed[day].map((ev) => `${this._time(ev.start)} ${ev.summary}`).join("\n"))}"></span>` : ""}
          ${holLabel ? `<span class="yhol" style="--c:${esc(holLabel.ev.cal.color)}" data-action="open-event" data-id="${holLabel.ev.id}" title="${esc(holLabel.ev.summary)}">${esc(holLabel.ev.summary)}</span>` : ""}
          ${ones[day] ? `<span class="yone" style="--c:${esc(ones[day][0].ev.cal.color)}" data-action="open-event" data-id="${ones[day][0].ev.id}" title="${esc(`${ones[day][0].ev.summary} · ${this._whenText(ones[day][0].ev)}`)}">${this._typeIcon(ones[day][0].ev) ? `<ha-icon icon="${esc(this._typeIcon(ones[day][0].ev))}"></ha-icon>` : ""}${esc(ones[day][0].ev.summary)}</span>` : ""}
          ${(over[day] || 0) + Math.max(0, (ones[day]?.length || 0) - 1) ? `<span class="ymore">+${(over[day] || 0) + Math.max(0, (ones[day]?.length || 0) - 1)}</span>` : ""}
        </div>`;
      }
      // #35: thin vertical bars down the right of the month, one per event, with the name written along the bar
      bars.filter((b) => b.lane !== undefined).forEach((b) => {
        const cl = b.ev.start < mStart;
        const cr = b.ev.end > mEnd || (b.ev.allDay && b.ev.end.getTime() > mEnd.getTime());
        out += `<span class="ybar ${cl ? "cl" : ""} ${cr ? "cr" : ""}" style="grid-column:${mi + 1};grid-row:${b.s[0] + 1} / ${b.s[1] + 2};--c:${esc(b.ev.cal.color)};--ln:${b.lane}" data-action="open-event" data-id="${b.ev.id}" title="${esc(`${b.ev.summary} · ${this._whenText(b.ev)}`)}">${this._typeIcon(b.ev) ? `<ha-icon icon="${esc(this._typeIcon(b.ev))}"></ha-icon>` : ""}<span>${esc(b.ev.summary)}</span></span>`;
      });
    });
    return out + `</div>`;
  }

  // Week bars sit just under the tallest day heading
  _placeWeekBars() {
    const wk = this._main?.querySelector(".week.has-bars");
    if (!wk) return;
    const heads = [...wk.querySelectorAll(".whead")];
    heads.forEach((h) => { h.style.minHeight = ""; });
    const zoom = parseFloat(getComputedStyle(heads[0] || wk).zoom) || 1;
    const tallest = Math.max(...heads.map((h) => h.getBoundingClientRect().height));
    heads.forEach((h) => { h.style.minHeight = `${tallest / zoom}px`; });
    const top = Math.max(...heads.map((h) => h.getBoundingClientRect().bottom)) - wk.getBoundingClientRect().top;
    wk.style.setProperty("--wtop", `${top + 6}px`);
  }

  // Planner: days down the side, one column per person (like a printed family planner).
  _monthWeeks() {
    const n = Math.round(Number(this._config.month_weeks)); // unset or not a number (e.g. "abc") -> 0 = the whole month
    return n > 0 ? Math.min(6, n) : 0;
  }

  _plannerDays() { return Math.min(31, Math.max(1, Math.round(Number(this._config.planner_days) || 7))); }

  // Planner columns: one per calendar, or one shared column per group for calendars with planner_column: group (#13).
  _plannerCols() {
    const cols = [];
    const byGroup = new Map();
    this._calendars.forEach((c) => {
      if (c.type !== "events" || c.planner_column === false || this._hidden.has(c.entity)) return;
      const g = String(c.group || "").trim();
      if (c.planner_column === "group" && g) {
        if (!byGroup.has(g)) { const col = { group: g, members: [], color: c.color }; byGroup.set(g, col); cols.push(col); }
        byGroup.get(g).members.push(c);
      } else cols.push({ members: [c], color: c.color, cal: c });
    });
    return cols;
  }

  // Display-only: never change the event used by the details/edit dialog.
  _plannerTitle(ev) {
    if (!ev.private && ev.cal.planner_hide_person_prefix) {
      return titlePersons(ev.summary, this._config.title_persons).title;
    }
    const prefix = String(ev.cal.planner_title_prefix || "").trim();
    const title = ev.summary;
    if (!prefix || ev.private) return title;
    const trimmed = title.trimStart();
    if (!trimmed.toLowerCase().startsWith(prefix.toLowerCase())) return title;
    const rest = trimmed.slice(prefix.length);
    if (/^[\p{L}\p{N}_]/u.test(rest)) return title;
    return rest.replace(/^[\s:–—-]+/u, "") || title;
  }

  _renderPlanner() {
    const { start } = this._range();
    const today = dayKey(new Date());
    const cols = this._plannerCols();
    if (!cols.length) return `<div class="empty"><ha-icon icon="mdi:account-group-outline"></ha-icon><div>${esc(this._t("pl_none"))}</div></div>`;
    const colSet = new Set(cols.flatMap((c) => c.members));
    const canAdd = this._config.allow_add !== false;
    const writable = new Set(this._writable().map((c) => c.entity));
    const wd = this._fmt({ weekday: "short" });
    const mo = this._fmt({ month: "short" });
    const evHtml = (ev, d) => `<div class="wev ${ev.allDay ? "allday" : ""} ${this._isBday(ev) ? "bday" : ""} ${ev.end <= new Date() ? "past" : ""}" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}" title="${esc(ev.summary)}">
        <div class="t">${esc(this._isBday(ev) ? this._yearlyLabel(ev, true) : this._shortLabel(ev, d))}</div><div class="s">${this._typeIcon(ev) ? `<ha-icon icon="${esc(this._typeIcon(ev))}"></ha-icon>` : ""}${esc(this._plannerTitle(ev))}</div>
      </div>`;
    const { days } = this._range();
    // multi-day bars (#16): a vertical strip down the person's column
    const pBars = cols.map((c) => {
      const members = new Set(c.members);
      return this._multiBars() ? this._barLanes(this._barSegs(start, days, (ev) => members.has(ev.cal)), 2) : { bars: [], lanes: 0 };
    });
    const pInBar = new Set(pBars.flatMap((x) => x.bars.map((b) => b.ev.id)));
    let out = `<div class="planner" style="--pcols:${cols.length};--prows:${days}"><div class="phead pcorner" style="grid-area:1 / 1"></div>`;
    out += cols.map((c, ci) => (c.cal
      ? `<div class="phead" style="grid-area:1 / ${ci + 2};--c:${esc(c.color)}">${this._avatar(c.cal, "sm") || `<span class="dot"></span>`}<span class="pname">${esc(this._calName(c.cal))}</span></div>`
      : `<div class="phead grp" style="grid-area:1 / ${ci + 2};--c:${esc(c.color)}"><span class="gstack">${c.members.slice(0, 4).map((m) => this._avatar(m, "sm") || `<span class="dot" style="--c:${esc(m.color)}"></span>`).join("")}</span><span class="pname">${esc(c.group)}</span></div>`)).join("");
    for (let i = 0; i < days; i++) {
      const d = addDays(start, i);
      const k = dayKey(d);
      // combine_duplicates works per column: each person keeps their own copy of a shared event
      const evs = this._eventsOn(d, false);
      const hol = this._holidaysOn(d)[0];
      const shared = this._dedupe(evs.filter((ev) => !colSet.has(ev.cal)));
      const rowCls = `${k === today ? "is-today" : ""} ${[0, 6].includes(d.getDay()) ? "wkend" : ""} ${hol ? "has-hol" : ""}`;
      out += `<div class="pday ${rowCls}" style="grid-area:${i + 2} / 1;${hol ? `--hol:${esc(hol.cal.color)}` : ""}">
        <button class="pdate" data-action="open-day" data-date="${k}"><span class="wd">${esc(wd.format(d))}</span><span class="dn">${d.getDate()}</span><span class="mo">${esc(mo.format(d))}</span></button>
        ${this._wxBadge(d, true)}
        ${this._holidayTags(d) ? `<div class="phols">${this._holidayTags(d)}</div>` : ""}
        ${shared.length ? `<div class="pshared">${shared.map((ev) => evHtml(ev, d)).join("")}</div>` : ""}
      </div>`;
      out += cols.map((c, ci) => {
        // Distinguish configured entries, not entities: one source can be
        // listed several times with different include/exclude filters.
        const members = new Set(c.members);
        const mine = this._dedupe(evs.filter((ev) => members.has(ev.cal) && !pInBar.has(ev.id)));
        const lanesHere = pBars[ci].bars.filter((b) => b.a <= i && b.b >= i).length ? pBars[ci].lanes : 0;
        const target = c.members.find((m) => writable.has(m.entity)); // a group column adds to its first writable member
        const add = canAdd && !!target;
        return `<div class="pcell ${rowCls}" style="grid-area:${i + 2} / ${ci + 2};--c:${esc(c.color)};--pl:${lanesHere}${hol ? `;--hol:${esc(hol.cal.color)}` : ""}" ${add ? `data-action="add-for" data-entity="${esc(target.entity)}" data-date="${k}" title="${esc(this._t("pl_add", { n: c.group || this._calName(target) }))}"` : ""}>
          ${mine.map((ev) => evHtml(ev, d)).join("")}${add ? `<span class="padd"><ha-icon icon="mdi:plus"></ha-icon></span>` : ""}
        </div>`;
      }).join("");
    }
    pBars.forEach((pb, ci) => { out += pb.bars.map((b) => this._barHtml(b, "pbar", `grid-area:${b.a + 2} / ${ci + 2} / span ${b.b - b.a + 1} / span 1`)).join(""); });
    return out + `</div>`;
  }

  _renderMonth() {
    const { start, days } = this._range();
    const month = this._anchor.getMonth();
    // #47: start time, optionally with the end time, left or right of the title
    const mRight = this._config.month_time_position === "right";
    const mTime = (ev, d) => {
      if (!this._config.month_show_time || ev.allDay || !sameDay(ev.start, d)) return "";
      if (!this._config.month_time_end || ev.end.getTime() === ev.start.getTime()) return this._time(ev.start);
      return sameDay(new Date(ev.end.getTime() - 1), d) ? `${this._time(ev.start)}–${this._time(ev.end)}` : `${this._time(ev.start)} →`;
    };
    const today = dayKey(new Date());
    const max = Math.max(1, Number(this._config.max_events_per_day) || (this._mode === "card" ? 3 : 6));
    const wdFmt = this._fmt({ weekday: "short" });
    const wn = !!this._config.show_week_numbers;
    const mm = ["text", "dots", "both"].includes(this._config.month_mobile) ? this._config.month_mobile : "list";
    const list = mm === "list" || mm === "both";
    let out = `<div class="month ${wn ? "wn" : ""} ${mm === "both" ? "mm-text mm-list" : `mm-${mm}`}"><div class="mhead">${wn ? `<div class="mwk-h">${esc(this._t("wk_short"))}</div>` : ""}`;
    for (let i = 0; i < 7; i++) out += `<div>${esc(wdFmt.format(addDays(start, i)))}</div>`;
    out += `</div><div class="mgrid">`;
    const off = wn ? 1 : 0;
    const bars = this._multiBars();
    let rowBars = { bars: [], lanes: 0 };
    let inBar = new Set();
    for (let i = 0; i < days; i++) {
      const d = addDays(start, i);
      const r = Math.floor(i / 7) + 1;
      const c = (i % 7) + 1 + off;
      if (i % 7 === 0) {
        if (wn) {
          // the ISO week most of this row's days belong to (its middle day) – right for rows starting on any weekday
          const w = isoWeek(addDays(d, 3));
          out += `<div class="mwk" style="grid-area:${r} / 1" title="${esc(this._t("wk", { n: w }))}">${w}</div>`;
        }
        // multi-day bars for this week row (#16)
        rowBars = bars ? this._barLanes(this._barSegs(d, 7), this._mode === "card" ? 2 : 3) : { bars: [], lanes: 0 };
        inBar = new Set(rowBars.bars.map((b) => b.ev.id));
        out += rowBars.bars.map((b) => this._barHtml(b, "mbar", `grid-row:${r};grid-column:${b.a + 1 + off} / span ${b.b - b.a + 1}`)).join("");
      }
      const evs = this._eventsOn(d).filter((ev) => !inBar.has(ev.id));
      const f = this._forecast[dayKey(d)];
      const hols = this._holidaysOn(d);
      const hol = hols[0];
      // every holiday not drawn as a bar gets its own label – several holiday calendars no longer hide each other
      const holLabels = hols.filter((ev) => !inBar.has(ev.id));
      const maxEv = Math.max(1, max - Math.max(0, holLabels.length - 1));
      const more = evs.length - maxEv;
      // the day tint is shared between up to 3 holiday colours
      const tints = [...new Set(hols.map((ev) => ev.cal.color))].slice(0, 3);
      const tintCss = tints.length > 1 ? `--holbg:linear-gradient(135deg, ${tints.map((col, k) => `color-mix(in srgb, ${esc(col)} 14%, transparent) ${(k * 100) / tints.length}% ${((k + 1) * 100) / tints.length}%`).join(", ")});` : "";
      out += `<div class="mcell ${!this._monthWeeks() && d.getMonth() !== month ? "other" : ""} ${dayKey(d) === today ? "is-today" : ""} ${list && dayKey(d) === this._mSelKey() ? "msel" : ""} ${hol ? "has-hol" : ""} ${tintCss ? "multi-hol" : ""}" style="grid-area:${r} / ${c};${hol ? `--hol:${esc(hol.cal.color)};` : ""}${tintCss}" data-action="open-day" data-date="${dayKey(d)}">
        <div class="mtop"><span class="mdn">${d.getDate()}</span>${f ? `<span class="mwx"><ha-icon icon="${wxIcon(f.condition)}" style="color:${wxColor(f.condition)}"></ha-icon><b>${round(f.temperature)}°</b></span>` : ""}</div>
        ${rowBars.lanes ? `<div class="mlanes" style="--lanes:${rowBars.lanes}"></div>` : ""}
        ${holLabels.map((ev) => `<div class="mhol" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}" title="${esc(ev.summary)}">${esc(ev.summary)}</div>`).join("")}
        <div class="mevs">${this._byPriority(evs, maxEv).map((ev) => `
          <div class="mev ${ev.allDay && !this._isBday(ev) ? "allday" : ""}" style="--c:${esc(ev.cal.color)}" data-action="open-event" data-id="${ev.id}" title="${esc(ev.summary)}">
            ${this._typeIcon(ev) ? `<ha-icon class="mcake" icon="${esc(this._typeIcon(ev))}"></ha-icon>` : `<span class="mdot"></span>`}${mTime(ev, d) && !mRight ? `<span class="mtime">${esc(mTime(ev, d))}</span>` : ""}<span class="mtxt">${esc(ev.summary)}</span>${mTime(ev, d) && mRight ? `<span class="mtime right">${esc(mTime(ev, d))}</span>` : ""}
          </div>`).join("")}
          ${more > 0 ? `<div class="more">+${more}</div>` : ""}</div>
      </div>`;
    }
    out += `</div>`;
    if (list) out += this._renderMonthList();
    return out + `</div>`;
  }

  // Phone Month view (#7): the tapped day's events listed under the grid (shown only on narrow cards).
  _mSelKey() {
    const { start, end } = this._range();
    const sel = this._mSel && this._mSel >= start && this._mSel < end ? this._mSel : null;
    const now = startOfDay(new Date());
    const d = sel || (now >= start && now < end && (this._monthWeeks() || now.getMonth() === this._anchor.getMonth()) ? now
      : this._monthWeeks() ? start : new Date(this._anchor.getFullYear(), this._anchor.getMonth(), 1));
    return dayKey(d);
  }

  _renderMonthList() {
    const d = parseDate(this._mSelKey());
    const evs = this._eventsOn(d);
    const hols = this._holidayTags(d);
    const canAdd = this._config.allow_add !== false && this._writable().length > 0;
    return `<div class="mlist">
      <div class="mlist-head"><span class="rel">${esc(this._relDay(d))}</span>${hols}<span class="sp"></span>${this._wxBadge(d, true)}
        ${canAdd ? `<button class="icon" data-action="add" data-date="${dayKey(d)}" title="${esc(this._t("add_event"))}"><ha-icon icon="mdi:plus"></ha-icon></button>` : ""}</div>
      ${evs.length ? evs.map((ev) => this._eventRow(ev, d)).join("") : `<div class="empty-day">${esc(this._t("nothing"))}</div>`}
    </div>`;
  }

  /* --------------------------------------------------------------- dialogs */

  _openDialog(html) {
    this._dlg.innerHTML = html;
    if (!this._dlg.open) {
      try { this._dlg.showModal(); } catch (e) { this._dlg.setAttribute("open", ""); }
    }
  }

  _closeDialog() {
    if (this._dlg.open) this._dlg.close();
  }

  _openEvent(ev) {
    this._curEv = ev;
    const allowDel = this._config.allow_delete !== false;
    const allowEdit = this._config.allow_edit !== false;
    const feats = this._features(ev.cal.entity);
    const canDel = allowDel && ev.uid && (feats & FEATURE_DELETE);
    // Calendars that can create + delete but not update (e.g. Google) are edited by replacing the event (#8).
    const canEdit = allowEdit && ev.uid && ((feats & FEATURE_UPDATE) || this._canReplace(ev));
    const missing = [allowEdit && !canEdit && "edit", allowDel && !canDel && "delete"].filter(Boolean);
    let delNote = "";
    if (missing.length && !ev.uid) delNote = this._t("ro_event");
    else if (missing.length === 2) delNote = this._t("ro_cal");
    else if (missing.length === 1) delNote = this._t(missing[0] === "edit" ? "no_edit" : "no_delete");
    const f = this._forecast[dayKey(ev.start)];
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`;
    this._openDialog(`
      <div class="dlg-head" style="--c:${esc(ev.cal.color)}">
        <span class="dlg-dot"></span><div class="dlg-title">${esc(ev.summary)}</div>
        <button class="icon" data-action="close" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      <div class="dlg-body">
        <div class="row"><ha-icon icon="mdi:clock-outline"></ha-icon><div>${esc(this._whenText(ev))}${ev.age ? `<div class="muted">${this._ty(ev).style === "anniversary" ? `${esc(this._n().anniv(ev.age))} 💍` : `${esc(this._n().turns(ev.age))} 🎂`}</div>` : ""}${ev.rrule || ev.recurrence_id ? `<div class="muted">${esc(this._t("repeating"))}</div>` : ""}</div></div>
        ${ev.type !== "standard" ? `<div class="row"><ha-icon icon="${esc(this._typeIcon(ev) || "mdi:tag-outline")}" style="color:${esc(ev.cal.color)}"></ha-icon><div>${esc(this._typeName(this._ty(ev)))}</div></div>` : ""}
        ${ev.location ? `<div class="row"><ha-icon icon="mdi:map-marker-outline"></ha-icon><a href="${mapUrl}" target="_blank" rel="noopener">${esc(ev.location)}</a></div>` : ""}
        <div class="row"><ha-icon icon="mdi:calendar-blank-outline"></ha-icon><div class="cal-line">${this._avatar(ev.cal, "sm") || `<span class="cal-dot" style="--c:${esc(ev.cal.color)}"></span>`}${esc(this._calName(ev.cal))}</div></div>
        ${(() => {
          const i = this._travelInfo(ev);
          if (!i) return "";
          const lead = i.state === "now" ? this._t("tt_leave_now") : ev.start > new Date() ? this._t("tt_leave_by", { t: this._time(i.leave) }) : "";
          return `<div class="row tt-row ${i.state}"><ha-icon icon="mdi:car"></ha-icon><div>${esc(this._t("tt_drive", { d: i.dur }))}${i.dist ? ` · ${esc(i.dist)}` : ""}${lead ? `<div class="muted">${esc(lead)}</div>` : ""}</div></div>`;
        })()}
        ${f ? `<div class="row"><ha-icon icon="${wxIcon(f.condition)}" style="color:${wxColor(f.condition)}"></ha-icon><div>${this._forecastText(f)}</div></div>` : ""}
        ${ev.description ? `<div class="row"><ha-icon icon="mdi:text"></ha-icon><div class="desc">${linkify(ev.description)}</div></div>` : ""}
        <div class="f-err"></div>
      </div>
      <div class="dlg-foot">
        ${canDel ? `<button class="btn danger" data-action="delete"><ha-icon icon="mdi:delete-outline"></ha-icon><span>${esc(this._t("delete"))}</span></button>` : ""}
        ${canEdit ? `<button class="btn edit" data-action="edit"><ha-icon icon="mdi:pencil-outline"></ha-icon><span>${esc(this._t("edit"))}</span></button>` : ""}
        ${delNote ? `<span class="del-note"><ha-icon icon="mdi:lock-outline"></ha-icon>${esc(delNote)}</span>` : ""}
        <span class="sp"></span>
        <button class="btn" data-action="close">${esc(this._t("close"))}</button>
      </div>`);
  }

  _isRecurring(ev) { return !!(ev.recurrence_id || ev.rrule); }

  _askDelete() {
    const ev = this._curEv;
    if (!ev) return;
    const foot = this._q(".dlg-foot");
    const rec = this._isRecurring(ev);
    foot.classList.add("confirm");
    foot.innerHTML = rec ? `
      <div class="del-q"><ha-icon icon="mdi:delete-alert-outline"></ha-icon>${esc(this._t("del_rec_q"))}</div>
      <div class="del-opts">
        <button class="btn danger-fill" data-action="delete-do" data-scope="one">${esc(this._t("this_event"))}</button>
        <button class="btn danger-line" data-action="delete-do" data-scope="future">${esc(this._t("this_following"))}</button>
        <button class="btn danger-line" data-action="delete-do" data-scope="all">${esc(this._t("all_events"))}</button>
        <span class="sp"></span>
        <button class="btn" data-action="delete-cancel">${esc(this._t("cancel"))}</button>
      </div>` : `
      <div class="del-q"><ha-icon icon="mdi:delete-alert-outline"></ha-icon>${esc(this._t("del_q", { t: ev.summary }))}</div>
      <div class="del-opts">
        <span class="sp"></span>
        <button class="btn" data-action="delete-cancel">${esc(this._t("cancel"))}</button>
        <button class="btn danger-fill" data-action="delete-do" data-scope="one">${esc(this._t("delete"))}</button>
      </div>`;
  }

  _forecastText(f) {
    const unit = this._hass?.states[this._config.weather_entity]?.attributes?.temperature_unit || "°";
    const parts = [`${round(f.temperature)}${unit}`];
    if (f.templow != null) parts[0] += ` / ${round(f.templow)}${unit}`;
    if (Number(f.precipitation_probability) > 0) parts.push(this._t("rain", { p: Math.round(f.precipitation_probability) }));
    const cond = f.condition ? this._wx(f.condition) : "";
    const Cond = cond ? cond.charAt(0).toLocaleUpperCase(this._lang()) + cond.slice(1) : ""; // sentence case in every language
    return `${esc(Cond)}${cond ? " · " : ""}${esc(parts.join(" · "))}`;
  }

  _openDay(date) {
    const evs = this._eventsOn(date);
    const canAdd = this._config.allow_add !== false && this._writable().length > 0;
    this._openDialog(`
      <div class="dlg-head">
        <div class="dlg-title">${esc(this._relDay(date))}${sameDay(date, new Date()) || Math.abs(startOfDay(date) - startOfDay(new Date())) <= 864e5 ? `<div class="sub">${esc(this._fmt({ weekday: "long", day: "numeric", month: "long" }).format(date))}</div>` : ""}</div>
        ${this._wxBadge(date)}
        <button class="icon" data-action="close" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      <div class="dlg-body day-list">
        ${this._holidayTags(date) ? `<div class="hols">${this._holidayTags(date)}</div>` : ""}
        ${evs.length ? evs.map((ev) => this._eventRow(ev, date)).join("") : `<div class="empty-day">${esc(this._t("nothing"))}</div>`}
      </div>
      <div class="dlg-foot">
        <span class="sp"></span>
        ${canAdd ? `<button class="btn primary" data-action="add" data-date="${dayKey(date)}"><ha-icon icon="mdi:plus"></ha-icon><span>${esc(this._t("add_event"))}</span></button>` : `<button class="btn" data-action="close">${esc(this._t("close"))}</button>`}
      </div>`);
  }

  _formTypes(current) {
    const ui = this._ui();
    return this._types.filter((t) => !t.langs || this._configTypes || t.langs.includes(ui) || t.id === current?.id);
  }

  _openAdd(date, cal) { this._openForm(date, null, cal); }

  _openEdit(ev) { this._openForm(null, ev); }

  _openForm(date, ev, presetCal) {
    this._editEv = ev || null;
    this._multiAdd = false;
    this._addCals = new Set();
    let cals = this._writable();
    if (ev) {
      // Repeating events can only be changed in place; one-off events can also move to another calendar
      // (create in the new one + delete from the old one), which needs delete support on the old calendar.
      // #42: repeating events can move too (this one / this and following) when HA gives the occurrence id
      const canMove = (this._features(ev.cal.entity) & FEATURE_DELETE) && (!this._isRecurring(ev) || !!ev.recurrence_id);
      cals = canMove ? cals : [];
      if (!cals.some((c) => c.entity === ev.cal.entity)) cals = [ev.cal, ...cals];
    }
    if (!cals.length) return;
    const now = new Date();
    let s;
    if (ev) {
      s = new Date(ev.start);
    } else if (date && (date.getHours() || date.getMinutes())) {
      s = new Date(date); // a time slot tapped in the Timeline week (#24)
    } else if (date && !sameDay(date, now)) {
      s = new Date(date);
      s.setHours(9, 0, 0, 0);
    } else {
      s = new Date(now);
      s.setMinutes(0, 0, 0);
      s.setHours(s.getHours() + 1);
    }
    let e = new Date(s.getTime() + 3600e3);
    this._addDur = 3600e3;
    if (ev) {
      // all-day end dates are exclusive in HA – the form shows the last day
      e = ev.allDay ? addDays(ev.end, -1) : new Date(ev.end);
      if (ev.allDay && e < s) e = new Date(s);
      if (!ev.allDay && ev.end > ev.start) this._addDur = ev.end - ev.start;
    }
    this._addCal = ev ? ev.cal.entity : presetCal && cals.some((c) => c.entity === presetCal) ? presetCal
      : (cals.find((c) => !this._hidden.has(c.entity)) || cals[0]).entity;
    const selColor = cals.find((c) => c.entity === this._addCal).color;
    const defType = (ev && this._types.find((t) => t.id === (ev.real?.type || ev.type)))
      || this._types.find((t) => t.id === (this._config.default_event_type || "standard")) || this._types[0];
    const rr = ev?.rrule || "";
    const repeats = rr && !REPEATS.some(([v]) => v === rr) ? [...REPEATS, [rr, "rep_custom"]] : REPEATS;
    this._openDialog(`
      <div class="dlg-head">
        <div class="dlg-title">${esc(this._t(ev ? "edit_event" : "new_event"))}</div>
        <button class="icon" data-action="close" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      <div class="dlg-body form" style="--c:${esc(selColor)}">
        <input id="f-title" class="inp" placeholder="${esc(this._t("add_title"))}" autocomplete="off" value="${ev ? esc(ev.real ? ev.real.title || ev.real.summary : ev.title || ev.summary) : ""}">
        <div class="sel-row">
          <label class="selbox"><span class="lbl">${esc(this._t("type"))}</span>
            <span class="sel-wrap"><ha-icon id="f-type-icon" icon="${esc(defType.icon || "mdi:calendar-blank-outline")}"></ha-icon>
            <select id="f-type" class="inp">${this._formTypes(defType).map((t) => `<option value="${esc(t.id)}" ${t.id === defType.id ? "selected" : ""}>${esc(this._typeName(t))}</option>`).join("")}</select></span>
          </label>
          <label class="selbox"><span class="lbl">${esc(this._t("repeat"))}</span>
            <span class="sel-wrap"><ha-icon icon="mdi:repeat"></ha-icon>
            <select id="f-rep" class="inp">${repeats.map(([v, l]) => `<option value="${esc(v)}">${esc(this._t(l))}</option>`).join("")}</select></span>
          </label>
        </div>
        <div>
          <div class="lbl">${esc(this._t("calendar"))}${!ev && cals.length > 1 ? `<button type="button" class="multi-tg ${this._multiAdd ? "on" : ""}" data-action="multi-cal" aria-pressed="${!!this._multiAdd}"><ha-icon icon="mdi:checkbox-multiple-marked-outline"></ha-icon>${esc(this._t("multi_sel"))}</button>` : ""}</div>
          <div class="cal-pick ${this._multiAdd && !ev ? "multi" : ""}">${cals.map((c) => `
            <button type="button" class="chip ${(this._multiAdd && !ev ? this._addCals.has(c.entity) : c.entity === this._addCal) ? "sel" : ""}" style="--c:${esc(c.color)}" data-action="pick-cal" data-entity="${esc(c.entity)}">
              ${this._avatar(c, "sm") || `<span class="dot"></span>`}${esc(this._calName(c))}
            </button>`).join("")}</div>
        </div>
        <div class="sw-row"><label class="switch"><input type="checkbox" id="f-allday"><span class="track"></span>${esc(this._t("all_day"))}</label>
        <label class="switch" title="${esc(this._t("private_help"))}"><input type="checkbox" id="f-private" ${ev?.private ? "checked" : ""}><span class="track"></span><ha-icon icon="mdi:lock-outline"></ha-icon>${esc(this._t("private_sw"))}</label></div>
        <div class="dt"><span class="lbl">${esc(this._t("starts"))}</span><input class="inp" type="date" id="f-sd" value="${dayKey(s)}"><input class="inp" type="time" id="f-st" value="${timeKey(s)}"></div>
        <div class="dt"><span class="lbl">${esc(this._t("ends"))}</span><input class="inp" type="date" id="f-ed" value="${dayKey(e)}"><input class="inp" type="time" id="f-et" value="${timeKey(e)}"></div>
        <div id="f-wx" class="f-wx"></div>
        <input id="f-loc" class="inp" placeholder="${esc(this._t("location"))}" autocomplete="off" value="${ev ? esc(ev.real ? ev.real.location : ev.location) : ""}">
        <textarea id="f-desc" class="inp" rows="3" placeholder="${esc(this._t("description"))}">${ev ? esc(ev.real ? ev.real.description : ev.description) : ""}</textarea>
        ${ev && this._isRecurring(ev) ? `<div class="form-note"><ha-icon icon="mdi:repeat"></ha-icon>${esc(this._t("rec_note"))}</div>` : ""}
        ${ev && !(this._features(ev.cal.entity) & FEATURE_UPDATE) ? `<div class="form-note"><ha-icon icon="mdi:information-outline"></ha-icon>${esc(this._t("replace_note"))}</div>` : ""}
        <div class="f-err"></div>
      </div>
      <div class="dlg-foot">
        <span class="sp"></span>
        <button class="btn" data-action="${ev ? "edit-cancel" : "close"}">${esc(this._t("cancel"))}</button>
        <button class="btn primary" data-action="save">${esc(this._t("save"))}</button>
      </div>`);
    this._formFoot = this._q(".dlg-foot").innerHTML;
    // "Starts"/"Ends" labels differ in length per language – size both rows to the longer one
    const lw = Math.max(58, ...[...this._dlg.querySelectorAll(".dt .lbl")].map((l) => Math.ceil(l.scrollWidth)));
    this._q(".form").style.setProperty("--lblw", `${lw}px`);
    if (ev) {
      // keep the event's own settings rather than the type's defaults
      this._q("#f-type-icon").setAttribute("icon", defType.icon || "mdi:calendar-blank-outline");
      const ad = this._q("#f-allday");
      ad.checked = ev.allDay;
      this._q(".form").classList.toggle("allday", ev.allDay);
      this._q("#f-rep").value = rr;
    } else {
      this._applyType(defType);
    }
    this._updateAddWeather();
    setTimeout(() => this._dlg.querySelector("#f-title")?.focus(), 50);
  }

  _q(sel) { return this._dlg.querySelector(sel); }

  _formStart() {
    const sd = this._q("#f-sd")?.value;
    if (!sd) return null;
    const d = new Date(`${sd}T${this._q("#f-allday").checked ? "00:00" : (this._q("#f-st").value || "00:00")}`);
    return isNaN(d) ? null : d;
  }

  _formEnd() {
    const ed = this._q("#f-ed")?.value;
    if (!ed) return null;
    const d = new Date(`${ed}T${this._q("#f-allday").checked ? "00:00" : (this._q("#f-et").value || "00:00")}`);
    return isNaN(d) ? null : d;
  }

  // #42: switching "All day" off (by hand or via a type like Standard) on an all-day event left 00:00–00:00,
  // which can't be saved ("End must be after start") – give it a sensible hour instead
  _fixTimes() {
    if (this._q("#f-allday").checked) return;
    const s = this._formStart();
    const en = this._formEnd();
    if (!s || (en && en > s)) return;
    if (this._q("#f-st").value === "00:00" || !this._q("#f-st").value) this._q("#f-st").value = "09:00";
    const st = this._formStart();
    const dur = this._addDur && this._addDur < 86400e3 ? this._addDur : 3600e3;
    const ne = new Date(st.getTime() + dur);
    this._q("#f-ed").value = dayKey(ne);
    this._q("#f-et").value = timeKey(ne);
  }

  _applyType(ty) {
    if (!ty || !this._q(".form")) return;
    const ad = this._q("#f-allday");
    ad.checked = !!ty.all_day;
    this._q(".form").classList.toggle("allday", ad.checked);
    if (ad.checked) {
      const s = this._formStart();
      const en = this._formEnd();
      if (s && en && en < s) this._q("#f-ed").value = dayKey(s);
    } else this._fixTimes();
    this._q("#f-rep").value = REPEATS.some(([v]) => v === toRrule(ty.repeat)) ? toRrule(ty.repeat) : "";
    this._q("#f-type-icon").setAttribute("icon", ty.icon || "mdi:calendar-blank-outline");
    this._q(".form").classList.toggle("typed", !!ty.icon);
  }

  _onFormChange(e) {
    const id = e.target.id;
    if (!id || !this._q(".form")) return;
    if (id === "f-type") this._applyType(this._typeById(e.target.value));
    if (id === "f-allday") {
      this._q(".form").classList.toggle("allday", e.target.checked);
      const s = this._formStart();
      const en = this._formEnd();
      if (e.target.checked && s && en && en < s) this._q("#f-ed").value = dayKey(s);
      if (!e.target.checked) this._fixTimes();
    }
    if (id === "f-sd" || id === "f-st") {
      const s = this._formStart();
      if (s) {
        if (this._q("#f-allday").checked) {
          const en = this._formEnd();
          if (!en || en < s) this._q("#f-ed").value = dayKey(s);
        } else {
          const en = new Date(s.getTime() + (this._addDur || 3600e3));
          this._q("#f-ed").value = dayKey(en);
          this._q("#f-et").value = timeKey(en);
        }
      }
      this._updateAddWeather();
    }
    if (id === "f-ed" || id === "f-et") {
      const s = this._formStart();
      const en = this._formEnd();
      if (s && en && en > s && !this._q("#f-allday").checked) this._addDur = en - s;
    }
    this._setFormError("");
  }

  _updateAddWeather() {
    const box = this._q("#f-wx");
    if (!box) return;
    const s = this._formStart();
    const f = s && this._forecast[dayKey(s)];
    box.innerHTML = f
      ? `<ha-icon icon="${wxIcon(f.condition)}" style="color:${wxColor(f.condition)}"></ha-icon><span>${this._t("forecast", { f: this._forecastText(f) })}</span>`
      : "";
  }

  _setFormError(msg) {
    const el = this._q(".f-err");
    if (el) el.textContent = msg;
  }

  async _saveEvent(scope) {
    const editing = this._editEv;
    const title = this._q("#f-title")?.value.trim();
    if (!title) { this._setFormError(this._t("err_title")); this._q("#f-title").focus(); return; }
    const allDay = this._q("#f-allday").checked;
    const sd = this._q("#f-sd").value;
    const ed = this._q("#f-ed").value || sd;
    const data = { summary: title };
    if (!sd) { this._setFormError(this._t("err_start")); return; }
    if (allDay) {
      if (ed < sd) { this._setFormError(this._t("err_end_date")); return; }
      data.start_date = sd;
      data.end_date = dayKey(addDays(parseDate(ed), 1)); // HA end_date is exclusive
    } else {
      const st = this._q("#f-st").value;
      const et = this._q("#f-et").value;
      if (!st || !et) { this._setFormError(this._t("err_times")); return; }
      if (new Date(`${ed}T${et}`) <= new Date(`${sd}T${st}`)) { this._setFormError(this._t("err_order")); return; }
      data.start_date_time = `${sd} ${st}:00`;
      data.end_date_time = `${ed} ${et}:00`;
    }
    const loc = this._q("#f-loc").value.trim();
    const ty = this._typeById(this._q("#f-type")?.value);
    // #42: tag only when the type differs from what the calendar / an icon rule gives anyway – so "Standard" can
    // also override a Birthday calendar (#standard)
    const many = !editing && this._multiAdd && this._addCals?.size > 1;
    const base = many ? "standard" : this._baseType(this._calendars.find((c) => c.entity === this._addCal), title);
    const tags = [ty && ty.id !== base ? `#${ty.id}` : "", this._q("#f-private")?.checked ? "#private" : ""].filter(Boolean).join(" ");
    const desc = [this._q("#f-desc").value.trim(), tags].filter(Boolean).join("\n\n");
    const rrule = this._q("#f-rep")?.value || "";
    if (loc) data.location = loc;
    if (desc) data.description = desc;

    if (editing) return this._updateEvent(editing, scope, { title, allDay, sd, ed, data, rrule });

    const btn = this._q('[data-action="save"]');
    btn.disabled = true;
    btn.textContent = this._t("saving");
    const targets = this._multiAdd && this._addCals?.size > 1 ? [...this._addCals] : [this._addCal];
    if (targets.length > 1) return this._createInMany(targets, { title, allDay, sd, ed, data, rrule }, btn);
    try {
      if (rrule) {
        // Repeating events go through the websocket API, which supports RRULE.
        const event = { summary: data.summary, rrule };
        if (allDay) { event.dtstart = data.start_date; event.dtend = data.end_date; }
        else {
          event.dtstart = isoLocal(new Date(`${sd}T${this._q("#f-st").value}`));
          event.dtend = isoLocal(new Date(`${ed}T${this._q("#f-et").value}`));
        }
        if (data.location) event.location = data.location;
        if (data.description) event.description = data.description;
        await this._hass.callWS({ type: "calendar/event/create", entity_id: this._addCal, event });
      } else {
        await this._hass.callService("calendar", "create_event", data, { entity_id: this._addCal });
      }
      this._closeDialog();
      this._toast(this._t("added", { t: title }));
      // Some integrations (e.g. CalDAV) take a moment before the new event is listed.
      this._fetchEvents();
      this._fetchCountdowns(true);
      setTimeout(() => { this._fetchEvents(); this._fetchCountdowns(true); }, 4000);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = this._t("save");
      this._setFormError(err?.message || this._t("err_create"));
    }
  }

  // #29: the same new event in several calendars (each calendar keeps its own copy)
  async _createInMany(targets, f, btn) {
    const failed = [];
    const failedEnts = [];
    for (const ent of targets) {
      try {
        if (f.rrule) await this._hass.callWS({ type: "calendar/event/create", entity_id: ent, event: this._eventPayload(f, f.rrule) });
        else await this._hass.callService("calendar", "create_event", f.data, { entity_id: ent });
      } catch (err) {
        const cal = this._calendars.find((c) => c.entity === ent);
        failed.push(`${cal ? this._calName(cal) : ent}${err?.message ? ` (${err.message})` : ""}`);
        failedEnts.push(ent);
      }
    }
    const ok = targets.length - failed.length;
    if (!failed.length) this._closeDialog();
    else {
      btn.disabled = false;
      btn.textContent = this._t("save");
      this._setFormError(this._t("err_some", { c: failed.join(", ") }));
      // Save again retries only the calendars that failed – no duplicates in the others
      this._addCals = new Set(failedEnts);
      this._addCal = failedEnts[0];
      this._dlg?.querySelectorAll(".cal-pick .chip").forEach((c) => c.classList.toggle("sel", this._addCals.has(c.dataset.entity)));
    }
    if (ok) {
      if (!failed.length) this._toast(this._t("added_n", { t: f.title, n: ok }));
      this._fetchEvents();
      this._fetchCountdowns(true);
      setTimeout(() => { this._fetchEvents(); this._fetchCountdowns(true); }, 4000);
    }
  }

  _eventPayload({ allDay, sd, ed, data }, rrule) {
    const event = { summary: data.summary };
    if (allDay) { event.dtstart = data.start_date; event.dtend = data.end_date; }
    else {
      event.dtstart = isoLocal(new Date(`${sd}T${this._q("#f-st").value}`));
      event.dtend = isoLocal(new Date(`${ed}T${this._q("#f-et").value}`));
    }
    if (data.location) event.location = data.location;
    if (data.description) event.description = data.description;
    if (rrule) event.rrule = rrule;
    return event;
  }

  _askEditScope(seriesOnly) {
    const foot = this._q(".dlg-foot");
    foot.classList.add("confirm", "edit-confirm");
    foot.innerHTML = `
      <div class="del-q"><ha-icon icon="mdi:repeat"></ha-icon>${esc(this._t("save_rec_q"))}</div>
      <div class="del-opts">
        ${seriesOnly ? "" : `<button class="btn primary" data-action="save-scope" data-scope="one">${esc(this._t("this_event"))}</button>`}
        <button class="btn ${seriesOnly ? "primary" : "line"}" data-action="save-scope" data-scope="future">${esc(this._t("this_following"))}</button>
        <span class="sp"></span>
        <button class="btn" data-action="save-back">${esc(this._t("back"))}</button>
      </div>`;
  }

  async _updateEvent(ev, scope, f) {
    const rec = this._isRecurring(ev);
    // #42: a new repeat rule (e.g. "Does not repeat") only makes sense for the series, not a single occurrence
    const repChanged = rec && (f.rrule || "") !== (ev.rrule || "");
    if (rec && !scope) { this._askEditScope(repChanged); return; }
    if (repChanged && scope === "one") scope = "future";
    const moving = this._addCal !== ev.cal.entity;
    // #42: Home Assistant merges an update into the stored event and can't clear a repeat rule that way, so
    // "Does not repeat" on a repeating event = create the single event + remove this and the following dates
    const dropRep = rec && !f.rrule && !!ev.rrule && (this._features(ev.cal.entity) & FEATURE_DELETE);
    const replace = moving || dropRep || !(this._features(ev.cal.entity) & FEATURE_UPDATE);
    const busy = (on) => this._dlg.querySelectorAll('[data-action^="save"]').forEach((b) => { b.disabled = on; });
    busy(true);
    const sb = this._q('[data-action="save"]');
    if (sb) sb.textContent = this._t("saving");
    try {
      if (replace) {
        // Move (or a calendar that can't update events, e.g. Google) = create the new version, then remove the old one.
        // #42: for a repeating event only the chosen part goes: this occurrence, or this and the following ones.
        const one = rec && scope === "one";
        await this._hass.callWS({ type: "calendar/event/create", entity_id: this._addCal, event: this._eventPayload(f, one ? "" : f.rrule) });
        const del = { type: "calendar/event/delete", entity_id: ev.cal.entity, uid: ev.uid };
        if (rec && ev.recurrence_id) {
          del.recurrence_id = ev.recurrence_id;
          if (!one) del.recurrence_range = "THISANDFUTURE";
        }
        await this._hass.callWS(del);
      } else {
        // a single occurrence can't carry its own repeat rule
        const event = this._eventPayload(f, rec && scope === "one" ? "" : f.rrule);
        // #42: send empty fields too – what isn't sent is kept (e.g. an old #holiday tag in the description)
        event.description = event.description || "";
        event.location = event.location || "";
        const msg = { type: "calendar/event/update", entity_id: ev.cal.entity, uid: ev.uid, event };
        if (rec && ev.recurrence_id) {
          msg.recurrence_id = ev.recurrence_id;
          if (scope === "future") msg.recurrence_range = "THISANDFUTURE";
        }
        await this._hass.callWS(msg);
      }
      this._editEv = null;
      this._closeDialog();
      const cal = this._calendars.find((c) => c.entity === this._addCal);
      this._toast(moving ? this._t("moved", { t: f.title, c: this._calName(cal) }) : this._t("saved", { t: f.title }));
      this._fetchEvents();
      this._fetchCountdowns(true);
      setTimeout(() => { this._fetchEvents(); this._fetchCountdowns(true); }, 4000);
    } catch (err) {
      if (this._q(".edit-confirm")) this._restoreFormFoot();
      busy(false);
      const b = this._q('[data-action="save"]');
      if (b) b.textContent = this._t("save");
      this._setFormError(err?.message || this._t("err_save"));
    }
  }

  _restoreFormFoot() {
    const foot = this._q(".dlg-foot");
    if (!foot || !this._formFoot) return;
    foot.classList.remove("confirm", "edit-confirm");
    foot.innerHTML = this._formFoot;
  }

  async _deleteEvent(scope = "one") {
    const ev = this._curEv;
    if (!ev) return;
    this._dlg.querySelectorAll('[data-action^="delete"]').forEach((b) => { b.disabled = true; });
    try {
      const msg = { type: "calendar/event/delete", entity_id: ev.cal.entity, uid: ev.uid };
      if (this._isRecurring(ev) && scope !== "all" && ev.recurrence_id) {
        msg.recurrence_id = ev.recurrence_id;
        if (scope === "future") msg.recurrence_range = "THISANDFUTURE";
      }
      await this._hass.callWS(msg);
      this._closeDialog();
      this._toast(scope === "all" ? this._t("deleted_all", { t: ev.summary })
        : scope === "future" ? this._t("deleted_from", { t: ev.summary, d: this._fmt({ day: "numeric", month: "short" }).format(ev.start) })
          : this._t("deleted", { t: ev.summary }));
      this._fetchEvents();
      this._fetchCountdowns(true);
    } catch (err) {
      this._dlg.querySelectorAll('[data-action^="delete"]').forEach((b) => { b.disabled = false; });
      this._setFormError(err?.message || this._t("err_delete"));
    }
  }

  _toast(message) { this._notify(message); }

  _notify(message, action) {
    if (this._mode !== "fullscreen") {
      const detail = action ? { message, action } : { message };
      this.dispatchEvent(new CustomEvent("hass-notification", { detail, bubbles: true, composed: true }));
      return;
    }
    // HA's own toast would be hidden under the full-screen card, so show our own.
    const el = this.shadowRoot.querySelector(".hcc-toast");
    clearTimeout(this._toastTimer);
    el.innerHTML = `<span>${esc(message)}</span>${action ? `<button class="toast-btn">${esc(action.text)}</button>` : ""}`;
    el.classList.add("on");
    if (action) el.querySelector(".toast-btn").onclick = () => { el.classList.remove("on"); action.action(); };
    this._toastTimer = setTimeout(() => el.classList.remove("on"), action ? 6000 : 3500);
  }

  /* ---------------------------------------------------------------- events */

  // where a swipe may start: inside the calendar area, outside anything that scrolls sideways
  _swipeOk(e) {
    if (this._config.swipe_navigation === false || this._config.show_date_navigation === false) return false;
    if (this._dlg?.open || this._nightOn || this._saverOn) return false;
    const path = e.composedPath();
    const bodyAt = path.findIndex((n) => n.classList?.contains("body"));
    if (bodyAt < 0) return false;
    return !path.slice(0, bodyAt).some((n) => n instanceof Element && n.scrollWidth > n.clientWidth + 2
      && /(auto|scroll)/.test(getComputedStyle(n).overflowX));
  }

  _navigate(dir) {
    if (this._view === "year") this._anchor = new Date(this._anchor.getFullYear() + dir, this._anchor.getMonth(), 1);
    else if (this._view === "month" && this._monthWeeks()) this._anchor = addDays(this._config.month_start === "today" ? this._anchor : this._startOfWeek(this._anchor), this._monthWeeks() * 7 * dir);
    else if (this._view === "month") this._anchor = new Date(this._anchor.getFullYear(), this._anchor.getMonth() + dir, 1);
    else if (this._view === "week") this._anchor = addDays(this._anchor, 7 * dir);
    else if (this._view === "planner") this._anchor = addDays(this._config.planner_start === "today" ? this._anchor : this._startOfWeek(this._anchor), this._plannerDays() * dir);
    else this._anchor = addDays(this._anchor, (Math.max(1, Number(this._config.days_to_show) || 7)) * dir);
    this._fetchEvents(false);
  }

  _onClick(e) {
    if (e.composedPath().some((n) => n.classList?.contains("hcc-link"))) return;   // #46: let the link open, nothing else
    if (e.target === this._dlg) { this._closeDialog(); return; } // backdrop
    if (this._mode === "fullscreen" && this._config.browser_fullscreen && !document.fullscreenElement && document.fullscreenEnabled
      && !e.composedPath().some((n) => n.dataset?.action === "browser-fs")) {
      document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }
    const el = e.composedPath().find((n) => n instanceof HTMLElement && n.dataset && n.dataset.action);
    if (!el) return;
    if (el.dataset.action === "todo-pop") { this._setTodoPop(!this._todoPopOpen); return; }
    const { action } = el.dataset;
    switch (action) {
      case "view":
        if (this._view !== el.dataset.view) {
          this._view = el.dataset.view;
          this._fetchEvents(false);
        }
        break;
      case "prev":
      case "next": {
        this._navigate(action === "next" ? 1 : -1);
        break;
      }
      case "today":
        this._anchor = startOfDay(new Date());
        this._fetchEvents(false);
        break;
      case "sync":
        this._syncNow(true);
        break;
      case "add-slot": {
        // Timeline week: tapping an empty slot adds an event at that time (rounded to 30 min)
        if (e.target !== el || this._config.allow_add === false || !this._writable().length) break;
        const r = el.getBoundingClientRect();
        const h0 = Number(el.dataset.h0), h1 = Number(el.dataset.h1);
        const mins = Math.round(((e.clientY - r.top) / r.height) * (h1 - h0) * 2) * 30 + h0 * 60;
        const d = parseDate(el.dataset.date);
        d.setHours(0, Math.max(h0 * 60, Math.min(h1 * 60 - 30, mins)), 0, 0);
        this._openAdd(d);
        break;
      }
      case "toggle-group": {
        const g = el.dataset.group;
        const members = this._calendars.filter((x) => String(x.group || "").trim() === g);
        const anyVisible = members.some((m) => !this._hidden.has(m.entity));
        members.forEach((m) => { if (anyVisible) this._hidden.add(m.entity); else this._hidden.delete(m.entity); });
        this._saveHidden();
        this._render();
        break;
      }
      case "expand-group": {
        this._openGroups = this._openGroups || new Set();
        const g = el.dataset.group;
        if (this._openGroups.has(g)) this._openGroups.delete(g); else this._openGroups.add(g);
        this._render();
        break;
      }
      case "toggle-cal": {
        const ent = el.dataset.entity;
        if (this._hidden.has(ent)) this._hidden.delete(ent); else this._hidden.add(ent);
        this._saveHidden();
        this._render();
        break;
      }
      case "add":
        this._openAdd(el.dataset.date ? parseDate(el.dataset.date) : null);
        break;
      case "open-day":
        // phone Month view in list mode: tapping a day shows it under the grid instead of a pop-up
        if (this._view === "month" && !["text", "dots"].includes(this._config.month_mobile) && el.classList.contains("mcell")
          && this._main.querySelector(".mlist") && getComputedStyle(this._main.querySelector(".mlist")).display !== "none") {
          this._mSel = parseDate(el.dataset.date);
          this._render();
          break;
        }
        this._openDay(parseDate(el.dataset.date));
        break;
      case "add-for":
        this._openAdd(parseDate(el.dataset.date), el.dataset.entity);
        break;
      case "open-event": {
        const ev = this._events.find((x) => x.id === el.dataset.id);
        if (ev) this._openEvent(ev);
        break;
      }
      case "open-cd": {
        const t = Number(el.dataset.start);
        const ev = this._events.find((x) => x.start.getTime() === t && x.summary === el.dataset.name);
        if (ev) this._openEvent(ev);
        else { this._view = "agenda"; this._anchor = startOfDay(new Date(t)); this._fetchEvents(false); }
        break;
      }
      case "multi-cal": {
        // #29: add one event to several calendars
        this._multiAdd = !this._multiAdd;
        this._addCals = new Set([this._addCal]);
        el.classList.toggle("on", this._multiAdd);
        el.setAttribute("aria-pressed", String(this._multiAdd));
        const pick = this._dlg.querySelector(".cal-pick");
        pick.classList.toggle("multi", this._multiAdd);
        pick.querySelectorAll(".chip").forEach((c) => c.classList.toggle("sel", c.dataset.entity === this._addCal));
        break;
      }
      case "pick-cal": {
        if (this._multiAdd && !this._editEv) {
          const ent = el.dataset.entity;
          if (this._addCals.has(ent) && this._addCals.size > 1) this._addCals.delete(ent); else this._addCals.add(ent);
          if (!this._addCals.has(this._addCal)) this._addCal = [...this._addCals][0];
          this._dlg.querySelectorAll(".cal-pick .chip").forEach((c) => c.classList.toggle("sel", this._addCals.has(c.dataset.entity)));
          const cal0 = this._calendars.find((c) => c.entity === this._addCal);
          if (cal0) this._q(".form").style.setProperty("--c", cal0.color);
          break;
        }
        this._addCal = el.dataset.entity;
        this._dlg.querySelectorAll(".cal-pick .chip").forEach((c) => c.classList.toggle("sel", c === el));
        const cal = this._calendars.find((c) => c.entity === this._addCal);
        if (cal) this._q(".form").style.setProperty("--c", cal.color);
        break;
      }
      case "save":
        this._saveEvent();
        break;
      case "save-scope":
        this._saveEvent(el.dataset.scope);
        break;
      case "save-back":
        this._restoreFormFoot();
        break;
      case "edit":
        if (this._curEv) this._openEdit(this._curEv);
        break;
      case "edit-cancel":
        this._editEv = null;
        if (this._curEv) this._openEvent(this._curEv); else this._closeDialog();
        break;
      case "delete":
        this._askDelete();
        break;
      case "delete-do":
        this._deleteEvent(el.dataset.scope);
        break;
      case "delete-cancel":
        if (this._curEv) this._openEvent(this._curEv);
        break;
      case "close":
        this._closeDialog();
        break;
      case "todo-toggle":
        this._todoOpen = !this._todoOpen;
        this._applyTodoState();
        this._todoActivity();
        break;
      case "todo-tab":
        this._todoTab = el.dataset.tab || "";
        try { localStorage.setItem("hcc-todo-tab", this._todoTab); } catch (e) { /* private mode */ }
        this._todoKey = null;
        this._buildTodo();
        this._todoActivity();
        break;
      case "todo-who":
        this._todoWho = el.dataset.entity;
        this._todoBox.querySelectorAll(".t-who .chip").forEach((c) => c.classList.toggle("sel", c === el));
        break;
      case "todo-done":
        this._todoDone(el.dataset.uid);
        break;
      case "todo-undone":
        this._todoUndone(el.dataset.uid);
        break;
      case "todo-edit":
        this._openTodoEdit(el.dataset.uid);
        break;
      case "todo-edit-who":
        if (this._editTodo) {
          this._editTodo.who = el.dataset.key;
          this._dlg.querySelectorAll('[data-action="todo-edit-who"]').forEach((c) => c.classList.toggle("sel", c === el));
        }
        break;
      case "todo-save":
        this._saveTodoEdit();
        break;
      case "todo-delete":
        this._deleteTodo();
        break;
      case "todo-done-toggle":
        this._doneOpen = !this._doneOpen;
        this._renderTodoList();
        break;
      case "browser-fs":
        this._browserFullscreen();
        break;
      case "fs-off":
        try { sessionStorage.setItem("home-calendar-card:fs-off", "1"); } catch (err) { /* ignore */ }
        this._render();
        break;
      case "fs-on":
        try { sessionStorage.removeItem("home-calendar-card:fs-off"); } catch (err) { /* ignore */ }
        this._render();
        break;
      case "more-info":
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true }));
        break;
      default:
    }
  }
}

const STYLES = `
:host { display: block; --hcc-accent: var(--primary-color, #03a9f4); --hcc-muted: var(--secondary-text-color, #727272);
  --hcc-text: var(--primary-text-color, #212121);
  --hcc-line: var(--divider-color, rgba(127,127,127,.2)); --hcc-soft: rgba(127,127,127,.08);
  --hcc-bg: var(--ha-card-background, var(--card-background-color, #fff)); --hcc-on-accent: var(--text-primary-color, #fff); }
ha-card { display: block; padding: 16px; overflow: hidden; background: var(--hcc-bg); color: var(--hcc-text); position: relative; }
.wrap { container-type: inline-size; color: var(--hcc-text); }
button { font: inherit; color: inherit; background: none; border: none; cursor: pointer; padding: 0; margin: 0; text-align: inherit; }
ha-icon { --mdc-icon-size: 18px; display: inline-flex; flex: none; }

/* header */
.header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
.title-block { min-width: 0; flex: 1; }
.hclock { align-self: center; font-size: calc(2.4rem * var(--clock-scale, 1)); font-weight: 800; line-height: 1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--hcc-text); }
.hclock .sec { font-size: .5em; font-weight: 700; color: var(--hcc-muted); margin-left: 1px; }
.hclock .ampm { font-size: .4em; font-weight: 700; color: var(--hcc-muted); margin-left: 6px; text-transform: uppercase; }
.sw-row { display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; }
.sw-row .switch ha-icon { --mdc-icon-size: 18px; color: var(--hcc-muted); margin-right: -4px; }
.eyebrow { font-size: .78rem; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--hcc-accent); }
.big { font-size: 1.85rem; font-weight: 700; line-height: 1.12; letter-spacing: -.015em; margin-top: 2px; }
.now-wx { display: flex; align-items: center; gap: 10px; padding: 8px 16px 8px 10px; border-radius: 999px; background: var(--hcc-soft); flex: none; transition: background .15s; }
.now-wx:hover { background: rgba(127,127,127,.15); }
.now-wx ha-icon { --mdc-icon-size: 34px; }
.temp { font-size: 1.45rem; font-weight: 700; line-height: 1; }
.temp span { font-size: .85rem; font-weight: 500; color: var(--hcc-muted); margin-left: 1px; }
.cond { font-size: .78rem; color: var(--hcc-muted); white-space: nowrap; margin-top: 2px; }

/* toolbar */
.toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.toolbar, .chips { zoom: var(--tb-scale, 1); }
/* #40: in a grid layout the same controls sit in their own boxes */
.lb-views > *, .lb-nav > *, .lb-add > *, .lb-chips > .chips { zoom: var(--tb-scale, 1); }
.seg { display: inline-flex; background: var(--hcc-soft); border-radius: 10px; padding: 3px; }
.seg button { padding: 6px 12px; border-radius: 8px; font-size: .85rem; font-weight: 600; color: var(--hcc-muted); transition: all .15s; }
.seg button.on { background: var(--hcc-bg); color: var(--hcc-text); box-shadow: 0 1px 3px rgba(0,0,0,.18); }
.nav { display: flex; align-items: center; gap: 2px; flex: 1; min-width: 0; }
.icon { width: 34px; height: 34px; border-radius: 50%; display: inline-grid; place-items: center; flex: none; transition: background .15s; }
.icon:hover { background: var(--hcc-soft); }
.icon ha-icon { --mdc-icon-size: 22px; }
.today { padding: 5px 12px; border: 1px solid var(--hcc-line); border-radius: 999px; font-size: .82rem; font-weight: 600; }
.today:hover { background: var(--hcc-soft); }
.range { margin-left: 8px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.add { display: inline-flex; align-items: center; gap: 4px; padding: 7px 14px 7px 10px; border-radius: 999px; background: var(--hcc-accent); color: var(--hcc-on-accent); font-weight: 700; font-size: .85rem; box-shadow: 0 2px 8px color-mix(in srgb, var(--hcc-accent) 40%, transparent); transition: transform .12s; }
.add:hover { transform: translateY(-1px); }
.add:active { transform: none; }

/* calendar chips */
.chips { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px 4px 9px; border-radius: 999px; font-size: .8rem; font-weight: 500;
  border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 13%, transparent); transition: all .15s; }
.chip .dot { width: 9px; height: 9px; border-radius: 50%; background: var(--c); flex: none; }
.chip.off { opacity: .5; background: none; border-color: var(--hcc-line); }
.chip.off .dot { background: none; box-shadow: inset 0 0 0 1.5px var(--c); }
.cgroup { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px; border-radius: 999px; }
.cgroup.open { background: var(--hcc-soft); border-radius: 18px; padding: 3px; box-shadow: inset 0 0 0 1px var(--hcc-line); }
.chip.grp { border-radius: 16px 5px 5px 16px; padding-right: 9px; font-weight: 600; margin-right: -4px; }
.chip.gexp { border-radius: 5px 16px 16px 5px; padding: 4px 7px 4px 5px; align-self: stretch; }
.chip.grp.off + .chip.gexp { opacity: .5; background: none; border-color: var(--hcc-line); }
.chip.gexp ha-icon { --mdc-icon-size: 16px; transition: transform .2s; }
.cgroup.open .chip.gexp ha-icon { transform: rotate(180deg); }
.gstack { display: inline-flex; align-items: center; }
.gstack > * { margin-left: -5px; box-shadow: 0 0 0 2px var(--hcc-bg); }
.gstack > *:first-child { margin-left: 0; }
.gstack .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
.gcount { font-size: .7rem; font-weight: 700; color: var(--hcc-muted); margin-left: 2px; }
.chip.grp.part { border-style: dashed; }
.chip.grp.off .gstack > * { filter: grayscale(1); opacity: .6; }
.gmembers { display: inline-flex; flex-wrap: wrap; gap: 6px; }

/* avatars */
.av { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; flex: none; border: 2px solid var(--c);
  display: inline-grid; place-items: center; background: var(--c); color: #fff; font-size: .66rem; font-weight: 800; box-sizing: border-box; }
.av.sm { width: 20px; height: 20px; font-size: .56rem; border-width: 1.5px; }
.av ha-icon { --mdc-icon-size: 14px; }
.av.sm ha-icon { --mdc-icon-size: 12px; }
.chip .av.sm { margin-left: -3px; }
.chip.off .av { filter: grayscale(1); }
.cal-line { display: flex; align-items: center; gap: 8px; }

/* countdowns */
.cds { display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px 12px; padding: 2px 16px 4px; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--hcc-muted) 45%, transparent) transparent; scroll-snap-type: x proximity; }
.cds::-webkit-scrollbar { height: 4px; }
.cds::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--hcc-muted) 45%, transparent); border-radius: 4px; }
.cd { flex: 0 0 auto; min-width: 124px; max-width: 190px; scroll-snap-align: start; border-radius: 16px; padding: 10px 12px; cursor: default;
  background: linear-gradient(140deg, color-mix(in srgb, var(--c) 24%, transparent), color-mix(in srgb, var(--c) 6%, transparent));
  border: 1px solid color-mix(in srgb, var(--c) 30%, transparent); box-sizing: border-box; }
.cd[data-action] { cursor: pointer; }
.cd.cd-due { background: var(--c); color: #fff; border-color: transparent; }
.cd.cd-due .cd-num span, .cd.cd-due .cd-date { color: rgba(255,255,255,.85); }
.cd-top { display: flex; align-items: center; gap: 8px; }
.cd-icon { width: 30px; height: 30px; border-radius: 10px; background: var(--c); color: #fff; display: grid; place-items: center; flex: none; }
.cd.cd-due .cd-icon { background: rgba(255,255,255,.25); }
.cd-icon ha-icon { --mdc-icon-size: 18px; }
.cd-num { font-size: 1.55rem; font-weight: 800; line-height: 1; letter-spacing: -.02em; }
.cd-num span { font-size: .72rem; font-weight: 600; color: var(--hcc-muted); margin-left: 3px; letter-spacing: 0; }
.cd-name { font-weight: 700; font-size: .84rem; margin-top: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cd-date { font-size: .72rem; color: var(--hcc-muted); margin-top: 1px; }

/* holidays & birthdays */
.head-l { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.hols { display: flex; flex-wrap: wrap; gap: 4px; }
.hol { display: inline-flex; align-items: center; gap: 4px; font-size: .72rem; font-weight: 700; padding: 2px 9px 2px 7px; border-radius: 999px; cursor: pointer;
  background: color-mix(in srgb, var(--c) 16%, transparent); color: color-mix(in srgb, var(--c) 70%, var(--hcc-text)); }
.hol ha-icon { --mdc-icon-size: 13px; }
.ev.bday { background: linear-gradient(90deg, color-mix(in srgb, var(--c) 20%, transparent), color-mix(in srgb, var(--c) 5%, transparent)); }
.ev-title ha-icon, .wev .s ha-icon { --mdc-icon-size: 16px; color: var(--c); margin-right: 5px; vertical-align: -3px; display: inline-block; }
.wev .s ha-icon { --mdc-icon-size: 13px; margin-right: 3px; }
.wev.allday .s ha-icon { color: #fff; }
.whol { font-size: .66rem; font-weight: 700; text-align: center; padding: 3px 4px; border-radius: 6px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  background: color-mix(in srgb, var(--c) 18%, transparent); color: color-mix(in srgb, var(--c) 70%, var(--hcc-text)); }
/* multi-day bars (#16) */
.mbar, .wbar, .pbar { box-sizing: border-box; display: flex; align-items: center; gap: 3px; min-width: 0; overflow: hidden; cursor: pointer; z-index: 2;
  background: var(--c); color: #fff; font-weight: 700; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,.12); }
.mbar span, .wbar span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mbar.ban, .wbar.ban, .pbar.ban { background: color-mix(in srgb, var(--c) 28%, var(--hcc-bg)); color: color-mix(in srgb, var(--c) 70%, var(--hcc-text)); box-shadow: none; }
.mbar.past, .wbar.past, .pbar.past { opacity: .55; }
.mbar.cl, .wbar.cl { border-top-left-radius: 0; border-bottom-left-radius: 0; }
.mbar.cr, .wbar.cr { border-top-right-radius: 0; border-bottom-right-radius: 0; }
.mbar ha-icon, .wbar ha-icon { --mdc-icon-size: 12px; flex: none; }
.mbar { --s: var(--ev-scale, 1); align-self: start; height: calc(17px * var(--s)); padding: 0 calc(5px * var(--s)); font-size: calc(.66rem * var(--s));
  margin-top: calc(var(--mpad, 4px) + (24px + 3px + var(--lane) * 19px) * var(--s)); margin-left: 3px; margin-right: 3px; }
.mbar.cl { margin-left: -1px; } .mbar.cr { margin-right: -1px; }
.mlanes { height: calc(var(--lanes) * 19px - 3px); flex: none; }
.mcell { --mpad: 4px; }
.week.has-bars { position: relative; }
.wlanes { height: calc(var(--wl) * 22px * var(--ev-scale, 1) - 4px); flex: none; }
.wbar { position: absolute; top: calc(var(--wtop, 70px) + var(--lane) * 22px * var(--ev-scale, 1)); height: calc(19px * var(--ev-scale, 1));
  left: calc((100% - 36px) / 7 * var(--a) + 6px * var(--a) + 6px); width: calc((100% - 36px) / 7 * var(--n) + 6px * (var(--n) - 1) - 12px);
  padding: 0 8px; font-size: calc(.74rem * var(--ev-scale, 1)); }
.wbar.cl { left: calc((100% - 36px) / 7 * var(--a) + 6px * var(--a)); width: calc((100% - 36px) / 7 * var(--n) + 6px * (var(--n) - 1) - 6px); }
.wbar.cr { width: calc((100% - 36px) / 7 * var(--n) + 6px * (var(--n) - 1) - 6px); }
.wbar.cl.cr { width: calc((100% - 36px) / 7 * var(--n) + 6px * (var(--n) - 1)); }
.week .bar-copy { display: none; }
.pbar { justify-self: end; align-self: stretch; width: calc(20px * var(--ev-scale, 1)); margin: 6px calc(6px + var(--lane) * 24px * var(--ev-scale, 1)) 6px 0;
  writing-mode: vertical-rl; justify-content: flex-start; padding: 8px 0; font-size: calc(.68rem * var(--ev-scale, 1)); border-radius: 8px; }
.pbar span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pbar ha-icon { --mdc-icon-size: 12px; transform: rotate(90deg); }
.pcell { padding-right: calc(6px + var(--pl, 0) * 24px * var(--ev-scale, 1)) !important; }
.mcell.has-hol { background: color-mix(in srgb, var(--hol) 12%, transparent); }
.mcell.multi-hol { background: var(--holbg); }
.mhol { font-size: .62rem; font-weight: 700; padding: 0 3px 0 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: color-mix(in srgb, var(--c) 75%, var(--hcc-text));
  border-left: 2px solid var(--c); margin: 1px 0; cursor: pointer; }
.mcake { --mdc-icon-size: 11px; color: var(--c); }
.ev-cal { display: flex; align-items: center; gap: 6px; }

.progress { height: 2px; border-radius: 2px; margin-bottom: 8px; background: transparent; }
.progress.on { background: linear-gradient(90deg, transparent, var(--hcc-accent), transparent); background-size: 200% 100%; animation: load 1.1s linear infinite; }
@keyframes load { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.error { display: flex; gap: 6px; align-items: center; font-size: .8rem; color: var(--error-color, #db4437); margin-bottom: 8px; }

/* agenda */
.aday { display: flex; gap: 14px; padding: 12px 0; border-top: 1px solid var(--hcc-line); }
.aday:first-child { border-top: none; padding-top: 2px; }
.aday-date { width: 46px; flex: none; text-align: center; align-self: flex-start; border-radius: 12px; padding: 2px 0; }
.aday-date:hover { background: var(--hcc-soft); }
.wd { font-size: .7rem; font-weight: 700; text-transform: uppercase; color: var(--hcc-muted); letter-spacing: .06em; }
.aday-date .dn { font-size: 1.4rem; font-weight: 700; width: 38px; height: 38px; display: grid; place-items: center; margin: 1px auto; border-radius: 50%; }
.is-today .aday-date .dn, .is-today .whead .dn, .is-today .mdn { background: var(--hcc-accent); color: var(--hcc-on-accent); }
.aday-date .mo { font-size: .68rem; color: var(--hcc-muted); }
.aday-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.aday-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 24px; }
.rel { font-size: .85rem; font-weight: 700; color: var(--hcc-muted); }
.is-today .rel { color: var(--hcc-accent); }
.wx { display: inline-flex; align-items: center; gap: 4px; font-size: .8rem; white-space: nowrap; }
.wx ha-icon { --mdc-icon-size: 20px; }
.wx b { font-weight: 700; }
.wx i { font-style: normal; color: var(--hcc-muted); }
.wx .rain { display: inline-flex; align-items: center; gap: 1px; color: #42A5F5; margin-left: 4px; font-weight: 600; }
.wx .rain ha-icon { --mdc-icon-size: 14px; }
.ev { display: flex; gap: 10px; align-items: stretch; padding: 8px 12px 8px 0; border-radius: 12px; cursor: pointer;
  background: color-mix(in srgb, var(--c) 10%, transparent); transition: background .15s, transform .12s; }
.ev:hover { background: color-mix(in srgb, var(--c) 18%, transparent); }
.ev:active { transform: scale(.99); }
.ev .bar { width: 4px; border-radius: 0 4px 4px 0; background: var(--c); flex: none; }
.ev-body { min-width: 0; flex: 1; }
/* event layout: time left of / right of the title instead of above it (#11) */
.ev.tpos-left .ev-body, .ev.tpos-right .ev-body { display: grid; column-gap: 10px; align-items: baseline; }
.ev.tpos-left .ev-body { grid-template-columns: minmax(4.6em, auto) minmax(0, 1fr); grid-template-areas: "time title" ". sub"; }
.ev.tpos-right .ev-body { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "title time" "sub sub"; }
.ev.tpos-left .ev-time, .ev.tpos-right .ev-time { grid-area: time; white-space: nowrap; }
.ev.tpos-right .ev-time { justify-content: flex-end; }
.ev.tpos-left .ev-title, .ev.tpos-right .ev-title { grid-area: title; margin-top: 0; }
.ev.tpos-left .ev-sub, .ev.tpos-right .ev-sub { grid-area: sub; }
.ev.tpos-left, .ev.tpos-right { padding-top: 6px; padding-bottom: 6px; }
.toolbar.no-nav { justify-content: space-between; }
.ev-time { font-size: .76rem; color: var(--hcc-muted); font-weight: 600; font-variant-numeric: tabular-nums; display: flex; align-items: center; gap: 6px; }
.ev-title { font-weight: 600; font-size: .95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
.ev-sub { font-size: .78rem; color: var(--hcc-muted); display: flex; align-items: center; gap: 3px; margin-top: 2px; min-width: 0; }
.ev-sub span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ev-sub ha-icon { --mdc-icon-size: 14px; }
.tt { display: inline-flex; align-items: center; gap: 3px; flex: none; margin-left: 8px; padding: 1px 7px 1px 5px; border-radius: 999px; font-weight: 700;
  color: var(--hcc-text); background: var(--hcc-soft); white-space: nowrap; }
.ev-sub .tt:first-child { margin-left: 0; }
.tt.soon { color: #b45309; background: color-mix(in srgb, #f59e0b 22%, transparent); }
.tt.now { color: #fff; background: var(--error-color, #db4437); }
.tt-row.now ha-icon, .tt-row.soon ha-icon { color: #f59e0b; }
.ev-cal { font-size: .7rem; color: var(--hcc-muted); align-self: center; white-space: nowrap; max-width: 30%; overflow: hidden; text-overflow: ellipsis; }
.ev.past, .wev.past { opacity: .5; }
.ev.live { box-shadow: inset 0 0 0 1.5px var(--c); }
.ev.live .ev-time { color: var(--c); }
.pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; animation: pulse 1.8s infinite; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 60%, transparent); } 70% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
.empty-day { font-size: .85rem; color: var(--hcc-muted); padding: 4px 0; }
.empty { text-align: center; padding: 28px 0; color: var(--hcc-muted); display: grid; justify-items: center; gap: 6px; }
.empty ha-icon { --mdc-icon-size: 36px; opacity: .6; }

/* week */
.week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.wcol { background: var(--hcc-soft); border-radius: 14px; padding: 8px 6px; min-height: 170px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.wcol.is-today { background: color-mix(in srgb, var(--hcc-accent) 9%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 45%, transparent); }
.whead { display: flex; flex-direction: column; align-items: center; gap: 2px; padding-bottom: 6px; border-bottom: 1px solid var(--hcc-line); text-align: center; border-radius: 10px 10px 0 0; }
.whead .dn { font-size: 1.15rem; font-weight: 700; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; }
.wx.compact { font-size: .72rem; gap: 2px; }
.wx.compact ha-icon { --mdc-icon-size: 16px; }
.wevs { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.wev { border-left: 3px solid var(--c); background: color-mix(in srgb, var(--c) 15%, var(--hcc-bg)); border-radius: 4px 8px 8px 4px; padding: 4px 6px; cursor: pointer; font-size: .76rem; min-width: 0; }
.wev:hover { background: color-mix(in srgb, var(--c) 25%, var(--hcc-bg)); }
.wev.allday { background: var(--c); color: #fff; border-left-color: transparent; }
.wev .t { color: var(--hcc-muted); font-size: .68rem; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wev.allday .t { color: rgba(255,255,255,.85); }
.wev .t .full { display: none; }
.wev .s { font-weight: 600; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }

/* month */
.mhead, .mgrid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.mhead div { text-align: center; font-size: .7rem; font-weight: 700; text-transform: uppercase; color: var(--hcc-muted); padding: 2px 0 6px; letter-spacing: .06em; }
.mgrid { gap: 3px; }
.mcell { min-height: 86px; padding: 4px; border-radius: 10px; background: var(--hcc-soft); cursor: pointer; display: flex; flex-direction: column; gap: 3px; min-width: 0; overflow: hidden; transition: background .15s; }
.mcell:hover { background: color-mix(in srgb, var(--hcc-accent) 10%, transparent); }
.mcell.other { opacity: .4; }
.mcell.is-today { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 50%, transparent); }
.mtop { display: flex; justify-content: space-between; align-items: center; gap: 2px; }
.mdn { font-size: .8rem; font-weight: 700; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; flex: none; }
.mwx { display: inline-flex; align-items: center; gap: 1px; font-size: .68rem; min-width: 0; }
.mwx ha-icon { --mdc-icon-size: 16px; }
.mevs { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mev { display: flex; align-items: center; gap: 4px; font-size: .7rem; font-weight: 500; white-space: nowrap; overflow: hidden; border-radius: 4px; padding: 1px 4px; min-width: 0; }
.mev:hover { background: color-mix(in srgb, var(--c) 18%, transparent); }
.mtxt { overflow: hidden; text-overflow: ellipsis; }
.mdot { width: 6px; height: 6px; border-radius: 50%; background: var(--c); flex: none; }
.mev.allday { background: var(--c); color: #fff; }
.mev .mtime { flex: none; opacity: .7; font-variant-numeric: tabular-nums; }
.mev .mtime.right { margin-left: auto; padding-left: 4px; }
.mev.allday .mdot { display: none; }
.more { font-size: .68rem; color: var(--hcc-muted); font-weight: 700; padding-left: 4px; }
/* ---- grid layout (v1.17) */
.inner.lg { display: grid !important; position: relative; align-items: stretch; }
.inner.lg > .wrap { display: contents !important; }
.inner.lg > .todo { margin: 0 !important; padding: 0 !important; border: none !important; width: auto !important; max-height: none !important; min-width: 0; min-height: 0; overflow: auto; }
.inner.lg > .todo.lg-off, .inner.lg > .todo[hidden] { display: none !important; }
.lb { min-width: 0; min-height: 0; container-type: inline-size; position: relative; }
.lb > .cds { margin: 0; padding: 2px 0 4px; }
/* #43: in a grid box the countdowns wrap into rows (and scroll down) instead of hiding off to the side */
.lb-countdowns > .cds { flex-wrap: wrap; align-content: flex-start; overflow: hidden auto; max-height: 100%; scroll-snap-type: none; }
.lb > .chips, .lb > .toolbar { margin: 0; }
.lb-date { align-self: center; }
.lb-clock { display: flex; align-items: center; justify-content: center; }
.lb-clock .hclock { font-size: clamp(1.6rem, 20cqi, 6rem); align-self: auto; }
/* with fixed rows on a wall screen the clock grows with its block in both directions */
.inner.lg.lg-fixed .lb-clock { container-type: size; overflow: hidden; }
.inner.lg.lg-fixed .lb-clock .hclock { font-size: max(1rem, min(20cqi, 72cqh)); }
.lb-weather { display: flex; align-items: center; justify-content: flex-end; }
.lb-views, .lb-nav, .lb-add, .lb-chips { display: flex; align-items: center; min-width: 0; }
.lb-views .seg { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.lb-add { justify-content: flex-end; }
.lb-add .add span { display: inline !important; }
@container (max-width: 110px) { .lb-add .add span { display: none !important; } .lb-add .add { padding: 8px; } }
.lb-chips .chips { flex-wrap: wrap; }
.lb-calendar { display: flex; flex-direction: column; }
.lb-calendar > .body { flex: 1 1 auto; min-height: 0; }
:host([layout="fill"]) .lb-calendar > .body, :host([layout="fullscreen"]) .lb-calendar > .body { overflow: auto; max-height: none !important; }
:host([layout="fill"]) .lb-calendar > .body.view-month, :host([layout="fullscreen"]) .lb-calendar > .body.view-month,
:host([layout="fill"]) .lb-calendar > .body.view-week, :host([layout="fullscreen"]) .lb-calendar > .body.view-week { overflow: hidden; }
.inner.lg .progress { position: absolute; left: 0; right: 0; top: 0; margin: 0; z-index: 5; }
.inner.lg .error { grid-column: 1 / -1; grid-row: 1; align-self: start; z-index: 6; background: var(--hcc-bg); padding: 6px 10px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,.15); }
/* auto-hide blocks: invisible until a tap, then they fade in on top (they may overlap other blocks) */
/* to-do pop-up (Layout designer, to-do block on Auto-hide) */
.inner.lg > .todo.todo-pop { position: relative; z-index: 9; display: flex !important; align-self: stretch; min-height: 0; flex-direction: column; padding: 14px 16px !important; border-radius: 18px; background: var(--hcc-bg);
  box-shadow: 0 12px 40px rgba(0,0,0,.28), 0 0 0 1px var(--hcc-line); opacity: 0; transform: translateY(10px) scale(.98); transform-origin: center;
  pointer-events: none; transition: opacity .18s, transform .18s; overflow: hidden; }
.inner.lg > .todo.todo-pop.pop-open { opacity: 1; transform: none; pointer-events: auto; }
.inner.lg > .todo.todo-pop .todo-list { flex: 1; min-height: 0; overflow: auto; }
.todo-fab { position: absolute; right: 16px; bottom: 16px; z-index: 10; display: inline-flex; align-items: center; gap: 8px; height: 46px; min-width: 46px;
  justify-content: center; padding: 0 14px; border-radius: 999px; border: none; cursor: pointer; background: var(--hcc-accent); color: #fff; font: inherit;
  font-weight: 800; box-shadow: 0 6px 18px color-mix(in srgb, var(--hcc-accent) 45%, transparent); }
.todo-fab ha-icon { --mdc-icon-size: 22px; }
.todo-fab .n:empty { display: none; }
.todo-fab.on { opacity: 0; pointer-events: none; }
.todo-x { display: none; margin-left: auto; width: 32px; height: 32px; border-radius: 50%; border: none; background: var(--hcc-soft); color: var(--hcc-text); cursor: pointer; }
.todo-x ha-icon { --mdc-icon-size: 18px; }
.todo.todo-pop .todo-x { display: inline-grid; place-items: center; }
.inner.lg .ah { z-index: 4; opacity: 0; pointer-events: none; transform: translateY(-6px); transition: opacity .2s, transform .2s; }
.inner.lg.ah-show .ah { opacity: 1; pointer-events: auto; transform: none; }
.inner.lg .lb.ah { background: color-mix(in srgb, var(--hcc-bg) 92%, transparent); border-radius: 14px; padding: 6px 8px; box-shadow: 0 6px 24px rgba(0,0,0,.18); backdrop-filter: blur(6px); }
/* Agenda date position */
.aday.ad-left .rel { display: none; }
.aday.ad-left .aday-head .head-l:empty + .wx, .aday.ad-left .aday-head { min-height: 0; }
.aday.ad-above .aday-date { display: none; }
.mlist { display: none; margin-top: 12px; border-top: 1px solid var(--hcc-line); padding-top: 10px; }
.mlist-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-weight: 700; }
.mlist-head .sp { flex: 1; }
.mlist-head .icon { width: 30px; height: 30px; }
.month.wn .mhead, .month.wn .mgrid { grid-template-columns: 24px repeat(7, minmax(0, 1fr)); }
.mwk, .mwk-h { display: flex; justify-content: center; font-size: .66rem; font-weight: 700; color: var(--hcc-muted); font-variant-numeric: tabular-nums; }
.mwk { padding-top: 9px; border-radius: 8px; background: color-mix(in srgb, var(--hcc-soft) 45%, transparent); zoom: var(--ev-scale, 1); }
.mwk-h { opacity: .8; }
@container (max-width: 480px) {
  .month.mm-list .mlist { display: block; }
  .month.mm-list .mcell.msel { box-shadow: inset 0 0 0 2px var(--hcc-accent); }
  .month.mm-text .mcell { min-height: calc(76px * var(--ev-scale, 1)); padding: 3px 2px; --mpad: 3px; }
  .month.mm-text .mwx { display: none; }
  .month.mm-text .mevs { flex-direction: column; flex-wrap: nowrap; gap: 1px; padding-left: 0; }
  .month.mm-text .mev { padding: 0 2px; border-radius: 3px; background: color-mix(in srgb, var(--c) 18%, transparent); }
  .month.mm-text .mev.allday { background: var(--c); }
  .month.mm-text .mev .mdot { display: none; }
  .month.mm-text .mev .mtime { display: none; }
  .month.mm-text .mev .mcake { --mdc-icon-size: 9px; flex: none; }
  .month.mm-text .mev { display: flex; align-items: center; gap: 1px; }
  .mlist-head .wx.compact { flex-direction: row; gap: 3px; }
  .month.mm-text .mtxt { display: block; font-size: .56rem; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .month.mm-text .more { line-height: 1.2; }
}

/* responsive */
@container (max-width: 600px) {
  .week { grid-template-columns: 1fr; }
  .week .wbar, .week .wlanes { display: none; }
  .week .bar-copy { display: block; }
  .wcol { min-height: 0; flex-direction: row; align-items: stretch; padding: 8px; }
  .whead { width: 52px; flex: none; border-bottom: none; border-right: 1px solid var(--hcc-line); padding: 0 6px 0 0; border-radius: 0; justify-content: center; }
  .wevs { flex: 1; justify-content: center; }
  .wev .s { -webkit-line-clamp: 1; }
  .wev .t .short { display: none; }
  .wev .t .full { display: inline; }
  .wx.compact { flex-direction: column; gap: 0; }
  .wx.compact i { display: none; }
}
@container (max-width: 480px) {
  .big { font-size: 1.5rem; }
  .hclock { font-size: 1.7rem; }
  .now-wx { padding: 6px 12px 6px 8px; }
  .now-wx ha-icon { --mdc-icon-size: 28px; }
  .cond { display: none; }
  .seg { flex: 1; }
  .seg button { flex: 1; text-align: center; padding: 6px 4px; }
  .nav { order: 3; flex-basis: 100%; }
  .add span { display: none; }
  .add { padding: 7px; }
  .ev-cal-name { display: none; }
  .mhol { display: none; }
  .cd { min-width: 112px; }
  .mcell { min-height: 56px; padding: 3px; --mpad: 3px; }
  .mwx b { display: none; }
  .mevs { flex-direction: row; flex-wrap: wrap; gap: 3px; padding-left: 3px; }
  .mev, .mev.allday { padding: 0; background: none; }
  .mev.allday .mdot { display: block; }
  .mtxt { display: none; }
  .more { padding: 0; line-height: 6px; font-size: .6rem; }
}

/* dialog */
dialog { border: none; padding: 0; border-radius: 22px; width: min(460px, calc((100vw - 24px) / var(--dlg-z, 1))); max-height: min(720px, calc((100vh - 32px) / var(--dlg-z, 1)));
  background: var(--hcc-bg); color: var(--hcc-text); box-shadow: 0 24px 70px rgba(0,0,0,.35); overflow: hidden; }
dialog[open] { display: flex; flex-direction: column; animation: pop .18s ease-out; }
/* Timeline week (#24) */
.tl { display: flex; flex-direction: column; gap: 6px; min-height: 0; }
.tl-row { display: grid; grid-template-columns: 52px repeat(7, minmax(0, 1fr)); gap: 0 4px; }
.tl-day { margin: 0; }
.tl-all { row-gap: 3px; align-items: center; }
.tl-alllbl { font-size: .72rem; color: var(--hcc-muted); text-align: right; padding-right: 6px; align-self: center; }
.tlbar { display: flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden; padding: 2px 8px; border-radius: 6px; font-size: .78rem; font-weight: 600;
  background: color-mix(in srgb, var(--c) 18%, var(--hcc-bg, #fff)); border-left: 3px solid var(--c); color: var(--hcc-text); cursor: pointer; white-space: nowrap; box-sizing: border-box; }
.tlbar ha-icon { color: var(--c); }
.tlbar span { overflow: hidden; text-overflow: ellipsis; }
.tlbar ha-icon { --mdc-icon-size: 14px; flex: none; }
.tlbar.ban { background: color-mix(in srgb, var(--c) 10%, var(--hcc-bg, #fff)); border-left-style: dashed; }
.tlbar.cl { border-top-left-radius: 0; border-bottom-left-radius: 0; border-left-width: 0; }
.tlbar.cr { border-top-right-radius: 0; border-bottom-right-radius: 0; }
.tlbar.past { opacity: .55; }
.tl-body { height: calc(var(--tln) * 44px); }
:host([layout="fill"]) .tl, :host([layout="fullscreen"]) .tl { height: 100%; }
:host([layout="fill"]) .tl-body, :host([layout="fullscreen"]) .tl-body { height: auto; flex: 1 1 auto; min-height: calc(var(--tln) * 26px); }
.tl-hours { position: relative; }
.tl-hours span { position: absolute; right: 6px; transform: translateY(-50%); font-size: .7rem; color: var(--hcc-muted); white-space: nowrap; }
.tl-hours span:first-child { transform: none; }
.tl-col { position: relative; border-radius: 8px; background: var(--hcc-surface, rgba(127,127,127,.06));
  background-image: repeating-linear-gradient(to bottom, var(--hcc-line) 0 1px, transparent 1px calc(100% / var(--tln))); }
.tl-col.can-add { cursor: copy; }
.tl-col.is-today { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 55%, transparent); }
.tlev { position: absolute; box-sizing: border-box; padding: 0 1px; min-height: 18px; cursor: pointer; }
.tlev > div { overflow: hidden; }
.tlev { display: flex; flex-direction: column; }
.tlev::before { content: ""; position: absolute; inset: 1px; border-radius: 6px; background: color-mix(in srgb, var(--c) 18%, var(--hcc-bg, #fff)); border-left: 3px solid var(--c); z-index: -1; }
.tlev { z-index: 1; padding: 3px 5px 2px 8px; font-size: .78rem; line-height: 1.2; }
.tlev .tlt { font-size: .7rem; color: var(--hcc-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.tlev .tls { font-weight: 600; color: var(--hcc-text); }
.tlev .tls ha-icon { --mdc-icon-size: 13px; margin-right: 3px; vertical-align: -2px; }
.tlev.tiny { flex-direction: row; gap: 5px; align-items: center; padding-top: 0; padding-bottom: 0; white-space: nowrap; }
.tlev.past { opacity: .55; }
.tl-now { position: absolute; left: 0; right: 0; height: 2px; background: #ef4444; z-index: 2; pointer-events: none; }
.tl-now::before { content: ""; position: absolute; left: -4px; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }
/* Year view (#25) */
.year { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: auto repeat(31, minmax(20px, auto)); gap: 0 4px; }
:host([layout="fill"]) .year, :host([layout="fullscreen"]) .year { height: 100%; grid-template-rows: auto repeat(31, minmax(14px, 1fr)); }
.yhead { text-align: center; font-weight: 700; font-size: .85rem; padding: 2px 0 4px; text-transform: capitalize; }
.ycell { position: relative; display: flex; align-items: center; gap: 4px; min-width: 0; padding: 0 0 0 4px; font-size: .72rem; cursor: pointer;
  background: var(--hcc-surface, rgba(127,127,127,.05)); border-bottom: 1px solid color-mix(in srgb, var(--hcc-line) 60%, transparent); overflow: hidden; }
.ycell.yhd { background: var(--holbg); }
.yhol { flex: 0 1 auto; min-width: 0; font-size: .62rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: color-mix(in srgb, var(--c) 75%, var(--hcc-text)); cursor: pointer; }
.ycell.we { background: color-mix(in srgb, var(--hcc-muted) 16%, transparent); }
.ycell.we.yhd { background: linear-gradient(color-mix(in srgb, var(--hcc-muted) 12%, transparent), color-mix(in srgb, var(--hcc-muted) 12%, transparent)), var(--holbg); }
.ycell.today { box-shadow: inset 0 0 0 1.5px var(--hcc-accent); }
.ycell.today .yd { color: var(--hcc-accent); }
.ycell.ynone { background: transparent; cursor: default; }
.yd { flex: none; width: 1.5em; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
.yw { flex: none; width: 1.7em; color: var(--hcc-muted); text-transform: capitalize; }
.ycell { padding-right: calc(var(--yl, 0) * 14px); }
.ybar { position: relative; z-index: 1; contain: size; justify-self: end; align-self: stretch; width: 12px; margin: 2px calc(var(--ln) * 14px + 2px) 2px 0; border-radius: 6px; background: var(--c);
  color: #fff; cursor: pointer; overflow: hidden; display: flex; justify-content: center; box-shadow: 0 0 0 1px color-mix(in srgb, var(--hcc-bg, #fff) 70%, transparent); }
.ybar > span { flex: 0 1 auto; min-height: 0; writing-mode: vertical-rl; font-size: .6rem; font-weight: 600; line-height: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 4px 0; max-height: 100%; }
.ybar.cl { margin-top: 0; border-top-left-radius: 0; border-top-right-radius: 0; }
.ybar.cr { margin-bottom: 0; border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.ytd { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--c); margin-left: 1px; }
.yone { flex: 0 1 auto; min-width: 0; margin-left: auto; margin-right: 2px; padding: 0 6px; border-radius: 6px; background: var(--c); color: #fff;
  font-size: .62rem; font-weight: 600; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.yone ha-icon { --mdc-icon-size: .85em; margin-right: 3px; vertical-align: -1px; }
.ybar { flex-direction: column; align-items: center; justify-content: flex-start; }
.ybar ha-icon { --mdc-icon-size: 10px; flex: none; margin-top: 2px; }
.ymore { flex: none; font-size: .65rem; color: var(--hcc-muted); align-self: center; }
@container (max-width: 700px) { .year { overflow-x: auto; min-width: 0; } .year { grid-template-columns: repeat(12, minmax(64px, 1fr)); } }
.multi-tg { margin-left: 8px; display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--hcc-line);
  background: transparent; color: var(--hcc-muted); font: inherit; font-size: .72rem; font-weight: 600; cursor: pointer; vertical-align: middle; text-transform: none; letter-spacing: 0; }
.multi-tg ha-icon { --mdc-icon-size: 14px; }
.multi-tg.on { background: var(--hcc-accent); border-color: var(--hcc-accent); color: #fff; }
.cal-pick.multi .chip.sel::after { content: "✓"; margin-left: 4px; font-weight: 700; }
.icon.sync.spin ha-icon { animation: hcc-spin .9s linear infinite; }
@keyframes hcc-spin { to { transform: rotate(360deg); } }
@keyframes pop { from { transform: translateY(10px) scale(.98); opacity: 0; } }
dialog::backdrop { background: rgba(0,0,0,.45); backdrop-filter: blur(3px); }
.dlg-head { display: flex; align-items: center; gap: 10px; padding: 18px 12px 10px 20px; }
.dlg-dot { width: 14px; height: 14px; border-radius: 4px; background: var(--c); flex: none; }
.dlg-title { flex: 1; font-size: 1.2rem; font-weight: 700; line-height: 1.25; word-break: break-word; min-width: 0; }
.dlg-title .sub { font-size: .82rem; font-weight: 500; color: var(--hcc-muted); margin-top: 2px; }
.dlg-body { padding: 4px 20px 14px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
.day-list { gap: 6px; }
.row { display: flex; gap: 14px; align-items: flex-start; font-size: .92rem; line-height: 1.4; }
.row > ha-icon { color: var(--hcc-muted); --mdc-icon-size: 20px; margin-top: 1px; }
.row a { color: var(--hcc-accent); text-decoration: none; word-break: break-word; }
.muted { font-size: .8rem; color: var(--hcc-muted); }
.cap { text-transform: capitalize; }
.cal-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--c); margin-right: 6px; }
.desc { white-space: pre-wrap; word-break: break-word; color: var(--hcc-muted); }
.desc a.hcc-link { color: var(--hcc-accent, var(--primary-color)); text-decoration: underline; cursor: pointer; }
.dlg-foot { display: flex; gap: 8px; padding: 12px 16px 16px; border-top: 1px solid var(--hcc-line); align-items: center; }
.sp { flex: 1; }
.btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 18px; border-radius: 999px; font-weight: 700; font-size: .9rem; transition: background .15s; }
.btn:hover { background: var(--hcc-soft); }
.btn.primary { background: var(--c, var(--hcc-accent)); color: #fff; }
.btn.primary:hover { filter: brightness(1.08); }
.btn:disabled { opacity: .55; cursor: default; }
.btn.danger { color: var(--error-color, #db4437); padding-left: 12px; }
.btn.danger-fill { background: var(--error-color, #db4437); color: #fff; }
.btn.danger-fill:hover { filter: brightness(1.08); background: var(--error-color, #db4437); }
.btn.danger-line { color: var(--error-color, #db4437); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--error-color, #db4437) 50%, transparent); }
.dlg-foot.confirm { flex-direction: column; align-items: stretch; gap: 10px; background: color-mix(in srgb, var(--error-color, #db4437) 7%, transparent); }
.del-q { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: .92rem; }
.del-q ha-icon { color: var(--error-color, #db4437); --mdc-icon-size: 20px; }
.del-opts { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.btn.edit { color: var(--hcc-accent); padding-left: 12px; }
.btn.line { color: var(--hcc-accent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 50%, transparent); }
.dlg-foot.edit-confirm { background: color-mix(in srgb, var(--hcc-accent) 7%, transparent); }
.dlg-foot.edit-confirm .del-q ha-icon { color: var(--hcc-accent); }
.form-note { display: flex; align-items: center; gap: 8px; font-size: .82rem; color: var(--hcc-muted); }
.form-note ha-icon { --mdc-icon-size: 16px; }
.del-note { display: inline-flex; align-items: center; gap: 6px; font-size: .78rem; color: var(--hcc-muted); }
.del-note ha-icon { --mdc-icon-size: 15px; }
.form { --c: var(--hcc-accent); }
.dlg-foot .btn.primary { background: var(--hcc-accent); }
.inp { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--hcc-line); background: var(--hcc-soft);
  color: var(--hcc-text); font: inherit; outline: none; transition: border-color .15s; min-width: 0; }
.inp:focus { border-color: var(--c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 20%, transparent); }
textarea.inp { resize: vertical; }
#f-title { font-size: 1.15rem; font-weight: 600; border-left: 4px solid var(--c); }
.lbl { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: var(--hcc-muted); }
.cal-pick { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.cal-pick .chip { opacity: .6; background: none; border-color: var(--hcc-line); padding: 6px 12px 6px 10px; }
.cal-pick .chip.sel { opacity: 1; background: color-mix(in srgb, var(--c) 18%, transparent); border-color: var(--c); font-weight: 700; }
.form { --lblw: 58px; }
.dt { display: grid; grid-template-columns: var(--lblw) minmax(0, 1fr) 136px; gap: 8px 10px; align-items: center; }
.form.allday .dt { grid-template-columns: var(--lblw) minmax(0, 1fr); }
.form.allday .dt input[type=time] { display: none; }
.switch { display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: .92rem; font-weight: 500; user-select: none; position: relative; width: fit-content; }
.switch input { position: absolute; opacity: 0; pointer-events: none; }
.track { width: 38px; height: 22px; border-radius: 999px; background: var(--hcc-line); position: relative; transition: background .15s; flex: none; }
.track::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
.switch input:checked + .track { background: var(--c); }
.switch input:checked + .track::after { transform: translateX(16px); }
.sel-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.selbox { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.sel-wrap { position: relative; display: block; }
.sel-wrap ha-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); --mdc-icon-size: 18px; color: var(--c); pointer-events: none; }
.sel-wrap select { appearance: none; -webkit-appearance: none; padding-left: 36px; padding-right: 30px; cursor: pointer;
  background-image: linear-gradient(45deg, transparent 50%, var(--hcc-muted) 50%), linear-gradient(135deg, var(--hcc-muted) 50%, transparent 50%);
  background-position: calc(100% - 17px) 55%, calc(100% - 12px) 55%; background-size: 5px 5px; background-repeat: no-repeat; }
.sel-wrap select option { background: var(--hcc-bg); color: var(--hcc-text); }
.mev.allday .mcake { color: #fff; }
.f-wx { display: flex; align-items: center; gap: 8px; font-size: .85rem; color: var(--hcc-muted); padding: 8px 12px; border-radius: 12px; background: var(--hcc-soft); }
.f-wx:empty { display: none; }
.f-wx ha-icon { --mdc-icon-size: 22px; }
.f-err { color: var(--error-color, #db4437); font-size: .85rem; font-weight: 600; }
.f-err:empty { display: none; }

/* to-do */
.todo { container-type: inline-size; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--hcc-line); }
.todo[hidden] { display: none; }
.todo-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.todo-tabs { display: flex; gap: 6px; min-width: 0; flex: 1 1 auto; overflow-x: auto; scrollbar-width: none; }
.todo-tabs::-webkit-scrollbar { display: none; }
.todo-tab { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--hcc-line);
  background: transparent; color: var(--hcc-muted); font: inherit; font-size: .9rem; font-weight: 600; cursor: pointer; }
.todo-tab ha-icon { --mdc-icon-size: 18px; }
.todo-tab.sel { background: var(--hcc-accent); border-color: var(--hcc-accent); color: var(--hcc-on-accent, #fff); }
.todo-tab .n { font-size: .75rem; font-weight: 700; opacity: .85; }
.todo-tab .n:empty { display: none; }
.todo-head .tab-title, .todo-tabs ~ .todo-count { display: none; }
.todo.collapsed .todo-tabs { display: none; }
.todo.collapsed .todo-head .tab-title, .todo.collapsed .todo-tabs ~ .todo-count { display: inline-flex; }
.tg.plain { grid-column: 1 / -1; background: transparent; border-color: transparent; padding: 0 2px; }
.tg.plain .ti:first-child { border-top: none; }
.todo-head > ha-icon { color: var(--hcc-accent); --mdc-icon-size: 22px; }
.todo-title { font-size: 1.05rem; font-weight: 700; }
.todo-count { font-size: .75rem; font-weight: 700; min-width: 20px; height: 20px; padding: 0 6px; box-sizing: border-box; border-radius: 999px;
  background: var(--hcc-accent); color: var(--hcc-on-accent); display: inline-grid; place-items: center; }
.todo-count:empty { display: none; }
.todo-err { font-size: .8rem; color: var(--error-color, #db4437); margin-bottom: 6px; }
.todo-err:empty { display: none; }
.todo-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; margin-bottom: 12px; }
.tg { background: color-mix(in srgb, var(--c) 7%, transparent); border: 1px solid color-mix(in srgb, var(--c) 22%, transparent); border-radius: 14px; padding: 8px 10px 6px; min-width: 0; }
.tg-head { display: flex; align-items: center; gap: 8px; padding: 2px 2px 6px; font-weight: 700; font-size: .88rem; }
.tg-head .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
.tg-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tg-n { font-size: .72rem; color: var(--hcc-muted); font-weight: 700; }
.t-all { --mdc-icon-size: 18px; color: var(--c, var(--hcc-accent)); }
.ti { display: flex; align-items: center; gap: 10px; padding: 7px 2px; border-top: 1px solid var(--hcc-line); transition: opacity .4s, transform .4s; }
.tg-head + .ti { border-top: none; }
.ti.done { opacity: 0; transform: translateX(16px); }
.ti.done .ti-text { text-decoration: line-through; }
.tick { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--c); flex: none; display: grid; place-items: center; color: transparent; transition: background .15s, color .15s; }
.tick ha-icon { --mdc-icon-size: 16px; }
.tick:hover { background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c); }
.ti.done .tick { background: var(--c); color: #fff; }
.ti-text { flex: 1; min-width: 0; font-size: .92rem; font-weight: 500; word-break: break-word; }
.due { display: inline-flex; align-items: center; gap: 3px; font-size: .72rem; font-weight: 600; color: var(--hcc-muted); white-space: nowrap; flex: none; }
.due ha-icon { --mdc-icon-size: 13px; }
.due.due-today { color: var(--hcc-accent); }
.due.overdue { color: var(--error-color, #db4437); }
.todo-empty { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--hcc-muted); font-size: .88rem; padding: 10px 0; }
.todo-empty ha-icon { --mdc-icon-size: 20px; }
.tg-empty { display: flex; align-items: center; gap: 6px; padding: 7px 2px; color: var(--hcc-muted); font-size: .85rem; }
.tg-empty ha-icon { --mdc-icon-size: 18px; color: var(--c); opacity: .7; }
.todo-add { display: flex; flex-direction: column; gap: 8px; }
.todo-row { display: flex; gap: 8px; }
.todo-row #t-text { flex: 1; }
.todo-row #t-due { width: 150px; flex: none; }
.t-addbtn { width: 42px; height: 42px; flex: none; border-radius: 12px; background: var(--hcc-accent); color: var(--hcc-on-accent); display: grid; place-items: center; }
.t-addbtn:disabled { opacity: .5; }
.t-addbtn ha-icon { --mdc-icon-size: 22px; }
.t-who { display: flex; flex-wrap: wrap; gap: 6px; }
.t-who .chip { opacity: .6; background: none; border-color: var(--hcc-line); }
.t-who .chip.sel { opacity: 1; background: color-mix(in srgb, var(--c) 18%, transparent); border-color: var(--c); font-weight: 700; }
.t-who .t-all { --mdc-icon-size: 16px; }
@container (max-width: 420px) {
  .todo-row { flex-wrap: wrap; }
  .todo-row #t-text { flex-basis: 100%; }
  .todo-row #t-due { flex: 1; width: auto; }
}

/* ---------- full page layouts (layout: fill / fullscreen) ---------- */
.inner { zoom: var(--hcc-zoom, 1); }
dialog { zoom: calc(var(--hcc-zoom, 1) * var(--dlg-scale, 1)); }
:host([layout="fill"]) ha-card {
  height: calc(100dvh - var(--header-height, 56px) - env(safe-area-inset-top, 0px)); border-radius: 0; }
:host([layout="fullscreen"]) ha-card {
  position: fixed; inset: 0; z-index: 7; width: 100vw; height: 100dvh; border-radius: 0; border: none; box-shadow: none; }
:host([layout="fill"]) ha-card, :host([layout="fullscreen"]) ha-card { box-sizing: border-box; padding: 0; overflow: hidden; }
:host([layout="fill"]) .inner, :host([layout="fullscreen"]) .inner {
  height: 100%; box-sizing: border-box; padding: 20px 24px; display: flex; flex-direction: column; gap: 16px; }
:host([layout="fill"]) .wrap, :host([layout="fullscreen"]) .wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; }
:host([layout="fill"]) .wrap > .body, :host([layout="fullscreen"]) .wrap > .body { flex: 1; min-height: 0; overflow: auto; max-height: none !important; }
:host([layout="fill"]) .todo, :host([layout="fullscreen"]) .todo { flex: none; max-height: 40%; margin-top: 0; display: flex; flex-direction: column; min-height: 0; }
:host([layout="fill"]) .todo[hidden], :host([layout="fullscreen"]) .todo[hidden] { display: none; }
:host([layout="fill"]) .todo-list, :host([layout="fullscreen"]) .todo-list { flex: 1; min-height: 0; overflow: auto; align-content: start; }
/* month fills the height */
:host([layout="fill"]) .view-month, :host([layout="fullscreen"]) .view-month { overflow: hidden; }
:host([layout="fill"]) .month, :host([layout="fullscreen"]) .month { height: 100%; display: flex; flex-direction: column; }
:host([layout="fill"]) .mgrid, :host([layout="fullscreen"]) .mgrid { flex: 1; min-height: 0; grid-auto-rows: minmax(0, 1fr); }
:host([layout="fill"]) .mcell, :host([layout="fullscreen"]) .mcell { min-height: 0; }
/* week columns fill the height */
:host([layout="fill"]) .view-week, :host([layout="fullscreen"]) .view-week { overflow: hidden; }
:host([layout="fill"]) .week, :host([layout="fullscreen"]) .week { height: 100%; }
:host([layout="fill"]) .wcol, :host([layout="fullscreen"]) .wcol { min-height: 0; overflow: hidden; }
:host([layout="fill"]) .wevs, :host([layout="fullscreen"]) .wevs { flex: 1; min-height: 0; overflow: auto; }
/* agenda flows into columns on wide screens */
:host([layout="fill"]) .view-agenda, :host([layout="fullscreen"]) .view-agenda {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); column-gap: 28px; align-content: start; }
:host([layout="fill"]) .view-agenda .aday, :host([layout="fullscreen"]) .view-agenda .aday { border-top: 1px solid var(--hcc-line); padding-top: 12px; }
@container (max-width: 600px) {
  .view-week { overflow: auto !important; }
  .week { height: auto !important; }
}
/* to-do position: top / bottom / left / right */
ha-card { container: hcc / inline-size; }
.inner.pos-top .todo { order: -1; margin: 0 0 16px; padding: 0 0 14px; border-top: none; border-bottom: 1px solid var(--hcc-line); }
:host([layout="fill"]) .inner.pos-top .todo, :host([layout="fullscreen"]) .inner.pos-top .todo { margin: 0; }
@container hcc (min-width: 900px) {
  .inner.has-todo.pos-left, .inner.has-todo.pos-right { display: flex; flex-direction: row; align-items: stretch; gap: 24px; }
  .inner.has-todo.pos-left > .wrap, .inner.has-todo.pos-right > .wrap { flex: 1; min-width: 0; }
  .inner.pos-left > .todo, .inner.pos-right > .todo { width: 350px; flex: none; margin: 0; border-top: none; max-height: none; transition: width .25s; }
  .inner.pos-right > .todo { border-left: 1px solid var(--hcc-line); padding: 0 0 0 24px; }
  .inner.pos-left > .todo { order: -1; border-right: 1px solid var(--hcc-line); padding: 0 24px 0 0; }
  /* collapsed side panel = slim vertical tab */
  .inner.pos-left > .todo.collapsed, .inner.pos-right > .todo.collapsed { width: 44px; }
  .inner.pos-right > .todo.collapsed { padding-left: 12px; }
  .inner.pos-left > .todo.collapsed { padding-right: 12px; }
  .inner.pos-left > .todo.collapsed .todo-head, .inner.pos-right > .todo.collapsed .todo-head { flex-direction: column; gap: 10px; margin: 0; padding: 8px 0; height: 100%; justify-content: flex-start; }
  .inner.pos-left > .todo.collapsed .todo-title, .inner.pos-right > .todo.collapsed .todo-title { writing-mode: vertical-rl; transform: rotate(180deg); }
  .inner.pos-right > .todo .todo-chev { transform: rotate(-90deg); }
  .inner.pos-right > .todo.collapsed .todo-chev { transform: rotate(90deg); }
  .inner.pos-left > .todo .todo-chev { transform: rotate(90deg); }
  .inner.pos-left > .todo.collapsed .todo-chev { transform: rotate(-90deg); }
}
/* top / bottom in full-page layouts: one compact horizontal strip */
:host([layout="fill"]) .inner.pos-top > .todo, :host([layout="fill"]) .inner.pos-bottom > .todo,
:host([layout="fullscreen"]) .inner.pos-top > .todo, :host([layout="fullscreen"]) .inner.pos-bottom > .todo { max-height: 34%; }
:host([layout="fill"]) .inner.pos-top .todo-list, :host([layout="fill"]) .inner.pos-bottom .todo-list,
:host([layout="fullscreen"]) .inner.pos-top .todo-list, :host([layout="fullscreen"]) .inner.pos-bottom .todo-list {
  grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(250px, 320px); overflow-x: auto; overflow-y: auto; margin-bottom: 10px; }
:host([layout="fill"]) .inner.pos-top .todo-add, :host([layout="fill"]) .inner.pos-bottom .todo-add,
:host([layout="fullscreen"]) .inner.pos-top .todo-add, :host([layout="fullscreen"]) .inner.pos-bottom .todo-add { flex-direction: row; flex-wrap: wrap; align-items: center; }
:host([layout="fill"]) .inner.pos-top .todo-row, :host([layout="fill"]) .inner.pos-bottom .todo-row,
:host([layout="fullscreen"]) .inner.pos-top .todo-row, :host([layout="fullscreen"]) .inner.pos-bottom .todo-row { flex: 1 1 460px; }
/* auto-hide */
.todo.autohide .todo-head { cursor: pointer; user-select: none; border-radius: 12px; padding: 4px 6px; margin-left: -6px; margin-right: -6px; }
.todo.autohide .todo-head:hover { background: var(--hcc-soft); }
.todo-chev { margin-left: auto; color: var(--hcc-muted); transition: transform .25s; }
.todo.collapsed .todo-chev { transform: rotate(180deg); }
.inner.pos-top > .todo.collapsed .todo-chev { transform: none; }
.inner.pos-top > .todo:not(.collapsed) .todo-chev { transform: rotate(180deg); }
.todo.collapsed .todo-list, .todo.collapsed .todo-add, .todo.collapsed .todo-err { display: none !important; }
.todo.collapsed .todo-head { margin-bottom: 0; }
.inner.pos-top > .todo.collapsed { padding-bottom: 10px; }
.todo.collapsed .todo-count:empty { display: none; }
/* full-screen controls & toast */
.fs-ctl { position: absolute; right: 10px; top: 10px; display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: var(--hcc-bg);
  box-shadow: 0 2px 10px rgba(0,0,0,.25); opacity: 0; pointer-events: none; transition: opacity .3s; z-index: 4; zoom: var(--hcc-zoom, 1); }
.fs-ctl.show, .fs-ctl:hover, .fs-ctl:focus-within { opacity: 1; pointer-events: auto; }
.fs-ctl:empty { display: none; }
.fs-ctl .icon { background: var(--hcc-soft); }
.hcc-toast { position: absolute; left: 50%; bottom: 24px; transform: translate(-50%, 20px); opacity: 0; pointer-events: none; z-index: 3; zoom: var(--hcc-zoom, 1);
  display: flex; align-items: center; gap: 14px; padding: 10px 12px 10px 18px; border-radius: 12px; background: #323232; color: #fff; font-size: .9rem;
  box-shadow: 0 8px 24px rgba(0,0,0,.3); transition: opacity .2s, transform .2s; }
.hcc-toast.on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
.toast-btn { color: var(--hcc-accent); font-weight: 700; text-transform: uppercase; font-size: .8rem; padding: 6px 8px; border-radius: 6px; }
.toast-btn:hover { background: rgba(255,255,255,.1); }

/* ---------- night mode & screensaver ---------- */
.amb { position: absolute; inset: 0; z-index: 6; display: none; overflow: hidden; border-radius: inherit; user-select: none; -webkit-user-select: none; }
.amb.on { display: block; animation: ambIn .8s ease; }
.amb-stage { position: absolute; left: 0; right: 0; top: var(--at, 0px); height: var(--ah, 100%); overflow: hidden; container: hccamb / size; }
@keyframes ambIn { from { opacity: 0; } }
.amb-hint { position: absolute; left: 50%; top: 18px; transform: translateX(-50%); font-size: .75rem; letter-spacing: .08em; text-transform: uppercase; opacity: .35; zoom: var(--hcc-zoom, 1); white-space: nowrap; }
.night.style-dim { background: rgba(0, 0, 0, calc(1 - var(--nb, .3))); color: #fff; }
.night.style-dim .amb-hint { opacity: .5; }
.night.style-clock { background: #000; color: #fff; }
.night.style-clock .amb-box, .night.style-clock .amb-hint { opacity: max(.28, var(--nb, .3)); }
.amb-box { position: absolute; left: 50%; top: 50%; transform: translate(calc(-50% + var(--sx, 0px)), calc(-50% + var(--sy, 0px)));
  text-align: center; transition: transform 3s ease; zoom: var(--hcc-zoom, 1); width: max-content; max-width: 90%; }
.amb-time { font-size: clamp(48px, min(15cqw, 26cqh), 220px); font-weight: 200; line-height: 1; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.amb-date { font-size: clamp(16px, 2.2cqw, 30px); font-weight: 400; opacity: .8; margin-top: 10px; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.amb-box .amb-date { justify-content: center; }
.amb-next { display: flex; flex-direction: column; gap: 8px; margin-top: 26px; font-size: clamp(14px, 1.7cqw, 22px); }
.amb-box .amb-next { align-items: center; }
.amb-ev { display: flex; align-items: center; gap: 10px; min-width: 0; }
.amb-ev.muted { opacity: .65; }
.amb-ev-day { opacity: .6; text-transform: uppercase; font-size: .72em; letter-spacing: .08em; font-weight: 600; }
.amb-ev-when { font-weight: 600; font-variant-numeric: tabular-nums; }
.amb-ev ha-icon { --mdc-icon-size: 1.1em; color: var(--c); }
.amb-dot { width: .55em; height: .55em; border-radius: 50%; background: var(--c); flex: none; }
.amb-ev-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 32ch; }
.amb-tw { opacity: .7; font-size: .85em; display: flex; align-items: center; gap: 8px; justify-content: center; }
.amb-wx { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }
.amb-wx ha-icon { --mdc-icon-size: 1.3em; }
.amb-wx i { font-style: normal; opacity: .7; font-weight: 400; }
.amb-cd { display: flex; align-items: center; gap: 8px; margin-top: 6px; opacity: .9; }
.amb-cd ha-icon { --mdc-icon-size: 1.1em; }
.amb-cd b { font-weight: 700; }
/* screensaver */
.saver { background: #000; color: #fff; cursor: default; }
.saver.nophotos { background: radial-gradient(120% 120% at 20% 10%, color-mix(in srgb, var(--hcc-accent) 55%, #000) 0%, #05070d 60%) , #05070d;
  background-size: 200% 200%; animation: ambIn .8s ease, drift 40s ease-in-out infinite alternate; }
@keyframes drift { from { background-position: 0% 0%; } to { background-position: 100% 100%; } }
.ph { position: absolute; inset: 0; opacity: 0; transition: opacity 1.8s ease; }
.ph.show { opacity: 1; }
.ph-bg { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(40px) brightness(.5) saturate(1.2); }
.ph-img { position: absolute; inset: 0; background-size: contain; background-repeat: no-repeat; background-position: center; transform-origin: 50% 40%; }
.ph.show .ph-img { animation: kenburns 30s ease-out forwards; }
@keyframes kenburns { from { transform: scale(1); } to { transform: scale(1.07); } }
@media (prefers-reduced-motion: reduce) { .ph.show .ph-img, .saver.nophotos { animation: none; } }
.saver-shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.65) 0%, rgba(0,0,0,.15) 35%, transparent 55%); pointer-events: none; }
.saver.nophotos .saver-shade { display: none; }
.saver-info { position: absolute; left: 4%; right: 4%; bottom: 5%; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap;
  text-shadow: 0 2px 14px rgba(0,0,0,.55); transform: translate(var(--sx, 0px), var(--sy, 0px)); transition: transform 3s ease; zoom: var(--hcc-zoom, 1); }
.saver-info[hidden] { display: none; }
.saver .amb-time { font-size: clamp(44px, min(10cqw, 20cqh), 170px); font-weight: 300; }
.saver .amb-next { margin: 0; align-items: flex-end; text-align: right; padding: 14px 18px; border-radius: 18px; background: rgba(0,0,0,.28);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); max-width: 48%; }
.saver.nophotos .amb-next { background: rgba(255,255,255,.06); }
@container hcc (max-width: 700px) {
  .saver-info { flex-direction: column; align-items: flex-start; }
  .saver .amb-next { align-items: flex-start; text-align: left; max-width: 100%; }
}

/* to-do: upcoming repeats, who, done section */
.ti-who { display: inline-flex; align-items: center; gap: 4px; font-size: .7rem; font-weight: 600; color: var(--hcc-muted); white-space: nowrap; flex: none; max-width: 40%; overflow: hidden; }
.ti-who .av.sm { width: 16px; height: 16px; border-width: 1px; }
.ti.upcoming { opacity: .62; }
.tick.ghost { border-style: dashed; border-color: var(--hcc-muted); color: var(--hcc-muted); cursor: default; }
.tick.ghost ha-icon { --mdc-icon-size: 14px; }
.tg.overdue .tg-name { color: var(--error-color, #db4437); }
.tg.today .tg-name { color: var(--hcc-accent); }
.done-group { grid-column: 1 / -1; background: var(--hcc-soft); border-color: var(--hcc-line); }
.done-head { width: 100%; text-align: left; }
.done-chev { --mdc-icon-size: 18px; color: var(--hcc-muted); transition: transform .2s; }
.done-group.open .done-chev { transform: rotate(180deg); }
.ti.is-done .ti-text { text-decoration: line-through; color: var(--hcc-muted); }
.tick.on { background: var(--hcc-muted); border-color: var(--hcc-muted); color: #fff; }
.tick.on:hover { background: var(--hcc-accent); border-color: var(--hcc-accent); color: #fff; }
.done-meta { font-size: .7rem; color: var(--hcc-muted); white-space: nowrap; flex: none; }

/* appearance: countdown size/style, bigger day boxes */
.cds { zoom: var(--cd-scale, 1); }
.cds.compact { gap: 6px; margin-bottom: 10px; }
.cds.compact .cd { display: flex; align-items: center; gap: 8px; min-width: 0; max-width: 260px; padding: 4px 12px 4px 4px; border-radius: 999px; }
.cds.compact .cd-top { gap: 6px; flex: none; }
.cds.compact .cd-icon { width: 24px; height: 24px; border-radius: 50%; }
.cds.compact .cd-icon ha-icon { --mdc-icon-size: 14px; }
.cds.compact .cd-num { font-size: 1rem; font-weight: 800; }
.cds.compact .cd-num span { font-size: .68rem; }
.cds.compact .cd-name { margin: 0; font-size: .8rem; font-weight: 600; min-width: 0; }
.cds.compact .cd-date { display: none; }
.view-agenda .aday, .wcol > .whead, .wcol > .wevs, .mcell > * { zoom: var(--ev-scale, 1); }
.mhead { zoom: var(--ev-scale, 1); }
.mcell { min-height: calc(86px * var(--ev-scale, 1)); }
.wcol { min-height: calc(170px * var(--ev-scale, 1)); }
/* planner: days down the side, a column per person */
.view-planner { overflow-x: auto; }
.planner { display: grid; grid-template-columns: 84px repeat(var(--pcols), minmax(130px, 1fr)); gap: 4px; min-width: min-content; }
.phead { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 6px; border-radius: 12px;
  background: color-mix(in srgb, var(--c, var(--hcc-accent)) 16%, var(--hcc-bg)); font-weight: 700; font-size: .9rem; min-width: 0; zoom: var(--ev-scale, 1); }
.phead .av.sm { width: 28px; height: 28px; font-size: .75rem; }
.phead .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--c); flex: none; }
.phead.grp .gstack { display: inline-flex; }
.phead.grp .gstack > * { margin-left: -8px; box-shadow: 0 0 0 2px var(--hcc-bg); border-radius: 50%; }
.phead.grp .gstack > *:first-child { margin-left: 0; }
.pname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcorner { background: transparent; }
.pday { position: sticky; left: 0; z-index: 1; display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 6px; border-radius: 12px;
  background: var(--hcc-soft); min-width: 0; box-shadow: -6px 0 0 var(--hcc-bg); }
.pday > * { zoom: var(--ev-scale, 1); }
.pdate { display: flex; flex-direction: column; align-items: center; gap: 0; line-height: 1.1; padding: 2px 0; border-radius: 10px; }
.pdate .wd, .pdate .mo { font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--hcc-muted); }
.pdate .dn { font-size: 1.25rem; font-weight: 800; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; }
.pday.is-today .dn { background: var(--hcc-accent); color: #fff; }
.pday .wx.compact { justify-content: center; }
.phols, .pshared { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.phols .hol { font-size: .66rem; padding: 2px 6px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcell { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 6px; border-radius: 12px; min-height: calc(74px * var(--ev-scale, 1)); min-width: 0;
  background: var(--hcc-soft); }
.pcell > * { zoom: var(--ev-scale, 1); }
.pcell[data-action] { cursor: pointer; }
.pcell[data-action]:hover { background: color-mix(in srgb, var(--c) 10%, var(--hcc-soft)); }
.pcell.wkend, .pday.wkend { background: color-mix(in srgb, var(--hcc-text) 7%, var(--hcc-soft)); }
.pcell.has-hol, .pday.has-hol { background: color-mix(in srgb, var(--hol) 12%, var(--hcc-soft)); }
.pcell.is-today, .pday.is-today { background: color-mix(in srgb, var(--hcc-accent) 10%, var(--hcc-soft)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 40%, transparent); }
.pday.is-today { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hcc-accent) 40%, transparent), -6px 0 0 var(--hcc-bg); }
.pcell .wev .s { -webkit-line-clamp: 3; }
.pshared .wev { padding: 2px 6px; font-size: .7rem; }
.pshared .wev.bday .t { display: none; }
.pshared .wev .s { -webkit-line-clamp: 1; }
.padd { position: absolute; right: 6px; bottom: 4px; opacity: 0; color: var(--c); transition: opacity .15s; }
.padd ha-icon { --mdc-icon-size: 18px; }
.pcell[data-action]:hover .padd { opacity: .8; }
@media (hover: none) { .pcell:not(:has(.wev)) .padd { opacity: .35; } }
:host([layout="fill"]) .view-planner, :host([layout="fullscreen"]) .view-planner { overflow: auto; }
:host([layout="fill"]) .planner, :host([layout="fullscreen"]) .planner { height: 100%; grid-template-rows: auto repeat(var(--prows, 7), minmax(0, 1fr)); }
:host([layout="fill"]) .pcell, :host([layout="fullscreen"]) .pcell, :host([layout="fill"]) .pday, :host([layout="fullscreen"]) .pday { min-height: 0; overflow: auto; }
:host([layout="fill"]) .planner, :host([layout="fullscreen"]) .planner { grid-template-columns: 104px repeat(var(--pcols), minmax(130px, 1fr)); }
:host([layout="fill"]) .pdate, :host([layout="fullscreen"]) .pdate { flex-direction: row; justify-content: center; gap: 6px; }
:host([layout="fill"]) .pdate .mo, :host([layout="fullscreen"]) .pdate .mo { display: none; }
:host([layout="fill"]) .pday, :host([layout="fullscreen"]) .pday { padding: 4px 6px; gap: 2px; }
:host([layout="fill"]) .pdate, :host([layout="fullscreen"]) .pdate { padding: 0; }
:host([layout="fill"]) .pdate .dn, :host([layout="fullscreen"]) .pdate .dn { width: 30px; height: 30px; font-size: 1.1rem; }
@container (max-width: 600px) {
  .planner { grid-template-columns: 62px repeat(var(--pcols), minmax(112px, 1fr)); }
  .pday .wx.compact { flex-direction: column; gap: 0; }
  .pday .wx.compact i { display: none; }
  .phead { flex-direction: column; gap: 3px; font-size: .78rem; }
}
`;


/* ===================================================================== editor */

// Editor forms are built per language. `t(key)` translates, `o(value, key)` makes a dropdown option.
const NIGHT_DEFAULTS = { enabled: false, style: "clock", start: "22:00", end: "06:30", brightness: 30, wake_seconds: 60 };
const SAVER_DEFAULTS = { enabled: false, after: 5, interval: 20, shuffle: true, show_info: true };
const TRAVEL_DEFAULTS = { enabled: false, origin: "zone.home", region: "auto", vehicle_type: "car", hours_ahead: 12, avoid_toll_roads: false, avoid_ferries: false, geocode: false };
// editor defaults that are not written to YAML until changed
const LOOK_DEFAULTS = { countdown_style: "cards", countdown_size: 100, event_size: 100, toolbar_size: 100, popup_size: 100, month_mobile: "list", show_clock: false, clock_seconds: true,
  clock_format: "auto", show_view_selector: true, show_date_navigation: true, show_refresh_button: true, calendar_sync_minutes: 0, week_style: "list", week_hour_start: 7, week_hour_end: 22, show_year_view: true, year_start: "january", event_time_position: "above", show_event_location: true,
  show_event_calendar: true, multiday_bars: true, swipe_navigation: true, year_timed_dots: true, month_time_position: "left", agenda_multiday: "every", todo_show_empty: true, allow_add_tasks: true, planner_days: 7, planner_start: "week", month_start: "week", week_start: "week", agenda_date: "both" };
const GENERAL_KEYS = ["title", "language", "weather_entity", "todo_entity", "todo_title", "todo_position", "todo_autohide",
  "todo_lists", "allow_add_tasks", "todo_group_by", "todo_show_empty", "todo_days_ahead", "todo_calendar", "todo_show_completed", "todo_completed_days",
  "show_countdowns", "countdown_style", "countdown_size", "event_size", "toolbar_size", "popup_size", "show_calendar_chips", "swipe_navigation", "month_mobile", "month_show_time", "month_time_end", "month_time_position", "priority_keywords",
  "sections", "show_view_selector", "show_date_navigation", "show_refresh_button", "calendar_sync_minutes", "agenda_date", "agenda_multiday", "agenda_max_events", "event_time_position", "show_event_location", "show_event_calendar",
  "show_clock", "clock_seconds", "clock_format",
  "default_view", "days_to_show", "show_week_numbers", "multiday_bars", "planner_days", "planner_start", "month_weeks", "month_start", "week_start", "week_style", "week_hour_start", "week_hour_end", "show_year_view", "year_timed_dots", "hide_past_events", "combine_duplicates", "year_start", "first_day_of_week", "time_format", "layout", "keep_awake", "show_header", "allow_add",
  "allow_edit", "allow_delete", "show_empty_days", "max_height"];
const generalSchema = (t, hasGrid = false) => {
  const o = (value, key) => ({ value, label: t(key) });
  return [
    { type: "grid", name: "", schema: [
      { name: "title", selector: { text: {} } },
      { name: "language", selector: { select: { mode: "dropdown", options: [o("auto", "o_lang_auto"),
        ...Object.entries(LANGS).map(([value, label]) => ({ value, label }))] } } },
    ] },
    { name: "weather_entity", selector: { entity: { domain: "weather" } } },
    { type: "grid", name: "", schema: [
      { name: "todo_entity", selector: { entity: { domain: "todo" } } },
      { name: "todo_title", selector: { text: {} } },
      { name: "todo_lists", selector: { entity: { domain: "todo", multiple: true } } },
      // with the Layout designer on, the to-do block's place and auto-hide are set in the designer instead
      ...(hasGrid ? [] : [{ name: "todo_position", selector: { select: { mode: "dropdown", options: [
        o("auto", "o_auto"), o("top", "o_top"), o("bottom", "o_bottom"), o("left", "o_left"), o("right", "o_right")] } } },
      { name: "todo_autohide", selector: { number: { min: 0, max: 600, step: 5, mode: "box", unit_of_measurement: "s" } } }]),
      { name: "todo_group_by", selector: { select: { mode: "dropdown", options: [o("person", "o_group_person"), o("due", "o_group_due")] } } },
      { name: "todo_show_empty", selector: { boolean: {} } },
      { name: "todo_days_ahead", selector: { number: { min: 0, max: 60, step: 1, mode: "box" } } },
      { name: "todo_calendar", selector: { entity: { domain: "calendar" } } },
      { name: "todo_show_completed", selector: { boolean: {} } },
      { name: "allow_add_tasks", selector: { boolean: {} } },
      { name: "todo_completed_days", selector: { number: { min: 1, max: 60, step: 1, mode: "box" } } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "default_view", selector: { select: { mode: "dropdown", options: [o("agenda", "agenda"), o("week", "week"), o("month", "month"), o("planner", "planner"), o("year", "year")] } } },
      { name: "days_to_show", selector: { number: { min: 1, max: 31, mode: "box" } } },
      { name: "show_week_numbers", selector: { boolean: {} } },
      { name: "multiday_bars", selector: { boolean: {} } },
      { name: "planner_days", selector: { number: { min: 1, max: 31, mode: "box" } } },
      { name: "planner_start", selector: { select: { mode: "dropdown", options: [o("week", "o_pl_week"), o("today", "o_pl_today")] } } },
      { name: "month_weeks", selector: { number: { min: 1, max: 6, mode: "box" } } },
      { name: "month_start", selector: { select: { mode: "dropdown", options: [o("week", "o_pl_week"), o("today", "o_pl_today")] } } },
      { name: "week_start", selector: { select: { mode: "dropdown", options: [o("week", "o_pl_week"), o("today", "o_pl_today")] } } },
      { name: "week_style", selector: { select: { mode: "dropdown", options: [o("list", "o_ws_list"), o("timeline", "o_ws_timeline")] } } },
      { name: "week_hour_start", selector: { number: { min: 0, max: 23, mode: "box" } } },
      { name: "week_hour_end", selector: { number: { min: 1, max: 24, mode: "box" } } },
      { name: "hide_past_events", selector: { boolean: {} } },
      { name: "combine_duplicates", selector: { boolean: {} } },
      { name: "show_year_view", selector: { boolean: {} } },
      { name: "year_timed_dots", selector: { boolean: {} } },
      { name: "year_start", selector: { select: { mode: "dropdown", options: [o("january", "o_ys_jan"), o("half", "o_ys_half"), o("month", "o_ys_month")] } } },
      { name: "first_day_of_week", selector: { select: { mode: "dropdown", options: [o("monday", "o_monday"), o("sunday", "o_sunday"), o("saturday", "o_saturday")] } } },
      { name: "time_format", selector: { select: { mode: "dropdown", options: [o("auto", "o_tf_auto"), o("24h", "o_24h"), o("12h", "o_12h")] } } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "layout", selector: { select: { mode: "dropdown", options: [o("card", "o_card"), o("fill", "o_fill"), o("fullscreen", "o_fullscreen")] } } },
      { name: "keep_awake", selector: { boolean: {} } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "allow_add", selector: { boolean: {} } },
      { name: "allow_edit", selector: { boolean: {} } },
      { name: "allow_delete", selector: { boolean: {} } },
      { name: "show_empty_days", selector: { boolean: {} } },
      { name: "max_height", selector: { text: {} } },
    ] },
    { type: "expandable", name: "appearance", flatten: true, title: t("ed_look"), icon: "mdi:palette-outline", schema: [
      { name: "countdown_style", selector: { select: { mode: "dropdown", options: [o("cards", "o_cards"), o("compact", "o_compact")] } } },
      { name: "countdown_size", selector: { number: { min: 50, max: 150, step: 5, mode: "slider", unit_of_measurement: "%" } } },
      { name: "event_size", selector: { number: { min: 80, max: 160, step: 5, mode: "slider", unit_of_measurement: "%" } } },
      { name: "toolbar_size", selector: { number: { min: 80, max: 160, step: 5, mode: "slider", unit_of_measurement: "%" } } },
      { name: "popup_size", selector: { number: { min: 80, max: 160, step: 5, mode: "slider", unit_of_measurement: "%" } } },
      { name: "month_show_time", selector: { boolean: {} } },
      { name: "month_time_end", selector: { boolean: {} } },
      { name: "month_time_position", selector: { select: { mode: "dropdown", options: [o("left", "o_tp_left"), o("right", "o_tp_right")] } } },
      { name: "priority_keywords", selector: { text: {} } },
      { name: "month_mobile", selector: { select: { mode: "dropdown", options: [o("list", "o_mm_list"), o("text", "o_mm_text"), o("both", "o_mm_both"), o("dots", "o_mm_dots")] } } },
      { type: "grid", name: "", schema: [
        { name: "show_clock", selector: { boolean: {} } },
        { name: "clock_seconds", selector: { boolean: {} } },
        { name: "clock_format", selector: { select: { mode: "dropdown", options: [o("auto", "o_tf_auto"), o("24h", "o_24h"), o("12h", "o_12h")] } } },
      ] },
    ] },
    { type: "expandable", name: "layout_cfg", flatten: true, title: t("ed_layout"), icon: "mdi:view-dashboard-edit-outline", schema: [
      ...(hasGrid ? [] : [
        { name: "sections", selector: { select: { multiple: true, reorder: true, mode: "list", options: SECTIONS.map((k) => o(k, `o_sec_${k}`)) } } },
        { type: "grid", name: "", schema: [
          { name: "show_view_selector", selector: { boolean: {} } },
          { name: "show_date_navigation", selector: { boolean: {} } },
          { name: "swipe_navigation", selector: { boolean: {} } },
        ] },
      ]),
      { type: "grid", name: "", schema: [
        { name: "show_refresh_button", selector: { boolean: {} } },
        { name: "calendar_sync_minutes", selector: { number: { min: 0, max: 120, step: 5, mode: "box" } } },
      ] },
      { name: "agenda_date", selector: { select: { mode: "dropdown", options: [o("both", "o_ad_both"), o("left", "o_ad_left"), o("above", "o_ad_above")] } } },
      { name: "agenda_multiday", selector: { select: { mode: "dropdown", options: [o("every", "o_am_every"), o("first", "o_am_first")] } } },
      { name: "agenda_max_events", selector: { number: { min: 0, max: 100, step: 1, mode: "box" } } },
      { name: "event_time_position", selector: { select: { mode: "dropdown", options: [o("above", "o_tp_above"), o("left", "o_tp_left"), o("right", "o_tp_right")] } } },
      { type: "grid", name: "", schema: [
        { name: "show_event_location", selector: { boolean: {} } },
        { name: "show_event_calendar", selector: { boolean: {} } },
      ] },
    ] },
    { type: "expandable", name: "night_mode", title: t("ed_night"), icon: "mdi:weather-night", schema: [
      { type: "grid", name: "", schema: [
        { name: "enabled", selector: { boolean: {} } },
        { name: "style", selector: { select: { mode: "dropdown", options: [o("clock", "o_clock"), o("dim", "o_dim")] } } },
        { name: "start", selector: { time: {} } },
        { name: "end", selector: { time: {} } },
      ] },
      { name: "brightness", selector: { number: { min: 5, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
      { type: "grid", name: "", schema: [
        { name: "wake_entity", selector: { entity: { domain: "binary_sensor" } } },
        { name: "wake_seconds", selector: { number: { min: 10, max: 1800, step: 10, mode: "box", unit_of_measurement: "s" } } },
      ] },
      { name: "when_entity", selector: { entity: { domain: ["input_boolean", "binary_sensor", "switch", "schedule"] } } },
    ] },
    { type: "expandable", name: "travel_time", title: t("ed_travel"), icon: "mdi:car-clock", schema: [
      { type: "grid", name: "", schema: [
        { name: "enabled", selector: { boolean: {} } },
        { name: "origin", selector: { entity: { domain: ["zone", "person", "device_tracker"] } } },
        { name: "region", selector: { select: { mode: "dropdown", options: [o("auto", "o_reg_auto"), o("eu", "o_reg_eu"), o("us", "o_reg_us"), o("na", "o_reg_na"), o("il", "o_reg_il"), o("au", "o_reg_au")] } } },
        { name: "vehicle_type", selector: { select: { mode: "dropdown", options: [o("car", "o_car"), o("taxi", "o_taxi"), o("motorcycle", "o_motorcycle")] } } },
        { name: "hours_ahead", selector: { number: { min: 1, max: 72, step: 1, mode: "box", unit_of_measurement: "h" } } },
        { name: "avoid_toll_roads", selector: { boolean: {} } },
        { name: "avoid_ferries", selector: { boolean: {} } },
      ] },
      { name: "geocode", selector: { boolean: {} } },
    ] },
    { type: "expandable", name: "screensaver", title: t("ed_saver"), icon: "mdi:image-multiple", schema: [
      { type: "grid", name: "", schema: [
        { name: "enabled", selector: { boolean: {} } },
        { name: "after", selector: { number: { min: 1, max: 120, step: 1, mode: "box", unit_of_measurement: "min" } } },
        { name: "interval", selector: { number: { min: 5, max: 600, step: 5, mode: "box", unit_of_measurement: "s" } } },
        { name: "shuffle", selector: { boolean: {} } },
      ] },
      { name: "media", selector: { text: {} } },
      { name: "show_info", selector: { boolean: {} } },
    ] },
  ];
};
// Event types editor (1.20.2): one form per type
const TYPE_STYLES = [["normal", "o_st_normal"], ["banner", "o_st_banner"], ["birthday", "o_st_birthday"], ["anniversary", "o_st_anniversary"], ["nameday", "o_st_nameday"]];
const TYPE_REPEATS = [["none", "rep_none"], ["daily", "rep_daily"], ["weekly", "rep_weekly"], ["fortnightly", "rep_2weeks"], ["monthly", "rep_monthly"], ["yearly", "rep_yearly"]];
const typeSchema = (t, short = false) => {
  const o = ([value, key]) => ({ value, label: t(key) });
  const base = [
    { name: "name", selector: { text: {} } },
    { name: "icon", selector: { icon: {} } },
    { name: "style", selector: { select: { mode: "dropdown", options: TYPE_STYLES.map(o) } } },
  ];
  if (short) return base;
  return [...base,
    { name: "repeat", selector: { select: { mode: "dropdown", options: TYPE_REPEATS.map(o) } } },
    { type: "grid", name: "", schema: [
      { name: "all_day", selector: { boolean: {} } },
      { name: "countdown", selector: { boolean: {} } },
      { name: "hide_name", selector: { boolean: {} } },
    ] },
  ];
};
const TYPE_LABELS = { name: "l_type_name", icon: "l_type_icon", style: "l_style", repeat: "repeat", all_day: "l_type_all_day", countdown: "l_type_countdown", hide_name: "l_type_hide_name" };
const slugId = (name, taken) => {
  const base = String(name || "type").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "type";
  let id = base; let n = 2;
  while (taken.has(id)) id = `${base}_${n++}`;
  return id;
};

const calSchema = (t, extraTypes = [], titlePersons = [], currentPerson = "") => {
  const o = (value, key) => ({ value, label: t(key) });
  const names = [...new Set([
    ...(Array.isArray(titlePersons) ? titlePersons : []).map(name => String(name).trim()),
    String(currentPerson || "").trim(),
  ])].filter(name => name && name !== "unmatched");
  const personOptions = [
    o("", "o_title_person_none"),
    ...names.map(name => ({ value: name, label: name })),
    o("unmatched", "o_title_person_unmatched"),
  ];
  return [
    { type: "grid", name: "", schema: [
      { name: "entity", required: true, selector: { entity: { domain: "calendar" } } },
      { name: "name", selector: { text: {} } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "person", selector: { entity: { domain: "person" } } },
      { name: "group", selector: { text: {} } },
      { name: "type", selector: { select: { mode: "dropdown", options: [o("events", "o_events"), o("birthday", "o_birthdays"),
        o("anniversary", "o_anniversaries"), o("nameday", "o_namedays"), o("holiday", "o_holidays"), ...extraTypes,
        { value: "__new__", label: `＋ ${t("ed_new_type")}` }] } } },
    ] },
    { name: "planner_column", selector: { select: { mode: "dropdown", options: [o("own", "o_pc_own"), o("group", "o_pc_group"), o("side", "o_pc_side")] } } },
    { name: "planner_title_prefix", selector: { text: {} } },
    { name: "title_person", selector: { select: { mode: "dropdown", options: personOptions } } },
    { name: "planner_hide_person_prefix", selector: { boolean: {} } },
    { name: "todo", selector: { entity: { domain: "todo" } } },
    { name: "year_view", selector: { boolean: {} } },
    { name: "priority", selector: { select: { mode: "dropdown", options: [o("high", "o_prio_high"), o("normal", "o_prio_normal"), o("low", "o_prio_low")] } } },
    { type: "grid", name: "", schema: [
      { name: "exclude", selector: { text: {} } },
      { name: "include", selector: { text: {} } },
    ] },
    { name: "exclude_all_day", selector: { boolean: {} } },
  ];
};


/* ============================================================ layout designer */

// Drag-and-drop grid designer used inside the visual editor (v1.17). Blocks snap to the grid; drag the body to
// move, the corner / edges to resize. Blocks that land on others push them down; auto-hide blocks may overlap.
const LD_ROW = 44;
const LD_GAP = 6;
const LD_STYLES = `
:host { display: block; }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; background: none; border: none; cursor: pointer; }
.sub { font-size: .85rem; color: var(--secondary-text-color); margin: 4px 0 10px; line-height: 1.4; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
.seg { display: inline-flex; background: var(--secondary-background-color, rgba(127,127,127,.12)); border-radius: 10px; padding: 3px; }
.seg button { padding: 6px 12px; border-radius: 8px; font-size: .85rem; font-weight: 600; color: var(--secondary-text-color); }
.seg button.on { background: var(--card-background-color, #fff); color: var(--primary-text-color); box-shadow: 0 1px 3px rgba(0,0,0,.18); }
.btn { padding: 7px 12px; border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,.3)); font-size: .85rem; font-weight: 600; }
.btn.primary { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; }
.btn ha-icon { --mdc-icon-size: 18px; vertical-align: -4px; margin-right: 4px; }
.link { color: var(--primary-color); font-size: .85rem; font-weight: 600; padding: 4px 2px; }
.sp { flex: 1; }
select, input { font: inherit; color: var(--primary-text-color); background: var(--card-background-color, #fff); border: 1px solid var(--divider-color, rgba(127,127,127,.35)); border-radius: 8px; padding: 6px 8px; }
input[type=number] { width: 70px; }
label.f { display: inline-flex; align-items: center; gap: 6px; font-size: .85rem; color: var(--secondary-text-color); }
details { margin: 0 0 10px; font-size: .85rem; }
details summary { cursor: pointer; color: var(--secondary-text-color); font-weight: 600; padding: 4px 0; }
details .grid2 { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px 14px; padding: 6px 0; }
details .grid2 label { display: flex; flex-direction: column; gap: 4px; color: var(--secondary-text-color); }
details .grid2 input { width: 100%; }
.hint { font-size: .75rem; color: var(--secondary-text-color); }
.canvas { position: relative; display: grid; gap: ${LD_GAP}px; padding: 0; user-select: none; -webkit-user-select: none;
  background-image: none; border-radius: 12px; }
.cwrap { position: relative; padding: 14px 0 0 14px; }
.gl { position: absolute; z-index: 7; touch-action: none; }
.gl.gc { top: 0; width: 16px; height: 14px; margin-left: -8px; cursor: col-resize; }
.gl.gr { left: 0; height: 16px; width: 14px; margin-top: -8px; cursor: row-resize; }
.gl::after { content: ""; position: absolute; border-radius: 3px; background: color-mix(in srgb, var(--primary-color) 55%, transparent); }
.gl.gc::after { left: 6px; top: 2px; width: 4px; height: 10px; }
.gl.gr::after { top: 6px; left: 2px; height: 4px; width: 10px; }
.gl:hover::after, .gl.on::after { background: var(--primary-color); }
.gl.on[data-v]::before { content: attr(data-v); position: absolute; top: -20px; left: 50%; transform: translateX(-50%); white-space: nowrap;
  font-size: .7rem; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: var(--primary-color); color: var(--text-primary-color, #fff); }
.cell { border: 1px dashed var(--divider-color, rgba(127,127,127,.35)); border-radius: 8px; min-width: 0; }
.blk { position: relative; z-index: 2; display: flex; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 10px; overflow: hidden; touch-action: none;
  background: color-mix(in srgb, var(--primary-color) 16%, var(--card-background-color, #fff)); border: 2px solid color-mix(in srgb, var(--primary-color) 45%, transparent);
  font-size: .8rem; font-weight: 600; cursor: grab; min-width: 0; }
.blk ha-icon { --mdc-icon-size: 18px; flex: none; color: var(--primary-color); }
.blk .nm { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.blk .sz { margin-left: auto; font-size: .7rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; flex: none; }
.blk.cal { background: color-mix(in srgb, var(--primary-color) 26%, var(--card-background-color, #fff)); }
.blk.ah { z-index: 3; border-style: dashed; background: color-mix(in srgb, var(--accent-color, #ff9800) 18%, var(--card-background-color, #fff));
  border-color: color-mix(in srgb, var(--accent-color, #ff9800) 60%, transparent); opacity: .92; }
.blk.ah ha-icon { color: var(--accent-color, #ff9800); }
.blk.sel { box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 45%, transparent); }
.blk.to-tray { opacity: .45; }
.tray.over { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 10%, transparent); }
.blk.drag { z-index: 6; cursor: grabbing; box-shadow: 0 8px 24px rgba(0,0,0,.25); }
.blk.bad { border-color: var(--error-color, #db4437); }
.rs { position: absolute; z-index: 4; touch-action: none; }
.rs.e { top: 0; right: -2px; width: 12px; height: 100%; cursor: ew-resize; }
.rs.s { left: 0; bottom: -2px; height: 12px; width: 100%; cursor: ns-resize; }
.rs.se { right: -2px; bottom: -2px; width: 20px; height: 20px; cursor: nwse-resize;
  background: linear-gradient(135deg, transparent 50%, color-mix(in srgb, var(--primary-color) 70%, transparent) 50%); border-radius: 0 0 8px 0; }
.tray { margin-top: 10px; padding: 10px; border-radius: 12px; border: 2px dashed var(--divider-color, rgba(127,127,127,.35)); min-height: 52px;
  display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: .8rem; color: var(--secondary-text-color); }
.tray.over { border-color: var(--error-color, #db4437); background: color-mix(in srgb, var(--error-color, #db4437) 8%, transparent); }
.tray .chip { display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px 5px 6px; border-radius: 999px; font-weight: 600;
  background: var(--secondary-background-color, rgba(127,127,127,.12)); color: var(--primary-text-color); }
.tray .chip ha-icon { --mdc-icon-size: 16px; }
.panel { margin-top: 10px; padding: 12px; border-radius: 12px; background: var(--secondary-background-color, rgba(127,127,127,.08)); display: grid; gap: 10px; }
.panel .ph { display: flex; align-items: center; gap: 8px; font-weight: 700; }
.panel .ph ha-icon { color: var(--primary-color); }
.step { display: inline-flex; align-items: center; gap: 4px; }
.step button { width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--divider-color, rgba(127,127,127,.35)); font-weight: 700; }
.step b { min-width: 26px; text-align: center; font-variant-numeric: tabular-nums; }
.note { font-size: .8rem; color: var(--secondary-text-color); padding: 10px 12px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
`;

class HccLayoutDesigner extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.state = { tab: "desktop", sel: null };
    this.shadowRoot.addEventListener("click", (e) => {
      const el = e.composedPath().find((n) => n instanceof HTMLElement && n.dataset && n.dataset.ld);
      if (el && this.shadowRoot.contains(el)) this._act(el);
    });
    this.shadowRoot.addEventListener("change", (e) => this._change(e));
    this.shadowRoot.addEventListener("pointerdown", (e) => this._down(e));
    this.shadowRoot.addEventListener("keydown", (e) => e.stopPropagation());
  }

  setup({ config, t, onChange, onOption, state }) {
    this.cfg = config;
    this.t = t;
    this.onChange = onChange;
    this.onOption = onOption;
    if (state) this.state = state;
    this._render();
  }

  // the layout being edited (desktop or phone), as a plain editable object with every block present
  _lay() {
    const g = this.cfg.grid;
    const src = this.state.tab === "phone" ? g.phone : g;
    const L = { columns: clampInt(src.columns, 1, 24, 12), rows: src.rows && src.rows !== "auto" ? clampInt(src.rows, 1, 24, 6) : "auto",
      col_sizes: src.col_sizes, row_sizes: src.row_sizes, blocks: {} };
    GRID_BLOCKS.forEach((n) => {
      const b = src.blocks?.[n];
      L.blocks[n] = b ? { col: clampInt(b.col, 1, L.columns, 1), row: clampInt(b.row, 1, 99, 1), w: clampInt(b.w, 1, L.columns, 1), h: clampInt(b.h, 1, 24, 1),
        show: ["hide", "autohide"].includes(b.show) ? b.show : "show" } : { col: 1, row: 1, w: Math.min(4, L.columns), h: 1, show: n === "calendar" ? "show" : "hide" };
      const B = L.blocks[n];
      if (B.col + B.w - 1 > L.columns) B.w = Math.max(1, L.columns - B.col + 1);
    });
    if (L.blocks.calendar.show === "hide") L.blocks.calendar.show = "show";
    return L;
  }

  _save(L) {
    const g = { ...this.cfg.grid };
    const clean = { columns: L.columns, rows: L.rows, blocks: {} };
    if (L.col_sizes) clean.col_sizes = L.col_sizes;
    if (L.row_sizes) clean.row_sizes = L.row_sizes;
    GRID_BLOCKS.forEach((n) => {
      const b = L.blocks[n];
      clean.blocks[n] = b.show === "show" ? { col: b.col, row: b.row, w: b.w, h: b.h } : { col: b.col, row: b.row, w: b.w, h: b.h, show: b.show };
    });
    let next;
    if (this.state.tab === "phone") next = { ...g, phone: clean };
    else {
      next = { ...g, ...clean };
      if (!clean.col_sizes) delete next.col_sizes;
      if (!clean.row_sizes) delete next.row_sizes;
    }
    this._emitGrid(next);
  }

  _emitGrid(grid) {
    this.cfg = { ...this.cfg, grid };
    if (!grid) delete this.cfg.grid;
    this.onChange(grid);
    this._render();
  }

  _overlap(a, b) { return a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h; }

  // push shown (non auto-hide) blocks down until nothing overlaps; the block just placed stays where it is
  _resolve(L, fixed) {
    const base = GRID_BLOCKS.filter((n) => L.blocks[n].show === "show");
    for (let guard = 0; guard < 300; guard++) {
      let moved = false;
      for (const an of base) {
        for (const bn of base) {
          if (an === bn) continue;
          const a = L.blocks[an];
          const b = L.blocks[bn];
          if (!this._overlap(a, b)) continue;
          const [mover, other] = bn === fixed ? [a, b] : an === fixed ? [b, a] : a.row <= b.row ? [b, a] : [a, b];
          mover.row = other.row + other.h;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  _firstFree(L, w, h) {
    const base = GRID_BLOCKS.filter((n) => L.blocks[n].show === "show").map((n) => L.blocks[n]);
    for (let row = 1; row < 200; row++) {
      for (let col = 1; col + w - 1 <= L.columns; col++) {
        const t = { col, row, w, h };
        if (!base.some((b) => this._overlap(t, b))) return t;
      }
    }
    return { col: 1, row: 1, w, h };
  }

  _render() {
    const t = this.t;
    const g = this.cfg.grid;
    if (!g) {
      this.shadowRoot.innerHTML = `<style>${LD_STYLES}</style>
        <div class="sub">${esc(t("ld_intro"))}</div>
        <div class="row"><button class="btn primary" data-ld="start"><ha-icon icon="mdi:view-dashboard-edit-outline"></ha-icon>${esc(t("ld_start"))}</button>
        <span class="hint">${esc(t("ld_or_preset"))}</span>
        ${["wall", "tv"].map((p) => `<button class="btn" data-ld="preset-start" data-p="${p}">${esc(t(`ld_pre_${p}`))}</button>`).join("")}</div>`;
      return;
    }
    const tab = this.state.tab;
    const phone = tab === "phone";
    const head = `<div class="row">
        <div class="seg"><button class="${!phone ? "on" : ""}" data-ld="tab" data-tab="desktop"><ha-icon icon="mdi:monitor"></ha-icon> ${esc(t("ld_desktop"))}</button>
        <button class="${phone ? "on" : ""}" data-ld="tab" data-tab="phone"><ha-icon icon="mdi:cellphone"></ha-icon> ${esc(t("ld_phone"))}</button></div>
        <span class="sp"></span>
        <select data-ld-sel="preset"><option value="">${esc(t("ld_presets"))}…</option>
          ${(phone ? ["phone", "classic"] : ["classic", "wall", "tv"]).map((p) => `<option value="${p}">${esc(t(`ld_pre_${p}`))}</option>`).join("")}</select>
        <button class="btn" data-ld="reset">${esc(t("ld_reset"))}</button>
      </div>`;
    if (phone && !g.phone) {
      this.shadowRoot.innerHTML = `<style>${LD_STYLES}</style>${head}
        <div class="note">${esc(t("ld_phone_auto"))}</div>
        <div class="row" style="margin-top:10px"><button class="btn primary" data-ld="make-phone">${esc(t("ld_make_phone"))}</button>
        <button class="btn" data-ld="copy-desktop">${esc(t("ld_copy_desktop"))}</button></div>
        <div class="row"><label class="f">${esc(t("ld_bp"))} <input type="number" min="200" max="2000" step="10" data-ld-in="phone_breakpoint" value="${esc(g.phone_breakpoint ?? 600)}"></label></div>
        <div class="row"><button class="link" data-ld="off">${esc(t("ld_off"))}</button></div>`;
      return;
    }
    const L = this._lay();
    const used = Math.max(1, ...GRID_BLOCKS.filter((n) => L.blocks[n].show !== "hide").map((n) => L.blocks[n].row + L.blocks[n].h - 1));
    const R = L.rows === "auto" ? used + 1 : Math.max(L.rows, used);
    this._L = L;
    this._R = R;
    let cells = "";
    for (let r = 1; r <= R; r++) for (let c = 1; c <= L.columns; c++) cells += `<div class="cell" ${r === 1 ? `data-c="${c}"` : ""} ${c === 1 ? `data-r="${r}"` : ""} style="grid-area:${r} / ${c}"></div>`;
    this._cw = this._weights(L.col_sizes, L.columns);
    this._rw = L.rows === "auto" ? Array(R).fill(1) : this._weights(L.row_sizes, R);
    const blk = (n) => {
      const b = L.blocks[n];
      if (b.show === "hide") return "";
      return `<div class="blk ${n === "calendar" ? "cal" : ""} ${b.show === "autohide" ? "ah" : ""} ${this.state.sel === n ? "sel" : ""}" data-b="${n}" style="grid-area:${b.row} / ${b.col} / span ${b.h} / span ${b.w}" title="${esc(t(`lb_${n}`))}">
        <ha-icon icon="${b.show === "autohide" ? "mdi:eye-off-outline" : BLOCK_ICONS[n]}"></ha-icon><span class="nm">${esc(t(`lb_${n}`))}</span><span class="sz">${b.w}×${b.h}</span>
        <div class="rs e" data-rs="e"></div><div class="rs s" data-rs="s"></div><div class="rs se" data-rs="se"></div></div>`;
    };
    const hidden = GRID_BLOCKS.filter((n) => L.blocks[n].show === "hide");
    const sel = this.state.sel && L.blocks[this.state.sel] && L.blocks[this.state.sel].show !== "hide" ? this.state.sel : null;
    const rowsVal = L.rows === "auto" ? "auto" : String(L.rows);
    this.shadowRoot.innerHTML = `<style>${LD_STYLES}</style>${head}
      <div class="sub">${esc(t("ld_help"))}</div>
      <div class="row">
        <label class="f">${esc(t("ld_cols"))} <input type="number" min="1" max="24" data-ld-in="columns" value="${L.columns}"></label>
        <label class="f">${esc(t("ld_rows"))} <select data-ld-sel="rows"><option value="auto" ${rowsVal === "auto" ? "selected" : ""}>${esc(t("ld_rows_auto"))}</option>
          ${Array.from({ length: 24 }, (_, i) => `<option value="${i + 1}" ${rowsVal === String(i + 1) ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label>
        ${!phone ? `<label class="f">${esc(t("ld_gap"))} <input type="number" min="0" max="64" data-ld-in="gap" value="${esc(g.gap ?? 12)}"></label>` : ""}
      </div>
      <details ${this.state.more ? "open" : ""} data-ld-more>
        <summary>${esc(t("ld_more"))}</summary>
        <div class="grid2">
          <label>${esc(t("ld_col_sizes"))}<input data-ld-in="col_sizes" placeholder="1 1 2 …" value="${esc(Array.isArray(L.col_sizes) ? L.col_sizes.join(" ") : L.col_sizes || "")}"><span class="hint">${esc(t("ld_sizes_help"))}</span></label>
          <label>${esc(t("ld_row_sizes"))}<input data-ld-in="row_sizes" placeholder="1 1 6 …" value="${esc(Array.isArray(L.row_sizes) ? L.row_sizes.join(" ") : L.row_sizes || "")}"><span class="hint">${esc(t("ld_sizes_help"))}</span></label>
          ${!phone ? `<label>${esc(t("ld_row_h"))}<input type="number" min="20" max="600" data-ld-in="row_height" value="${esc(g.row_height ?? 80)}"></label>
          <label>${esc(t("ld_ah_secs"))}<input type="number" min="2" max="600" data-ld-in="autohide_seconds" value="${esc(g.autohide_seconds ?? 10)}"></label>
          <label>${esc(t("ld_padding"))}<input type="number" min="0" max="80" data-ld-in="padding" value="${esc(g.padding ?? "")}" placeholder="–"></label>` : `
          <label>${esc(t("ld_bp"))}<input type="number" min="200" max="2000" step="10" data-ld-in="phone_breakpoint" value="${esc(g.phone_breakpoint ?? 600)}"></label>`}
        </div>
      </details>
      <div class="cwrap ${L.rows === "auto" ? "" : "rows-on"}"><div class="canvas" style="${this._canvasTpl()}">${cells}${GRID_BLOCKS.map(blk).join("")}</div></div>
      <div class="tray" data-tray>${esc(t("ld_hidden"))}: ${hidden.length ? hidden.map((n) => `<button class="chip" data-ld="unhide" data-b="${n}" title="${esc(t("ld_unhide"))}"><ha-icon icon="${BLOCK_ICONS[n]}"></ha-icon>${esc(t(`lb_${n}`))}</button>`).join("") : `<span class="hint">${esc(t("ld_hidden_help"))}</span>`}</div>
      ${sel ? this._panel(L, sel) : `<div class="hint" style="margin-top:8px">${esc(t("ld_tap_block"))}</div>`}
      <div class="row" style="margin-top:12px">
        ${phone ? `<button class="link" data-ld="copy-desktop">${esc(t("ld_copy_desktop"))}</button><button class="link" data-ld="del-phone">${esc(t("ld_del_phone"))}</button>` : ""}
        <span class="sp"></span><button class="link" data-ld="off">${esc(t("ld_off"))}</button>
      </div>`;
    this.shadowRoot.querySelector("[data-ld-more]")?.addEventListener("toggle", (e) => { this.state.more = e.target.open; });
    requestAnimationFrame(() => this._placeLines());
  }

  // Track weights for the canvas: numbers are relative sizes (fr); px/auto values count as 1 and get no handle.
  _weights(sizes, n) {
    const arr = Array.isArray(sizes) ? sizes : typeof sizes === "string" && sizes.trim() ? sizes.trim().split(/[\s,]+/) : [];
    return Array.from({ length: n }, (_, i) => {
      const v = arr.length ? arr[Math.min(i, arr.length - 1)] : 1;
      return /^\d+(\.\d+)?$/.test(String(v)) && Number(v) > 0 ? Number(v) : null;
    });
  }

  _canvasTpl() {
    const cols = this._cw.map((w) => `minmax(0, ${w || 1}fr)`).join(" ");
    const rows = this._rw.map((w) => `${Math.round(LD_ROW * Math.max(0.5, Math.min(3, w || 1)))}px`).join(" ");
    return `grid-template-columns: ${cols}; grid-template-rows: ${rows}`;
  }

  // Handles on the grid lines: drag them to make columns (and fixed rows) wider or narrower.
  _placeLines() {
    const wrap = this.shadowRoot.querySelector(".cwrap");
    if (!wrap) return;
    wrap.querySelectorAll(".gl").forEach((x) => x.remove());
    const wr = wrap.getBoundingClientRect();
    const colCells = [...wrap.querySelectorAll(".cell[data-c]")].sort((a, b) => a.dataset.c - b.dataset.c);
    const rowCells = [...wrap.querySelectorAll(".cell[data-r]")].sort((a, b) => a.dataset.r - b.dataset.r);
    let html = "";
    for (let i = 0; i < colCells.length - 1; i++) {
      if (!this._cw[i] || !this._cw[i + 1]) continue;
      const x = (colCells[i].getBoundingClientRect().right + colCells[i + 1].getBoundingClientRect().left) / 2 - wr.left;
      html += `<div class="gl gc" data-gl="c" data-i="${i}" style="left:${x}px" title="${esc(this.t("ld_drag_line"))}"></div>`;
    }
    if (wrap.classList.contains("rows-on")) {
      for (let i = 0; i < rowCells.length - 1; i++) {
        if (!this._rw[i] || !this._rw[i + 1]) continue;
        const y = (rowCells[i].getBoundingClientRect().bottom + rowCells[i + 1].getBoundingClientRect().top) / 2 - wr.top;
        html += `<div class="gl gr" data-gl="r" data-i="${i}" style="top:${y}px" title="${esc(this.t("ld_drag_line"))}"></div>`;
      }
    }
    wrap.insertAdjacentHTML("beforeend", html);
  }

  _lineDown(e, el) {
    const axis = el.dataset.gl;
    const i = Number(el.dataset.i);
    const cells = [...this.shadowRoot.querySelectorAll(axis === "c" ? ".cell[data-c]" : ".cell[data-r]")]
      .sort((a, b) => (axis === "c" ? a.dataset.c - b.dataset.c : a.dataset.r - b.dataset.r));
    const size = (c) => { const r = c.getBoundingClientRect(); return axis === "c" ? r.width : r.height; };
    const W = axis === "c" ? [...this._cw] : [...this._rw];
    const p1 = size(cells[i]);
    const p2 = size(cells[i + 1]);
    const start = axis === "c" ? e.clientX : e.clientY;
    const total = W[i] + W[i + 1];
    el.setPointerCapture?.(e.pointerId);
    el.classList.add("on");
    const move = (ev) => {
      const d = (axis === "c" ? ev.clientX : ev.clientY) - start;
      const np = Math.max(16, Math.min(p1 + p2 - 16, p1 + d));
      const snap = (v) => Math.max(0.25, Math.round(v * 4) / 4);
      W[i] = snap(total * np / (p1 + p2));
      W[i + 1] = snap(total - W[i]);
      if (axis === "c") this._cw = W; else this._rw = W;
      this.shadowRoot.querySelector(".canvas").setAttribute("style", this._canvasTpl());
      el.dataset.v = `${W[i]} : ${W[i + 1]}`;
    };
    const up = () => {
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
      const L = this._lay();
      const key = axis === "c" ? "col_sizes" : "row_sizes";
      const n = axis === "c" ? L.columns : this._R;
      const old = this._weights(L[key], n);
      // keep px/auto entries as they were, store the new relative sizes
      const src = Array.isArray(L[key]) ? L[key] : typeof L[key] === "string" && L[key].trim() ? L[key].trim().split(/[\s,]+/) : [];
      const out = W.map((w, k) => (old[k] === null ? src[Math.min(k, src.length - 1)] : w));
      if (out.every((w) => w === 1)) delete L[key]; else L[key] = out;
      this._save(L);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    e.preventDefault();
  }

  _panel(L, n) {
    const t = this.t;
    const b = L.blocks[n];
    const c = this.cfg;
    const vis = ["show", "hide", "autohide"].filter((v) => !(n === "calendar" && v !== "show"));
    const step = (k, v) => `<span class="step"><button data-ld="step" data-k="${k}" data-d="-1">−</button><b>${v}</b><button data-ld="step" data-k="${k}" data-d="1">+</button></span>`;
    const sel = (key, opts, val) => `<select data-ld-opt="${key}">${opts.map(([v, l]) => `<option value="${v}" ${val === v ? "selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`;
    let extra = "";
    if (n === "calendar") {
      extra = `<label class="f">${esc(t("ld_agenda_date"))} ${sel("agenda_date", [["both", "o_ad_both"], ["left", "o_ad_left"], ["above", "o_ad_above"]], c.agenda_date || "both")}</label>
        <label class="f">${esc(t("l_event_time_position"))} ${sel("event_time_position", [["above", "o_tp_above"], ["left", "o_tp_left"], ["right", "o_tp_right"]], c.event_time_position || "above")}</label>`;
    } else if (n === "clock") {
      extra = `<label class="f">${esc(t("l_clock_format"))} ${sel("clock_format", [["auto", "o_tf_auto"], ["24h", "o_24h"], ["12h", "o_12h"]], c.clock_format || "auto")}</label>
        <label class="f"><input type="checkbox" data-ld-opt="clock_seconds" ${c.clock_seconds !== false ? "checked" : ""}> ${esc(t("l_clock_seconds"))}</label>`;
    } else if (n === "todo") {
      extra = b.show === "autohide" ? `<div class="hint" style="flex-basis:100%">${esc(t("ld_todo_pop"))}</div>
        <label class="f">${esc(t("ld_todo_close"))} <input type="number" min="5" max="600" step="5" data-ld-opt="todo_autohide" value="${esc(Number(c.todo_autohide) > 0 ? c.todo_autohide : 30)}"></label>` : "";
    } else if (n === "countdowns") {
      extra = `<label class="f">${esc(t("l_countdown_style"))} ${sel("countdown_style", [["cards", "o_cards"], ["compact", "o_compact"]], c.countdown_style || "cards")}</label>`;
    }
    return `<div class="panel">
      <div class="ph"><ha-icon icon="${BLOCK_ICONS[n]}"></ha-icon>${esc(t(`lb_${n}`))}<span class="sp"></span><button class="link" data-ld="desel">${esc(t("close"))}</button></div>
      <div class="row" style="margin:0"><span class="f">${esc(t("ld_vis"))}</span>
        <div class="seg">${vis.map((v) => `<button class="${b.show === v ? "on" : ""}" data-ld="vis" data-v="${v}">${esc(t(`ld_${v}`))}</button>`).join("")}</div></div>
      ${b.show === "autohide" && n !== "todo" ? `<div class="hint">${esc(t("ld_ah_help"))}</div>` : ""}
      <div class="row" style="margin:0"><span class="f">${esc(t("ld_size"))}</span> ${step("w", b.w)} × ${step("h", b.h)}
        <span class="f" style="margin-left:12px">${esc(t("ld_pos"))}</span> ${step("col", b.col)} ${step("row", b.row)}</div>
      ${extra ? `<div class="row" style="margin:0">${extra}</div>` : ""}
    </div>`;
  }

  _act(el) {
    const d = el.dataset;
    const c = this.cfg;
    switch (d.ld) {
      case "start": this._emitGrid(defaultGrid(c)); break;
      case "preset-start": this._emitGrid(presetGrid(d.p, c)); break;
      case "off": this.state.sel = null; this._emitGrid(null); break;
      case "tab": this.state.tab = d.tab; this.state.sel = null; this._render(); break;
      case "reset":
        if (this.state.tab === "phone") { const g = { ...c.grid }; delete g.phone; this._emitGrid(g); }
        else this._emitGrid({ ...c.grid, ...defaultGrid(c), phone: c.grid.phone });
        break;
      case "make-phone": this._emitGrid({ ...c.grid, phone: presetGrid("phone", c) }); break;
      case "copy-desktop": {
        const { phone, ...desk } = c.grid;
        this._emitGrid({ ...c.grid, phone: { columns: desk.columns, rows: desk.rows, blocks: JSON.parse(JSON.stringify(desk.blocks || {})) } });
        break;
      }
      case "del-phone": { const g = { ...c.grid }; delete g.phone; this.state.tab = "desktop"; this._emitGrid(g); break; }
      case "desel": this.state.sel = null; this._render(); break;
      case "unhide": {
        const L = this._lay();
        const b = L.blocks[d.b];
        const want = { date: 4, clock: 3, weather: 3, views: 4, nav: 4, add: 2, todo: 4 }[d.b] || L.columns;
        const spot = this._firstFree(L, Math.min(Math.max(b.w, want), L.columns), b.h);
        Object.assign(b, spot, { show: "show" });
        this.state.sel = d.b;
        this._save(L);
        break;
      }
      case "vis": {
        const L = this._lay();
        const n = this.state.sel;
        if (!n) return;
        L.blocks[n].show = d.v;
        if (d.v === "show") this._resolve(L, n);
        if (d.v === "hide") this.state.sel = null;
        this._save(L);
        break;
      }
      case "step": {
        const L = this._lay();
        const n = this.state.sel;
        if (!n) return;
        const b = L.blocks[n];
        const v = b[d.k] + Number(d.d);
        const [mw, mh] = BLOCK_MIN[n] || [1, 1];
        if (d.k === "w") b.w = clampInt(v, Math.min(mw, L.columns), L.columns - b.col + 1, b.w);
        if (d.k === "h") b.h = clampInt(v, mh, 24, b.h);
        if (d.k === "col") b.col = clampInt(v, 1, L.columns - b.w + 1, b.col);
        if (d.k === "row") b.row = clampInt(v, 1, 99, b.row);
        if (b.show === "show") this._resolve(L, n);
        this._save(L);
        break;
      }
      default:
    }
  }

  _change(e) {
    const el = e.target;
    const c = this.cfg;
    if (el.dataset.ldSel === "preset" && el.value) {
      const name = el.value;
      if (this.state.tab === "phone") this._emitGrid({ ...c.grid, phone: presetGrid(name, c) });
      else { const p = presetGrid(name, c); this._emitGrid({ ...c.grid, ...p, phone: c.grid.phone }); }
      return;
    }
    if (el.dataset.ldSel === "rows") {
      const L = this._lay();
      L.rows = el.value === "auto" ? "auto" : clampInt(el.value, 1, 24, 6);
      this._save(L);
      return;
    }
    if (el.dataset.ldOpt) {
      const v = el.type === "checkbox" ? el.checked : el.type === "number" ? Number(el.value) || 0 : el.value;
      this.onOption(el.dataset.ldOpt, v);
      this.cfg = { ...this.cfg, [el.dataset.ldOpt]: v };
      return;
    }
    const k = el.dataset.ldIn;
    if (!k) return;
    if (k === "columns") {
      const L = this._lay();
      const n = clampInt(el.value, 1, 24, L.columns);
      if (n === L.columns) return;
      // scale every block to the new column count so nothing is lost
      const f = n / L.columns;
      GRID_BLOCKS.forEach((name) => {
        const b = L.blocks[name];
        b.col = clampInt(Math.round((b.col - 1) * f) + 1, 1, n, 1);
        b.w = clampInt(Math.round(b.w * f), 1, n - b.col + 1, 1);
      });
      L.columns = n;
      if (Array.isArray(L.col_sizes) || L.col_sizes) delete L.col_sizes;
      GRID_BLOCKS.forEach((name) => { if (L.blocks[name].show === "show") this._resolve(L, name); });
      this._save(L);
      return;
    }
    if (k === "col_sizes" || k === "row_sizes") {
      const L = this._lay();
      const v = el.value.trim();
      if (v) L[k] = v.split(/[\s,]+/).map((x) => (/^\d+(\.\d+)?$/.test(x) ? Number(x) : x)); else delete L[k];
      this._save(L);
      return;
    }
    const g = { ...c.grid };
    if (el.value === "") delete g[k]; else g[k] = Number(el.value);
    this._emitGrid(g);
  }

  // ---- drag to move / resize
  _cellAt(x, y) {
    const pick = (sel, key, pos, a, b) => {
      const cells = [...this.shadowRoot.querySelectorAll(sel)].sort((p, q) => p.dataset[key] - q.dataset[key]);
      for (let i = 0; i < cells.length; i++) {
        const r = cells[i].getBoundingClientRect();
        if (pos < r[b] + LD_GAP / 2) return i + 1;
      }
      const last = cells[cells.length - 1].getBoundingClientRect();
      return cells.length + Math.floor((pos - last[b]) / (LD_ROW + LD_GAP)) + 1; // past the last row: keep counting
    };
    return { col: pick(".cell[data-c]", "c", x, "left", "right"), row: pick(".cell[data-r]", "r", y, "top", "bottom") };
  }

  _down(e) {
    const gl = e.composedPath().find((n) => n instanceof HTMLElement && n.dataset?.gl);
    if (gl) { this._lineDown(e, gl); return; }
    const blkEl = e.composedPath().find((n) => n instanceof HTMLElement && n.classList?.contains("blk"));
    if (!blkEl || e.button > 0) return;
    const rs = e.composedPath().find((n) => n instanceof HTMLElement && n.dataset?.rs)?.dataset.rs || null;
    const name = blkEl.dataset.b;
    const L = this._lay();
    const b = { ...L.blocks[name] };
    const at = this._cellAt(e.clientX, e.clientY);
    this._drag = { name, rs, el: blkEl, maxRow: this._R + 1, tray: this.shadowRoot.querySelector("[data-tray]").getBoundingClientRect(), start: b, cur: { ...b }, off: { col: at.col - b.col, row: at.row - b.row }, x: e.clientX, y: e.clientY, moved: false, overTray: false };
    blkEl.setPointerCapture?.(e.pointerId);
    const move = (ev) => this._move(ev);
    const up = (ev) => { blkEl.removeEventListener("pointermove", move); blkEl.removeEventListener("pointerup", up); blkEl.removeEventListener("pointercancel", up); this._up(ev); };
    blkEl.addEventListener("pointermove", move);
    blkEl.addEventListener("pointerup", up);
    blkEl.addEventListener("pointercancel", up);
    e.preventDefault();
  }

  _move(e) {
    const D = this._drag;
    if (!D) return;
    if (!D.moved && Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return;
    D.moved = true;
    D.el.classList.add("drag");
    const L = this._L;
    // over the Hidden tray? Then the block stays put (and the canvas doesn't grow under the pointer)
    // (where the tray was when the drag started – the preview below can push it further down)
    const tray = this.shadowRoot.querySelector("[data-tray]");
    const tr = D.tray;
    const wasOver = D.overTray;
    D.overTray = !D.rs && D.name !== "calendar" && e.clientY >= tr.top - 6 && e.clientX >= tr.left && e.clientX <= tr.right;
    tray.classList.toggle("over", D.overTray);
    D.el.classList.toggle("to-tray", D.overTray);
    if (D.overTray) {
      if (!wasOver) { // put the others back while hovering the tray
        this.shadowRoot.querySelectorAll(".blk").forEach((x) => {
          const o = L.blocks[x.dataset.b];
          if (x !== D.el && o) x.style.gridArea = `${o.row} / ${o.col} / span ${o.h} / span ${o.w}`;
        });
      }
      return;
    }
    const at = this._cellAt(e.clientX, e.clientY);
    const c = D.cur;
    const [mw, mh] = BLOCK_MIN[D.name] || [1, 1];
    if (D.rs) {
      if (D.rs.includes("e")) c.w = clampInt(at.col - c.col + 1, Math.min(mw, L.columns), L.columns - c.col + 1, c.w);
      if (D.rs.includes("s")) c.h = clampInt(at.row - c.row + 1, mh, Math.max(1, D.maxRow - c.row + 1), c.h);
    } else {
      c.col = clampInt(at.col - D.off.col, 1, L.columns - c.w + 1, c.col);
      c.row = clampInt(at.row - D.off.row, 1, D.maxRow, c.row); // at most one new row below the layout
    }
    D.el.style.gridArea = `${c.row} / ${c.col} / span ${c.h} / span ${c.w}`;
    const sz = D.el.querySelector(".sz");
    if (sz) sz.textContent = `${c.w}×${c.h}`;
    // grow the canvas while dragging past the last row
    const cv = this.shadowRoot.querySelector(".canvas");
    const need = c.row + c.h;
    if (need > this._R) {
      this._R = need;
      while (this._rw.length < need) this._rw.push(1);
      cv.setAttribute("style", this._canvasTpl());
    }
    // live preview: the other blocks move out of the way while you drag
    {
      const T = { ...L, blocks: Object.fromEntries(Object.entries(L.blocks).map(([k, v]) => [k, { ...v }])) };
      Object.assign(T.blocks[D.name], { col: c.col, row: c.row, w: c.w, h: c.h });
      if (T.blocks[D.name].show === "show") this._resolve(T, D.name);
      this.shadowRoot.querySelectorAll(".blk").forEach((x) => {
        const o = T.blocks[x.dataset.b];
        if (x !== D.el && o) x.style.gridArea = `${o.row} / ${o.col} / span ${o.h} / span ${o.w}`;
      });
    }
  }

  _up() {
    const D = this._drag;
    this._drag = null;
    if (!D) return;
    if (!D.moved) { this.state.sel = this.state.sel === D.name ? null : D.name; this._render(); return; }
    const L = this._lay();
    const b = L.blocks[D.name];
    if (D.overTray) {
      b.show = "hide";
      if (this.state.sel === D.name) this.state.sel = null;
    } else {
      Object.assign(b, { col: D.cur.col, row: D.cur.row, w: D.cur.w, h: D.cur.h });
      if (b.show === "show") this._resolve(L, D.name);
      this.state.sel = D.name;
    }
    this._save(L);
  }
}
if (!customElements.get("home-calendar-card-layout")) customElements.define("home-calendar-card-layout", HccLayoutDesigner);

const EDITOR_STYLES = `
:host { display: block; }
.sec { margin-bottom: 22px; }
.h { font-weight: 600; font-size: 1rem; margin: 0 0 4px; }
.sub { font-size: .82rem; color: var(--secondary-text-color); margin: 0 0 10px; }
.themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; }
.th { position: relative; border-radius: 12px; padding: 10px; cursor: pointer; border: 2px solid var(--divider-color); background: var(--tbg); color: var(--ttx);
  text-align: left; font: inherit; transition: transform .12s, border-color .12s; }
.th:hover { transform: translateY(-1px); }
.th.sel { border-color: var(--primary-color); box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color) 30%, transparent); }
.th .bar { height: 7px; border-radius: 4px; background: var(--tac); width: 55%; margin-bottom: 7px; }
.th .dots { display: flex; gap: 3px; margin-bottom: 7px; }
.th .dots span { width: 11px; height: 11px; border-radius: 50%; }
.th .nm { font-size: .8rem; font-weight: 600; }
.th .tick { position: absolute; top: 6px; right: 6px; --mdc-icon-size: 18px; color: var(--primary-color); }
.cal { border: 1px solid var(--divider-color); border-radius: 12px; margin-bottom: 8px; overflow: hidden; transition: box-shadow .15s; }
.cal.open { box-shadow: 0 2px 10px rgba(0,0,0,.08); }
.cal-head { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 10px; cursor: pointer; user-select: none; }
.cal-head:hover { background: rgba(127,127,127,.06); }
.cal.open .cal-head { border-bottom: 1px solid var(--divider-color); }
.sw { width: 28px; height: 28px; border-radius: 50%; position: relative; overflow: hidden; cursor: pointer; flex: none;
  box-shadow: inset 0 0 0 2px rgba(0,0,0,.12); display: block; }
.sw input { position: absolute; inset: -4px; width: calc(100% + 8px); height: calc(100% + 8px); opacity: 0; cursor: pointer; border: 0; padding: 0; }
.ch-av { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; flex: none; }
.ch-txt { flex: 1; min-width: 0; }
.ch-name { font-weight: 600; font-size: .95rem; display: flex; align-items: center; gap: 6px; min-width: 0; }
.ch-n { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ch-name.missing { color: var(--secondary-text-color); font-style: italic; font-weight: 500; }
.ch-sub { font-size: .78rem; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ch-warn { color: var(--error-color, #db4437); }
.ch-grp { font-weight: 600; color: var(--primary-color); }
.btns { display: flex; flex: none; }
.chev { color: var(--secondary-text-color); transition: transform .2s; --mdc-icon-size: 22px; flex: none; padding: 0 2px; }
.cal.open .chev, .sec-head.open .chev { transform: rotate(180deg); }
.cal-body { padding: 10px 10px 4px 12px; }
.sec-head { display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; border-radius: 10px; padding: 4px 6px; margin: 0 -6px 4px; }
.sec-head:hover { background: rgba(127,127,127,.06); }
.sec-head .h { margin: 0; flex: 1; }
.sec-head .cur { font-size: .85rem; color: var(--secondary-text-color); display: flex; align-items: center; gap: 6px; }
.sec-head .cur .dots { display: flex; gap: 2px; }
.sec-head .cur .dots span { width: 9px; height: 9px; border-radius: 50%; }
.h .count { font-weight: 500; color: var(--secondary-text-color); font-size: .85rem; margin-left: 4px; }
.cal-tools { display: flex; justify-content: flex-end; gap: 4px; margin: -2px 0 6px; }
.linkbtn { background: none; border: none; color: var(--primary-color); font: inherit; font-size: .8rem; cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.linkbtn:hover { background: rgba(127,127,127,.1); }
.ib { background: none; border: none; color: var(--secondary-text-color); cursor: pointer; padding: 6px; border-radius: 50%; display: grid; place-items: center; }
.ib:hover { background: rgba(127,127,127,.15); }
.ib:disabled { opacity: .3; cursor: default; background: none; }
.ib ha-icon { --mdc-icon-size: 20px; }
.tico { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; flex: none; background: var(--secondary-background-color, rgba(127,127,127,.12)); color: var(--primary-text-color); }
.tico ha-icon { --mdc-icon-size: 18px; }
.bk-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.bk-confirm { margin-top: 12px; padding: 12px; border-radius: 12px; border: 1px solid var(--warning-color, #f59e0b);
  background: color-mix(in srgb, var(--warning-color, #f59e0b) 10%, transparent); font-size: .9rem; }
.bk-msg { margin-top: 10px; font-size: .85rem; color: var(--success-color, #43a047); }
.bk-msg.bad { color: var(--error-color, #db4437); }
.newtype { margin: 12px 0 4px; padding: 12px; border-radius: 12px; border: 1px dashed var(--primary-color); background: color-mix(in srgb, var(--primary-color) 6%, transparent); }
.newtype.err { border-color: var(--error-color, #db4437); }
.nt-h { font-weight: 600; margin-bottom: 2px; }
.nt-sub { font-size: .8rem; color: var(--secondary-text-color); margin-bottom: 8px; }
.nt-btns { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 8px; }
.addcal { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 999px; border: 1px solid var(--primary-color);
  background: none; color: var(--primary-color); font: inherit; font-weight: 600; cursor: pointer; }
.addcal:hover { background: color-mix(in srgb, var(--primary-color) 10%, transparent); }
.note { font-size: .8rem; color: var(--secondary-text-color); margin-top: 10px; }
`;

class HomeCalendarCardEditor extends HTMLElement {
  // event types a calendar can be set to, besides the five built-in calendar types
  _customCalTypes() {
    const builtin = new Set(["standard", "holiday", "birthday", "anniversary", "nameday"]);
    return this._typeList().filter((x) => !builtin.has(x.id))
      .map((x) => ({ value: x.id, label: `${this._typeName(x)} (${this._t("type").toLowerCase()})` }));
  }

  // the event types as the editor works with them: [{ id, name?, icon?, style?, ... }]
  _typeList() {
    const src = Array.isArray(this._config?.event_types) && this._config.event_types.length ? this._config.event_types : DEFAULT_TYPES.map((d) => d.id);
    return src.map((x) => {
      const o = typeof x === "string" ? { id: x } : { ...x };
      o.id = String(o.id || o.name || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
      return o;
    }).filter((o) => o.id);
  }

  _typeFull(o) { return { ...(DEFAULT_TYPES.find((d) => d.id === o.id) || { icon: "mdi:tag-outline" }), ...o }; }

  _typeName(o) {
    if (o.name) return o.name;
    const k = `type_${o.id}`;
    const tx = this._t(k);
    return tx !== k ? tx : o.id;
  }

  // store compactly: built-in types without changes stay a plain id; the default list removes event_types
  _typesOut(list) {
    const out = list.map((o) => {
      const d = DEFAULT_TYPES.find((x) => x.id === o.id) || {};
      const keep = Object.entries(o).filter(([k, v]) => k !== "id" && v !== undefined && v !== null
        && !(v === "" && !d[k]) && !(d[k] !== undefined && d[k] === v) && !(v === false && !d[k]));
      return keep.length ? { id: o.id, ...Object.fromEntries(keep) } : o.id;
    });
    return JSON.stringify(out) === JSON.stringify(DEFAULT_TYPES.map((x) => x.id)) ? null : out;
  }

  _saveTypes(list, extra = {}, rerender = true) {
    const next = { ...this._config, ...extra };
    const out = this._typesOut(list);
    if (out) next.event_types = out; else delete next.event_types;
    this._emit(next, rerender);
  }

  // form data <-> type entry
  _typeData(o) {
    const f = this._typeFull(o);
    return { name: this._typeName(o), icon: f.icon || "", style: f.style || "normal", repeat: f.repeat || "none", all_day: !!f.all_day, countdown: !!f.countdown, hide_name: !!f.hide_name };
  }

  _typeFromData(o, v) {
    const d = DEFAULT_TYPES.find((x) => x.id === o.id) || {};
    const n = { ...o };
    const name = String(v.name ?? "").trim();
    // a built-in type keeps its translated name unless you change it
    if (!name || (!o.name && name === this._typeName({ id: o.id }))) delete n.name; else n.name = name;
    n.icon = v.icon || undefined;
    n.style = v.style && v.style !== "normal" ? v.style : (d.style ? "" : undefined);
    n.repeat = v.repeat && v.repeat !== "none" ? v.repeat : (d.repeat ? "" : undefined);
    n.all_day = !!v.all_day;
    n.countdown = !!v.countdown;
    n.hide_name = v.hide_name ? true : undefined;
    Object.keys(n).forEach((k) => { if (n[k] === undefined) delete n[k]; });
    return n;
  }

  _typeHead(o) {
    const f = this._typeFull(o);
    const st = TYPE_STYLES.find(([v]) => v === (f.style || "normal"));
    return `<div class="ch-name"><span class="ch-n">${esc(this._typeName(o))}</span></div>
      <div class="ch-sub">#${esc(o.id)}${f.style ? ` · ${esc(this._t(st ? st[1] : "o_st_normal"))}` : ""}${f.countdown ? ` · ${esc(this._t("l_type_countdown"))}` : ""}</div>`;
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._forms = [];
    this._openCals = new Set();   // calendars expanded in the editor
    this._themeOpen = false;
    // one delegated click handler: the innermost [data-act] wins (so row buttons don't also toggle the row)
    this.shadowRoot.addEventListener("click", (e) => {
      const el = e.composedPath().find((n) => n instanceof HTMLElement && n.dataset && n.dataset.act);
      if (el && this.shadowRoot.contains(el)) this._action(el);
    });
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._forms.forEach((f) => { f.hass = hass; });
    if (first && this._config) this._refreshHeads(); // names/photos need hass
  }

  setConfig(config) {
    const json = JSON.stringify(config);
    this._config = { ...config };
    if (json === this._lastJson) return; // our own change coming back – keep focus, don't rebuild
    this._lastJson = json;
    this._ready().then(() => this._render());
  }

  async _ready() {
    if (customElements.get("ha-form")) return;
    try {
      const helpers = await window.loadCardHelpers?.();
      const c = await helpers?.createCardElement({ type: "entities", entities: [] });
      await c?.constructor?.getConfigElement?.();
    } catch (e) { /* ignore */ }
    await Promise.race([customElements.whenDefined("ha-form"), new Promise((r) => setTimeout(r, 3000))]);
  }

  _cals() { return (this._config.calendars || []).map(fixCalEntry).map((c) => (typeof c === "string" ? { entity: c } : { ...c })); }

  _objCfg(v) { return v === true ? { enabled: true } : v && typeof v === "object" ? v : {}; }

  _t(key, vars) {
    const l = this._config?.language;
    return tr(uiLang(l && l !== "auto" ? l : this._hass?.locale?.language || this._hass?.language || navigator.language), key, vars);
  }

  _emit(config, rerender = false) {
    const clean = { ...config };
    if (Array.isArray(clean.calendars)) {
      clean.calendars = clean.calendars.map(fixCalEntry).map((c) => {
        if (typeof c === "string") return c;
        const o = {};
        Object.entries(c).forEach(([k, v]) => { if (v !== "" && v != null && !(k === "type" && v === "events")) o[k] = v; });
        if (!("entity" in o)) o.entity = "";
        return Object.keys(o).length === 1 && o.entity ? o.entity : o;
      });
    }
    this._config = clean;
    this._lastJson = JSON.stringify(clean);
    if (this._layEl) this._layEl.cfg = clean; // keep the designer's copy current (presets look at the to-do list etc.)
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: clean }, bubbles: true, composed: true }));
    if (rerender) this._render();
  }

  _themeTile(key) {
    const t = THEMES[key];
    const v = t.vars || { bg: "var(--card-background-color, #fff)", text: "var(--primary-text-color)", accent: "var(--primary-color)" };
    const sel = (this._config.theme || "auto") === key;
    return `<button class="th ${sel ? "sel" : ""}" data-act="theme" data-theme="${key}" style="--tbg:${v.bg};--ttx:${v.text};--tac:${v.accent}">
      ${sel ? `<ha-icon class="tick" icon="mdi:check-circle"></ha-icon>` : ""}
      <div class="bar"></div>
      <div class="dots">${themePalette(key).slice(0, 5).map((c) => `<span style="background:${c}"></span>`).join("")}</div>
      <div class="nm">${esc(t.name)}</div>
    </button>`;
  }

  _render() {
    if (!this._config) return;
    const cals = this._cals();
    const pal = themePalette(this._config.theme);
    [...this._openCals].forEach((k) => { if (k >= cals.length) this._openCals.delete(k); }); // config edited elsewhere
    this._forms = [];
    const types = this._typeList();
    this._openTypes = this._openTypes || new Set();
    [...this._openTypes].forEach((k) => { if (k >= types.length) this._openTypes.delete(k); });
    this.shadowRoot.innerHTML = `<style>${EDITOR_STYLES}</style>
      <div class="sec">
        <div class="sec-head ${this._themeOpen ? "open" : ""}" data-act="toggle-theme">
          <div class="h">${esc(this._t("ed_theme"))}</div>
          <span class="cur"><span class="dots">${themePalette(this._config.theme).slice(0, 4).map((c) => `<span style="background:${c}"></span>`).join("")}</span>${esc((THEMES[this._config.theme] || THEMES.auto).name)}</span>
          <ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
        </div>
        ${this._themeOpen ? `<div class="sub">${esc(this._t("ed_theme_sub"))}</div>
        <div class="themes">${Object.keys(THEMES).map((k) => this._themeTile(k)).join("")}</div>` : ""}
      </div>
      <div class="sec">
        <div class="h">${esc(this._t("ed_cals"))}<span class="count">${cals.length ? `(${cals.length})` : ""}</span></div>
        <div class="sub">${esc(this._t("ed_cals_sub"))}</div>
        ${cals.length > 1 ? `<div class="cal-tools">
          <button class="linkbtn" data-act="expand-all">${esc(this._t("ed_expand_all"))}</button>
          <button class="linkbtn" data-act="collapse-all">${esc(this._t("ed_collapse_all"))}</button>
        </div>` : ""}
        <div class="cals">${cals.map((c, i) => {
          const col = /^#[0-9a-f]{6}$/i.test(c.color || "") ? c.color : pal[i % pal.length];
          const open = this._openCals.has(i);
          return `<div class="cal ${open ? "open" : ""}" data-i="${i}">
            <div class="cal-head" data-act="toggle" data-i="${i}" title="${esc(this._t(open ? "ed_collapse" : "ed_expand"))}">
              <label class="sw" data-act="swatch" title="${esc(this._t("ed_colour"))}" style="background:${esc(c.color || col)}"><input type="color" data-i="${i}" value="${col}"></label>
              <div class="ch-txt">${this._headHtml(c)}</div>
              <div class="btns">
                <button class="ib" data-act="up" data-i="${i}" title="${esc(this._t("ed_up"))}" ${i === 0 ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
                <button class="ib" data-act="down" data-i="${i}" title="${esc(this._t("ed_down"))}" ${i === cals.length - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
                <button class="ib" data-act="del" data-i="${i}" title="${esc(this._t("ed_remove"))}"><ha-icon icon="mdi:delete-outline"></ha-icon></button>
              </div>
              <ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
            </div>
            ${open ? `<div class="cal-body"><div class="slot" data-i="${i}"></div></div>` : ""}
          </div>`;
        }).join("")}</div>
        <button class="addcal" data-act="add"><ha-icon icon="mdi:plus"></ha-icon>${esc(this._t("ed_add_cal"))}</button>
      </div>
      <div class="sec">
        <div class="sec-head ${this._typesOpen ? "open" : ""}" data-act="toggle-types">
          <div class="h">${esc(this._t("ed_types"))}<span class="count">(${types.length})</span></div>
          <span class="cur">${types.slice(0, 5).map((o) => `<ha-icon icon="${esc(this._typeFull(o).icon || "mdi:calendar-blank-outline")}"></ha-icon>`).join("")}</span>
          <ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
        </div>
        ${this._typesOpen ? `<div class="sub">${esc(this._t("ed_types_sub"))}</div>
        <div class="cals types">${types.map((o, i) => {
          const open = this._openTypes.has(i);
          return `<div class="cal ${open ? "open" : ""}" data-ti="${i}">
            <div class="cal-head" data-act="ttoggle" data-i="${i}" title="${esc(this._t(open ? "ed_collapse" : "ed_expand"))}">
              <span class="tico"><ha-icon icon="${esc(this._typeFull(o).icon || "mdi:calendar-blank-outline")}"></ha-icon></span>
              <div class="ch-txt">${this._typeHead(o)}</div>
              <div class="btns">
                <button class="ib" data-act="tup" data-i="${i}" title="${esc(this._t("ed_up"))}" ${i === 0 ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
                <button class="ib" data-act="tdown" data-i="${i}" title="${esc(this._t("ed_down"))}" ${i === types.length - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
                <button class="ib" data-act="tdel" data-i="${i}" title="${esc(this._t("ed_remove"))}" ${o.id === "standard" ? "disabled" : ""}><ha-icon icon="mdi:delete-outline"></ha-icon></button>
              </div>
              <ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
            </div>
            ${open ? `<div class="cal-body"><div class="tslot" data-i="${i}"></div></div>` : ""}
          </div>`;
        }).join("")}</div>
        <button class="addcal" data-act="tadd"><ha-icon icon="mdi:plus"></ha-icon>${esc(this._t("ed_add_type"))}</button>` : ""}
      </div>
      <div class="sec">
        <div class="h">${esc(this._t("ld_title"))}${this._config.grid ? `<span class="count">${esc(this._t("ld_on"))}</span>` : ""}</div>
        <div class="slot-layout"></div>
      </div>
      <div class="sec">
        <div class="h">${esc(this._t("ed_display"))}</div>
        <div class="slot-general"></div>
        <div class="note">${esc(this._t("ed_note2"))}</div>
      </div>
      <div class="sec">
        <div class="h">${esc(this._t("ed_backup"))}</div>
        <div class="sub">${esc(this._t("ed_backup_sub"))}</div>
        <div class="bk-btns">
          <button class="addcal" data-act="bk-download"><ha-icon icon="mdi:download"></ha-icon>${esc(this._t("ed_bk_download"))}</button>
          <button class="addcal" data-act="bk-copy"><ha-icon icon="mdi:content-copy"></ha-icon><span>${esc(this._t("ed_bk_copy"))}</span></button>
          <button class="addcal" data-act="bk-pick"><ha-icon icon="mdi:upload"></ha-icon>${esc(this._t("ed_bk_restore"))}</button>
          <input type="file" class="bk-file" accept=".json,application/json,text/plain" hidden>
        </div>
        ${this._bkPending ? `<div class="bk-confirm">
          <div>${esc(this._t("ed_bk_confirm", { d: this._bkPending.when, n: this._bkPending.n }))}</div>
          <div class="nt-btns"><button class="linkbtn" data-act="bk-cancel">${esc(this._t("cancel"))}</button>
          <button class="addcal" data-act="bk-apply"><ha-icon icon="mdi:backup-restore"></ha-icon>${esc(this._t("ed_bk_replace"))}</button></div>
        </div>` : ""}
        ${this._bkMsg ? `<div class="bk-msg ${this._bkMsg.bad ? "bad" : ""}">${esc(this._bkMsg.text)}</div>` : ""}
      </div>`;
    const fileIn = this.shadowRoot.querySelector(".bk-file");
    fileIn?.addEventListener("change", () => { const file = fileIn.files?.[0]; if (file) this._bkRead(file); fileIn.value = ""; });

    const personsForm = this._makeForm(
      [{ name: "title_persons", selector: { text: { multiple: true } } }],
      { title_persons: this._config.title_persons || [] },
      (s) => this._t(`l_${s.name}`),
    );
    personsForm.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      this._emit({ ...this._config, title_persons: ev.detail.value.title_persons || [] });
      this._render();
    });
    this.shadowRoot.querySelector(".cals").before(personsForm);

    this.shadowRoot.querySelectorAll(".slot").forEach((slot) => {
      const i = Number(slot.dataset.i);
      const c = cals[i];
      const f = this._makeForm(calSchema((k) => this._t(k), this._customCalTypes(), this._config.title_persons, c.title_person), { entity: c.entity || "", name: c.name || "", person: c.person || "", group: c.group || "", type: c.type ? String(c.type).toLowerCase().replace(/[^a-z0-9_-]+/g, "_") : "events", planner_column: c.planner_column === false ? "side" : c.planner_column === "group" ? "group" : "own",
        title_person: c.title_person || "", planner_hide_person_prefix: c.planner_hide_person_prefix === true,
        planner_title_prefix: c.planner_title_prefix || "",
        exclude: Array.isArray(c.exclude) ? c.exclude.join("|") : c.exclude || "", include: Array.isArray(c.include) ? c.include.join("|") : c.include || "",
        exclude_all_day: c.exclude_all_day === true, todo: c.todo || "", year_view: c.year_view === true },
        (s) => this._t(`l_${s.name === "type" ? "type" : s.name}`),
        (s) => {
          if (s.name === "group") return this._t("ed_group_help");
          if (s.name === "planner_column") return this._t("ed_planner_help");
          if (s.name === "todo") return this._t("ed_todo_help");
          if (s.name === "year_view") return this._t("ed_year_help");
          if (s.name === "exclude") return this._t("ed_exclude_help");
          if (s.name === "include") return this._t("ed_include_help");
          if (s.name === "planner_title_prefix") return this._t("ed_planner_title_prefix_help");
          if (s.name !== "name") return undefined;
          const ent = this._cals()[i]?.entity;
          const fn = ent && this._hass?.states[ent]?.attributes?.friendly_name;
          return fn ? this._t("ed_leave_empty", { n: fn }) : undefined;
        });
      f.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        if (ev.detail.value.type === "__new__") {
          // "＋ New type…" in the Type dropdown: create a type right here for this calendar
          this._newTypeFor = i;
          this._newTypeData = { name: "", icon: "mdi:tag-outline", style: "normal" };
          this._render();
          return;
        }
        f.data = ev.detail.value; // keep the form in sync, since we don't rebuild it
        const list = this._cals();
        list[i] = { ...list[i], ...ev.detail.value };
        const pc = list[i].planner_column; // "own" is the default – keep YAML tidy
        if (pc === "side" || pc === false) list[i].planner_column = false;
        else if (pc === "group") list[i].planner_column = "group";
        else delete list[i].planner_column;
        if (list[i].exclude_all_day !== true) delete list[i].exclude_all_day;
        if (!list[i].todo) delete list[i].todo;
        if (list[i].year_view !== true) delete list[i].year_view;
        if (!String(list[i].planner_title_prefix || "").trim()) delete list[i].planner_title_prefix;
        if (!list[i].title_person) delete list[i].title_person;
        if (list[i].planner_hide_person_prefix !== true) delete list[i].planner_hide_person_prefix;
        this._emit({ ...this._config, calendars: list });
        const head = this.shadowRoot.querySelector(`.cal[data-i="${i}"] .ch-txt`);
        if (head) head.innerHTML = this._headHtml(list[i]);
      });
      slot.appendChild(f);
      if (this._newTypeFor === i) {
        const box = document.createElement("div");
        box.className = "newtype";
        box.innerHTML = `<div class="nt-h">${esc(this._t("ed_new_type"))}</div><div class="nt-sub">${esc(this._t("ed_new_type_help"))}</div><div class="nt-form"></div>
          <div class="nt-btns"><button class="linkbtn" data-act="tcancel">${esc(this._t("cancel"))}</button>
          <button class="addcal" data-act="tcreate" data-i="${i}"><ha-icon icon="mdi:check"></ha-icon>${esc(this._t("ed_create_type"))}</button></div>`;
        const nf = this._makeForm(typeSchema((k) => this._t(k), true), this._newTypeData, (s) => this._t(TYPE_LABELS[s.name] || s.name));
        nf.addEventListener("value-changed", (ev) => { ev.stopPropagation(); this._newTypeData = ev.detail.value; nf.data = ev.detail.value; });
        box.querySelector(".nt-form").appendChild(nf);
        slot.appendChild(box);
      }
    });

    // event types: one form per open type
    this.shadowRoot.querySelectorAll(".tslot").forEach((slot) => {
      const i = Number(slot.dataset.i);
      const tf = this._makeForm(typeSchema((k) => this._t(k)), this._typeData(types[i]), (s) => this._t(TYPE_LABELS[s.name] || s.name),
        (s) => (s.name === "style" ? this._t("ed_type_style_help") : undefined));
      tf.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        tf.data = ev.detail.value;
        const list = this._typeList();
        const oldId = list[i].id;
        list[i] = this._typeFromData(list[i], ev.detail.value);
        let extra = {};
        // a type added in this session takes its tag from its name (#school_holidays, not #new_type)
        if (this._freshTypes?.has(oldId) && list[i].name) {
          const id = slugId(list[i].name, new Set(list.filter((_, k) => k !== i).map((x) => x.id)));
          if (id !== oldId) {
            list[i].id = id;
            this._freshTypes.delete(oldId); this._freshTypes.add(id);
            const cals = this._cals();
            if (cals.some((c) => c.type === oldId)) extra = { calendars: cals.map((c) => (c.type === oldId ? { ...c, type: id } : c)) };
          }
        }
        this._saveTypes(list, extra, false);
        const row = this.shadowRoot.querySelector(`.cal[data-ti="${i}"]`);
        if (row) {
          row.querySelector(".ch-txt").innerHTML = this._typeHead(list[i]);
          row.querySelector(".tico ha-icon")?.setAttribute("icon", this._typeFull(list[i]).icon || "mdi:calendar-blank-outline");
        }
      });
      slot.appendChild(tf);
    });

    const lay = document.createElement("home-calendar-card-layout");
    this._layEl = lay;
    this._ldState = this._ldState || { tab: "desktop", sel: null };
    lay.setup({
      config: this._config, t: (k, v) => this._t(k, v), state: this._ldState,
      onChange: (grid) => {
        const next = { ...this._config };
        if (grid) next.grid = grid; else delete next.grid;
        const had = !!this._config.grid;
        this._emit(next, had !== !!grid); // the Display form changes when the designer is switched on/off
      },
      onOption: (k, v) => { this._emit({ ...this._config, [k]: v }); },
    });
    this.shadowRoot.querySelector(".slot-layout").appendChild(lay);

    const gen = this._makeForm(generalSchema((k) => this._t(k), !!this._config.grid), {
      ...LOOK_DEFAULTS, language: "auto", ...this._config, sections: sectionList(this._config),
      todo_lists: todoTabLists(this._config).map((t) => t.entity),
      night_mode: { ...NIGHT_DEFAULTS, ...this._objCfg(this._config.night_mode) },
      travel_time: { ...TRAVEL_DEFAULTS, ...(this._config.travel_time ? { enabled: true } : {}), ...this._objCfg(this._config.travel_time) },
      screensaver: { ...SAVER_DEFAULTS, ...this._objCfg(this._config.screensaver) },
    }, (s) => this._t(`l_${s.name}`), (s) => (s.name === "media" ? this._t("ed_media_help") : s.name === "origin" ? this._t("ed_origin_help") : s.name === "geocode" ? this._t("ed_geocode_help") : s.name === "todo_lists" ? this._t("ed_todo_lists_help") : undefined));
    gen.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      gen.data = ev.detail.value;
      const next = { ...this._config, ...ev.detail.value };
      GENERAL_KEYS.forEach((k) => { if (next[k] === "" || next[k] == null) delete next[k]; });
      // extra to-do lists: keep any title/icon set in YAML for lists that are still picked
      if (Array.isArray(next.todo_lists)) {
        const old = todoTabLists(this._config);
        const picked = next.todo_lists.filter((e) => typeof e === "string" && e);
        if (!picked.length) delete next.todo_lists;
        else next.todo_lists = picked.map((e) => { const o = old.find((x) => x.entity === e); return o && (o.title || o.icon) ? o : e; });
      }
      ["night_mode", "screensaver", "travel_time"].forEach((k) => {
        const v = next[k];
        if (!v || typeof v !== "object") return;
        const clean = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "" && x != null));
        const defs = k === "night_mode" ? NIGHT_DEFAULTS : k === "screensaver" ? SAVER_DEFAULTS : TRAVEL_DEFAULTS;
        const untouched = JSON.stringify(clean) === JSON.stringify(defs);
        if (untouched && !this._config[k]) { delete next[k]; return; }
        if (k === "travel_time") { // keep only what differs from the defaults (enabled always)
          Object.keys(clean).forEach((x) => { if (x !== "enabled" && clean[x] === defs[x]) delete clean[x]; });
        }
        next[k] = clean;
      });
      if (next.language === "auto") delete next.language;
      // sections replaces the old show_header / show_countdowns / show_calendar_chips switches
      if (Array.isArray(next.sections)) {
        ["show_header", "show_countdowns", "show_calendar_chips"].forEach((k) => delete next[k]);
        if (JSON.stringify(next.sections) === JSON.stringify(SECTIONS)) delete next.sections;
      }
      Object.entries(LOOK_DEFAULTS).forEach(([k, v]) => { if (next[k] === v && this._config[k] === undefined) delete next[k]; });
      if (next.language !== this._config.language) { this._emit(next, true); return; } // re-draw in the new language
      this._emit(next);
    });
    this.shadowRoot.querySelector(".slot-general").appendChild(gen);

    this.shadowRoot.querySelectorAll('input[type="color"]').forEach((inp) => {
      inp.addEventListener("input", () => { inp.parentElement.style.background = inp.value; });
      inp.addEventListener("change", () => {
        const list = this._cals();
        list[Number(inp.dataset.i)].color = inp.value.toUpperCase();
        this._emit({ ...this._config, calendars: list });
      });
    });
  }

  // Collapsed calendar row: name (with photo), entity and type at a glance
  _headHtml(c) {
    const st = c.entity && this._hass?.states[c.entity];
    const ps = c.person && this._hass?.states[c.person];
    const name = c.name || ps?.attributes?.friendly_name || st?.attributes?.friendly_name || (c.entity ? c.entity.replace(/^calendar\./, "") : "");
    const typeKey = { events: "o_events", birthday: "o_birthdays", anniversary: "o_anniversaries", nameday: "o_namedays", holiday: "o_holidays" }[c.type || "events"];
    const custom = !typeKey && this._typeList().find((x) => x.id === String(c.type).toLowerCase().replace(/[^a-z0-9_-]+/g, "_"));
    const typeTxt = custom ? this._typeName(custom) : this._t(typeKey || "o_events").replace(/\s*\(.*\)\s*$/, "");
    const pic = ps?.attributes?.entity_picture;
    const missing = c.entity && this._hass && !st;
    return `<div class="ch-name ${name ? "" : "missing"}">${pic ? `<img class="ch-av" src="${esc(pic)}" alt="">` : ""}<span class="ch-n">${esc(name || this._t("ed_new_cal"))}</span></div>
      <div class="ch-sub">${c.entity ? `<span class="${missing ? "ch-warn" : ""}">${esc(c.entity)}</span> · ` : ""}${esc(typeTxt)}${c.group ? ` · <span class="ch-grp">${esc(c.group)}</span>` : ""}${c.exclude || c.include || c.exclude_all_day ? ` · <span class="ch-grp">${esc(this._t("ed_filtered"))}</span>` : ""}</div>`;
  }

  _refreshHeads() {
    const cals = this._cals();
    this.shadowRoot.querySelectorAll(".cal[data-i]").forEach((row) => {
      const c = cals[Number(row.dataset.i)];
      const h = row.querySelector(".ch-txt");
      if (c && h) h.innerHTML = this._headHtml(c);
    });
  }

  _makeForm(schema, data, computeLabel, computeHelper) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = computeLabel;
    if (computeHelper) f.computeHelper = computeHelper;
    this._forms.push(f);
    return f;
  }

  // ---- Backup & restore (1.20.2): the card's settings as a JSON file
  _bkData() {
    return { card: "home-calendar-card", version: CARD_VERSION, saved: new Date().toISOString(), config: this._config };
  }

  _bkAction(b) {
    switch (b.dataset.act) {
      case "bk-download": {
        const blob = new Blob([JSON.stringify(this._bkData(), null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `home-calendar-card-${dayKey(new Date())}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        return true;
      }
      case "bk-copy": {
        const txt = JSON.stringify(this._bkData(), null, 2);
        const done = () => { const sp = b.querySelector("span"); if (sp) { sp.textContent = this._t("ed_bk_copied"); setTimeout(() => { sp.textContent = this._t("ed_bk_copy"); }, 1800); } };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(done, () => this._bkFallbackCopy(txt, done));
        else this._bkFallbackCopy(txt, done);
        return true;
      }
      case "bk-pick": this.shadowRoot.querySelector(".bk-file")?.click(); return true;
      case "bk-cancel": this._bkPending = null; this._bkMsg = null; this._render(); return true;
      case "bk-apply": {
        const cfg = this._bkPending?.config;
        this._bkPending = null;
        if (!cfg) return true;
        this._openCals = new Set(); this._openTypes = new Set();
        this._bkMsg = { text: this._t("ed_bk_done") };
        this._emit({ ...cfg, type: this._config?.type || "custom:home-calendar-card" }, true);
        return true;
      }
      default: return false;
    }
  }

  _bkFallbackCopy(txt, done) {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    this.shadowRoot.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* nothing more we can do */ }
    ta.remove();
  }

  // a backup file, or a bare card config (JSON)
  _bkParse(text) {
    let data;
    try { data = JSON.parse(String(text).replace(/^\uFEFF/, "")); } catch (e) { return null; }
    const cfg = data && typeof data === "object" && data.card === "home-calendar-card" && data.config ? data.config : data;
    if (!cfg || typeof cfg !== "object" || !Array.isArray(cfg.calendars) || !cfg.calendars.length) return null;
    if (cfg.type && !String(cfg.type).includes("home-calendar-card")) return null;
    return { config: cfg, saved: data.saved || null };
  }

  _bkRead(file) {
    const r = new FileReader();
    r.onload = () => {
      const got = this._bkParse(r.result);
      if (!got) { this._bkPending = null; this._bkMsg = { text: this._t("ed_bk_bad"), bad: true }; this._render(); return; }
      const d = got.saved ? new Date(got.saved) : null;
      const when = d && !isNaN(d) ? d.toLocaleString(this._hass?.locale?.language || undefined, { dateStyle: "medium", timeStyle: "short" }) : file.name;
      this._bkPending = { config: got.config, when, n: got.config.calendars.length };
      this._bkMsg = null;
      this._render();
    };
    r.readAsText(file);
  }

  _typeAction(b) {
    const act = b.dataset.act;
    const i = Number(b.dataset.i);
    const types = this._typeList();
    const open = this._openTypes;
    const reopen = (from, to) => { const had = open.has(from); open.delete(from); if (had) open.add(to); };
    switch (act) {
      case "toggle-types": this._typesOpen = !this._typesOpen; this._render(); return true;
      case "ttoggle": if (open.has(i)) open.delete(i); else open.add(i); this._render(); return true;
      case "tadd": {
        const taken = new Set(types.map((x) => x.id));
        const name = this._t("ed_new_type").replace(/[….]+$/, "");
        const id = slugId(name, taken);
        (this._freshTypes = this._freshTypes || new Set()).add(id);
        types.push({ id, name, icon: "mdi:tag-outline" });
        open.add(types.length - 1);
        this._saveTypes(types);
        return true;
      }
      case "tdel": {
        if (types[i]?.id === "standard") return true;
        types.splice(i, 1);
        const kept = [...open].filter((k) => k !== i).map((k) => (k > i ? k - 1 : k));
        open.clear(); kept.forEach((k) => open.add(k));
        this._saveTypes(types);
        return true;
      }
      case "tup": if (i > 0) { [types[i - 1], types[i]] = [types[i], types[i - 1]]; const a = open.has(i - 1), c = open.has(i); open.delete(i - 1); open.delete(i); if (a) open.add(i); if (c) open.add(i - 1); this._saveTypes(types); } return true;
      case "tdown": if (i < types.length - 1) { [types[i + 1], types[i]] = [types[i], types[i + 1]]; const a = open.has(i), c = open.has(i + 1); open.delete(i); open.delete(i + 1); if (a) open.add(i + 1); if (c) open.add(i); this._saveTypes(types); } return true;
      case "tcancel": this._newTypeFor = null; this._render(); return true;
      case "tcreate": {
        const v = this._newTypeData || {};
        const name = String(v.name || "").trim();
        if (!name) { this.shadowRoot.querySelector(".newtype")?.classList.add("err"); return true; }
        const id = slugId(name, new Set(types.map((x) => x.id)));
        const nt = { id, name };
        if (v.icon) nt.icon = v.icon;
        if (v.style && v.style !== "normal") { nt.style = v.style; nt.all_day = true; if (v.style !== "banner") nt.repeat = "yearly"; }
        types.push(nt);
        const cals = this._cals();
        if (cals[i]) cals[i] = { ...cals[i], type: id };
        this._newTypeFor = null;
        this._saveTypes(types, { calendars: cals });
        return true;
      }
      default: return false;
    }
  }

  _action(b) {
    if (this._bkAction(b) || this._typeAction(b)) return;
    const list = this._cals();
    const i = Number(b.dataset.i);
    const open = this._openCals;
    const swap = (a, c) => {
      const ha = open.has(a); const hc = open.has(c);
      open.delete(a); open.delete(c);
      if (ha) open.add(c);
      if (hc) open.add(a);
    };
    switch (b.dataset.act) {
      case "swatch": return; // colour picker – don't toggle the row
      case "toggle":
        if (open.has(i)) open.delete(i); else open.add(i);
        this._render();
        return;
      case "expand-all": list.forEach((_, k) => open.add(k)); this._render(); return;
      case "collapse-all": open.clear(); this._render(); return;
      case "toggle-theme": this._themeOpen = !this._themeOpen; this._render(); return;
      case "theme": {
        const next = { ...this._config };
        if (b.dataset.theme === "auto") delete next.theme; else next.theme = b.dataset.theme;
        this._emit(next, true);
        return;
      }
      case "add": list.push({ entity: "" }); open.add(list.length - 1); break; // new calendar opens straight away
      case "del": {
        list.splice(i, 1);
        const kept = [...open].filter((k) => k !== i).map((k) => (k > i ? k - 1 : k));
        open.clear(); kept.forEach((k) => open.add(k));
        break;
      }
      case "up": if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; swap(i - 1, i); } break;
      case "down": if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; swap(i, i + 1); } break;
      default: return;
    }
    this._emit({ ...this._config, calendars: list }, true);
  }
}

if (!customElements.get("home-calendar-card-editor")) {
  customElements.define("home-calendar-card-editor", HomeCalendarCardEditor);
}

if (!customElements.get("home-calendar-card")) {
  customElements.define("home-calendar-card", HomeCalendarCard);
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "home-calendar-card")) {
  window.customCards.push({
    type: "home-calendar-card",
    name: "Home Calendar Card",
    description: "Google / Apple / any HA calendars in Agenda, Week and Month views with weather and add-event support.",
    preview: true,
    documentationURL: "https://github.com/mimikm/Home-Calendar-Card",
  });
}
console.info(`%c HOME-CALENDAR-CARD %c v${CARD_VERSION} `,
  "color:#fff;background:#4285F4;font-weight:700;border-radius:4px 0 0 4px",
  "color:#4285F4;background:#e8f0fe;font-weight:700;border-radius:0 4px 4px 0");
