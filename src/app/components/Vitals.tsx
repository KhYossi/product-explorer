'use client';

import {useEffect, useRef} from "react";

interface Metric {
    type: "FCP" | "LCP" | "CLS" | "LONG_TASK";
    value: number;
}

export default function Vitals() {
    const clsRef = useRef(0);

    useEffect(() => {
        const send = (metric: Metric) => {
            try {
                const payload = JSON.stringify(metric);
                if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
                    const ok = navigator.sendBeacon(
                        "/api/metrics",
                        new Blob([payload], {type: "application/json"})
                    );
                    if (ok) return;
                }
                fetch("/api/metrics", {method: "POST", body: payload, keepalive: true}).catch((err) => {
                    console.warn("Failed to send metric", err);
                });
            } catch (err) {
                console.warn("Error preparing metric", err);
            }
        };

        if (typeof PerformanceObserver === "undefined") return;

        const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                switch (entry.entryType) {
                    case "paint":
                        if (entry.name === "first-contentful-paint") {
                            send({type: "FCP", value: entry.startTime});
                        }
                        break;
                    case "largest-contentful-paint": {
                        // Send the latest LCP seen
                        send({type: "LCP", value: entry.startTime});
                        break;
                    }
                    case "layout-shift": {
                        const ls = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
                        if (!ls.hadRecentInput) {
                            clsRef.current += typeof ls.value === "number" ? ls.value : 0;
                            send({type: "CLS", value: clsRef.current});
                        }
                        break;
                    }
                    case "longtask": {
                        send({type: "LONG_TASK", value: entry.duration});
                        break;
                    }
                }
            }
        });

        try {
            observer.observe({type: "paint", buffered: true} as PerformanceObserverInit);
            observer.observe({type: "largest-contentful-paint", buffered: true} as PerformanceObserverInit);
            observer.observe({type: "layout-shift", buffered: true} as PerformanceObserverInit);
            observer.observe({type: "longtask", buffered: true} as PerformanceObserverInit);
        } catch (err) {
            console.warn("PerformanceObserver observe failed", err);
        }

        return () => {
            try {
                observer.disconnect();
            } catch (err) {
                console.warn("PerformanceObserver disconnect failed", err);
            }
        };
    }, []);

    return null;
}
