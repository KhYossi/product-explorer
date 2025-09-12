import type {Metadata} from "next";
import {Geist, Geist_Mono} from "next/font/google";
import "./globals.css";
import Vitals from "./components/Vitals";
import {ErrorBoundary} from "./components/ErrorBoundary";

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
        <html lang="en">
        <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
        <Vitals/>
        <div className="container mx-auto p-4">
            <ErrorBoundary>
                {children}
            </ErrorBoundary>
        </div>
        </body>
        </html>
    );
}
