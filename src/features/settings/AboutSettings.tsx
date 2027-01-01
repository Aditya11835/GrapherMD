// Controls for the About category: the running version, links to the project's website, license,
// privacy policy, source and issue tracker, and a dialog with the third-party open-source notices.

import { useState, type ReactNode } from 'react';
import { Button, Dialog, DialogActions } from '../../components';
import { ABOUT_LINKS, APP_VERSION, loadThirdPartyNotices } from '../about';
import './about-settings.css';

// Opens in the system browser: the window-open handler in the main process sends web links there.
function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="button button--secondary about-link" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function AppVersionSetting() {
  return (
    <div className="about-version">
      <span className="about-version__number">{APP_VERSION}</span>
      <ExternalLink href={ABOUT_LINKS.releases}>Release notes</ExternalLink>
    </div>
  );
}

export const WebsiteSetting = () => <ExternalLink href={ABOUT_LINKS.website}>Visit the website</ExternalLink>;
export const SourceCodeSetting = () => <ExternalLink href={ABOUT_LINKS.repository}>View on GitHub</ExternalLink>;
export const LicenseSetting = () => <ExternalLink href={ABOUT_LINKS.license}>Read the license</ExternalLink>;
export const PrivacyPolicySetting = () => <ExternalLink href={ABOUT_LINKS.privacyPolicy}>Read the privacy policy</ExternalLink>;
export const ReportProblemSetting = () => <ExternalLink href={ABOUT_LINKS.issues}>Open an issue</ExternalLink>;

export function ThirdPartyNoticesSetting() {
  const [noticesText, setNoticesText] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openNotices = () => {
    setIsOpen(true);
    if (noticesText === null) void loadThirdPartyNotices().then(setNoticesText);
  };

  return (
    <>
      <Button onClick={openNotices}>View notices</Button>
      <Dialog
        isOpen={isOpen}
        title="Third-party notices"
        description="GrapherMD is built with these open-source packages, each under its own license."
        onClose={() => setIsOpen(false)}
        className="dialog--wide"
      >
        <pre className="about-notices" tabIndex={0}>{noticesText ?? 'Loading...'}</pre>
        <DialogActions>
          <Button variant="primary" onClick={() => setIsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
