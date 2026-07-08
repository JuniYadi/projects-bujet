import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '@/lib/categories';
import type { Category } from '@/types';

const CATEGORIES: Category[] = [
  'food',
  'groceries',
  'transport',
  'bills',
  'shopping',
  'other',
];

type CategoryPickerProps = {
  selected: Category;
  onSelect: (category: Category) => void;
  visible: boolean;
  onClose: () => void;
};

export function CategoryPicker({
  selected,
  onSelect,
  visible,
  onClose,
}: CategoryPickerProps) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <View
          style={[styles.sheet, { backgroundColor: theme.surface }]}
          onStartShouldSetResponder={() => true}
        >
          <Text style={[styles.title, { color: theme.text }]}>
            Pilih Kategori
          </Text>
          {CATEGORIES.map((cat) => {
            const isSelected = cat === selected;
            return (
              <Pressable
                key={cat}
                style={[
                  styles.row,
                  {
                    backgroundColor: isSelected
                      ? theme.backgroundSelected
                      : 'transparent',
                  },
                ]}
                onPress={() => {
                  onSelect(cat);
                  onClose();
                }}
              >
                <Text style={styles.emoji}>{CATEGORY_EMOJI[cat]}</Text>
                <Text
                  style={[
                    styles.label,
                    {
                      color: isSelected ? theme.primary : theme.text,
                      fontWeight: isSelected ? '700' : '400',
                    },
                  ]}
                >
                  {CATEGORY_LABELS[cat]}
                </Text>
                {isSelected && (
                  <Text style={[styles.check, { color: theme.primary }]}>
                    ✓
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.three,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.input,
    marginBottom: Spacing.one,
  },
  emoji: {
    fontSize: 22,
    marginRight: Spacing.two,
  },
  label: {
    fontSize: 16,
    flex: 1,
  },
  check: {
    fontSize: 18,
    fontWeight: '700',
  },
});
