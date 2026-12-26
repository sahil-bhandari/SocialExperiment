import { useState, type FormEvent } from "react";

interface AuthGateProps {
  hasVault: boolean;
  onCreateVault: (passphrase: string) => Promise<void>;
  onUnlock: (passphrase: string) => Promise<void>;
  onResetVault: () => void;
}

export function AuthGate({ hasVault, onCreateVault, onUnlock, onResetVault }: AuthGateProps) {
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!hasVault) {
      if (passphrase.length < 10) {
        setError("Use a passphrase of at least 10 characters.");
        return;
      }
      if (passphrase !== confirm) {
        setError("Passphrases do not match.");
        return;
      }
      setBusy(true);
      try {
        await onCreateVault(passphrase);
      } catch {
        setError("Could not initialize encrypted vault in this browser.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!passphrase) {
      setError("Enter your admin passphrase.");
      return;
    }

    setBusy(true);
    try {
      await onUnlock(passphrase);
      setAttempts(0);
    } catch {
      const next = attempts + 1;
      setAttempts(next);
      setError(
        next >= 3
          ? `Incorrect passphrase (${next} attempts). Wait a moment before retrying.`
          : "Incorrect passphrase. Vault remains locked."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-label="VERAVIA Admin Studio Login">
        <p className="brand-eyebrow">VERAVIA · Admin Only</p>
        <h1>{hasVault ? "Unlock Studio" : "Create Admin Vault"}</h1>
        <p className="auth-sub">
          {hasVault
            ? "Enter your passphrase to decrypt your drafts and Buffer queue settings inside this browser."
            : "No password is hardcoded in source code. Set a strong passphrase to encrypt your drafts and Buffer API settings locally with AES-256-GCM."}
        </p>

        <form onSubmit={handleSubmit} className="field" style={{ gap: 12 }}>
          <div className="field">
            <label htmlFor="admin-pass">Passphrase</label>
            <input
              id="admin-pass"
              type="password"
              autoComplete={hasVault ? "current-password" : "new-password"}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder={hasVault ? "Enter passphrase" : "Minimum 10 characters"}
              disabled={busy}
            />
          </div>

          {!hasVault && (
            <div className="field">
              <label htmlFor="admin-pass-confirm">Confirm Passphrase</label>
              <input
                id="admin-pass-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter passphrase"
                disabled={busy}
              />
            </div>
          )}

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Verifying…" : hasVault ? "Unlock Studio" : "Initialize Vault & Enter"}
          </button>

          {hasVault && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm("Reset local encrypted vault? This deletes saved drafts on this browser.")) {
                  onResetVault();
                  setPassphrase("");
                  setConfirm("");
                  setError("");
                }
              }}
            >
              Reset Local Vault
            </button>
          )}
        </form>

        <div className="security-note">
          <strong>Frontend-only security model:</strong> Passphrase verification uses Web Crypto{" "}
          <code>PBKDF2-SHA256</code> (210,000 iterations) + <code>AES-256-GCM</code>. Your key lives
          only in memory and clears on lock, reload, or idle timeout.
        </div>
      </section>
    </main>
  );
}
