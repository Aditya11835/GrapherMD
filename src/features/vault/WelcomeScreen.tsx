// Start screen shown when no vault is open, with the form to create a new vault.

import { AddVaultForm } from './VaultForms';
import './vault.css';

export function WelcomeScreen() {
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <h1 id="welcome-title" className="welcome__title">Create a New Vault</h1>
      <p className="welcome__lead">
        A vault is a folder of Markdown pages inside your vaults location. Every page you write is saved
        there as a plain .md file you can open anywhere.
      </p>
      <AddVaultForm />
    </section>
  );
}
