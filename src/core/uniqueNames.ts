// Generates numbered names ("Name 2", "Name 3") and the case-sensitive or case-insensitive
// "is taken" checks used for vault names, page files, and default page titles.

// Returns baseName, or the first of "baseName 2", "baseName 3"... that isTaken accepts.
export function uniqueName(baseName: string, isTaken: (candidate: string) => boolean): string {
  let candidate = baseName;
  for (let suffix = 2; isTaken(candidate); suffix += 1) candidate = `${baseName} ${suffix}`;
  return candidate;
}

// File and folder names are compared without case so a vault copied to Windows or macOS,
// where "Notes" and "notes" are the same folder, never ends up with two entries that collide.
export function createCaseInsensitiveNameSet(names: Iterable<string>): (candidate: string) => boolean {
  const lowerCaseNames = new Set(Array.from(names, (name) => name.toLowerCase()));
  return (candidate) => lowerCaseNames.has(candidate.toLowerCase());
}

export function createExactNameSet(names: Iterable<string>): (candidate: string) => boolean {
  const exactNames = new Set(names);
  return (candidate) => exactNames.has(candidate);
}
