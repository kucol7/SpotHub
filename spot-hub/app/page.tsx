import SpotHubHome from "../components/SpotHubHome";
import { getHomePageData } from "../lib/public-data";

export default async function Home() {
  const { hero, popularVideos } = await getHomePageData();
  return <SpotHubHome hero={hero} popularVideos={popularVideos} />;
}
