import Phaser from 'phaser';

/** Zehn Eckpunkte eines fünfzackigen Sterns um die Mitte (`cx`, `cy`). */
export function starPoints(cx: number, cy: number, outer: number): Phaser.Math.Vector2[] {
  const inner = outer * 0.48;
  return Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    return new Phaser.Math.Vector2(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  });
}
