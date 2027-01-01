"use client"

import {useState, useEffect, useCallback, useRef} from "react";
import {useTranslation} from "react-i18next";
import {
    AvatarStack,
    Button,
    Caption,
    Cell,
    Divider,
    IconButton,
    Text,
    Placeholder,
    Headline
} from "@telegram-apps/telegram-ui";
import {AutoSizer, InfiniteLoader, List} from "react-virtualized";
import {Icon28Edit} from "@telegram-apps/telegram-ui/dist/icons/28/edit";
import getExpenses from "@/services/getExpenses";
import {Expense} from "@/entities";
import {Arrow} from "@/Icons";
import useMe from "@/services/useMe";
import {formatDate} from "@/utils/formatDate";
import Main from "@/app/components/main/main";
import SearchParamsBoundary from "@/app/components/searchParamsBoundary/searchParamsBoundary";
import {useRouter} from "next/navigation";
import {expenseDetails, friendSettings, settleUp, settleUpPayment} from "@/const/urls";
import {useStore} from "@/app/store";
import Avatar from "@/app/components/avatar/Avatar";
import SkeletonCell from "@/app/components/skeletons/skeletonCell";
import {defaultPageSize} from "@/const/defaultPageSize";
import useContentHeight from "@/hooks/useContentHeight";
import Loader from "@/app/components/loader/loader";
import PullToRefresh from "@/app/components/pullToRefresh/pullToRefresh";
import {listAccessibilityProps} from "@/app/components/listAccessibilityProps";
import useRefreshToken from "@/utils/useRefreshToken";
import {currencyToCurrencySymbol} from "@/utils/currencyToCurrencySymbol";
import useSelectedFriend from "@/hooks/useSelectedFriend";
import {SEARCH_PARAMS} from "@/const/searchParams";
import {withSearchParams} from "@/utils/withSearchParams";


function FriendPage() {
    const {t} = useTranslation();

    const {data: me, loading: loadingMe} = useMe();

    const {friend, loadingFriends} = useSelectedFriend();
    const router = useRouter();

    const showError = useStore((state) => state.setIsRequestErrorSnackbarShown);
    const listController = useRef<AbortController | null>(null);
    const pendingPages = useRef(new Map<number, Promise<void>>());
    const pageSize = defaultPageSize;
    const [rowCount, setRowCount] = useState(pageSize);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loadingExpenses, setLoadingExpenses] = useState(true);
    const [token, refreshToken] = useRefreshToken();

    const isLoading = loadingExpenses || loadingMe;

    const [refContainer, height] = useContentHeight();

    useEffect(() => {
        const controller = new AbortController();
        listController.current = controller;
        pendingPages.current.clear();
        let isActive = true;

        if (loadingFriends) {
            return () => {
                isActive = false;
                controller.abort();
            };
        }

        if (!friend) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag in a data-loading effect, waits for the data-loading design, #23
            setLoadingExpenses(false);

            return () => {
                isActive = false;
                controller.abort();
            };
        }

        setLoadingExpenses(true);

        getExpenses({
            page: 1,
            limit: pageSize,
            friend_id: friend.id,
            signal: controller.signal
        }).then(({data}) => {
            if (!isActive) {
                return;
            }

            setLoadingExpenses(false);
            setExpenses(data.data);

            if (data.meta.has_more) {
                setRowCount(data.data.length + pageSize);
            } else {
                setRowCount(data.data.length);
            }
        }).catch(() => {
            if (isActive) {
                setLoadingExpenses(false);
                showError(true);
            }
        });

        return () => {
            isActive = false;
            controller.abort();
        }
    }, [friend, loadingFriends, pageSize, showError, token]);

    const isRowLoaded = ({index}: { index: number }) => {
        return expenses && !!expenses[index];
    };

    const loadMoreRows = ({startIndex}: { startIndex: number }) => {
        const controller = listController.current;
        if (!friend || loadingExpenses || !controller || controller.signal.aborted) return Promise.resolve();
        const page = Math.floor(startIndex / pageSize) + 1;
        const pending = pendingPages.current.get(page);
        if (pending) return pending;
        const request = getExpenses({page, limit: pageSize, friend_id: friend.id, signal: controller.signal})
            .then(({data}) => {
                if (controller.signal.aborted) return;
                const loadedCount = (page - 1) * pageSize + data.data.length;
                setRowCount(data.meta.has_more ? loadedCount + pageSize : loadedCount);
                setExpenses(previous => {
                    const next = [...previous];
                    data.data.forEach((item: Expense, index: number) => {
                        next[(page - 1) * pageSize + index] = item;
                    });
                    return next;
                });
            }).catch(() => {
                if (!controller.signal.aborted) showError(true);
            }).finally(() => {
                if (!controller.signal.aborted) pendingPages.current.delete(page);
            });
        pendingPages.current.set(page, request);
        return request;
    };

    const onSettleUp = useCallback(() => {
        if (friend) {
            if (friend.total.length > 1) {
                router.push(withSearchParams(settleUp, {[SEARCH_PARAMS.FRIEND_ID]: friend.id}));
            } else if (friend.total.length === 1) {
                router.push(withSearchParams(settleUpPayment, {
                    [SEARCH_PARAMS.FRIEND_ID]: friend.id,
                    [SEARCH_PARAMS.CURRENCY]: friend.total[0].currency,
                }));
            }
        }
    }, [friend, router]);

    const rowRenderer = ({index, key, style}: { index: number, key: string, style: object }) => {
        const expense = expenses[index];
        if (!expense) {
            return (<SkeletonCell key={key} style={style} me={me}/>);
        }

        const {
            description,
            transactions,
            owe,
            owes,
            amount,
            currency,
            payment,
            date,
            expense_users,
        } = expense;

        const _owe = Number(owe);
        const _owes = Number(owes);
        const _amount = Number(amount);

        const borrowers = transactions.reduce((ids, {amount, borrower}) => {
            const amountNumber = Number(amount);
            // @ts-ignore
            if (ids[borrower.id]) {
                // @ts-ignore
                ids[borrower.id] = ids[borrower.id] + amountNumber;
            } else {
                // @ts-ignore
                ids[borrower.id] = amountNumber;
            }

            return ids;
        }, {});

        const borrowersAmount = Object.keys(borrowers).length;

        let whoPaid;
        if (borrowersAmount === 1) {
            // @ts-ignore
            if (borrowers[me?.id]) {
                whoPaid = "You";
            } else {
                whoPaid = transactions[0].borrower.name;
            }
        } else {
            whoPaid = `${borrowersAmount} people`;
        }

        const payerName = expense_users.find(({user}) => user.id !== me?.id)?.user.name;

        const participants = expense_users
            .filter(x => Number(x.lent_amount) > 0)
            .map(expense_user => expense_user.user)
            .slice(0, 3);
        const avatarSize = participants.length === 1 ? 48 : participants.length <= 2 ? 28 : 24;

        return (
            <div key={key} style={style} role="listitem">
                <Cell
                    className="friends-list_shrink-0"
                    subtitle={formatDate(date, me?.language)}
                    before={
                        <AvatarStack>
                            {participants.map((participant, index, array) =>
                                <Avatar
                                    size={avatarSize}
                                    key={participant.id}
                                    user_id={participant.id}
                                    style={{
                                        marginLeft: index > 0 ? Math.max(-0.25 * array.length, -2.5) + "rem" : 0
                                    }}
                                />)}
                        </AvatarStack>}
                    after={
                        <div className="flex flex-col items-end">
                            {payment ?
                                <Text
                                    key="payment"
                                    weight="3"
                                    className={_owe !== 0 ? "green" : "red"}
                                >
                                    {`${_owe !== 0 ? "+" : "-"}${_amount} ${currencyToCurrencySymbol(currency)}`}
                                </Text> :
                                <>
                                    <div className="flex">
                                        <Caption weight="3" className="max-w-16 pr-0.5 overflow-hidden text-ellipsis">
                                            {whoPaid}
                                        </Caption>
                                        <Caption
                                            key="N people paid"
                                            weight="3"
                                        >
                                            {` ${t("friendPage.Paid")} ${_amount} ${currencyToCurrencySymbol(currency)}`}
                                        </Caption>
                                    </div>

                                    {_owe !== 0 &&
                                        <Caption
                                            key="borrowed"
                                            weight="3"
                                            className="red"
                                        >
                                            {`${t("friendPage.YouBorrowed")} ${_owe} ${currencyToCurrencySymbol(currency)}`}
                                        </Caption>
                                    }
                                    {_owes !== 0 &&
                                        <Caption
                                            key="lent"
                                            weight="3"
                                            className="blue"
                                        >
                                            {`${t("friendPage.YouLent")} ${_owes} ${currencyToCurrencySymbol(currency)}`}
                                        </Caption>
                                    }
                                </>
                            }
                        </div>}
                    onClick={() => {
                        router.push(withSearchParams(expenseDetails, {[SEARCH_PARAMS.EXPENSE_ID]: expense.id}));
                    }}
                >
                    {payment ? _owe === 0 ?
                            `${t("friendPage.You")} ${t("friendPage.Paid")} ${payerName}` :
                            `${payerName} ${t("friendPage.Paid")} ${t("friendPage.you")}` :
                        description}
                </Cell>
                <Divider className="ml-16 border-2"/>
            </div>
        );
    };

    const onRefresh = () => {
        refreshToken();
        return Promise.resolve();
    };

    return (
        <div className="h-full flex flex-col">
            <div
                className="flex flex-col items-center justify-center p-4 pt-8"
            >
                <IconButton
                    size="l"
                    mode="bezeled"
                    aria-label={t("accessibility.EditFriend")}
                    className="absolute top-4 right-4"
                    onClick={() => {
                        if (friend) router.push(withSearchParams(friendSettings, {[SEARCH_PARAMS.FRIEND_ID]: friend.id}));
                    }}
                >
                    <Icon28Edit/>
                </IconButton>

                <Avatar
                    size={96}
                    user_id={friend?.id}
                />

                <Headline
                    weight="3"
                    className="mt-2 px-5 max-w-full overflow-hidden text-ellipsis"
                >
                    {friend?.name}
                </Headline>

                {friend?.total.map(({amount, currency}) =>
                    <Caption
                        key={currency}
                        weight="3"
                        className={`mt-1 ${Number(amount) > 0 ? "blue" : "red"}`}
                    >
                        {`${Number(amount) > 0 ? t("friendPage.OwesYou") : t("friendPage.YouOwe")} ${Math.abs(Number(amount))} ${currency}`}
                    </Caption>
                )}

                {friend && friend?.total?.length > 0 &&
                    <Button
                        size="s"
                        mode="filled"
                        className="mt-4"
                        onClick={onSettleUp}
                    >
                        {t("friend.SettleUp")}
                    </Button>
                }
            </div>

            <Main
                ref={refContainer}
                className="padding-top-0 grow"
                center={isLoading}
                style={{height: expenses?.length > 0 ? "auto" : "calc(100% - 16rem)"}}
            >
                {isLoading ?
                    <Loader/> :
                    expenses?.length > 0 ?
                        <PullToRefresh onRefresh={onRefresh}>
                            {/* @ts-ignore */}
                            <InfiniteLoader
                                isRowLoaded={isRowLoaded}
                                // @ts-ignore
                                loadMoreRows={loadMoreRows}
                                rowCount={rowCount}
                            >
                                {({onRowsRendered, registerChild}) => (
                                    // @ts-ignore
                                    <AutoSizer>
                                        {({width}) => (
                                            // @ts-ignore
                                            <List
                                                {...listAccessibilityProps}
                                                ref={registerChild}
                                                width={width}
                                                height={height}
                                                rowHeight={68}
                                                rowCount={rowCount}
                                                rowRenderer={rowRenderer}
                                                onRowsRendered={onRowsRendered}
                                                // className={`pb-${friend?.total.length}`}
                                            />
                                        )}
                                    </AutoSizer>
                                )}
                            </InfiniteLoader>
                        </PullToRefresh>
                        :
                        <div className="flex flex-col items-center justify-end  relative h-full pb-4">
                            <Placeholder header={t("friend.AddFirstExpense")}/>
                            <Arrow className="rotate-[150deg] "/>
                        </div>
                }
            </Main>
        </div>
    );
}

export default function FriendPageRoute() {
    return (
        <SearchParamsBoundary>
            <FriendPage/>
        </SearchParamsBoundary>
    );
}
