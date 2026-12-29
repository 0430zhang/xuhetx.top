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
    // Keep the original keys so deployments continue the existing counters.
    const monthKey = `month:${year}-${month}`;
    const v2MonthKey = `v2:month:${year}-${month}`;
    const day = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    const dayKey = `v2:day:${day}`;

    const [totalValue, monthValue, dayValue, v2TotalValue, v2MonthValue] = await Promise.all([
        env.COUNTER_KV.get('total'),
        env.COUNTER_KV.get(monthKey),
        env.COUNTER_KV.get(dayKey),
        env.COUNTER_KV.get('v2:total'),
        env.COUNTER_KV.get(v2MonthKey),
    ]);
    const total = Math.max(Number.parseInt(totalValue || '0', 10), Number.parseInt(v2TotalValue || '0', 10)) + 1;
    const monthCount = Math.max(Number.parseInt(monthValue || '0', 10), Number.parseInt(v2MonthValue || '0', 10)) + 1;
    const dayCount = Number.parseInt(dayValue || '0', 10) + 1;

    await Promise.all([
        env.COUNTER_KV.put('total', String(total)),
        env.COUNTER_KV.put(monthKey, String(monthCount)),
        env.COUNTER_KV.put('v2:total', String(total)),
        env.COUNTER_KV.put(v2MonthKey, String(monthCount)),
        env.COUNTER_KV.put(dayKey, String(dayCount)),
    ]);

    return Response.json({ total, month_count: monthCount }, { headers });
}
