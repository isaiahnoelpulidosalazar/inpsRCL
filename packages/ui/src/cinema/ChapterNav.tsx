import { forwardRef, useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  isCinemaBrowser,
  joinCinemaClasses,
  observeCinemaIntersection,
  resolveEffectiveMotionMode,
  resolveScrollRootElement,
} from './engine';
import type { CinemaChapterNavProps } from './types';

/**
 * Accessible scrollspy navigation landmark (`<nav>`) tracking active chapters via the shared
 * `IntersectionObserver` pool and honoring reduced-motion preferences on anchor scrolling.
 */
export const ChapterNav = forwardRef<HTMLElement, CinemaChapterNavProps>(function ChapterNav(
  {
    items,
    orientation = 'horizontal',
    scrollContainer,
    reducedMotion = 'auto',
    rootMargin = '-20% 0px -55% 0px',
    label = 'Chapter navigation',
    onActiveChapterChange,
    className,
    ...rest
  },
  forwardedRef
) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const activeIdRef = useRef(activeId);
  const onChangeRef = useRef(onActiveChapterChange);

  useEffect(() => {
    activeIdRef.current = activeId;
    onChangeRef.current = onActiveChapterChange;
  });

  useEffect(() => {
    if (!isCinemaBrowser() || items.length === 0) {
      return undefined;
    }

    const rootEl = resolveScrollRootElement(scrollContainer);
    const unsubscribers: Array<() => void> = [];

    for (const item of items) {
      const target = document.getElementById(item.id);
      if (!target) {
        continue;
      }
      const unsub = observeCinemaIntersection(
        target,
        { threshold: 0, rootMargin, root: rootEl },
        (entry) => {
          if (entry.isIntersecting && activeIdRef.current !== item.id) {
            activeIdRef.current = item.id;
            setActiveId(item.id);
            onChangeRef.current?.(item.id);
          }
        }
      );
      unsubscribers.push(unsub);
    }

    return () => {
      for (const unsub of unsubscribers) {
        unsub();
      }
    };
  }, [items, rootMargin, scrollContainer]);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!isCinemaBrowser()) {
      return;
    }
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    event.preventDefault();
    const effectiveMotion = resolveEffectiveMotionMode(reducedMotion, event.currentTarget);
    const behavior: ScrollBehavior = effectiveMotion === 'full' ? 'smooth' : 'auto';
    target.scrollIntoView({ behavior, block: 'start', inline: 'start' });
    activeIdRef.current = id;
    setActiveId(id);
    onChangeRef.current?.(id);
  };

  return (
    <nav
      ref={forwardedRef}
      aria-label={label}
      className={joinCinemaClasses('inpsrcl-cinema-nav', className)}
      data-inpsrcl-cinema="chapter-nav"
      data-orientation={orientation}
      {...rest}
    >
      <ul className="inpsrcl-cinema-nav__list">
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <li key={item.id} className="inpsrcl-cinema-nav__item">
              <a
                href={item.href ?? `#${item.id}`}
                className="inpsrcl-cinema-nav__link"
                aria-current={isActive ? 'location' : undefined}
                data-active={isActive ? 'true' : 'false'}
                onClick={(event) => handleLinkClick(event, item.id)}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
});

ChapterNav.displayName = 'ChapterNav';
