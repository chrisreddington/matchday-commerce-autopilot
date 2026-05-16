import { hasLiveCoverage } from "./coverage";
import { validateLiveMatchPackage, type LiveMatchPackage } from "./schema";

type LiveMatchPackageModule = {
  default: unknown;
};

export async function loadLiveMatchPackage(matchId: string): Promise<LiveMatchPackage | null> {
  if (!hasLiveCoverage(matchId)) {
    return null;
  }

  const eventPackage = await importGeneratedMatchPackage(matchId);

  return validateLiveMatchPackage(eventPackage.default);
}

async function importGeneratedMatchPackage(matchId: string): Promise<LiveMatchPackageModule> {
  return import(/* @vite-ignore */ `../match-events/${matchId}.json`) as Promise<LiveMatchPackageModule>;
}
