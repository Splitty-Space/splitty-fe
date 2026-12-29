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
