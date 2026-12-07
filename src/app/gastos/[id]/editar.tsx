import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseForm } from '@/components/expenses/expense-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { getExpense } from '@/services/expenses.service';
import type { Expense } from '@/types/models';

export default function EditarGastoScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const expenseId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { uid } = useAuth();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid || !expenseId) {
      return;
    }
    let active = true;
    (async () => {
      try {
        const found = await getExpense(uid, expenseId);
        if (active) {
          setExpense(found);
          setError(null);
        }
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'No se pudo cargar el gasto.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [uid, expenseId]);

  if (loading) {
    return (
      <Screen>
        <View style={styles.stateBox}>
          <ActivityIndicator color={theme.primary} />
        </View>
      </Screen>
    );
  }

  if (error || !expense) {
    return (
      <Screen>
        <Card style={styles.stateBox}>
          <AppText variant="heading">{error ? 'No se pudo cargar' : 'Gasto no encontrado'}</AppText>
          {error ? <AppText variant="caption" tone="secondary">{error}</AppText> : null}
          <Button label="Volver" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['bottom']}>
      <ExpenseForm mode="edit" initial={expense} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
});
