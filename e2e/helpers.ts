import {expect, type Page} from "@playwright/test";

// The Next.js dev tools button covers the footer in `next dev`, so a real click would hit it.
export const openTab = (page: Page, name: string) =>
    page.locator("footer").getByRole("button", {name, exact: true}).dispatchEvent("click");

// The expense editor shows one avatar per Participant, labelled by user id.
export const expectParticipants = async (page: Page, users: Array<{id: number}>) => {
    const participantPhotos = page.locator("#expense-add-main").getByRole("img", {name: /^User photo - \d+$/});
    await expect(participantPhotos).toHaveCount(users.length);
    for (const {id} of users) {
        await expect(participantPhotos.and(page.getByRole("img", {name: `User photo - ${id}`, exact: true}))).toBeVisible();
    }
};
