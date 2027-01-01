# Privacy Policy

Effective 1 January 2027.

GrapherMD is a free, open-source Markdown notes app for the desktop. This policy explains what data the app handles and where that data goes. In short: **your notes stay on your own devices and, if you turn on sync, in your own Google Drive. GrapherMD has no servers, and its developer never receives your notes or personal information.**

## What GrapherMD does not do

- It has no servers, and no GrapherMD account is needed.
- It has no analytics, telemetry, crash reporting, ads or tracking of any kind.
- It does not sell, share or transfer your data to anyone, including its developer.

## Data stored on your device

- **Your notes and attachments** are plain files in the vault folder you choose. They stay there unless you turn on Google Drive sync.
- **App settings**, such as the theme, autosave and sync preferences, are stored by the app on your device.
- **If you sign in to Google Drive sync**, the app also stores:
  - your Google account's email address, so Settings can show which account is signed in;
  - a refresh token, which lets the app stay signed in. It is encrypted with your operating system's secure storage (Keychain on macOS, DPAPI on Windows, the Secret Service keyring on Linux) and kept in the app's data folder. If no secure storage is available, the sign-in is never saved to disk and you sign in again each time the app starts.
- **A sync record for each vault** (`.vault/sync-manifest.json`) notes the state after the last sync so the next sync can tell what changed. It never leaves your device.

## Google Drive sync (optional)

Sync is off until you sign in under **Settings > Sync**. Sign-in opens Google's own page in your web browser, so GrapherMD never sees your Google password.

GrapherMD asks Google for these permissions only:

| Permission | What GrapherMD uses it for |
|---|---|
| `openid` and `email` | Showing which Google account is signed in. |
| `drive.file` | Creating and updating the files GrapherMD puts in your Drive. This permission only covers files the app created or that you opened with it. GrapherMD cannot see or change any other files in your Drive. |

When sync runs, GrapherMD:

- Uploads the files in the vaults you choose to sync, including attachments and page titles, to a `GrapherMD` folder in **your own** Google Drive, and downloads changes made on your other devices.
- Saves which vaults you chose to sync, by vault name, in a `sync-settings.json` file in that folder, so your other devices follow the same choice.
- Labels each uploaded file with the name of the computer that uploaded it, the same name your operating system shows on your network. It is saved as a hidden property of the file in your Drive and used to name conflict copies, such as `Ideas (conflict, laptop, 2027-01-05).md`, so those names also appear in your Drive and on your other devices.
- Does not upload the Bin, the per-device sync records, or hidden files.

All of these transfers go directly between your device and Google over an encrypted connection. Access tokens are kept in memory only and are used for nothing but Google sign-in and Google Drive requests. Google's own [Privacy Policy](https://policies.google.com/privacy) covers the data stored in your Google Drive.

GrapherMD's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. Data from Google APIs is used only to provide sync to you. It is not used for advertising, not sold, not read by people, and not used to train AI or machine-learning models.

## Other network connections

- **Images from the web:** when a note contains an image from a web address, the app loads it from that website, as any Markdown editor or web browser would. That website can see your IP address, as with any web request.
- **Links:** links you open from a note or from Settings open in your web browser.

GrapherMD makes no other network connections. It does not check for updates in the background.

## Your choices and control

- **Stop syncing:** choose **Sign out** in **Settings > Sync**. GrapherMD revokes its access with Google and deletes the saved sign-in from your device. Your notes stay on your device and in your Drive.
- **Remove access from Google's side:** you can also remove GrapherMD at any time in your Google Account under [Third-party apps and services](https://myaccount.google.com/connections).
- **Delete synced data:** to remove one vault, use its delete button in **Settings > Sync**, which moves its folder to your Google Drive trash and stops it syncing on all your devices. To remove everything, delete the `GrapherMD` folder in your Google Drive. Either way, empty your Drive trash to delete the files at once instead of after 30 days.
- **Delete local data:** delete your vault folder, and uninstall the app to remove its settings and saved sign-in.

## Children

GrapherMD is a general-purpose notes app and is not directed at children under 13.

## Changes to this policy

If what the app does with data changes, this policy will be updated in the project's repository with a new effective date, and the change will be noted in the release notes.

## Contact

Questions or concerns can be raised by [opening an issue](https://github.com/Aditya11835/GrapherMD/issues) on the project's GitHub page.
