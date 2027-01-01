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
  /**
   * Where its middle lies, to the right and toward the viewer, in a wide window and on a phone. The more two tribes share, in ties and in manner, the closer they are.
   * Found by trying many arrangements, each tribe with just the room it needs: one that grows by a few people may have to be moved.
   */
  wide: [number, number];
  tall: [number, number];
  people: string[];
}

export const TRIBES: Tribe[] = [
  {
    id: 'minds', name: 'The Big Brains', traits: ['Intellectual', 'Secular', 'Curious'], wide: [10.9, -13.8], tall: [-11.1, 0.8],
    about: 'They come to the mystery by way of science, psychology and very long podcasts.',
    people: ['donald-hoffman', 'thomas-metzinger', 'sam-harris', 'carl-jung', 'jill-bolte-taylor', 'daniel-schmachtenberger', 'britt-hartley', 'rick-archer'],
  },
  {
    id: 'direct', name: 'Pure Consciousness Dept.', traits: ['Philosophical', 'Precise', 'Advaita and its kin'], wide: [22.2, -2.5], tall: [-10.2, 15.4],
    about: 'Careful reasoning, until there is nothing left but awareness.',
    people: ['shankara', 'gaudapada', 'abhinavagupta', 'vivekananda', 'swami-sarvapriyananda', 'atmananda-krishna-menon', 'jean-klein', 'francis-lucille', 'rupert-spira', 'greg-goode'],
  },
  {
    id: 'who', name: 'The Who Am I’s', traits: ['Satsang', 'Self-enquiry', 'Guru lineages'], wide: [10.0, -1.8], tall: [10.6, 23.9],
    about: 'Sit down, be quiet, and find out who sat down. The families of Ramana Maharshi and Nisargadatta Maharaj.',
    people: ['ramana-maharshi', 'papaji', 'gangaji', 'mooji', 'eli-jaxon-bear', 'robert-adams', 'bhausaheb-maharaj', 'siddharameshwar-maharaj', 'nisargadatta-maharaj', 'ramesh-balsekar', 'wayne-liquorman', 'sailor-bob-adamson'],
  },
  {
    id: 'lovers', name: 'Drunk on God', traits: ['Devotional', 'Ecstatic', 'Poetic'], wide: [15.1, 9.8], tall: [-1.4, 25.3],
    about: 'Why understand it, when you can fall in love with it?',
    people: ['rumi', 'shams-tabrizi', 'hafez', 'kabir', 'ramakrishna', 'anandamayi-ma', 'neem-karoli-baba', 'ram-dass', 'sri-vasudeva'],
  },
  {
    id: 'night', name: 'The Dark Night Shift', traits: ['Contemplative', 'Solemn', 'Union with God'], wide: [25.8, 8.5], tall: [-12.1, 27.6],
    about: 'Christian and Sufi mystics who went in through silence, unknowing and the occasional charge of heresy.',
    people: ['meister-eckhart', 'julian-of-norwich', 'teresa-of-avila', 'john-of-the-cross', 'bernadette-roberts', 'ibn-arabi'],
  },
  {
    id: 'maps', name: 'The Map Makers', traits: ['Methodical', 'Pragmatic', 'Stage by stage'], wide: [-22.2, -11.5], tall: [-11.0, -10.9],
    about: 'Awakening, with numbered stages and clear instructions.',
    people: ['mahasi-sayadaw', 'daniel-ingram', 'culadasa', 'shinzen-young', 'michael-taft', 'kevin-schanilec'],
  },
  {
    id: 'nobody', name: 'Nobody’s Home', traits: ['Radical', 'No path', 'No person'], wide: [-0.3, -9.7], tall: [11.7, -8.5],
    about: 'There is nothing to teach and no one to teach it. Meetings on Thursdays.',
    people: ['tony-parsons', 'jim-newman', 'tim-cliss', 'marc-nolan', 'suzanne-chang', 'lisa-cairns', 'zubin-damania', 'pamela-olson', 'ug-krishnamurti'],
  },
  {
    id: 'this', name: 'Just This', traits: ['Present', 'Plain', 'Unaffiliated'], wide: [-1.1, 1.2], tall: [11.4, 3.1],
    about: 'No system and no robes. Only the sound of the rain, and noticing it.',
    people: ['eckhart-tolle', 'joan-tollifson', 'toni-packer', 'jiddu-krishnamurti', 'satish-kumar'],
  },
  {
    id: 'inquiry', name: 'The Look Again Club', traits: ['Inquiring', 'Practical', 'See for yourself'], wide: [-10.2, 10.4], tall: [0.9, -1.4],
    about: 'Questions and experiments that point you back to your own experience. Is it true? Do you have a head?',
    people: ['angelo-dilullo', 'adyashanti', 'byron-katie', 'maria-schonfeld', 'kat-van-oudheusden', 'douglas-harding', 'richard-lang', 'loch-kelly', 'ryan-burton', 'lisette-larkins', 'eshwar'],
  },
  {
    id: 'tender', name: 'The Tender Hearts', traits: ['Compassionate', 'Embodied', 'Trauma-informed'], wide: [2.4, 12.5], tall: [2.2, 12.2],
    about: 'Awakening goes through the body, and nobody gets left behind in there.',
    people: ['mira-funk', 'chris-west', 'karuna', 'christina-guimond', 'david-berceli', 'ann-weiser-cornell', 'violet-synergy', 'alma-campiani', 'jeff-foster', 'raven-rise', 'josh-putnam', 'erik-ireland', 'michaela-carlin', 'kogen'],
  },
  {
    id: 'forest', name: 'The Forest Crew', traits: ['Early Buddhist', 'Down-to-earth', 'Renunciant'], wide: [-25.3, -1.5], tall: [-10.1, -22.0],
    about: 'A robe, a bowl, a tree. The Buddha’s first instructions, and those who kept to them.',
    people: ['buddha', 'ajahn-mun', 'ajahn-chah', 'buddhadasa', 'dhammarato'],
  },
  {
    id: 'vajra', name: 'The Thunderbolts', traits: ['Tibetan', 'Tantric', 'Guru to student'], wide: [-22.9, 9.8], tall: [0.3, -28.3],
    about: 'Caves, songs, fierce teachers and some of the sharpest philosophy on the map.',
    people: ['nagarjuna', 'padmasambhava', 'tilopa', 'naropa', 'marpa', 'milarepa', 'longchenpa', 'tulku-urgyen', 'dalai-lama', 'geshe-dorji-damdul', 'mingyur-rinpoche', 'pema-chodron'],
  },
  {
    id: 'jokers', name: 'The Cosmic Jokers', traits: ['Playful', 'Irreverent', 'Unpredictable'], wide: [-11.4, -14.1], tall: [11.8, -20.9],
    about: 'They got the joke. You may be it.',
    people: ['zhuangzi', 'laozi', 'linji', 'alan-watts', 'osho', 'chogyam-trungpa', 'seung-sahn', 'ajahn-brahm', 'karl-renz'],
  },
  {
    id: 'zen', name: 'The Cushion Corps', traits: ['Zen', 'Disciplined', 'Few words'], wide: [-14.0, -2.0], tall: [0.3, -14.8],
    about: 'Sit. Keep sitting. Now wash your bowl.',
    people: ['bodhidharma', 'huineng', 'dogen', 'hakuin', 'harada-daiun', 'yasutani-hakuun', 'philip-kapleau', 'taizan-maezumi', 'arvis-joen-justi', 'shunryu-suzuki', 'jakusho-kwong', 'shodo-harada', 'thich-nhat-hanh'],
  },
];

export const tribeOf = new Map(TRIBES.flatMap((t) => t.people.map((p) => [p, t] as const)));
