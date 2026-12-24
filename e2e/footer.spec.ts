import {test, expect, ME} from "./mockBackend";
import {addExpense, friend} from "../const/urls";
import {SEARCH_PARAMS} from "../const/searchParams";

const ALICE = {id: 2, name: "Alice", username: "alice", total: [], amount: 0, default_currency: "USD", expenses: []};

test("+ on a friend page starts an expense with that friend", async ({backend, page}) => {
    backend
        .on("GET", "/friends", {json: {data: [ALICE], meta: {}}})
        .on("GET", "/expenses", {json: {data: [], meta: {}}});
    await page.goto(`${friend}?${SEARCH_PARAMS.FRIEND_ID}=${ALICE.id}`);
    await expect(page.getByText("Alice").first()).toBeVisible();
    // dispatchEvent, not click: in `next dev` the Next.js dev tools button can cover the footer.
    await page.locator("footer").getByRole("button", {name: "Add an expense"}).dispatchEvent("click");
    await expect(page).toHaveURL(addExpense);

    // The editor opens with one avatar per Participant, labelled by user id.
    const participantPhotos = page.locator("#expense-add-main").getByRole("img", {name: /^User photo - \d+$/});
    await expect(participantPhotos).toHaveCount(2);
    for (const {id} of [ME, ALICE]) {
        await expect(participantPhotos.and(page.getByRole("img", {name: `User photo - ${id}`, exact: true}))).toBeVisible();
    }
});
