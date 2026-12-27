export function formatMessage(
  template: string,
  values: ReadonlyArray<string | number>
): string {
  let index: number = 0;
  return template.replace(/%s/g, (placeholder: string): string => {
    if (index >= values.length) {
      return placeholder;
    }
    const value: string | number = values[index];
    index += 1;
    return String(value);
  });
}
