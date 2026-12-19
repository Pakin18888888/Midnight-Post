const icons = {
  arcade:
    '<path d="M9 29h22l2 7H7zM15 29V17M17 29V17M27 7l2 5 6 1-5 4 2 6-5-4-5 4 2-6-5-4 6-1Z"/><circle cx="16" cy="13" r="4"/>',
  memory:
    '<path d="M6 7h24v27H6zM10 11h16v16H10zM10 24l6-7 5 5 5-4"/><g fill="#ffdcac"><circle cx="29" cy="27" r="4"/><circle cx="34" cy="24" r="4"/><circle cx="29" cy="19" r="4"/><circle cx="24" cy="23" r="4"/></g>',
  universe:
    '<path d="M20 34 5 19 7 10 14 7 20 12 26 7 33 10 35 19Z"/>' +
    [
      [20, 34],
      [5, 19],
      [7, 10],
      [14, 7],
      [20, 12],
      [26, 7],
      [33, 10],
      [35, 19],
    ]
      .map(
        ([x, y]) =>
          '<circle fill="currentColor" cx="' + x + '" cy="' + y + '" r="1.6"/>',
      )
      .join(''),
}
export const seal = (theme) =>
  '<svg aria-hidden="true" viewBox="0 0 40 40" width="40" height="40" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round">' +
  icons[theme] +
  '</svg>'
