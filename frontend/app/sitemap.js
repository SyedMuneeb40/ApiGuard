import { siteUrl } from "../lib/site";

export default function sitemap() {
  return [
    { url: siteUrl, lastModified: new Date() },
    { url: `${siteUrl}/features`, lastModified: new Date() },
  ];
}
