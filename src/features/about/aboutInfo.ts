// Facts the About page shows: the running version and the project's public pages.

export const APP_VERSION = __APP_VERSION__;

const REPOSITORY_URL = 'https://github.com/Aditya11835/GrapherMD';
const WEBSITE_URL = 'https://aditya11835.github.io/GrapherMD/';

export const ABOUT_LINKS = {
  repository: REPOSITORY_URL,
  releases: `${REPOSITORY_URL}/releases`,
  license: `${REPOSITORY_URL}/blob/main/LICENSE`,
  website: WEBSITE_URL,
  privacyPolicy: `${WEBSITE_URL}privacy/`,
  issues: `${REPOSITORY_URL}/issues`,
} as const;
