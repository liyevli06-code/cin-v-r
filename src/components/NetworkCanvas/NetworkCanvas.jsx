import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../lib/gsap.js';
import { fmtMac } from '../../utils/netEngine.js';
import './NetworkCanvas.css';

export const CANVAS_W = 800;
export const CANVAS_H = 440;

function Icon({ type }) {
  if (type === 'switch') {
    return (
      <g>
        <rect x="-34" y="-16" width="68" height="32" rx="6" className="nc-body" />
        {[-24, -12, 0, 12, 24].map((x) => <rect key={x} x={x - 4} y="-5" width="8" height="10" rx="1.5" className="nc-port" />)}
      </g>
    );
  }
  if (type === 'router') {
    return (
      <g>
        <circle r="24" className="nc-body" />
        <path d="M-12 -4h20m-6 -6l6 6l-6 6M12 6h-20m6 -6l-6 6l6 6" className="nc-arrows" fill="none" />
      </g>
    );
  }
  return (
    <g>
      <rect x="-24" y="-20" width="48" height="32" rx="4" className="nc-body" />
      <rect x="-19" y="-15" width="38" height="22" rx="2" className="nc-screen" />
      <path d="M-12 18h24M0 12v6" className="nc-stand" />
    </g>
  );
}

/**
 * SVG şəbəkə kətanı. Cihazlar sürüklənə bilər (onMove verilibsə), paket GSAP ilə link boyunca hərəkət edir.
 * packet: { key, from, to, kind }  — key dəyişəndə animasiya başlayır.
 */
export default function NetworkCanvas({ topo, packet, activeId, selectedId, connectFrom, onSelect, onMove, onLinkClick, showLabels = true }) {
  const svgRef = useRef(null);
  const dotRef = useRef(null);
  const drag = useRef(null);
  const byId = (id) => topo.devices.find((d) => d.id === id);

  useEffect(() => {
    const dot = dotRef.current;
    if (!dot) return undefined;
    const a = packet && byId(packet.from);
    const b = packet && byId(packet.to);
    if (!a || !b) {
      gsap.set(dot, { autoAlpha: 0 });
      return undefined;
    }
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) {
        gsap.set(dot, { autoAlpha: 1, attr: { cx: b.x, cy: b.y } });
        return;
      }
      gsap.set(dot, { autoAlpha: 1, attr: { cx: a.x, cy: a.y } });
      gsap.to(dot, { attr: { cx: b.x, cy: b.y }, duration: 0.8, ease: 'power2.inOut', onComplete: () => gsap.to(dot, { autoAlpha: 0, duration: 0.25 }) });
    }, svgRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packet?.key]);

  const toSvg = (e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: Math.max(40, Math.min(CANVAS_W - 40, p.x)), y: Math.max(40, Math.min(CANVAS_H - 50, p.y)) };
  };

  const down = (e, d) => {
    onSelect?.(d.id);
    if (!onMove) return;
    drag.current = d.id;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* sintetik hadisə */ }
  };
  const move = (e) => {
    if (!drag.current) return;
    const p = toSvg(e);
    onMove(drag.current, Math.round(p.x), Math.round(p.y));
  };
  const up = () => {
    drag.current = null;
  };
  const keyMove = (e, d) => {
    if (!onMove) return;
    const step = e.shiftKey ? 30 : 10;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (delta) {
      e.preventDefault();
      onMove(d.id, Math.max(40, Math.min(CANVAS_W - 40, d.x + delta[0])), Math.max(40, Math.min(CANVAS_H - 50, d.y + delta[1])));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(d.id);
    }
  };

  const kindCls = packet?.kind === 'BCAST' ? 'bcast' : packet?.kind === 'ARP' ? 'arp' : 'data';

  return (
    <svg ref={svgRef} className="nc" viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`} role="img" aria-label="Şəbəkə topologiyası" onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
      {topo.links.map((l) => {
        const a = byId(l.a.dev);
        const b = byId(l.b.dev);
        if (!a || !b) return null;
        return (
          <g key={l.id} className={`nc-link ${onLinkClick ? 'clickable' : ''}`} onClick={() => onLinkClick?.(l.id)}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="nc-wire" />
            {onLinkClick && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="nc-hit" />}
            {showLabels && (
              <>
                <text x={a.x + (b.x - a.x) * 0.2} y={a.y + (b.y - a.y) * 0.2 - 4} className="nc-port-label" textAnchor="middle">{l.a.iface}</text>
                <text x={a.x + (b.x - a.x) * 0.8} y={a.y + (b.y - a.y) * 0.8 - 4} className="nc-port-label" textAnchor="middle">{l.b.iface}</text>
              </>
            )}
          </g>
        );
      })}
      {topo.devices.map((d) => (
        <g
          key={d.id}
          transform={`translate(${d.x} ${d.y})`}
          className={`nc-dev ${d.type} ${selectedId === d.id ? 'selected' : ''} ${activeId === d.id ? 'active' : ''} ${connectFrom === d.id ? 'connecting' : ''} ${onMove ? 'movable' : ''}`}
          onPointerDown={(e) => down(e, d)}
          onKeyDown={(e) => keyMove(e, d)}
          tabIndex={0}
          role="button"
          aria-label={`${d.name}${d.interfaces[0]?.ip ? `, ${d.interfaces[0].ip}` : ''}`}
        >
          <Icon type={d.type} />
          <text y="38" textAnchor="middle" className="nc-name">{d.name}</text>
          {d.type !== 'switch' && showLabels && d.interfaces[0] && (
            <>
              <text y="52" textAnchor="middle" className="nc-sub">{d.interfaces[0].ip}</text>
              <text y="64" textAnchor="middle" className="nc-sub mono">{fmtMac(d.interfaces[0].mac)}</text>
            </>
          )}
        </g>
      ))}
      <circle ref={dotRef} r="9" cx="0" cy="0" className={`nc-packet ${kindCls}`} opacity="0" />
    </svg>
  );
}
