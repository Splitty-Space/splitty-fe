import {getDateLocale} from "@/utils/getDateLocale";

export function formatDate(date: string, language: string | undefined) {
    return new Intl.DateTimeFormat(getDateLocale(language), {
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(new Date(date))
}
