import {AxiosError} from "axios";
import useAxios, {RefetchFunction} from "axios-hooks";
import getCurrentUserId from "@/utils/getCurrentUserId";
import {Friend} from "@/entities";
import {useStore} from "@/app/store";

export interface UseFriends {
    data: {
        data: Friend[];
        meta: object;
    },
    loadingFriends: boolean;
    error: AxiosError<any> | null;
    refetchFriends: RefetchFunction<any, any>;
}

const useFriends = (searchValue: string): UseFriends => {
    const token = useStore((state) => state.token);

    const [{data, loading, error}, refetchFriends] = useAxios({
        url: "/friends",
        params: {
            user_id: getCurrentUserId(),
        },
        headers: {
            Authorization: `Bearer ${token}`,
        },
    }, {manual: !token});

    let filteredData = {...data};
    if (data && searchValue !== "") {
        filteredData.data = data.data.filter((user: Friend) =>
            user.name.toLowerCase().includes(searchValue.toLowerCase()) ||
            (user.username ?? "").toLowerCase().includes(searchValue.toLowerCase()));
    }

    // axios-hooks reports `loading` only after the render that brings the token, so for that render
    // there is neither a response nor an error yet.
    const isNotRequestedYet = !data && !error;

    return {
        data: filteredData,
        loadingFriends: !token || loading || isNotRequestedYet,
        error,
        refetchFriends
    };
};

export default useFriends;
