export async function onRequestGet({ env }) {
    const headers = {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
    };

    if (!env.COUNTER_KV) {
        return new Response(svg([], 'Statistics unavailable'), { status: 503, headers });
    }

    const listed = await env.COUNTER_KV.list({ prefix: 'v2:day:', limit: 1000 });
    const rows = await Promise.all(listed.keys.map(async ({ name }) => ({
        date: name.slice(7),
        count: Number.parseInt(await env.COUNTER_KV.get(name) || '0', 10),
    })));
    rows.sort((a, b) => a.date.localeCompare(b.date));
    return new Response(svg(rows.slice(-30), 'Daily visits · 最近 30 天访问量'), { headers });
}

function svg(rows, title) {
    const width = 900;
    const height = 360;
    const pad = { left: 58, right: 24, top: 54, bottom: 52 };
    const chartWidth = width - pad.left - pad.right;
    const chartHeight = height - pad.top - pad.bottom;
    const max = Math.max(1, ...rows.map((row) => row.count));
    const points = rows.map((row, index) => {
        const x = rows.length < 2 ? pad.left + chartWidth / 2 : pad.left + (index / (rows.length - 1)) * chartWidth;
        const y = pad.top + chartHeight - (row.count / max) * chartHeight;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const labels = rows.length ? `${rows[0].date}   →   ${rows.at(-1).date}` : '暂无访问记录';
    const area = points.length ? `${pad.left},${pad.top + chartHeight} ${points.join(' ')} ${width - pad.right},${pad.top + chartHeight}` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4fd1c5" stop-opacity=".42"/><stop offset="1" stop-color="#4fd1c5" stop-opacity=".03"/></linearGradient></defs><rect width="100%" height="100%" rx="18" fill="#07131a"/><text x="${pad.left}" y="32" fill="#f4f7f9" font-family="Arial,sans-serif" font-size="20" font-weight="700">${title}</text><line x1="${pad.left}" x2="${width - pad.right}" y1="${pad.top + chartHeight}" y2="${pad.top + chartHeight}" stroke="#29434d"/><text x="${pad.left}" y="${height - 18}" fill="#91a4ad" font-family="Arial,sans-serif" font-size="13">${labels}</text>${area ? `<polygon points="${area}" fill="url(#fill)"/><polyline points="${points.join(' ')}" fill="none" stroke="#4fd1c5" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`;
}
