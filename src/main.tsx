// Repro: Tab off the last element of a non-modal, portaled overlay inside a shadow root.
// Expected (and what happens outside a shadow root): focus moves to the element after the trigger.
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { FocusScope, useOverlay } from 'react-aria';
import { enableShadowDOM } from 'react-stately/private/flags/flags';

const params = new URLSearchParams(location.search);
const inShadow = params.get('shadow') === '1';

// useOverlay + FocusScope with restoreFocus, portaled to a container next to the app (as UNSAFE_PortalProvider would)
function HooksPanel({ onClose, container }: { onClose: () => void; container: Element }) {
  const ref = useRef<HTMLDivElement>(null);
  const { overlayProps } = useOverlay({ isOpen: true, onClose, isDismissable: true, shouldCloseOnBlur: true }, ref);
  return createPortal(
    <FocusScope restoreFocus autoFocus>
      <div {...overlayProps} ref={ref} role="dialog" aria-label="panel">
        <button id="first">First in panel</button>
        <button id="last">Last in panel</button>
      </div>
    </FocusScope>,
    container
  );
}
function HooksDemo({ container }: { container: Element }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button id="before">Before trigger</button>
      <button id="trigger" onClick={() => setIsOpen(open => !open)}>Open</button>
      <button id="after">After trigger</button>
      {isOpen && <HooksPanel container={container} onClose={() => setIsOpen(false)} />}
    </>
  );
}

const host = document.getElementById('root') as HTMLElement;
const parent: Element | ShadowRoot = inShadow ? host.attachShadow({ mode: 'open' }) : host;
if (inShadow) enableShadowDOM();
const mount = document.createElement('div');
const portal = document.createElement('div');
parent.append(mount, portal);
createRoot(mount).render(<HooksDemo container={portal} />);
