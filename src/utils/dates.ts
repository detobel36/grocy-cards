export function getFutureDates(nbrDays: number): Date[] {
  const dates: Date[] = [];
  const today = new Date();
  for (let i = 0; i < nbrDays; ++i) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(d);
  }
  return dates;
}

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isNoExpirationDate(date: string | null | undefined): boolean {
  return date?.slice(0, 10) === '2999-12-31';
}

export function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}
