export class LimitedTextBuffer {
  private output = ''
  private truncated = false

  constructor(
    private readonly limit: number,
    private readonly marker: string,
  ) {}

  append = (chunk: string): void => {
    if (this.truncated) return
    const value = this.output ? `\n${chunk}` : chunk
    if ((this.output + value).length <= this.limit) {
      this.output += value
      return
    }
    this.output = (this.output + value).slice(0, Math.max(0, this.limit - this.marker.length)) + this.marker
    this.truncated = true
  }

  value(): string {
    return this.output
  }
}

export function clipText(value: string, limit: number, marker: string): string {
  if (value.length <= limit) return value
  return value.slice(0, Math.max(0, limit - marker.length)) + marker
}
