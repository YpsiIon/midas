# Apple Pay → M.I.D.A.S. Shortcut

iOS can run a Shortcut automatically every time you pay with Apple Pay (Shortcuts → Automation → Transaction). The automation receives the amount, merchant and card, and M.I.D.A.S. turns it into a transaction.

```mermaid
sequenceDiagram
    participant W as Wallet (Apple Pay)
    participant S as Shortcut
    participant A as Cloudflare Access
    participant M as midas Worker
    W->>S: Transaction(amount, merchant, card)
    S->>A: POST /api/intake + service token headers
    A->>M: request + Cf-Access-Jwt-Assertion
    M->>M: validate JWT (intake AUD)
    M->>M: parse amount, map card → account, guess category
    M-->>S: 201 Created
    S-->>W: optional notification "Saved: -12,40 € Corner Bakery"
```

## Building the Shortcut

1. Shortcuts → Automation → **Transaction**. Choose your cards. Set it to run immediately.
2. Action **Get contents of URL**:
   - URL: `https://<your-domain>/api/intake`
   - Method: `POST`
   - Headers: `CF-Access-Client-Id`, `CF-Access-Client-Secret` (from a Cloudflare Access service token)
   - JSON body: `amount`, `merchant`, `card`, `date` from the automation input
3. Optional: **Show notification** with the response.

## Testing without a real purchase

Duplicate the Shortcut, replace the automation input with fixed text values (`"0,01 €"`, `"TEST"`) and run it manually. Delete the test row afterwards.

> Never commit the service token. Store it only inside the Shortcut on your device.
