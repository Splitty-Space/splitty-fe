import Loader from "./loader";

// The loader of a page that has nothing else to show yet.
const PageLoader = () => (
    <div className="flex flex-col items-center justify-center h-full">
        <Loader/>
    </div>
);

export default PageLoader;
