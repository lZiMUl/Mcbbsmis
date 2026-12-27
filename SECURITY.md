# Security Policy

## Supported Versions

Security updates are provided for the latest released minor version.

| Version | Supported          |
| ------- | ------------------ |
| 1.6.x   | :white_check_mark: |
| < 1.6   | :x:                |

## Scope

This policy covers the following components:

- Server
- Client
- Plugin loader
- Deployment package (the `mcbbsmis` npm package)

## Security Updates

Fixed releases are published through the `mcbbsmis` npm package and, when the plugin loader is affected, the `@lzimul/mcbbsmis-plugin-sdk` package. Security fixes are also announced via GitHub Releases and GitHub Security Advisories for this repository.

Dependency vulnerabilities are tracked with GitHub Dependabot and addressed through regular version updates. Dependabot alerts and published advisories can be reviewed in the repository's Security tab on GitHub under Dependabot alerts and Security Advisories.

## Reporting a Vulnerability

Please do not report security vulnerabilities through public GitHub issues.

Use GitHub private vulnerability reporting instead:
[Report a vulnerability](https://github.com/lZiMUl/Mcbbsmis/security/advisories/new)

When reporting, include:

- The affected version and component (server, client, plugin loader, deployment package)
- Steps to reproduce and the expected impact
- Any relevant logs or configuration with credentials, cookies, tokens and personal data removed

What to expect:

- An initial acknowledgement within 7 days
- Status updates while the report is investigated
- If accepted, a fix and security advisory; if declined, an explanation of the assessment
