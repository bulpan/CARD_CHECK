function encodeRFC5987Value(value: string): string {
  return encodeURIComponent(value)
    .replace(/['()]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");
}

export function attachmentDisposition(asciiFilename: string, utf8Filename: string): string {
  return `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeRFC5987Value(utf8Filename)}`;
}
