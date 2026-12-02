/**
 * Lets the command palette select a node in the skills tree (02 — Parse), even when the tree
 * isn't on screen yet (picking a skill from a project page navigates home first).
 * The request is kept until the tree reads it on mount; if it's already mounted, the event
 * reaches it right away.
 */
const EVENT = "rz:select-skill";
let pending: string | null = null;

export function requestSkill(id: string) {
  pending = id;
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: id }));
}

/** Call from the tree: gets the pending request now, then every later one. */
export function onSkillRequest(handler: (id: string) => void): () => void {
  const take = () => {
    if (pending === null) return;
    const id = pending;
    pending = null;
    handler(id);
  };
  take();
  window.addEventListener(EVENT, take);
  return () => window.removeEventListener(EVENT, take);
}
