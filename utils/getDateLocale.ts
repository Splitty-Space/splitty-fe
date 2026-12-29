import {DATE_LOCALES} from "@/const/dateLocales";
import {EN} from "@/const/languages";

/** Falls back to English for a language the app has no texts for, like `fallbackLng` in i18n. */
export function getDateLocale(language: string | undefined) {
    // The browser language detector can return a region too, e.g. "ru-RU".
    const [code] = (language ?? EN).toUpperCase().split("-");
    return DATE_LOCALES[code] ?? DATE_LOCALES[EN];
}
