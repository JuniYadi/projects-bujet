import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { Radius, Spacing } from '@/constants/theme';
import { parseExpense } from '@/lib/parser';
import type { ParsedExpense } from '@/lib/parser';

const PLACEHOLDERS = [
  'Nasi goreng 25000',
  'Ayam 15000',
  'Grab 18000',
  'Listrik 150 ribu',
];

const PLACEHOLDER_INTERVAL_MS = 3000;

type ExpenseInputProps = {
  onSave: (parsed: ParsedExpense) => void;
  focusRef?: React.RefObject<TextInput | null>;
};

export function ExpenseInput({ onSave, focusRef }: ExpenseInputProps) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const activeRef = focusRef ?? inputRef;

  // Cycle placeholders
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, PLACEHOLDER_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const parsed = parseExpense(trimmed);
    onSave(parsed);
    setText('');
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: theme.border,
        },
      ]}
    >
      <TextInput
        ref={activeRef}
        style={[styles.input, { color: theme.text }]}
        value={text}
        onChangeText={setText}
        placeholder={PLACEHOLDERS[placeholderIndex]}
        placeholderTextColor={theme.textSecondary}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        blurOnSubmit
        autoCorrect={false}
        keyboardType="default"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.input,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 2,
  },
  input: {
    fontSize: 16,
    height: 44,
  },
});
