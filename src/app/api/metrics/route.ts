import {NextRequest, NextResponse} from "next/server";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        console.info("[metrics]", body);
        return NextResponse.json({ok: true});
    } catch (e) {
        console.error("[metrics] failed", e);
        return NextResponse.json({ok: false}, {status: 400});
    }
}
