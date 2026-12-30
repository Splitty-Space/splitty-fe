import {EN, RU, UA} from "@/const/languages";

// Locale codes for `Intl` and dayjs. The app calls Ukrainian "UA", but its locale code is "uk".
export const DATE_LOCALES: Record<string, string> = {
    [EN]: "en",
    [RU]: "ru",
    [UA]: "uk",
};
