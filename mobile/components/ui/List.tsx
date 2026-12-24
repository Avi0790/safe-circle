import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { select, tap } from '@/lib/haptics';
import { colors, spacing, themed } from '@/lib/theme';

// Grouped list in the style of a phone's own Settings app: a small header,
// rows on one card divided by hairlines, and an optional note underneath.

export function ListSection({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  const rows = Children.toArray(children).filter((c) => isValidElement(c));
  return (
    <View style={styles.section}>
      {title ? (
        <Text style={styles.header} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={styles.divider} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer ? (typeof footer === 'string' ? <Text style={styles.footer}>{footer}</Text> : footer) : null}
    </View>
  );
}

type RowProps = {
  icon?: IconName;
  label: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  selected?: boolean;
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  right?: ReactNode;
};

export function ListRow({ icon, label, detail, value, onPress, destructive, selected, busy, disabled, accessibilityLabel, right }: RowProps) {
  const tint = destructive ? colors.danger : colors.ink;
  const body = (
    <>
      {icon && (
        <View style={styles.icon}>
          <Icon name={icon} size={21} color={destructive ? colors.danger : colors.muted} />
        </View>
      )}
      <View style={styles.text}>
        <Text style={[styles.label, { color: tint }]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {busy ? (
        <ActivityIndicator size="small" />
      ) : selected ? (
        <Icon name="check" size={20} color={colors.accent} />
      ) : (
        right ?? (onPress && !destructive ? <Icon name="chevron" size={18} color={colors.inputBorder} /> : null)
      )}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected !== undefined ? { selected } : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

export function SwitchRow({
  icon,
  label,
  detail,
  value,
  onValueChange,
  busy,
}: {
  icon?: IconName;
  label: string;
  detail?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  busy?: boolean;
}) {
  return (
    <ListRow
      icon={icon}
      label={label}
      detail={detail}
      right={
        busy ? (
          <ActivityIndicator />
        ) : (
          <Switch
            accessibilityLabel={label}
            value={value}
            onValueChange={(next) => {
              select();
              onValueChange(next);
            }}
            trackColor={{ true: colors.accentFill }}
          />
        )
      }
    />
  );
}

// Free-form content (chips, a form, a QR code) inside a section's card.
export function ListBlock({ children }: { children: ReactNode }) {
  return <View style={styles.block}>{children}</View>;
}

const styles = themed(() =>
  StyleSheet.create({
    section: { gap: 6 },
    header: { fontSize: 13, fontWeight: '500', color: colors.muted, paddingHorizontal: spacing.md },
    footer: { fontSize: 13, lineHeight: 18, color: colors.muted, paddingHorizontal: spacing.md },
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      overflow: 'hidden',
    },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginLeft: spacing.md + 33 },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 11, paddingHorizontal: spacing.md, gap: 12 },
    pressed: { backgroundColor: colors.chip },
    icon: { width: 21, alignItems: 'center' },
    text: { flex: 1, gap: 2 },
    label: { fontSize: 16, fontWeight: '400' },
    detail: { fontSize: 13, lineHeight: 18, color: colors.muted },
    value: { fontSize: 15, color: colors.muted, maxWidth: '45%' },
    block: { paddingHorizontal: spacing.md, paddingVertical: 12, gap: spacing.sm },
  }),
);
