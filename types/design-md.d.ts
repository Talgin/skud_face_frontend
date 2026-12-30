// The package's own types need a newer moduleResolution than this project uses.
declare module "@google/design.md/linter" {
  export function lint(content: string): {
    findings: { severity: string; path?: string; message: string }[];
  };
}
