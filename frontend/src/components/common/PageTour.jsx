import { Tour } from 'antd';
import { useEffect, useState } from 'react';

export const START_TOUR_EVENT = 'rm:start-tour';

const HEADER_OFFSET = 84;
const POPUP_SPACE = 260;

function resolveTarget(target) {
  if (!target) return null;
  const selector = /^[.#[]/.test(target) ? target : `[data-tour="${target}"]`;
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

/** Large sections (maps, tables) are anchored by their header so the popup always fits below it. */
function resolveAnchor(target) {
  const el = resolveTarget(target);
  if (!el) return null;
  const maxHeight = window.innerHeight - HEADER_OFFSET - POPUP_SPACE;
  if (el.getBoundingClientRect().height <= maxHeight) return el;
  return el.querySelector('.ant-card-head') ?? el.firstElementChild ?? el;
}

/**
 * Guided walkthrough for a page. Opens on the first visit and whenever
 * the "Take a tour" button is clicked. Steps whose target is not on the
 * page (e.g. hidden on mobile) are skipped.
 */
export default function PageTour({ id, steps }) {
  const storageKey = `rm_tour_${id}`;
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const begin = () => {
      setCurrent(0);
      setOpen(true);
    };
    const timer = window.setTimeout(() => {
      if (!localStorage.getItem(storageKey)) begin();
    }, 900);
    window.addEventListener(START_TOUR_EVENT, begin);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(START_TOUR_EVENT, begin);
    };
  }, [storageKey]);

  const visible = open ? steps.filter((s) => !s.target || resolveTarget(s.target)) : [];
  const active = open && visible.length > 0;
  const step = visible[current];

  // Space at the bottom lets the last section scroll up under the header.
  useEffect(() => {
    if (!active) return undefined;
    document.body.classList.add('rm-tour-open');
    return () => document.body.classList.remove('rm-tour-open');
  }, [active]);

  // Bring the current step to the top of the viewport; the Tour only scrolls when its target is fully off-screen.
  useEffect(() => {
    if (!active || !step?.target) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const anchor = resolveAnchor(step.target);
      if (!anchor) return;
      const top = anchor.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, step]);

  // The Tour measures its target only on resize, so re-measure while the user scrolls.
  useEffect(() => {
    if (!active) return undefined;
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [active]);

  const close = () => {
    localStorage.setItem(storageKey, '1');
    setOpen(false);
  };

  return (
    <Tour
      open={active}
      current={current}
      onChange={setCurrent}
      onClose={close}
      onFinish={close}
      scrollIntoViewOptions={{ block: 'start', inline: 'nearest' }}
      steps={visible.map((s) => ({
        title: s.title,
        description: s.description,
        placement: s.target ? (s.placement ?? 'bottom') : undefined,
        target: s.target ? () => resolveAnchor(s.target) : null,
      }))}
      indicatorsRender={(curr, total) => `${curr + 1} / ${total}`}
    />
  );
}
