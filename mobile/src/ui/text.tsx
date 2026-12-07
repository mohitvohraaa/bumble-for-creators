import { Text as RNText, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { colors, type, type TypeVariant } from './theme';

type AppTextProps = TextProps & { variant?: TypeVariant; color?: string; style?: StyleProp<TextStyle> };

/** All text in the app. Pick a `variant` from the type scale in ./theme. */
export function Text({ variant = 'body', color = colors.ink, style, ...rest }: AppTextProps) {
  return <RNText {...rest} style={[type[variant], { color }, style]} />;
}
