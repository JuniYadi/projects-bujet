import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '@/lib/categories';
import { formatRupiah } from '@/lib/parser';
import { CategoryPicker } from '@/components/category-picker';
import type { ParsedExpense } from '@/lib/parser';
import type { Category } from '@/types';

type ExpenseReviewSheetProps = {
  visible: boolean;
  parsed: ParsedExpense | null;
  onSave: (edited: {
    item: string;
    amount: number;
    category: Category;
  }) => void;
  onClose: () => void;
};

export function ExpenseReviewSheet({
  visible,
  parsed,
  onSave,
  onClose,
}: ExpenseReviewSheetProps) {
  const theme = useTheme();
  const amountRef = useRef<TextInput>(null);

  const [item, setItem] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<Category>('other');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  // Reset state when modal opens with new parsed data
  if (visible && parsed) {
    const hasChanged =
      item !== parsed.item ||
      amountText !== (parsed.amount > 0 ? String(parsed.amount) : '') ||
      category !== parsed.category;
    if (hasChanged && !showCategoryPicker) {
      setItem(parsed.item);
      setAmountText(parsed.amount > 0 ? String(parsed.amount) : '');
      setCategory(parsed.category);
    }
  }

  // Focus amount field when amount is 0
  useEffect(() => {
    if (visible && parsed && parsed.amount === 0) {
      // Small delay to let modal animate
      const t = setTimeout(() => amountRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [visible, parsed]);

  const numericAmount = amountText.replace(/[^0-9]/g, '');
  const amountValue = numericAmount ? parseInt(numericAmount, 10) : 0;
  const canSave = amountValue > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({ item: item.trim() || parsed?.item || '', amount: amountValue, category });
  };

  if (!parsed) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <Pressable style={styles.overlay} onPress={onClose}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardView}
          >
            <Pressable
              style={[styles.sheet, { backgroundColor: theme.surface }]}
              onStartShouldSetResponder={() => true}
            >
              {/* Header */}
              <View style={styles.handleRow}>
                <View style={[styles.handle, { backgroundColor: theme.border }]} />
              </View>

              {/* Item field */}
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Nama
              </Text>
              <TextInput
                style={[
                  styles.field,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
                value={item}
                onChangeText={setItem}
                placeholder="Nama item"
                placeholderTextColor={theme.textSecondary}
                autoCorrect={false}
              />

              {/* Amount field */}
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Jumlah ({formatRupiah(amountValue)})
              </Text>
              <TextInput
                ref={amountRef}
                style={[
                  styles.field,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
                value={amountText}
                onChangeText={setAmountText}
                placeholder="0"
                placeholderTextColor={theme.textSecondary}
                keyboardType="number-pad"
              />

              {/* Category selector */}
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Kategori
              </Text>
              <Pressable
                style={[
                  styles.categoryButton,
                  {
                    backgroundColor: theme.backgroundSelected,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => setShowCategoryPicker(true)}
              >
                <Text style={styles.categoryEmoji}>{CATEGORY_EMOJI[category]}</Text>
                <Text style={[styles.categoryLabel, { color: theme.text }]}>
                  {CATEGORY_LABELS[category]}
                </Text>
                <Text style={[styles.chevron, { color: theme.textSecondary }]}>
                  ▼
                </Text>
              </Pressable>

              {/* Actions */}
              <View style={styles.actions}>
                <Pressable
                  style={[
                    styles.button,
                    styles.cancelButton,
                    { borderColor: theme.border },
                  ]}
                  onPress={onClose}
                >
                  <Text style={[styles.buttonText, { color: theme.textSecondary }]}>
                    Batal
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.button,
                    styles.saveButton,
                    {
                      backgroundColor: canSave ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={handleSave}
                  disabled={!canSave}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      styles.saveText,
                      { color: canSave ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    Simpan
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>

      <CategoryPicker
        selected={category}
        onSelect={setCategory}
        visible={showCategoryPicker}
        onClose={() => setShowCategoryPicker(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  keyboardView: {
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    padding: Spacing.four,
    paddingBottom: Platform.OS === 'ios' ? Spacing.six : Spacing.five,
  },
  handleRow: {
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: Spacing.one,
    marginTop: Spacing.two,
  },
  field: {
    fontSize: 16,
    borderRadius: Radius.input,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    height: 48,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.input,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    height: 48,
  },
  categoryEmoji: {
    fontSize: 20,
    marginRight: Spacing.two,
  },
  categoryLabel: {
    fontSize: 16,
    flex: 1,
  },
  chevron: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    marginTop: Spacing.four,
    gap: Spacing.two,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: Radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  saveButton: {},
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  saveText: {},
});
