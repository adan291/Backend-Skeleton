/**
 * Reglas de nombres compartidas por el frontend y el BFF.
 * Contrato 3.1: entidades, campos y relaciones deben cumplir IDENTIFIER_RE
 * y no pueden ser palabras reservadas de Java.
 */
export const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export const JAVA_RESERVED = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const',
  'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float',
  'for', 'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native',
  'new', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp',
  'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'void',
  'volatile', 'while', 'true', 'false', 'null', 'var', 'record', 'yield', 'sealed', 'permits',
  'non-sealed', '_',
]);

/** Devuelve un mensaje de error o null si el nombre es válido. */
export function identifierError(name: string, what = 'El nombre'): string | null {
  if (!name || !name.trim()) return `${what} es obligatorio`;
  if (!IDENTIFIER_RE.test(name)) {
    return `${what} "${name}" solo admite letras, dígitos y _ y no puede empezar por dígito`;
  }
  if (JAVA_RESERVED.has(name)) return `${what} "${name}" es una palabra reservada de Java`;
  return null;
}
