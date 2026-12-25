import {test, expect, ME, ALICE} from "./mockBackend";
import {expectParticipants, openTab} from "./helpers";
import {addExpense, friend} from "../const/urls";
import {SEARCH_PARAMS} from "../const/searchParams";

test("+ on a friend page starts an expense with that friend", async ({backend, page}) => {
    backend
        .on("GET", "/friends", {json: {data: [ALICE], meta: {}}})
        .on("GET", "/expenses", {json: {data: [], meta: {}}});
    await page.goto(`${friend}?${SEARCH_PARAMS.FRIEND_ID}=${ALICE.id}`);
    await expect(page.getByText("Alice").first()).toBeVisible();

    await openTab(page, "Add an Expense");
    await expect(page).toHaveURL(addExpense);
    await expectParticipants(page, [ME, ALICE]);
});
