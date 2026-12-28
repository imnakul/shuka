import css from "../styles/theme.css?inline";

/**
 * Tailwind sets the starting values of its own variables with `@property`, which does nothing inside
 * a shadow root. Plain rules do the same job and leave the web page alone.
 */
export function forShadowRoot(source: string): string {
  const starts: string[] = [];
  const rest = source.replace(/@property\s+(--[\w-]+)\s*\{([^}]*)\}/g, (_, name: string, body: string) => {
    const value = /initial-value:\s*([^;}]*)/.exec(body)?.[1]?.trim();
    if (value !== undefined && value !== "") starts.push(`${name}:${value}`);
    return "";
  });
  return `@layer properties{*,::before,::after{${starts.join(";")}}}${rest}`;
}

export function pageStyles(): CSSStyleSheet {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(forShadowRoot(css));
  return sheet;
}
