import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';

/** Architectural Optical Prism Mark for CareerLens AI */
export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        fill="#070708"
        stroke="rgba(244,242,236,0.22)"
        strokeWidth="1"
      />
      <polygon
        points="16,6 26,24.5 6,24.5"
        fill="none"
        stroke="#F4F2EC"
        strokeWidth="1.7"
        strokeLinejoin="miter"
      />
      <line x1="16" y1="6" x2="26.5" y2="17" stroke="#FF4F17" strokeWidth="2.1" />
      <line x1="5" y1="18.5" x2="12.2" y2="14.5" stroke="#F4F2EC" strokeWidth="1.2" opacity="0.6" />
    </svg>
  );
}

/** Smooth tabular numeric counter respecting reduced motion */
export function AnimatedCounter({
  value,
  suffix = '',
  decimals = 0,
  className = '',
}: {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const duration = 760;
    const start = performance.now();
    const from = 0;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(from + (value - from) * eased);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    <span className={`tabular-nums ${className}`}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/** Editorial scroll-triggered reveal (compositor transform + opacity only) */
export function RevealSection({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Architectural hairline surface with subtle pointer spotlight */
export function SpotlightCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };
  return (
    <div
      onMouseMove={onMove}
      className={`spotlight-surface border border-black/10 bg-white transition-colors duration-200 dark:border-white/10 dark:bg-[#0E0F11] ${className}`}
    >
      {children}
    </div>
  );
}

/** Precision editorial section header with natural human index numbering */
export function SectionHeading({
  index,
  title,
  subtitle,
  action,
}: {
  index?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-black/10 pb-5 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {index && (
          <p className="font-mono text-xs tabular-nums tracking-wider text-[#D93800] dark:text-[#FF4F17]">
            {index}
          </p>
        )}
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-3xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-sm leading-relaxed text-[#585A60] dark:text-[#92959C]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Resilient editorial image with fallback surface */
export function EditorialImage({
  src,
  alt,
  className = '',
  containerClassName = '',
}: {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#141518] ${containerClassName}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${className}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#121316] p-6 text-center">
          <div className="space-y-2">
            <BrandMark className="mx-auto h-8 w-8" />
            <p className="text-xs text-[#92959C]">{alt}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Gentle magnetic CTA button for desktop */
export function MagneticButton({
  children,
  onClick,
  className = '',
  disabled = false,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (reduced || disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.1;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.14;
    setOffset({ x, y });
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

/** Subtle architectural signal canvas (monochrome chalk + vermilion links, zero neon) */
export function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas || window.innerWidth < 768) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = () => canvas.offsetWidth;
    const h = () => canvas.offsetHeight;
    const nodes = Array.from({ length: 24 }, (_, idx) => ({
      x: Math.random() * w(),
      y: Math.random() * h(),
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: idx % 6 === 0 ? 2 : 1.1,
      accent: idx % 6 === 0,
    }));

    const draw = () => {
      const cw = w();
      const ch = h();
      ctx.clearRect(0, 0, cw, ch);
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > cw) n.vx *= -1;
        if (n.y < 0 || n.y > ch) n.vy *= -1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.accent ? 'rgba(255, 79, 23, 0.55)' : 'rgba(244, 242, 236, 0.22)';
        ctx.fill();
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            const isHot = nodes[i].accent || nodes[j].accent;
            ctx.strokeStyle = isHot
              ? `rgba(255, 79, 23, ${(1 - dist / 130) * 0.16})`
              : `rgba(244, 242, 236, ${(1 - dist / 130) * 0.08})`;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
    />
  );
}

/** Safe React Markdown renderer (zero dangerouslySetInnerHTML) */
export function SafeMarkdown({ text }: { text: string }) {
  const renderInline = (line: string): ReactNode[] => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="border border-black/10 bg-black/[0.04] px-1.5 py-0.5 font-mono text-[12px] text-[#D93800] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#FF784E]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={idx}>{part.slice(1, -1)}</em>;
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const nodes: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      nodes.push(
        <pre
          key={`code-${i}`}
          className="overflow-x-auto border border-white/10 bg-[#0A0B0D] p-3.5 font-mono text-xs text-[#F4F2EC]"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h4 key={`h4-${i}`} className="pt-1 font-display text-sm font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h3 key={`h3-${i}`} className="pt-1 font-display text-base font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1.5 pl-5 marker:text-[#FF4F17]">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('## ') &&
      !/^[-*]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    nodes.push(<p key={`p-${i}`}>{renderInline(paraLines.join(' '))}</p>);
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#383A40] dark:text-[#C5C7CD]">
      {nodes}
    </div>
  );
}

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'error';
}

export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => onDismiss(t.id)}
            className={`pointer-events-auto flex items-center gap-3 border px-4 py-3 text-left text-xs font-medium shadow-xl backdrop-blur-md ${
              t.tone === 'error'
                ? 'border-red-500/40 bg-[#1A0D0D]/95 text-red-100'
                : t.tone === 'success'
                  ? 'border-[#FF4F17]/40 bg-[#0E0F11]/95 text-[#F4F2EC]'
                  : 'border-white/15 bg-[#0E0F11]/95 text-[#F4F2EC]'
            }`}
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF4F17]">
              {t.tone === 'error' ? 'Err' : t.tone === 'success' ? 'Done' : 'Note'}
            </span>
            <span>{t.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
