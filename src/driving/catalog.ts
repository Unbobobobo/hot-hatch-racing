// The table order follows the persistent garage slots, including archived
// families. Every car has one base trim and two upgrades.
export type Tier = 0 | 1 | 2
export type TrimRow<T> = readonly [base: T, first: T, second: T]
export type GarageTable<T> = readonly [T, T, T, T, T, T, T, T, T, T]
export type GarageSlot = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

// Persistent garage slots are independent of the visible menu order.
// These values are part of the save and leaderboard formats.
export const golfIndex = 6
export const civicIndex = 7
export const focusIndex = 8
export const miniIndex = 9
