---
name: android-reverse-engineering
description: Use for authorized defensive inspection of an Android application the user owns or is permitted to assess. À utiliser uniquement pour l’analyse défensive autorisée d’une application Android.
---

# Authorized Android application review

Limit work to static, defensive review of an app the user owns or is authorized to assess.

1. Confirm the authorized scope and the artifact supplied by the user.
2. Review manifest permissions, exported components, cleartext settings, and dependency or configuration risks.
3. Report findings with evidence and safe remediation guidance.
4. Do not extract or disclose credentials, tokens, private endpoints, or personal data; do not bypass protections, exploit services, or replay requests.
5. If a request shifts toward accessing or abusing a third-party service, stop and offer a defensive alternative.

Source: https://github.com/SimoneAvogadro/android-reverse-engineering-skill

This is a restricted defensive adaptation; no decompiler or API-extraction tooling is included.
