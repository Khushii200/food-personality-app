/**
 * Printable A4 campus poster: /poster
 * Open it, then Print → A4, margins "None", background graphics ON.
 * The QR always encodes the public URL (VITE_PUBLIC_URL), never localhost.
 */
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Mascot } from '../mascots/Mascot';
import { validatePublicUrl } from './QRCodeGenerator';
import type { PersonalityId } from '../quiz/personalities';
import './Poster.css';

const CREW: { id: PersonalityId; name: string; pose: 'main' | 'happy' }[] = [
  { id: 'optimist', name: 'Optimist', pose: 'happy' },
  { id: 'foodCollector', name: 'Food Collector', pose: 'main' },
  { id: 'copycat', name: 'Copycat', pose: 'main' },
  { id: 'overestimator', name: 'Overestimator', pose: 'main' },
  { id: 'experimentalist', name: 'Experimentalist', pose: 'happy' },
];

function publicUrl() {
  const fromEnv = import.meta.env.VITE_PUBLIC_URL;
  if (fromEnv) return validatePublicUrl(fromEnv);
  return validatePublicUrl(window.location.origin + import.meta.env.BASE_URL);
}

export default function Poster() {
  const check = publicUrl();
  const [svg, setSvg] = useState('');

  useEffect(() => {
    document.title = 'Poster · Which Mess Personality Are You?';
    if (!check.ok) return;
    QRCode.toString(check.url, {
      type: 'svg',
      errorCorrectionLevel: 'Q',
      margin: 0,
      color: { dark: '#2B1E17', light: '#FFFFFF' },
    }).then(setSvg);
  }, [check.ok, check.ok ? check.url : '']);

  if (!check.ok) {
    return (
      <main className="poster-error">
        <h1>Can't make the poster yet</h1>
        <p>{check.reason}</p>
        <p>Set VITE_PUBLIC_URL to the live https address and rebuild.</p>
      </main>
    );
  }

  const shortUrl = check.url.replace(/^https:\/\//, '').replace(/\/$/, '');

  return (
    <>
      <div className="poster-toolbar">
        <button type="button" className="btn btn--primary" onClick={() => window.print()}>
          Print poster
        </button>
        <span>A4 · margins: None · background graphics: on</span>
      </div>

      <article className="poster" aria-label="Campus poster">
        <div className="poster__dots" aria-hidden="true" />

        <p className="poster__eyebrow">A 1-minute mess quiz</p>
        <h1 className="poster__title">
          Which <span className="poster__hl">mess personality</span> are you?
        </h1>
        <p className="poster__lede">Your plate says more about you than you think.</p>

        <ul className="poster__crew">
          {CREW.map((c) => (
            <li key={c.id} className={`poster__m poster__m--${c.id}`}>
              <Mascot id={c.id} pose={c.pose} motion="none" decorative />
              <span>{c.name}</span>
            </li>
          ))}
        </ul>

        <ul className="poster__stats" aria-label="About the quiz">
          <li><b>5</b> personalities</li>
          <li><b>8</b> quick questions</li>
          <li><b>1</b> plate that's totally you</li>
        </ul>

        <div className="poster__scan">
          <div className="poster__qr-wrap">
            <div className="poster__qr" role="img" aria-label={`QR code for ${check.url}`} dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <div className="poster__scan-copy">
            <p className="poster__scan-title">Scan to<br />find out!</p>
            <ul className="poster__facts">
              <li><span aria-hidden="true">⏱️</span> Takes 1–2 minutes</li>
              <li><span aria-hidden="true">🙈</span> 100% anonymous</li>
              <li><span aria-hidden="true">✨</span> No right or wrong answers</li>
            </ul>
            <p className="poster__url">{shortUrl}</p>
          </div>
        </div>

        <footer className="poster__foot">
          <strong>Less waste, one plate at a time.</strong> A Behaviour Design project at FLAME University.
        </footer>
      </article>
    </>
  );
}
