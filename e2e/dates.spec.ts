import {test, expect, ME, ALICE} from "./mockBackend";
import {activity, friend} from "../const/urls";
import {EN, RU, UA} from "../const/languages";
import {ACTIVITY_TYPE} from "../entities/Activity";

// No time zone, so the browser reads it as local time and shows the same text everywhere.
const DATE = "2026-12-29T15:05:00";

const EXPENSE = {
    id: 10,
    description: "Dinner",
    date: DATE,
    amount: 20,
    owe: 0,
    owes: 10,
    currency: "USD",
    payment: false,
    transactions: [{amount: 10, borrower: ALICE, debtor: ME}],
    expense_users: [
        {user: ME, lent_amount: 20, debt_amount: 0},
        {user: ALICE, lent_amount: 0, debt_amount: 10},
    ],
};

const CASES = [
    {language: EN, date: /^December 29, 2026$/, dateTime: /^December 29, 2026.*3:05\sPM$/},
    {language: RU, date: /^29 декабря 2026/, dateTime: /^29 декабря 2026.*15:05$/},
    {language: UA, date: /^29 грудня 2026/, dateTime: /^29 грудня 2026.*15:05$/},
];

for (const {language, date, dateTime} of CASES) {
    test(`dates follow the app language: ${language}`, async ({backend, page}) => {
        backend
            .on("GET", "/me", {json: {...ME, language: language.toLowerCase()}})
            .on("GET", "/friends", {json: {data: [ALICE], meta: {}}})
            .on("GET", "/expenses", {json: {data: [EXPENSE], meta: {has_more: false}}})
            .on("GET", "/activities", {json: {
                data: [{id: 1, activity_type: ACTIVITY_TYPE.EXPENSE_CREATED, user: ME, expense: EXPENSE, created_at: DATE}],
                meta: {total_records: 1},
            }});

        await page.goto(`${friend}?friendId=${ALICE.id}`);
        await expect(page.getByRole("listitem").getByText(date)).toBeVisible();

        await page.goto(activity);
        await expect(page.getByRole("listitem").getByText(dateTime)).toBeVisible();
    });
}
