import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { cardReveal, headingReveal, staggerContainer } from "../homeMotion";
import { SECTION_ID, calendarFile, countdownFor, hostClubs, sectionDetails } from "./dsmoData";
import "../../../styles/components/dsmo.css";

const HOUR_MS = 3_600_000;

function PitchLines() {
  return (
    <svg className="dsmo__pitch" viewBox="0 0 1280 700" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke">
        <rect x="30" y="30" width="1220" height="640" />
        <line x1="640" y1="30" x2="640" y2="670" />
        <ellipse cx="640" cy="350" rx="110" ry="110" />
        <rect x="30" y="200" width="150" height="300" />
        <rect x="1100" y="200" width="150" height="300" />
      </g>
    </svg>
  );
}

export default function DsmoHostSection() {
  const reduceMotion = useReducedMotion();
  const [countdown, setCountdown] = useState(() => countdownFor());

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(countdownFor()), HOUR_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <motion.section
      className="dsmo"
      id={SECTION_ID}
      aria-labelledby="dsmo-title"
      initial={reduceMotion ? false : "hidden"}
      whileInView={reduceMotion ? undefined : "visible"}
      viewport={{ once: true, amount: 0.1 }}
      variants={staggerContainer}
    >
      <PitchLines />
      <div className="dsmo__inner">
        <motion.div className="dsmo__head" variants={reduceMotion ? undefined : headingReveal}>
          <p className="dsmo__eyebrow"><span aria-hidden="true" />{sectionDetails.eyebrow}<span className="dsmo__eyebrow-end" aria-hidden="true" /></p>
          <h2 id="dsmo-title" className="dsmo__title">{sectionDetails.title}</h2>
          <p className="dsmo__riy">{sectionDetails.riy}</p>

          <dl className="dsmo__board">
            <div className="dsmo__cell dsmo__cell--dates">
              <dt>Dates</dt>
              <dd>{sectionDetails.datesLabel}</dd>
            </div>
            {countdown ? (
              <div className="dsmo__cell">
                <dt>{countdown.key}</dt>
                <dd className="dsmo__gold">{countdown.value}</dd>
              </div>
            ) : null}
          </dl>
        </motion.div>

        <div className="dsmo__hosts">
          <h3 className="dsmo__outline">Host clubs</h3>
          <ol className="dsmo__clubs">
            {hostClubs.map((club, index) => (
              <motion.li
                key={club.name}
                className={club.isUs ? "dsmo__club dsmo__club--us" : "dsmo__club"}
                variants={reduceMotion ? undefined : cardReveal}
              >
                {club.isUs ? <span className="dsmo__tag">That's us</span> : null}
                <span className="dsmo__num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <strong>{club.name}</strong>
              </motion.li>
            ))}
          </ol>
        </div>

        <div className="dsmo__foot">
          <div className="dsmo__actions">
            <a className="dsmo__button dsmo__button--primary" href={calendarFile()} download="dsmo-2027.ics">Save the dates</a>
            <Link className="dsmo__button dsmo__button--ghost" to="/events">See upcoming events</Link>
          </div>
          <p className="dsmo__note">{sectionDetails.note}</p>
        </div>
      </div>
    </motion.section>
  );
}
