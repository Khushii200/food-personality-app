import { Mascot } from '../mascots/Mascot';
import { POSES } from '../mascots/characters';
import { PERSONALITY_LIST } from '../quiz/personalities';
import './MascotGallery.css';

/** /mascots: a reference sheet of every character in every pose. */
export default function MascotGallery() {
  return (
    <main className="screen screen--wide gallery">
      <h1>The Mess Personality family</h1>
      <p>Five characters × five poses. Main pose is used for the result reveal.</p>
      {PERSONALITY_LIST.map((p) => (
        <section key={p.id} className="gallery__row" style={{ ['--accent-soft' as string]: p.color.soft }}>
          <h2>{p.name}</h2>
          <div className="gallery__poses">
            {POSES.map((pose) => (
              <figure key={pose}>
                <Mascot id={p.id} pose={pose} motion={pose === 'celebrate' ? 'celebrate' : 'bob'} />
                <figcaption>{pose}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
