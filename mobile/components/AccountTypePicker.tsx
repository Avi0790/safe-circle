import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ACCOUNT_TYPES, type AccountType } from '@/lib/accountType';
import { colors, spacing, themed, typography } from '@/lib/theme';
import { t } from '@/lib/i18n';
import { Icon, iconForEmoji } from '@/components/ui/Icon';

export function AccountTypePicker({
  value,
  onChange,
}: {
  value: AccountType;
  onChange: (next: AccountType) => void;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('How will you use Safe Circle?')}</Text>
      {ACCOUNT_TYPES.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.id)}
            style={[styles.card, selected && styles.cardSelected]}
          >
            <View style={[styles.iconTile, selected && styles.iconTileSelected]}>
              <Icon name={iconForEmoji(option.emoji) ?? 'person'} size={22} color={selected ? '#fff' : colors.accent} />
            </View>
            <View style={styles.text}>
              <Text style={styles.title}>{t(option.title)}</Text>
              <Text style={typography.caption}>{t(option.description)}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.caption, color: colors.textHeading, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    padding: spacing.md - 2,
    backgroundColor: colors.card,
  },
  cardSelected: { borderColor: colors.accent, backgroundColor: colors.tint },
  iconTile: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  iconTileSelected: { backgroundColor: colors.accentFill },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '600', color: colors.textHeading },
}));
