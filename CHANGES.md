# Private uploads for Sheets, Short Notes and PYQs

## New behavior

| Who uploads | Who can see it |
|---|---|
| Regular user (non-admin) | **Only that user** |
| Admin | **Everyone** |
| Seeded / global content (`uploaderId = null`) | Everyone (unchanged) |

This applies to all three file libraries: **Sheets** (formula sheet PDFs), **Short Notes** (PDF + written notes) and **PYQs** (previous year papers).

Permission model (enforced server-side, in addition to the existing admin rules):

- **List (GET)**: admins see everything; everyone else sees global content + their own uploads + admin uploads (admins publish for everyone).
- **Download (GET .../file)**: only viewers who can see the item may stream the bytes (404 otherwise, so existence isn't leaked).
- **Edit (PATCH / updateSheet)**: only the uploader or an admin. Global content is admin-managed.
- **Delete**:
  - Sheets — admin deletes for everyone (unchanged); the owner's own upload is hard-deleted (nobody else could see it anyway); anyone else still just hides it for themselves (unchanged).
  - PYQs — only the uploader or an admin may delete (previously ANY user could delete any paper for everyone).

## Files changed

Backend
- `prisma/schema.prisma` — **added `uploaderId String?` to the `PYQ` model** (Sheet already had it); comments updated.
- `src/lib/visibility.ts` — **new**: shared helpers `isAdminUser`, `adminUserIds`, `visibleToViewer` (Prisma filter), `canViewFile`, `canManageFile`.
- `src/app/api/sheets/route.ts` — GET applies the visibility filter (combined with the existing hide-for-self states). POST already recorded `uploaderId`.
- `src/app/api/sheets/[id]/route.ts` — PATCH is uploader/admin-only; DELETE hard-deletes own uploads.
- `src/app/api/sheets/[id]/file/route.ts` — visibility check before streaming PDF bytes.
- `src/app/api/pyqs/route.ts` — POST records `uploaderId`; GET applies the visibility filter.
- `src/app/api/pyqs/[id]/route.ts` — PATCH/DELETE are uploader/admin-only.
- `src/app/api/pyqs/[id]/file/route.ts` — visibility check before streaming PDF bytes.
- `src/app/actions/sheets.ts` — `updateSheet` and `deleteSheet` mirror the new PATCH/DELETE rules (used by the UI's React Query mutations).

Frontend
- `src/lib/types.ts` — `Pyq` gains `uploaderId`.
- `src/lib/pyq-helpers.ts` — `PYQ_SELECT` includes `uploaderId`.
- `src/components/jee/views/sheets-shared.tsx` — new `PrivateChip` badge; `UploadDialog` accepts `isAdmin` and its description explains where the file will be visible.
- `src/components/jee/views/sheets.tsx` — "Private" badge on your own (non-admin) uploads; edit button only when you own the sheet / are admin; delete-confirmation copy distinguishes your own upload vs shared content; upload dialog explains visibility.
- `src/components/jee/views/notes.tsx` — same treatment for short notes (cards, viewer, confirm dialog, upload dialog).
- `src/components/jee/views/pyqs.tsx` — `useProfile` added; "Private" badge; edit/delete buttons only for the owner or admin; copy updated ("your uploads stay private…").

## Migration (one required step)

`PYQ.uploaderId` is a new nullable column. After merging:

```bash
bun install            # regenerates the Prisma client (postinstall)
bun run db:push        # adds the nullable column — no data loss, no downtime
```

Existing rows get `uploaderId = null` → they remain visible to everyone (treated as global content). Sheets already recorded `uploaderId`, so existing admin-uploaded sheets keep working for everyone; a regular user's existing uploads become private to them (which is the intent of the change).

## Design notes

- Admin uploads are stored with the admin's `uploaderId` (traceability), and visibility is computed at read time using the set of current admin ids — so if an admin is later demoted, their uploads automatically become private, with no data change.
- Hide-for-self (SheetUserState) is unchanged: a non-admin can still remove global sheets from their own view without affecting others.
- The `.env` committed in the repo was not touched by this change — but it should be removed and its keys rotated (it is publicly readable).
