import type { Personality } from '../quiz/personalities';

/** The written part of a result: description, behaviour, superpower and challenge. */
export function PersonalityCard({ personality }: { personality: Personality }) {
  return (
    <div className="pcard">
      <section className="card pcard__about">
        <p className="pcard__desc">“{personality.description}”</p>
        <p className="pcard__behaviour">{personality.behaviour}</p>
        <p className="pcard__super">
          <span className="pcard__super-tag">Superpower</span> {personality.superpower}
        </p>
      </section>

      <section className="pcard__challenge" aria-labelledby="challenge-title">
        <div className="pcard__challenge-head">
          <span className="pcard__challenge-icon" aria-hidden="true">🎯</span>
          <h2 id="challenge-title">Your next-meal challenge</h2>
        </div>
        <p className="pcard__challenge-text">{personality.challenge}</p>
        <p className="pcard__mantra">
          <span aria-hidden="true">✦</span> {personality.mantra}
        </p>
      </section>
    </div>
  );
}
