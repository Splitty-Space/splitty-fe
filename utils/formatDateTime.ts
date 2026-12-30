import {getDateLocale} from "@/utils/getDateLocale";

export function formatDateTime(date: string, language: string | undefined) {
    // The locale also picks the clock: 12-hour in English, 24-hour in Russian and Ukrainian.
    return new Intl.DateTimeFormat(getDateLocale(language), {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
    }).format(new Date(date))
}
