const {test} = require("node:test");
const assert = require("node:assert/strict");
const load = require("./load-typescript.cjs");

const ALICE = {id: 2, name: "Alice", username: "alice"};

/** What `useFriends` returns for one state of its axios-hooks request. */
const friendsFor = ({token = "token", ...request}) => load("services/useFriends.ts", {
    "axios-hooks": () => [{data: undefined, loading: false, error: null, ...request}, () => {}],
    "@/utils/getCurrentUserId": () => 1,
    "@/app/store": {useStore: selector => selector({token})},
}).default("");

test("friends are loading until the request answers, including the render before it is sent", () => {
    assert.equal(friendsFor({token: ""}).loadingFriends, true);
    assert.equal(friendsFor({}).loadingFriends, true);
    assert.equal(friendsFor({loading: true}).loadingFriends, true);
});

test("friends stop loading when the request answers or fails", () => {
    assert.equal(friendsFor({data: {data: [ALICE], meta: {}}}).loadingFriends, false);
    assert.equal(friendsFor({error: new Error("network")}).loadingFriends, false);
});
