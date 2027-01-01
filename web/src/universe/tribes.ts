/** Vibe Tribes: who would end up around the same fire. Grouped by hand from the four scores, what people teach and whom they learned from. */

export type TribeId =
  | 'minds' | 'direct' | 'who' | 'lovers' | 'night'
  | 'maps' | 'nobody' | 'this' | 'inquiry' | 'tender'
  | 'forest' | 'vajra' | 'jokers' | 'zen';

export interface Tribe {
  id: TribeId;
  name: string;
  /** What they have in common, in three words or so. */
  traits: string[];
  about: string;
  /** Column and row on the ground, from the back left. Neighbours are related. */
  spot: [number, number];
  people: string[];
}

export const TRIBES: Tribe[] = [
  // At the back: what is it all made of, and who is asking? From the head on the left to the heart on the right.
  {
    id: 'minds', name: 'The Big Brains', traits: ['Intellectual', 'Secular', 'Curious'], spot: [0, 0],
    about: 'They come to the mystery by way of science, psychology and very long podcasts.',
    people: ['donald-hoffman', 'thomas-metzinger', 'sam-harris', 'carl-jung', 'jill-bolte-taylor', 'daniel-schmachtenberger', 'britt-hartley', 'rick-archer'],
  },
  {
    id: 'direct', name: 'Pure Consciousness Dept.', traits: ['Philosophical', 'Precise', 'Advaita and its kin'], spot: [1, 0],
    about: 'Careful reasoning, until there is nothing left but awareness.',
    people: ['shankara', 'gaudapada', 'abhinavagupta', 'vivekananda', 'swami-sarvapriyananda', 'atmananda-krishna-menon', 'jean-klein', 'francis-lucille', 'rupert-spira', 'greg-goode'],
  },
  {
    id: 'who', name: 'The Who Am I’s', traits: ['Satsang', 'Self-enquiry', 'Guru lineages'], spot: [2, 0],
    about: 'Sit down, be quiet, and find out who sat down. The families of Ramana Maharshi and Nisargadatta Maharaj.',
    people: ['ramana-maharshi', 'papaji', 'gangaji', 'mooji', 'eli-jaxon-bear', 'robert-adams', 'bhausaheb-maharaj', 'siddharameshwar-maharaj', 'nisargadatta-maharaj', 'ramesh-balsekar', 'wayne-liquorman', 'sailor-bob-adamson'],
  },
  {
    id: 'lovers', name: 'Drunk on God', traits: ['Devotional', 'Ecstatic', 'Poetic'], spot: [3, 0],
    about: 'Why understand it, when you can fall in love with it?',
    people: ['rumi', 'shams-tabrizi', 'hafez', 'kabir', 'ramakrishna', 'anandamayi-ma', 'neem-karoli-baba', 'ram-dass', 'sri-vasudeva'],
  },
  {
    id: 'night', name: 'The Dark Night Shift', traits: ['Contemplative', 'Solemn', 'Union with God'], spot: [4, 0],
    about: 'Christian and Sufi mystics who went in through silence, unknowing and the occasional charge of heresy.',
    people: ['meister-eckhart', 'julian-of-norwich', 'teresa-of-avila', 'john-of-the-cross', 'bernadette-roberts', 'ibn-arabi'],
  },
  // In the middle: how do I see it for myself? From maps to nervous systems.
  {
    id: 'maps', name: 'The Map Makers', traits: ['Methodical', 'Pragmatic', 'Stage by stage'], spot: [0, 1],
    about: 'Awakening, with numbered stages and clear instructions.',
    people: ['mahasi-sayadaw', 'daniel-ingram', 'culadasa', 'shinzen-young', 'michael-taft', 'kevin-schanilec'],
  },
  {
    id: 'nobody', name: 'Nobody’s Home', traits: ['Radical', 'No path', 'No person'], spot: [1, 1],
    about: 'There is nothing to teach and no one to teach it. Meetings on Thursdays.',
    people: ['tony-parsons', 'jim-newman', 'tim-cliss', 'marc-nolan', 'suzanne-chang', 'lisa-cairns', 'zubin-damania', 'pamela-olson', 'ug-krishnamurti'],
  },
  {
    id: 'this', name: 'Just This', traits: ['Present', 'Plain', 'Unaffiliated'], spot: [2, 1],
    about: 'No system and no robes. Only the sound of the rain, and noticing it.',
    people: ['eckhart-tolle', 'joan-tollifson', 'toni-packer', 'jiddu-krishnamurti', 'satish-kumar'],
  },
  {
    id: 'inquiry', name: 'The Look Again Club', traits: ['Inquiring', 'Practical', 'See for yourself'], spot: [3, 1],
    about: 'Questions and experiments that point you back to your own experience. Is it true? Do you have a head?',
    people: ['angelo-dilullo', 'adyashanti', 'byron-katie', 'maria-schonfeld', 'kat-van-oudheusden', 'douglas-harding', 'richard-lang', 'loch-kelly', 'ryan-burton', 'lisette-larkins', 'eshwar'],
  },
  {
    id: 'tender', name: 'The Tender Hearts', traits: ['Compassionate', 'Embodied', 'Trauma-informed'], spot: [4, 1],
    about: 'Awakening goes through the body, and nobody gets left behind in there.',
    people: ['mira-funk', 'chris-west', 'karuna', 'christina-guimond', 'david-berceli', 'ann-weiser-cornell', 'violet-synergy', 'alma-campiani', 'jeff-foster', 'raven-rise', 'josh-putnam', 'erik-ireland', 'michaela-carlin', 'kogen'],
  },
  // At the front: the old schools, and those who laughed in them.
  {
    id: 'forest', name: 'The Forest Crew', traits: ['Early Buddhist', 'Down-to-earth', 'Renunciant'], spot: [0.5, 2],
    about: 'A robe, a bowl, a tree. The Buddha’s first instructions, and those who kept to them.',
    people: ['buddha', 'ajahn-mun', 'ajahn-chah', 'buddhadasa', 'dhammarato'],
  },
  {
    id: 'vajra', name: 'The Thunderbolts', traits: ['Tibetan', 'Tantric', 'Guru to student'], spot: [1.5, 2],
    about: 'Caves, songs, fierce teachers and some of the sharpest philosophy on the map.',
    people: ['nagarjuna', 'padmasambhava', 'tilopa', 'naropa', 'marpa', 'milarepa', 'longchenpa', 'tulku-urgyen', 'dalai-lama', 'geshe-dorji-damdul', 'mingyur-rinpoche', 'pema-chodron'],
  },
  {
    id: 'jokers', name: 'The Cosmic Jokers', traits: ['Playful', 'Irreverent', 'Unpredictable'], spot: [2.5, 2],
    about: 'They got the joke. You may be it.',
    people: ['zhuangzi', 'laozi', 'linji', 'alan-watts', 'osho', 'chogyam-trungpa', 'seung-sahn', 'ajahn-brahm', 'karl-renz'],
  },
  {
    id: 'zen', name: 'The Cushion Corps', traits: ['Zen', 'Disciplined', 'Few words'], spot: [3.5, 2],
    about: 'Sit. Keep sitting. Now wash your bowl.',
    people: ['bodhidharma', 'huineng', 'dogen', 'hakuin', 'harada-daiun', 'yasutani-hakuun', 'philip-kapleau', 'taizan-maezumi', 'arvis-joen-justi', 'shunryu-suzuki', 'jakusho-kwong', 'shodo-harada', 'thich-nhat-hanh'],
  },
];

export const tribeOf = new Map(TRIBES.flatMap((t) => t.people.map((p) => [p, t] as const)));
