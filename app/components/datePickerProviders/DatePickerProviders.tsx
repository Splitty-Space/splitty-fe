"use client";

import type {ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {LocalizationProvider} from "@mui/x-date-pickers/LocalizationProvider";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import {createTheme, ThemeProvider} from "@mui/material/styles";
import {getDateLocale} from "@/utils/getDateLocale";
import "dayjs/locale/ru";
import "dayjs/locale/uk";

const darkTheme = createTheme({palette: {mode: "dark"}});

export default function DatePickerProviders({children}: {children: ReactNode}) {
    const {i18n} = useTranslation();

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={getDateLocale(i18n.language)}>
            <ThemeProvider theme={darkTheme}>{children}</ThemeProvider>
        </LocalizationProvider>
    );
}
