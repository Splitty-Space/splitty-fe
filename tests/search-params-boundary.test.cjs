const {test} = require("node:test");
const assert = require("node:assert/strict");
const load = require("./load-typescript.cjs");

// `next build` puts the fallback in the server HTML; without one these pages open blank.
test("a page that reads search parameters has a loader to show before it renders", () => {
    const jsx = (type, props) => ({type, props});
    const Boundary = load("app/components/searchParamsBoundary/searchParamsBoundary.tsx", {
        react: {Suspense: "Suspense"},
        "react/jsx-runtime": {jsx, jsxs: jsx},
        "@/app/components/loader/pageLoader": "PageLoader",
    }).default;
    const boundary = Boundary({children: "page"});
    assert.equal(boundary.type, "Suspense");
    assert.equal(boundary.props.fallback.type, "PageLoader");
    assert.equal(boundary.props.children, "page");
});

// Every import of a page is replaced with its own path, which is enough to render the route wrapper.
const stubbedImports = new Proxy({"react/jsx-runtime": {jsx: (type, props) => ({type, props})}}, {
    get: (known, name) => known[name] ?? name,
    getOwnPropertyDescriptor: (known, name) => ({value: known[name] ?? name, configurable: true, enumerable: true}),
});

for (const page of [
    "app/friend/page.tsx",
    "app/friend/settings/page.tsx",
    "app/settleUp/page.tsx",
    "app/settleUpPayment/page.tsx",
    "app/expense/add/page.tsx",
    "app/expense/details/page.tsx",
]) {
    test(`${page} shows the loader until it can read search parameters`, () => {
        const Route = load(page, stubbedImports).default;
        assert.equal(Route().type, "@/app/components/searchParamsBoundary/searchParamsBoundary");
    });
}
