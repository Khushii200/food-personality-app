/**
 * /qr: poster QR code generator (for organisers, not students).
 * Refuses localhost, private-network and temporary tunnel URLs so a poster
 * can never point somewhere students can't reach.
 */
import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Mascot } from '../mascots/Mascot';
import './QRCodeGenerator.css';

const PRINT_SIZE = 3000; // px. Crisp at ~25 cm on an A3/A4 poster at 300 dpi.

export function validatePublicUrl(raw: string): { ok: true; url: string } | { ok: false; reason: string } {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'Enter a full web address starting with https://' };
  }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== 'https:') return { ok: false, reason: 'Use an https:// address so phones open it safely.' };
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '0.0.0.0' || host === '[::1]')
    return { ok: false, reason: 'That is a local development address. Students’ phones can’t open it.' };
  if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
    return { ok: false, reason: 'That is a private network address. Use your public deployment URL.' };
  if (/(ngrok|trycloudflare\.com|loca\.lt|localtunnel|serveo|githubpreview|csb\.app|stackblitz)/.test(host))
    return { ok: false, reason: 'That looks like a temporary tunnel/preview URL. It will stop working. Use the final public URL.' };
  if (host.endsWith('.vercel.app') && host.includes('-git-'))
    return { ok: false, reason: 'That looks like a Vercel preview deployment. Use the production domain instead.' };
  return { ok: true, url: u.toString() };
}

export default function QRCodeGenerator() {
  const initial = import.meta.env.VITE_PUBLIC_URL || (validatePublicUrl(window.location.origin).ok ? window.location.origin : '');
  const [input, setInput] = useState<string>(initial);
  const [svg, setSvg] = useState('');
  const check = useMemo(() => validatePublicUrl(input), [input]);

  useEffect(() => {
    document.title = 'QR code generator · Mess Personality';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (!check.ok) {
      setSvg('');
      return;
    }
    QRCode.toString(check.url, { type: 'svg', errorCorrectionLevel: 'H', margin: 4, color: { dark: '#49352B', light: '#FFFFFF' } }).then(setSvg);
  }, [check]);

  async function downloadPng() {
    if (!check.ok) return;
    const dataUrl = await QRCode.toDataURL(check.url, {
      errorCorrectionLevel: 'H',
      margin: 4,
      width: PRINT_SIZE,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    trigger(dataUrl, 'mess-personality-qr-print.png');
  }

  async function downloadSvg() {
    if (!check.ok) return;
    const s = await QRCode.toString(check.url, { type: 'svg', errorCorrectionLevel: 'H', margin: 4, color: { dark: '#000000', light: '#FFFFFF' } });
    const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    trigger(url, 'mess-personality-qr.svg');
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function trigger(href: string, name: string) {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <main className="screen qr">
      <div className="qr__head">
        <div className="qr__mascot">
          <Mascot id="copycat" pose="happy" motion="bob" decorative />
        </div>
        <div>
          <p className="eyebrow">Organiser tool</p>
          <h1>Poster QR code</h1>
        </div>
      </div>
      <div className="card qr__card">
        <label htmlFor="qr-url" className="qr__label">
          Final public URL of the quiz
        </label>
        <input
          id="qr-url"
          className="qr__input"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://your-quiz.vercel.app"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-describedby="qr-status"
          aria-invalid={!check.ok}
        />
        <p id="qr-status" className={`qr__status ${check.ok ? 'is-ok' : 'is-bad'}`} role="status">
          {check.ok ? `✓ Ready. The QR opens ${check.url}` : input ? `✗ ${check.reason}` : 'Paste the URL students should land on.'}
        </p>

        <div className="qr__preview" aria-label={check.ok ? `QR code for ${check.url}` : 'No QR code yet'} role="img">
          {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <span>Your QR code will appear here</span>}
        </div>

        <div className="qr__actions">
          <button type="button" className="btn btn--primary btn--block" onClick={downloadPng} disabled={!check.ok}>
            Download print PNG ({PRINT_SIZE}px)
          </button>
          <button type="button" className="btn btn--ghost btn--block btn--small" onClick={downloadSvg} disabled={!check.ok}>
            Download SVG (infinitely sharp)
          </button>
        </div>
        <ul className="qr__tips">
          <li>Scan the downloaded file with 2–3 different phones before printing.</li>
          <li>Print it at least 3 × 3 cm (bigger is better on posters seen from a distance).</li>
          <li>Keep the white border around the code. Scanners need it.</li>
          <li>Posters go in permitted spaces <strong>outside</strong> the mess only.</li>
        </ul>
      </div>
    </main>
  );
}
