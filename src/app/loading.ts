import { create } from 'zustand';

/** How much of what the first picture needs has arrived, 0 to 1. The code is about a third of it, the phone's body the rest. */
export const useLoading = create<{ part: number }>(() => ({ part: 0.08 }));
export const loadStep = (part: number): void => useLoading.setState((s) => ({ part: Math.max(s.part, part) }));
