import type {Metadata} from "next";
import {Geist, Geist_Mono} from "next/font/google";
import "./globals.css";
import Vitals from "./components/Vitals";
import ClientErrorBoundary from "./components/ClientErrorBoundary";
import QueryProvider from "./providers/QueryProvider";
import {ThemeProvider} from "./providers/ThemeProvider";
import {AttributeStateProvider} from "./providers/AttributeStateProvider";
import {FilterStateProvider} from "./providers/FilterStateProvider";
import {Toaster} from "sonner";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Trustana Product Explorer",
    description: "View and filter products. Save & share filters with team members",
};

export default function RootLayout({children}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <Vitals/>
            <QueryProvider>
                <AttributeStateProvider>
                    <FilterStateProvider>
                        <ClientErrorBoundary>
                            {children}
                        </ClientErrorBoundary>
                    </FilterStateProvider>
                </AttributeStateProvider>
                <Toaster
                    position="top-right"
                    expand={false}
                    richColors
                    closeButton
                    toastOptions={{
                        duration: 5000,
                        style: {
                            fontSize: '14px',
                        },
                    }}
                />
            </QueryProvider>
        </ThemeProvider>
        </body>
        </html>
    );
}
