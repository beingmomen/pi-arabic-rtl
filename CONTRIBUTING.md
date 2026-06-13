# Contributing

Thanks for your interest in improving `pi-arabic-rtl`.

## Development setup

```bash
git clone https://github.com/beingmomen/pi-arabic-rtl.git
cd pi-arabic-rtl
npm install
```

## Testing the patch

The patch logic is implemented in `lib/patch.cjs`. To exercise it manually:

```bash
node bin/pi-arabic-rtl.cjs
```

Expected output:

```
[pi-arabic-rtl] checked <...>/node_modules/@earendil-works/pi-tui/dist
[pi-arabic-rtl] already patched.
```

Re-running the command is idempotent.

## Coding style

- Use 2-space indentation.
- Match the surrounding code style.
- Keep the patch logic dependency-free.

## Pull requests

1. Fork the repository.
2. Create a feature branch.
3. Make your change.
4. Open a pull request describing the change and the test plan.

## Releases

Releases follow semantic versioning. Maintainers run:

```bash
npm version patch   # or minor / major
git push --follow-tags
npm publish
```

The GitHub Actions release workflow can also be used to publish.
