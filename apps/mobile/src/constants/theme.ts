/**
 * Paletas do guia de design (docs/ui): os dois temas têm os mesmos tokens, só mudam os valores.
 * Única fonte das cores. Nos componentes, usar as classes (`bg-surface`, `text-text-primary`);
 * o `useTheme()` é só para APIs que exigem a cor em JS (tab bar nativa, ícones, navegação).
 */

/** Arena noturna, o tema padrão do app. */
const dark = {
  bg: '#0E1220',
  surface: '#1A2036',
  'surface-raised': '#242B45',
  border: '#2E3654',
  'text-primary': '#E8EAF2',
  'text-secondary': '#9AA3BD',
  /** Placeholders e ícones inativos. Contraste baixo: nunca em texto essencial. */
  'text-muted': '#6B7493',
  primary: '#FFCC00',
  'primary-pressed': '#E6B800',
  'on-primary': '#0E1220',
  secondary: '#3B6EF5',
  'on-secondary': '#FFFFFF',
  /** Conquistas e sequências: só ícones, bordas e selos, nunca texto. */
  highlight: '#FFCC00',
  overlay: 'rgba(14, 18, 32, 0.7)',

  title: '#E8EAF2',
  score: '#FFCC00',
  'tab-active': '#FFCC00',
  'danger-text': '#FF9EA2',
  /** Texto sobre `result-loss` nos botões de ação destrutiva. */
  'on-danger': '#0E1220',

  'result-win': '#2BC275',
  'result-win-bg': '#123326',
  'result-win-text': '#7EE2AE',
  'result-loss': '#F0565C',
  'result-loss-bg': '#3A1A22',
  'result-loss-text': '#FF9EA2',
  'result-draw': '#8A93AD',
  'result-draw-bg': '#262D45',
  'result-draw-text': '#C3C9DA',
  'in-progress': '#3B6EF5',
  'in-progress-bg': '#242B45',
  'in-progress-text': '#E8EAF2',

  'skeleton-base': '#1A2036',
  'skeleton-shine': '#242B45',
};

export type ThemeColor = keyof typeof dark;
export type ThemePalette = Record<ThemeColor, string>;

/** Fichário de colecionador. */
const light: ThemePalette = {
  bg: '#F6F2E9',
  surface: '#FFFFFF',
  'surface-raised': '#FBF8F2',
  border: '#E6DFCF',
  'text-primary': '#1F1F24',
  'text-secondary': '#5B5A63',
  'text-muted': '#8A8790',
  primary: '#D62839',
  'primary-pressed': '#B51F2F',
  'on-primary': '#FFFFFF',
  secondary: '#1D3E6E',
  'on-secondary': '#FFFFFF',
  highlight: '#C9A227',
  overlay: 'rgba(31, 31, 36, 0.5)',

  title: '#1D3E6E',
  score: '#1D3E6E',
  'tab-active': '#1D3E6E',
  'danger-text': '#C42B3A',
  'on-danger': '#FFFFFF',

  'result-win': '#1F9D5C',
  'result-win-bg': '#DDF3E6',
  'result-win-text': '#0F5C36',
  'result-loss': '#C42B3A',
  'result-loss-bg': '#FBE1E3',
  'result-loss-text': '#7A1522',
  'result-draw': '#8A8790',
  'result-draw-bg': '#ECEAE4',
  'result-draw-text': '#45434A',
  'in-progress': '#1D3E6E',
  'in-progress-bg': '#ECEAE4',
  'in-progress-text': '#1F1F24',

  'skeleton-base': '#ECE7DC',
  'skeleton-shine': '#F6F2E9',
};

export const Colors: Record<'light' | 'dark', ThemePalette> = { light, dark };
