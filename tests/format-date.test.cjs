const {test} = require("node:test");
const assert = require("node:assert/strict");
const load = require("./load-typescript.cjs");

const languages = load("const/languages.ts");
const {EN, RU, UA, LANGUAGES} = languages;
const dateLocales = load("const/dateLocales.ts", {"@/const/languages": languages});
const getDateLocaleModule = load("utils/getDateLocale.ts", {
    "@/const/languages": languages,
    "@/const/dateLocales": dateLocales,
});
const {getDateLocale} = getDateLocaleModule;
const mocks = {"@/utils/getDateLocale": getDateLocaleModule};
const {formatDate} = load("utils/formatDate.ts", mocks);
const {formatDateTime} = load("utils/formatDateTime.ts", mocks);

// No time zone, so it is read as local time and the expected text is the same everywhere.
const DATE = "2026-12-29T15:05:00";

test("every app language has a date locale", () => {
    assert.deepEqual(Object.keys(dateLocales.DATE_LOCALES), LANGUAGES);
});

test("the date locale follows the language in either case, with or without a region", () => {
    assert.equal(getDateLocale(RU), "ru");
    assert.equal(getDateLocale("ru-RU"), "ru");
    assert.equal(getDateLocale(UA), "uk");
    assert.equal(getDateLocale("ua"), "uk");
    assert.equal(getDateLocale("en-US"), "en");
});

test("an unknown or missing language falls back to English", () => {
    assert.equal(getDateLocale("de"), "en");
    assert.equal(getDateLocale(undefined), "en");
});

test("formatDate writes the date in the app language", () => {
    assert.equal(formatDate(DATE, EN), "December 29, 2026");
    assert.match(formatDate(DATE, RU), /^29 декабря 2026/);
    assert.match(formatDate(DATE, UA), /^29 грудня 2026/);
});

test("formatDateTime uses a 12-hour clock in English and a 24-hour clock in Russian and Ukrainian", () => {
    assert.match(formatDateTime(DATE, EN), /^December 29, 2026.*3:05\sPM$/);
    assert.match(formatDateTime(DATE, RU), /^29 декабря 2026.*15:05$/);
    assert.match(formatDateTime(DATE, UA), /^29 грудня 2026.*15:05$/);
});
