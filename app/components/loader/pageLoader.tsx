import Main from "@/app/components/main/main";
import Loader from "./loader";

// The loader of a page that has nothing else to show yet.
const PageLoader = () => (
    <Main center>
        <Loader/>
    </Main>
);

export default PageLoader;
