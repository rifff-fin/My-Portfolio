import React, { useEffect, useRef, useState } from "react";

/**
 * A muted, looping screen recording. It plays only while `play` is true and otherwise shows
 * its poster; nothing downloads until it first plays (preload="none"), and the poster only once
 * the video is within a screen or so of view. With motion off the
 * callers pass play={false}, and `controls` lets the visitor start it themselves.
 */
export default function Clip({ src, poster, play, label, className, controls = false, muted = true }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = muted; // autoplay is only allowed muted; sound comes on after a click
    if (play) {
      v.play()?.catch(() => {}); // interrupted by a pause, or blocked: the poster stays
    } else {
      v.pause();
    }
  }, [play, muted]);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={near || play ? poster : undefined}
      muted
      loop
      playsInline
      preload="none"
      controls={controls}
      disablePictureInPicture
      aria-label={label}
    />
  );
}
