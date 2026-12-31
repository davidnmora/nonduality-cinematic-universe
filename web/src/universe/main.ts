import { mount } from 'svelte';
import '@fontsource/londrina-solid/latin-400.css';
import '@fontsource/londrina-solid/latin-900.css';
import '@fontsource/patrick-hand/400.css';
import Universe from './Universe.svelte';

mount(Universe, { target: document.getElementById('app')! });
