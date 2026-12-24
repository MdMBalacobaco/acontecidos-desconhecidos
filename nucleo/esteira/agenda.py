"""Sugestão de horários. Só planeja: não agenda, não publica. Cada canal tem a própria fila."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
SP = ZoneInfo('America/Sao_Paulo')


def janelas(horas, n, ocupadas=(), desde=None, por_dia=1):
    """Próximas n janelas livres. ocupadas: datas já usadas (com fuso)."""
    t = (desde or datetime.now(timezone.utc)).astimezone(SP); usadas = {}; out = []
    for o in ocupadas: o = o.astimezone(SP); usadas.setdefault(o.date(), []).append(o.strftime('%H:%M'))
    d = t.date()
    for _ in range(400):
        for h in sorted(horas):
            x = datetime(d.year, d.month, d.day, *map(int, h.split(':')), tzinfo=SP); u = usadas.setdefault(d, [])
            if x > t and len(u) < por_dia and h not in u: u.append(h); out.append(dict(local=x.isoformat(), utc=x.astimezone(timezone.utc).isoformat()))
            if len(out) == n: return out
        d += timedelta(days=1)
    return out


def fila(canais, desde=None):
    """canais: {canal: {horas, por_dia, prontos: [episódios], ocupadas}}. Um canal vazio não puxa episódio de outro."""
    return {c: [dict(episodio=e, **j) for e, j in zip(x['prontos'], janelas(x['horas'], len(x['prontos']), x.get('ocupadas', ()), desde, x.get('por_dia', 1)))] for c, x in canais.items()}
