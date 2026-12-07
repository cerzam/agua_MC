import {
  deleteDoc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type QueryConstraint,
} from 'firebase/firestore';

import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/constants/business';
import type { Expense, ExpenseInput } from '@/types/models';

import { newId, userCollection, userDoc } from './db';

export function mapExpense(id: string, data: Record<string, unknown>): Expense {
  return { id, ...data } as unknown as Expense;
}

export async function getExpense(uid: string, expenseId: string): Promise<Expense | null> {
  const snapshot = await getDoc(userDoc(uid, 'expenses', expenseId));
  return snapshot.exists() ? mapExpense(snapshot.id, snapshot.data()) : null;
}

export type ExpenseFilters = {
  from?: Date;
  to?: Date;
  maxResults?: number;
};

export async function listExpenses(uid: string, filters: ExpenseFilters = {}): Promise<Expense[]> {
  const constraints: QueryConstraint[] = [];

  if (filters.from) {
    constraints.push(where('createdAt', '>=', Timestamp.fromDate(filters.from)));
    constraints.push(where('createdAt', '<=', Timestamp.fromDate(filters.to ?? new Date())));
  }
  constraints.push(orderBy('createdAt', 'desc'));
  if (filters.maxResults) {
    constraints.push(limit(filters.maxResults));
  }

  const snapshot = await getDocs(query(userCollection(uid, 'expenses'), ...constraints));
  return snapshot.docs.map((document) => mapExpense(document.id, document.data()));
}

export async function createExpense(
  uid: string,
  input: ExpenseInput,
  documentId: string = newId('expenses'),
): Promise<string> {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('El importe del gasto debe ser mayor que cero.');
  }

  const reference = userDoc(uid, 'expenses', documentId);
  const existing = await getDoc(reference);

  if (!existing.exists()) {
    await setDoc(reference, {
      concept: input.concept.trim(),
      amountCents: input.amountCents,
      category: input.category,
      description: input.description.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return documentId;
}

/** Actualiza un gasto conservando `createdAt` y renovando `updatedAt`, como exigen las reglas. */
export async function updateExpense(
  uid: string,
  expenseId: string,
  input: ExpenseInput,
): Promise<void> {
  const concept = input.concept?.trim() ?? '';
  const description = input.description?.trim() ?? '';

  if (!concept || concept.length > 150) {
    throw new Error('El concepto debe tener entre 1 y 150 caracteres.');
  }
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('El importe del gasto debe ser mayor que cero.');
  }
  if (!EXPENSE_CATEGORIES.includes(input.category as ExpenseCategory)) {
    throw new Error('La categoría no es válida.');
  }
  if (description.length > 500) {
    throw new Error('La descripción no puede superar los 500 caracteres.');
  }

  const reference = userDoc(uid, 'expenses', expenseId);
  const current = await getDoc(reference);
  if (!current.exists()) {
    throw new Error('El gasto ya no existe.');
  }

  await setDoc(reference, {
    concept,
    amountCents: input.amountCents,
    category: input.category,
    description,
    createdAt: current.data().createdAt,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'expenses', expenseId));
}
