# Tailwind migration notes — Aurora UI 4.0

Aurora provides a namespaced utility API, not exact Tailwind compatibility. Existing Tailwind class strings must be migrated.

| Tailwind | Aurora UI |
|---|---|
| `flex` | `a-flex` |
| `grid` | `a-grid` |
| `grid-cols-3` | `a-grid-cols-3` where defined, or use `a-grid-12` with span utilities |
| `gap-4` | `a-gap-4` |
| `p-6` | `a-p-6` |
| `rounded-xl` | `a-rounded-xl` |
| `shadow-md` | `a-shadow-md` |
| `text-xl` | `a-text-xl` |
| `font-bold` | `a-font-bold` |
| `md:flex-row` | `a-md:flex-row` |

Arbitrary values (`w-[37px]`), variants, plugin APIs and Tailwind configuration are not automatically translated. Prefer design tokens and add a local utility only when it is reusable.
