import { StyleSheet, Text, View, type ColorValue, type StyleProp, type TextStyle } from 'react-native';
import { Icon, splitLeadingEmoji } from '@/components/ui/Icon';

// A label that may start with an emoji ("🔗 Live ETA link on"): the emoji is
// drawn as a line icon in the text's colour, the words beside it. Labels
// without one show as plain text.
export function IconLabel({
  text,
  style,
  color,
  size = 16,
  numberOfLines,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
  color?: ColorValue;
  size?: number;
  numberOfLines?: number;
}) {
  const { icon, text: words } = splitLeadingEmoji(text);
  const tint = color ?? (StyleSheet.flatten(style)?.color as ColorValue | undefined);
  if (!icon) return <Text style={style} numberOfLines={numberOfLines}>{text}</Text>;
  return (
    <View style={styles.row}>
      <Icon name={icon} size={size} color={tint} />
      <Text style={[style, styles.text]} numberOfLines={numberOfLines}>{words}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { flexShrink: 1 },
});
