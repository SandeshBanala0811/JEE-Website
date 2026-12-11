import { db } from '@/lib/db'
import { sheetAccessWhere } from '@/lib/sheet-access'
import { requireAuth, unauthorized, notFound, serverError } from '@/lib/api-helpers'

// Streams the stored PDF bytes. Open in a browser tab (inline) or download
// (attachment) — the browser's own PDF viewer handles rendering, so the app
// never embeds the file.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const sheet = await db.sheet.findFirst({
      where: { id, ...sheetAccessWhere(session.user.id) },
      select: { data: true, fileName: true, mimeType: true, title: true },
    })
    if (!sheet?.data) return notFound('File not found')

    const download = new URL(req.url).searchParams.get('download') === '1'
    const name = sheet.fileName || `${sheet.title.replace(/[\\/:*?"<>|]/g, '_')}.pdf`
    const asciiFallback = name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_')

    return new Response(new Uint8Array(sheet.data), {
      headers: {
        'Content-Type': sheet.mimeType || 'application/pdf',
        'Content-Length': String(sheet.data.byteLength),
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (e) {
    console.error('GET sheet file', e)
    return serverError()
  }
}
