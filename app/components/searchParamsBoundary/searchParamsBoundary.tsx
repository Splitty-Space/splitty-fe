import {Suspense, type ReactNode} from "react";
import PageLoader from "@/app/components/loader/pageLoader";

// Next.js requires a <Suspense> above useSearchParams in statically built routes, and puts its fallback
// in the server HTML: this is what a page shows until hydration when its URL is opened directly.
const SearchParamsBoundary = ({children}: { children: ReactNode }) => (
    <Suspense fallback={<PageLoader/>}>{children}</Suspense>
);

export default SearchParamsBoundary;
