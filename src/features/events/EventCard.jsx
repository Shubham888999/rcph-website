import { useId, useState } from "react";
import { formatEventDate } from "./eventModel";
import StoryLink from "../event-stories/StoryLink";
import { findStoryForEvent } from "../event-stories/eventStories";
import "../../styles/components/event-stories.css";

// Captions pasted from posts are long; show the first few lines until opened.
function isLongCaption(text) {
  return text.length > 160 || text.split("\n").length > 3;
}

function EventCaption({ text }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!text) return null;
  const long = isLongCaption(text);

  return (
    <>
      <p id={id} className={`event-card-react__description${long && !open ? " is-collapsed" : ""}`}>{text}</p>
      {long ? (
        <button type="button" className="event-card-react__more" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
    </>
  );
}

export default function EventCard({ event }) {
  return (
    <article className="event-card-react">
      <div>
        <p className="event-card-react__avenue">
          {event.avenues.length > 0 ? event.avenues.join(", ") : "Other"}
        </p>
        <h3>{event.name}</h3>
        <EventCaption text={event.description} />
        <StoryLink story={findStoryForEvent(event)} />
      </div>
      <time dateTime={event.date}>{formatEventDate(event)}</time>
    </article>
  );
}
