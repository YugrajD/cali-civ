export const defaultSeed = 2026;
export function campaignDay(turn: number) {
  return new Date(Date.UTC(2026, 11 + turn, 25));
}
export function date(turn: number) {
  return campaignDay(turn).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function ageAt(born: string, turn: number) {
  const now = campaignDay(turn).toISOString().slice(0, 10);
  return (
    Number(now.slice(0, 4)) -
    Number(born.slice(0, 4)) -
    (now.slice(5) < born.slice(5) ? 1 : 0)
  );
}
export function birthday(
  turn: number,
  age: number,
  month: number,
  day: number,
) {
  const now = campaignDay(turn);
  const birth = new Date(Date.UTC(now.getUTCFullYear() - age, month, day));
  if (
    birth.getUTCMonth() > now.getUTCMonth() ||
    (birth.getUTCMonth() === now.getUTCMonth() && day > now.getUTCDate())
  ) {
    birth.setUTCFullYear(birth.getUTCFullYear() - 1);
  }
  return birth.toISOString().slice(0, 10);
}
