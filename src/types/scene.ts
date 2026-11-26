export type StudioLightingMode = 'daylight' | 'neon-night';

export interface ScrollChoreographyState {
  /** Normalized progress [0..1] through Stage 1 (Hero) -> Stage 2 transition */
  heroExit: number;
  /** Normalized progress [0..1] through Stage 2 (Dark Spotlight & Hardware Reveal) */
  revealProgress: number;
  /** Normalized progress [0..1] through Stage 3 ("Powered by AI" & Iridescent Glow) */
  aiProgress: number;
  /** Normalized visibility [0..1] of Stage 4 (Horizontal Carousel - hides/recedes 3D stage cleanly) */
  carouselPresence: number;
  /** Normalized visibility [0..1] of Stage 5 (Interactive Studio & Day/Night Switcher) */
  studioPresence: number;
  /** Current normalized pointer coordinates [-1..1] */
  pointerX: number;
  pointerY: number;
  /** Interactive drag offset in Stage 5 */
  dragYaw: number;
  dragPitch: number;
  /** Studio lighting mode for Stage 5 */
  studioMode: StudioLightingMode;
}

export interface FeatureCardItem {
  id: string;
  index: string;
  title: string;
  metric: string;
  description: string;
  image: string;
  accent: string;
}

export const FEATURE_CARDS: FeatureCardItem[] = [
  {
    id: 'featherweight',
    index: '01',
    title: 'Featherweight 4.2g',
    metric: '4.2 g per bud',
    description:
      'Sculpted from aerospace Grade 5 titanium with a zero-pressure acoustic cavity balanced for twelve-hour listening.',
    image: '/src/assets/images/card_featherweight_earbud_1795687197664.jpg',
    accent: '#00F0FF',
  },
  {
    id: 'titanium-case',
    index: '02',
    title: 'Pocket-Slim Titanium Case',
    metric: '21.4 mm profile',
    description:
      'CNC-milled monolith pebble with a precision magnetic clamshell hinge and recessed anodized charging cradle.',
    image: '/src/assets/images/card_titanium_case_1795687197262.jpg',
    accent: '#C4C2BC',
  },
  {
    id: 'neural-battery',
    index: '03',
    title: '42-Hour Neural Battery',
    metric: '10h + 32h reserve',
    description:
      'Adaptive silicon dynamically scales DSP clock speed to ambient acoustics, delivering 42 hours total endurance.',
    image: '/src/assets/images/card_neural_battery_1795687199279.jpg',
    accent: '#8A2BE2',
  },
  {
    id: 'spatial-audio',
    index: '04',
    title: 'Spatial 360° Audio',
    metric: '6-axis head tracking',
    description:
      'Custom 11mm titanium-beryllium drivers anchor instruments in three-dimensional studio space as you move.',
    image: '/src/assets/images/card_spatial_audio_1795687200263.jpg',
    accent: '#00F0FF',
  },
  {
    id: 'ip68-proof',
    index: '05',
    title: 'IP68 Sweat & Rain Proof',
    metric: '1.5m submersion',
    description:
      'Laser-perforated hydrophobic acoustic mesh seals internal drivers against storm rain, sweat, and fine dust.',
    image: '/src/assets/images/card_ip68_waterproof_1795687201021.jpg',
    accent: '#FF6B00',
  },
];
