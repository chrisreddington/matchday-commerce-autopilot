import { hasLiveCoverage } from "./coverage";
import { validateLiveMatchPackage, type LiveMatchPackage } from "./schema";

type LiveMatchPackageModule = {
  default: unknown;
};

type LoadGeneratedMatchPackage = (matchId: string) => Promise<unknown>;

export async function loadLiveMatchPackage(
  matchId: string,
  loadGeneratedMatchPackage: LoadGeneratedMatchPackage = loadGeneratedMatchPackageById,
): Promise<LiveMatchPackage | null> {
  if (!hasLiveCoverage(matchId)) {
    return null;
  }

  const eventPackage = await loadGeneratedMatchPackage(matchId);

  return validateLiveMatchPackage(eventPackage);
}

async function loadGeneratedMatchPackageById(matchId: string): Promise<unknown> {
  const eventPackage = (await import(
    /* @vite-ignore */ `../match-events/${matchId}.json`
  )) as LiveMatchPackageModule;

  return eventPackage.default;
}
