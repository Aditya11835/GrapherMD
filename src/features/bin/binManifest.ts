// Reads and writes the Bin manifest (.bin/manifest.json) and loads its items into the Bin store.

import { readJsonFile, writeJsonFile } from '../../adapters';
import { binManifestPath, parseBinManifest, type BinItem } from '../../core/bin';
import { vaultStore } from '../vault';
import { binStore } from './binStore';

export async function readBinItems(vaultsRootPath: string): Promise<BinItem[]> {
  return parseBinManifest(await readJsonFile(binManifestPath(vaultsRootPath))).items;
}

export async function writeBinItems(vaultsRootPath: string, items: BinItem[]): Promise<void> {
  await writeJsonFile(binManifestPath(vaultsRootPath), { version: 1, items });
}

export async function saveBinItems(vaultsRootPath: string, items: BinItem[]): Promise<void> {
  await writeBinItems(vaultsRootPath, items);
  binStore.setState({ items });
}

export async function loadBinItems(): Promise<void> {
  const { vaultsRootPath } = vaultStore.getState().appConfig;
  binStore.setState({ items: vaultsRootPath ? await readBinItems(vaultsRootPath) : [] });
}
