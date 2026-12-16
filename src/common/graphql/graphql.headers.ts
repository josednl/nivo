function toHeaders(headers: Record<string, string | string[] | undefined>): Headers {
  const result = new Headers();

  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;

    const normalizedValue = Array.isArray(value)
      ? key.toLowerCase() === 'cookie'
        ? value.join('; ')
        : value.join(', ')
      : value;

    result.set(key, normalizedValue);
  }

  return result;
}

export { toHeaders };
