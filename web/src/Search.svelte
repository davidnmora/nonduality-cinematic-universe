<script lang="ts">
  import type { Snippet } from 'svelte';
  import Face from './Face.svelte';
  import { lifespan, type Dataset } from './lib/data';
  import type { Match, Part } from './lib/search';
  import type { StreamId } from './lib/streams';

  interface Props {
    data: Dataset;
    home: Map<string, StreamId>;
    results: Match[];
    /** Those the Men and Women boxes let through in this view. */
    shown: Set<string>;
    query: string;
    /** The person under the pointer or the arrow keys. */
    pointed: string | null;
    onchoose: (id: string) => void;
    placeholder?: string;
    /** Anything more at the foot of the menu. */
    foot?: Snippet;
  }
  let { data, home, results, shown, query = $bindable(), pointed = $bindable(), onchoose, placeholder = 'Find a person', foot }: Props = $props();

  const uid = $props.id();
  const faces = $derived(new Map(data.faces.map((f) => [f.person, f])));
  const typed = $derived(query.trim() !== '');
  let open = $state(false);
  let input: HTMLInputElement;

  function close() {
    open = false;
    pointed = null;
  }

  function choose(id: string) {
    close();
    query = '';
    onchoose(id);
    // On a touch screen the keyboard would cover the panel that opens.
    if (matchMedia('(pointer: coarse)').matches) input.blur();
  }

  function step(by: 1 | -1) {
    if (!results.length) return;
    const at = results.findIndex((r) => r.person.id === pointed);
    const next = at < 0 ? (by > 0 ? 0 : results.length - 1) : (at + by + results.length) % results.length;
    pointed = results[next].person.id;
    document.getElementById(`${uid}-${pointed}`)?.scrollIntoView({ block: 'nearest' });
  }

  function key(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (open) step(e.key === 'ArrowDown' ? 1 : -1);
      else open = true;
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      const id = pointed ?? (typed ? results[0]?.person.id : null);
      if (id) choose(id);
    } else if (e.key === 'Escape' && (open || query)) {
      // Handled here, so that it does not also close the panel.
      e.preventDefault();
      e.stopPropagation();
      if (open) close();
      else query = '';
    }
  }

  function shortcut(e: KeyboardEvent) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as Element).closest?.('input:not([type="checkbox"]), textarea, select, [contenteditable]')) return;
    e.preventDefault();
    input.focus();
    input.select();
  }

  function focus() {
    open = true;
    // Room for the menu above a phone's keyboard.
    if (matchMedia('(pointer: coarse)').matches) input.scrollIntoView({ block: 'start' });
  }

  /** Keeps the menu inside what is visible, also when a keyboard takes part of the screen. */
  function fit(menu: HTMLElement) {
    const seen = window.visualViewport;
    const measure = () => {
      const bottom = seen ? seen.offsetTop + seen.height : innerHeight;
      menu.style.maxHeight = `${Math.max(120, Math.min(440, bottom - menu.getBoundingClientRect().top - 12))}px`;
    };
    measure();
    seen?.addEventListener('resize', measure);
    seen?.addEventListener('scroll', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      seen?.removeEventListener('resize', measure);
      seen?.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure);
    };
  }
</script>

<svelte:window onkeydown={shortcut} />

{#snippet marked(text: Part[])}{#each text as part, i (i)}{#if part.hit}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}{/snippet}

<div class="search">
  <input
    bind:this={input}
    bind:value={query}
    type="search"
    role="combobox"
    {placeholder}
    aria-label="Find a person"
    aria-keyshortcuts="/"
    aria-autocomplete="list"
    aria-expanded={open}
    aria-controls={open && results.length ? `${uid}-menu` : undefined}
    aria-activedescendant={open && pointed ? `${uid}-${pointed}` : undefined}
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    onfocus={focus}
    onclick={() => (open = true)}
    onblur={close}
    oninput={() => {
      open = true;
      pointed = null;
    }}
    onkeydown={key}
  />
  <p class="unseen" role="status">
    {#if open && typed}{results.length === 0 ? 'No one found' : results.length === 1 ? '1 person' : `${results.length} people`}{/if}
  </p>
  {#if open}
    <!-- Pressing inside must not take the cursor out of the box, which would close the menu. -->
    <div class="menu" role="presentation" onmousedown={(e) => e.preventDefault()} {@attach fit}>
      {#if !typed}<p>Widely known</p>{/if}
      {#if results.length}
        <ul id="{uid}-menu" role="listbox" aria-label="People">
          {#each results as r (r.person.id)}
            {const p = $derived(r.person)}
            {const face = $derived(faces.get(p.id))}
            {const years = $derived(lifespan(p))}
            <!-- The keys are handled in the box, where the cursor stays. -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <li
              id="{uid}-{p.id}"
              role="option"
              aria-selected={p.id === pointed}
              onpointermove={(e) => e.pointerType === 'mouse' && (pointed = p.id)}
              onpointerleave={() => (pointed = null)}
              onclick={(e) => {
                e.stopPropagation();
                choose(p.id);
              }}
            >
              <span class="slot">
                {#if face}<Face {face} width={22} />{:else}<span class="dot" style:background="var(--{home.get(p.id)})"></span>{/if}
              </span>
              <span class="text">
                <span class="name">{@render marked(r.name)}</span>
                {#if r.alias}<span class="line">also {@render marked(r.alias)}</span>{/if}
                <span class="line">
                  {years}{years ? ' · ' : ''}{#each r.traditions as t, i (i)}{i ? ', ' : ''}{@render marked(t)}{/each}
                </span>
                {#if !shown.has(p.id)}<span class="line hidden">Hidden by the Men and Women boxes</span>{/if}
              </span>
            </li>
          {/each}
        </ul>
      {:else}
        <p>No one here matches “{query.trim()}”.</p>
      {/if}
      {@render foot?.()}
    </div>
  {/if}
</div>

<style>
  .search { position: relative; width: 16rem; }
  input { margin: 0; scroll-margin-top: 0.5rem; }
  .menu {
    position: absolute; z-index: 1; top: calc(100% + 0.3rem); right: 0; box-sizing: border-box; width: max(100%, 21rem); max-width: calc(100vw - 2.5rem);
    overflow-y: auto; overscroll-behavior: contain; padding: 0.3rem;
    background: var(--bg); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 6px 24px rgb(0 0 0 / 0.22);
  }
  .menu p { margin: 0; padding: 0.4rem 0.6rem; color: var(--muted); font-size: 0.85rem; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: flex; gap: 0.6rem; align-items: center; min-height: 2.75rem; padding: 0.2rem 0.6rem; border-radius: 5px; cursor: pointer; scroll-margin: 0.3rem; }
  li[aria-selected='true'] { background: color-mix(in oklab, var(--accent) 18%, var(--bg)); }
  .slot { display: flex; flex: none; justify-content: center; width: 2.1rem; }
  .dot { width: 0.7rem; height: 0.7rem; border-radius: 50%; }
  .text { min-width: 0; line-height: 1.3; }
  .name, .line { display: block; }
  .line { color: var(--muted); font-size: 0.82rem; }
  .hidden { font-style: italic; }
  mark { color: var(--accent); background: none; font-weight: 700; }
  .unseen { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); }
  @media (max-width: 60rem) {
    .search { width: 100%; }
    .menu { width: 100%; max-width: none; }
    input { font-size: 16px; } /* smaller, and iPhones zoom in */
  }
</style>
