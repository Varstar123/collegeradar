'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import slides from '@/lib/hero-slides.json';

export default function HeroCarousel({ onKeam }: { onKeam: () => void }) {
  const [{ active, previous }, setSlide] = useState({ active: 0, previous: null as number | null });
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const touchStart = useRef<number | null>(null);
  const current = slides[active];

  useEffect(() => {
    const onVisibilityChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    onVisibilityChange();
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (focused || !visible || slides.length < 2) return;
    const timer = window.setTimeout(() => {
      setSlide(state => ({ previous: state.active, active: (state.active + 1) % slides.length }));
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [active, focused, visible]);

  function move(direction: number) {
    setSlide(state => ({ previous: state.active, active: (state.active + direction + slides.length) % slides.length }));
  }

  if (!current) return <section className="question-hero"><h1>Explore colleges</h1><a className="button" href="#colleges">Explore colleges</a></section>;

  // Keep the outgoing slide for the crossfade and preload only the next banner.
  const displayed = [...new Set([previous, active, (active + 1) % slides.length])].filter((index): index is number => index !== null);

  return <section className="question-hero" aria-label="Your questions, our starting point" aria-roledescription="carousel"
    onFocusCapture={event => { if (event.target.matches(':focus-visible')) setFocused(true); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    }}>
    <h1 className="sr-only">CollegeRadar: find your next step after Plus Two</h1>
    <div className="question-hero__art" role="group" aria-roledescription="slide" aria-label={`${active + 1} of ${slides.length}`}
      onPointerDown={event => { if (event.pointerType === 'touch') touchStart.current = event.clientX; }}
      onPointerUp={event => {
        if (event.pointerType === 'touch' && touchStart.current !== null) {
          const distance = event.clientX - touchStart.current;
          if (Math.abs(distance) > 50) move(distance < 0 ? 1 : -1);
        }
        touchStart.current = null;
      }} onPointerCancel={() => { touchStart.current = null; }}>
      {displayed.map(index => <div key={slides[index].src}
        className={`question-hero__slide ${index === active ? 'is-active' : index === previous ? 'is-previous' : 'is-next'}`}
        aria-hidden={index !== active} inert={index !== active}>
        <Image src={slides[index].src} alt={index === active ? current.alt : ''}
          fill sizes="(max-width: 1360px) 90vw, 1224px" quality={75}
          preload={index === 0 && active === 0} loading={index === 0 && active === 0 ? undefined : 'eager'}
          onError={() => { if (index === active) setFailed(current.src); }}
          className="question-hero__image" />
        {index === active && failed === current.src && <div className="question-hero__fallback" lang="ml"><p>{current.alt}</p></div>}
        <div className="question-hero__actions">
          <a className="button" href="#colleges">Explore colleges <span aria-hidden="true">&#8599;</span></a>
          <button className="outline" onClick={onKeam}>KEAM guide</button>
        </div>
      </div>)}
      {slides.length > 1 && <div className="question-hero__arrows" aria-label="Banner controls">
        <button className="question-hero__control question-hero__prev" aria-label="Previous banner" onPointerDown={event => { if (event.pointerType === 'mouse') event.preventDefault(); }} onClick={() => move(-1)}><span aria-hidden="true">v</span></button>
        <button className="question-hero__control question-hero__next" aria-label="Next banner" onPointerDown={event => { if (event.pointerType === 'mouse') event.preventDefault(); }} onClick={() => move(1)}><span aria-hidden="true">v</span></button>
      </div>}
    </div>
  </section>;
}
