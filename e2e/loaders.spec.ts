import {test, expect, ME, ALICE} from "./mockBackend";
import {friend, friendSettings, settleUp} from "../const/urls";
import {SEARCH_PARAMS} from "../const/searchParams";
import type {Page} from "@playwright/test";

const INDEBTED_ALICE = {...ALICE, total: [{amount: "10", currency: "USD"}, {amount: "5", currency: "EUR"}]};

const urlFor = (path: string) => `${path}?${SEARCH_PARAMS.FRIEND_ID}=${ALICE.id}`;

const gate = () => {
    let open!: () => void;
    const opened = new Promise<void>((resolve) => {
        open = resolve;
    });
    return {open, opened};
};

// The page loader sits right inside <main>; pull-to-refresh keeps its own hidden one deeper.
const pageLoader = (page: Page) => page.locator("main > .loader");

declare global {
    interface Window {
        loaderHistory: boolean[];
    }
}

/** Records each time the page loader appears or goes away, including for a single render. */
const recordLoader = (page: Page) => page.addInitScript(() => {
    window.loaderHistory = [];
    new MutationObserver(() => {
        const isShown = !!document.querySelector("main > .loader");
        if (isShown !== (window.loaderHistory.at(-1) ?? false)) {
            window.loaderHistory.push(isShown);
        }
    }).observe(document, {childList: true, subtree: true});
});

const loaderHistory = (page: Page) => page.evaluate(() => window.loaderHistory);

const expectCenteredLoader = async (page: Page) => {
    await expect(pageLoader(page)).toBeVisible();
    // Layout offsets, because the loader spins and its bounding box changes with every frame.
    await expect.poll(() => pageLoader(page).evaluate((loader: HTMLElement) =>
        Math.abs(loader.offsetLeft + loader.offsetWidth / 2 - window.innerWidth / 2),
    )).toBeLessThan(2);
};

for (const {path, content} of [
    {path: settleUp, content: "EUR"},
    {path: friendSettings, content: "Delete from friends"},
]) {
    test(`${path} shows a loader until the friend has loaded`, async ({backend, page}) => {
        const friends = gate();
        backend.on("GET", "/friends", {json: {data: [INDEBTED_ALICE], meta: {}}, after: friends.opened});
        const requested = page.waitForRequest((request) => new URL(request.url()).pathname === "/friends");
        await page.goto(urlFor(path));
        // The app is hydrated and waiting for data, so this is not the loader of the server HTML.
        await requested;
        await expectCenteredLoader(page);

        friends.open();
        await expect(page.locator("main").getByText(content)).toBeVisible();
        await expect(pageLoader(page)).toHaveCount(0);
    });
}

test("the friend page keeps its loader centered when the profile loads last", async ({backend, page}) => {
    const profile = gate();
    backend
        .on("GET", "/friends", {json: {data: [ALICE], meta: {}}})
        .on("GET", "/expenses", {json: {data: [], meta: {has_more: false}}})
        .on("GET", "/me", {json: ME, after: profile.opened});
    const expensesLoaded = page.waitForResponse((response) => new URL(response.url()).pathname === "/expenses");
    await page.goto(urlFor(friend));
    await expensesLoaded;
    await expect(page.getByText("Alice", {exact: true})).toBeVisible();
    await expectCenteredLoader(page);

    profile.open();
    await expect(pageLoader(page)).toHaveCount(0);
});

for (const {path, content} of [
    {path: friend, content: "Add first expense"},
    {path: friendSettings, content: "Delete from friends"},
]) {
    test(`${path} shows its loader once, without a gap when the Session begins`, async ({backend, page}) => {
        const friends = gate();
        backend
            .on("GET", "/friends", {json: {data: [INDEBTED_ALICE], meta: {}}, after: friends.opened})
            .on("GET", "/expenses", {json: {data: [], meta: {has_more: false}}});
        await recordLoader(page);
        const profileLoaded = page.waitForResponse((response) => new URL(response.url()).pathname === "/me");
        await page.goto(urlFor(path));
        await profileLoaded;
        await expect(pageLoader(page)).toBeVisible();

        friends.open();
        await expect(page.locator("main").getByText(content)).toBeVisible();
        expect(await loaderHistory(page)).toEqual([true, false]);
    });
}
