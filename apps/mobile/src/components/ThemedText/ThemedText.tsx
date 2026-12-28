import { Text, type TextProps } from 'react-native';

/** Estilos de texto do guia. Títulos, placares e rótulos em Rajdhani; leitura em Inter. */
const variants = {
  display: 'font-title text-display',
  'title-1': 'font-title text-title-1',
  'title-2': 'font-title text-title-2',
  'title-3': 'font-title-medium text-title-3',
  label: 'font-title text-label uppercase',
  body: 'font-body text-body',
  'body-strong': 'font-body-medium text-body',
  caption: 'font-body text-caption',
  button: 'font-body-semibold text-button',
  micro: 'font-body-medium text-micro',
} as const;

// Nomes completos das classes: o Tailwind lê o código como texto e não acha classes montadas.
const colors = {
  primary: 'text-text-primary',
  secondary: 'text-text-secondary',
  title: 'text-title',
  score: 'text-score',
  link: 'text-secondary',
  danger: 'text-danger-text',
  'on-primary': 'text-on-primary',
  'on-secondary': 'text-on-secondary',
  'on-danger': 'text-on-danger',
  win: 'text-result-win-text',
  loss: 'text-result-loss-text',
  draw: 'text-result-draw-text',
} as const;

type Variant = keyof typeof variants;
type Color = keyof typeof colors;

const defaultColors: Partial<Record<Variant, Color>> = {
  display: 'score',
  'title-1': 'title',
  'title-2': 'title',
  'title-3': 'title',
  label: 'secondary',
  caption: 'secondary',
};

export type ThemedTextProps = TextProps & {
  variant?: Variant;
  /** Sem valor, usa a cor que o guia define para o estilo. */
  color?: Color;
};

export function ThemedText({ variant = 'body', color, className = '', ...rest }: ThemedTextProps) {
  const colorClass = colors[color ?? defaultColors[variant] ?? 'primary'];

  return <Text className={`${variants[variant]} ${colorClass} ${className}`} {...rest} />;
}
