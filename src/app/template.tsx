import { ViewTransition, type ReactNode } from 'react';

/**
 * One page gives way to the next with a short fade (`.page` in globals.css)
 * instead of a cut. A template and not the layout, because a template is
 * made again on each navigation, which is what sets the fade off — a search,
 * a filter or a saved heart changes the page without replacing it, and must
 * not fade the whole of it. A browser that cannot do this simply cuts.
 */
export default function PageTemplate({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
