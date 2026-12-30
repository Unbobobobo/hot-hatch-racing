// Wrap a heading difference to the shortest signed turn, in radians.
export function angle(radians: number): number {
  return Math.atan2(Math.sin(radians), Math.cos(radians))
}
