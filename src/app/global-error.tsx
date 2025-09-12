'use client';

import {useEffect} from "react";

export default function GlobalError({error, reset}: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error("[GlobalError]", error);
        fetch("/api/metrics", {
            method: "POST",
            body: JSON.stringify({type: "global_error", message: error.message, digest: error.digest})
        }).catch(() => {
        });
    }, [error]);

    return (
        <html>
        <body>
        <div className="p-6">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="mb-4">{error.message}</p>
            <button onClick={() => reset()} className="px-3 py-2 bg-black text-white rounded">Try again</button>
        </div>
        </body>
        </html>
    );
}
