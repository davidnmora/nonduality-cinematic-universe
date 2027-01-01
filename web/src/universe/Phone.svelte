<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import { checkedOn, KINDS, type Offering } from '../lib/data';

  /** The phone someone pulls out, with the ways to meet or work with them. */
  let { offers, name, face, el = $bindable(), onclose }: { offers: Offering[]; name: string; face: string | null; el?: HTMLElement; onclose: () => void } = $props();
</script>

<section aria-label="Ways to work with {name}" bind:this={el}>
  <div class="status" aria-hidden="true"><span>Now</span><i></i><span>No one’s mobile</span></div>
  <div class="screen">
    <header>
      <div class="face">{#if face}<img src={face} alt="" />{/if}</div>
      <h2>Work with {name}</h2>
    </header>
    <ul>
      {#each offers as x (x.id)}
        <li class={{ free: x.free }}>
          <p class="kind">{KINDS[x.kind]}{#if x.free}<b>Free</b>{/if}</p>
          <ExternalLink href={x.url}>{x.title}</ExternalLink>
          {#if x.price && x.price.toLowerCase() !== 'free'}<p>{x.price}</p>{/if}
          {#if x.note}<p class="note">{x.note}</p>{/if}
        </li>
      {/each}
    </ul>
    <p class="checked">As their pages said on {checkedOn(offers)}.</p>
  </div>
  <button onclick={onclose}>Hang up</button>
</section>

<style>
  section {
    position: absolute; z-index: 3; right: calc(1.6rem + min(23rem, 38vw) + 1.3rem); bottom: 1.4rem; box-sizing: border-box; display: flex; flex-direction: column;
    width: 18.5rem; max-height: min(36rem, 100% - 9rem); padding: 0.55rem 0.7rem 0.6rem; color: #1c1826; background: #2b2738; border: 3px solid #1c1826; outline: 4px solid #f7efdd;
    border-radius: 34px 30px 35px 31px / 31px 35px 30px 34px; box-shadow: 0 18px 60px #05040fcc; rotate: 1.2deg; animation: up 0.55s cubic-bezier(0.2, 1.25, 0.4, 1);
  }
  @keyframes up { from { transform: translateY(110%) rotate(9deg); } }
  .status { display: flex; justify-content: space-between; align-items: center; padding: 0 0.9rem 0.4rem; font-size: 0.85rem; color: #f7efdd; }
  .status i { width: 3.4rem; height: 0.4rem; background: #1c1826; border-radius: 1rem; }
  .screen { min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0.8rem 0.75rem; background: #f7efdd; border: 2px solid #1c1826; border-radius: 15px 12px 16px 13px / 13px 16px 12px 15px; }
  header { display: grid; justify-items: center; gap: 0.3rem; text-align: center; }
  .face { position: relative; width: 4.6rem; height: 4.6rem; overflow: hidden; background: #ffcf6b; border: 2.5px solid #1c1826; border-radius: 50%; }
  .face img { position: absolute; left: 50%; top: 50%; width: 7.6rem; transform: translate(-50%, -46%); filter: sepia(0.35) contrast(1.05); }
  h2 { margin: 0; font: 900 1.35rem/1 'Londrina Solid', sans-serif; text-wrap: balance; }
  ul { display: grid; gap: 0.55rem; margin: 0.8rem 0 0; padding: 0; list-style: none; }
  li { position: relative; padding: 0.45rem 0.7rem 0.55rem; line-height: 1.2; background: #fffaf0; border: 2px solid #1c1826; border-radius: 12px 9px 13px 10px / 10px 13px 9px 12px; }
  li:hover, .free { background: #ffe7ae; }
  li :global(a) { font: 400 1.14rem/1.15 'Londrina Solid', sans-serif; letter-spacing: 0.02em; color: #1c1826; text-decoration-color: #8a4d10; text-underline-offset: 3px; }
  /* The whole card is the link. */
  li :global(a)::after { content: ''; position: absolute; inset: 0; }
  li p { margin: 0.15rem 0 0; }
  .kind { display: flex; justify-content: space-between; margin: 0 0 0.1rem; font-size: 0.88rem; color: #8a4d10; }
  .kind b { padding: 0.1rem 0.5rem; font: 400 0.88rem/1.15 'Londrina Solid', sans-serif; letter-spacing: 0.04em; color: #f7efdd; background: #3f7a45; border-radius: 6px; }
  .note, .checked { font-size: 0.92rem; color: #574e5e; }
  .checked { margin: 0.8rem 0 0; text-align: center; }
  button { align-self: center; margin-top: 0.55rem; padding: 0.35rem 1.3rem 0.4rem; font: 400 1.05rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #fff; background: #b93a35; border: 2px solid #1c1826; border-radius: 1rem; cursor: pointer; }
  button:hover { background: #cf4640; }
  section :focus-visible { outline: 3px solid #8a4d10; outline-offset: 2px; }
  button:focus-visible { outline-color: #ffcf6b; }
  @media (max-width: 64rem) { section { right: 1.6rem; } }
  @media (max-width: 45rem) { section { right: 50%; bottom: 1rem; width: min(20rem, 100% - 2rem); max-height: min(36rem, 100% - 3rem); translate: 50% 0; } }
  @media (prefers-reduced-motion: reduce) { section { animation: none; } }
</style>
