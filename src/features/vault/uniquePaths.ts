import { fileSystem } from '../../adapters';
import { joinPath } from '../../core/paths';

// Returns "<parent>/<name>", or "<parent>/<name> 2", "<name> 3"... when the name is taken.
export async function uniqueFolderPath(parentPath: string, baseName: string): Promise<string> {
  let candidateName = baseName;
  for (let suffix = 2; await fileSystem.pathExists(joinPath(parentPath, candidateName)); suffix += 1) {
    candidateName = `${baseName} ${suffix}`;
  }
  return joinPath(parentPath, candidateName);
}

// A page stem is free only when neither "<stem>.md" nor its sub-page folder "<stem>/" exists.
export async function uniquePageStem(parentPath: string, baseStem: string): Promise<string> {
  const isStemTaken = async (stem: string) =>
    (await fileSystem.pathExists(joinPath(parentPath, `${stem}.md`))) ||
    (await fileSystem.pathExists(joinPath(parentPath, stem)));

  let candidateStem = baseStem;
  for (let suffix = 2; await isStemTaken(candidateStem); suffix += 1) {
    candidateStem = `${baseStem} ${suffix}`;
  }
  return candidateStem;
}
