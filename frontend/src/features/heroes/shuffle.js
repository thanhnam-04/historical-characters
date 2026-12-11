// Xáo trộn có hạt giống: cùng hạt giống luôn cho cùng thứ tự, nên đáp án
// không nhảy chỗ khi trang vẽ lại, nhưng cũng không luôn nằm ở vị trí A.
export function shuffle(list, seed) {
  const result = [...list];
  let state = seed * 9301 + 49297;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (state * 9301 + 49297) % 233280;
    const j = Math.floor((state / 233280) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const seedFrom = (text) =>
  [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100003, 7);
