import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import useAccessibleDialog from "../../bod-tools/useAccessibleDialog";
import { headingReveal } from "../homeMotion";
import { EMBED_URL, REEL_URL, SECTION_ID, sectionDetails } from "./charterDayData";
import "../../../styles/components/charter-day.css";

function InstagramIcon() {
  return (
    <svg className="charter-day__ig" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
    </svg>
  );
}

// The Instagram player only loads once someone chooses to watch.
function FilmDialog({ onClose }) {
  const dialogRef = useAccessibleDialog({ open: true, onClose });

  return createPortal(
    <div className="charter-film" onClick={onClose}>
      <div
        ref={dialogRef}
        className="charter-film__panel"
        role="dialog"
        aria-modal="true"
        aria-label="VOX 2026 installation film"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="charter-film__close" aria-label="Close the film" onClick={onClose}>×</button>
        <iframe
          className="charter-film__player"
          src={EMBED_URL}
          title="VOX 2026 installation film on Instagram"
          allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
          allowFullScreen
          loading="eager"
        />
        <div className="charter-film__side">
          <a className="charter-day__button charter-day__button--red" href={REEL_URL} target="_blank" rel="noreferrer">
            <InstagramIcon />Open on Instagram
          </a>
          <p>If the video doesn't play here, this opens it in the Instagram app.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function CharterDaySection() {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);

  return (
    <section className="charter-day" id={SECTION_ID} aria-labelledby="charter-day-title">
      <div className="charter-day__photo" aria-hidden="true" />
      <div className="charter-day__scan" aria-hidden="true" />
      <motion.div
        className="charter-day__inner"
        initial={reduceMotion ? false : "hidden"}
        whileInView={reduceMotion ? undefined : "visible"}
        viewport={{ once: true, amount: 0.2 }}
        variants={headingReveal}
      >
        <span className="charter-day__onair"><i aria-hidden="true" />On Air</span>
        <h2 id="charter-day-title" className="charter-day__title">{sectionDetails.title}</h2>
        <p className="charter-day__subtitle">{sectionDetails.subtitle}</p>
        <p className="charter-day__lede">{sectionDetails.lede}</p>
        <button type="button" className="charter-day__play" aria-label="Play the film" onClick={() => setOpen(true)}>
          <i aria-hidden="true" />
        </button>
        <div className="charter-day__actions">
          <button type="button" className="charter-day__button charter-day__button--red" onClick={() => setOpen(true)}>Watch the film</button>
          <a className="charter-day__button charter-day__button--ghost" href={REEL_URL} target="_blank" rel="noreferrer">
            <InstagramIcon />Open on Instagram
          </a>
        </div>
      </motion.div>
      {open ? <FilmDialog onClose={() => setOpen(false)} /> : null}
    </section>
  );
}
