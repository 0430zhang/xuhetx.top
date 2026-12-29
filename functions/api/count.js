export async function onRequestGet({ env }) {
    const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
    };

    if (!env.COUNTER_KV) {
        return Response.json({ error: 'COUNTER_KV is not configured' }, { status: 503, headers });
    }

    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
    }).formatToParts(now);
    const year = parts.find((part) => part.type === 'year')?.value;
    const month = parts.find((part) => part.type === 'month')?.value;
    // v2 starts a clean series without deleting any existing KV data.
    const monthKey = `v2:month:${year}-${month}`;
    const day = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    const dayKey = `v2:day:${day}`;

    const [totalValue, monthValue, dayValue] = await Promise.all([
        env.COUNTER_KV.get('v2:total'),
        env.COUNTER_KV.get(monthKey),
        env.COUNTER_KV.get(dayKey),
    ]);
    const total = Number.parseInt(totalValue || '0', 10) + 1;
    const monthCount = Number.parseInt(monthValue || '0', 10) + 1;
    const dayCount = Number.parseInt(dayValue || '0', 10) + 1;

    await Promise.all([
        env.COUNTER_KV.put('v2:total', String(total)),
        env.COUNTER_KV.put(monthKey, String(monthCount)),
        env.COUNTER_KV.put(dayKey, String(dayCount)),
    ]);

    return Response.json({ total, month_count: monthCount }, { headers });
}
